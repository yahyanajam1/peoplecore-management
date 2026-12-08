import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { AdminUser } from "@/models/AdminUser";
import { SESSION_COOKIE_NAME, signAdminToken } from "@/lib/auth";
import { seedLeaveConfigurations } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "")
      .trim()
      .toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    await connectDB();
    await seedLeaveConfigurations(false);

    const admin = await AdminUser.findOne({ email });
    if (!admin) {
      return NextResponse.json(
        { error: "Invalid PeopleOps email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid PeopleOps email or password." },
        { status: 401 }
      );
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = await signAdminToken({
      userId: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    const response = NextResponse.json({
      user: {
        userId: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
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
    return handleApiError(err, "Failed to sign in.");
  }
}
