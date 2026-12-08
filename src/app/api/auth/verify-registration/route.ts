import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AdminUser } from "@/models/AdminUser";
import { PendingRegistration } from "@/models/PendingRegistration";
import { connectDB } from "@/lib/db";
import { handleApiError } from "@/lib/api-utils";
import { seedLeaveConfigurations } from "@/lib/seed";
import {
  SESSION_COOKIE_NAME,
  signAdminToken,
} from "@/lib/auth";
import { REGISTRATION_CODE_MAX_ATTEMPTS } from "@/lib/registration-otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Enter the six-digit verification code." },
        { status: 400 }
      );
    }

    await connectDB();
    const pending = await PendingRegistration.findOne({ email });
    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
      if (pending) {
        await PendingRegistration.deleteOne({ _id: pending._id });
      }
      return NextResponse.json(
        { error: "That code is expired or invalid. Request a new code." },
        { status: 400 }
      );
    }

    if (pending.failedAttempts >= REGISTRATION_CODE_MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many incorrect codes. Request a new code." },
        { status: 429 }
      );
    }

    const isValid = await bcrypt.compare(code, pending.codeHash);
    if (!isValid) {
      pending.failedAttempts += 1;
      await pending.save();
      return NextResponse.json(
        {
          error:
            pending.failedAttempts >= REGISTRATION_CODE_MAX_ATTEMPTS
              ? "Too many incorrect codes. Request a new code."
              : "That verification code is incorrect.",
        },
        {
          status:
            pending.failedAttempts >= REGISTRATION_CODE_MAX_ATTEMPTS
              ? 429
              : 400,
        }
      );
    }

    const existingUser = await AdminUser.exists({ email });
    if (existingUser) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const claimed = await PendingRegistration.findOneAndDelete({
      _id: pending._id,
      codeHash: pending.codeHash,
      expiresAt: { $gt: new Date() },
      failedAttempts: { $lt: REGISTRATION_CODE_MAX_ATTEMPTS },
    });
    if (!claimed) {
      return NextResponse.json(
        { error: "That code is expired or invalid. Request a new code." },
        { status: 400 }
      );
    }

    await seedLeaveConfigurations(false, claimed.email);
    const user = await AdminUser.create({
      name: claimed.name,
      email: claimed.email,
      passwordHash: claimed.passwordHash,
      role: "SUPER_ADMIN",
      lastLoginAt: new Date(),
    });

    const token = await signAdminToken({
      userId: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      user: {
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure:
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (err) {
    return handleApiError(err, "Failed to verify your email.");
  }
}
