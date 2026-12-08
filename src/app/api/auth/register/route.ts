import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AdminUser } from "@/models/AdminUser";
import { connectDB } from "@/lib/db";
import { handleApiError } from "@/lib/api-utils";
import { seedLeaveConfigurations } from "@/lib/seed";
import { SESSION_COOKIE_NAME, signAdminToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { error: "Name, email, and password fields are required." },
        { status: 400 }
      );
    }

    if (name.length > 100) {
      return NextResponse.json(
        { error: "Name must be 100 characters or fewer." },
        { status: 400 }
      );
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters and no more than 72 bytes." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    await connectDB();
    await seedLeaveConfigurations(false);

    const existingUser = await AdminUser.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await AdminUser.create({
      name,
      email,
      passwordHash,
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
    return handleApiError(err, "Failed to create your account.");
  }
}
