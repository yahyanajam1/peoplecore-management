import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { PendingRegistration } from "@/models/PendingRegistration";
import { connectDB } from "@/lib/db";
import { handleApiError } from "@/lib/api-utils";
import {
  generateRegistrationCode,
  REGISTRATION_CODE_RESEND_MS,
  REGISTRATION_CODE_TTL_MS,
  sendRegistrationCode,
} from "@/lib/registration-otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    await connectDB();
    const pending = await PendingRegistration.findOne({ email });
    if (!pending) {
      return NextResponse.json(
        { error: "No pending registration was found. Start registration again." },
        { status: 404 }
      );
    }

    const now = new Date();
    const retryAfter = Math.ceil(
      (REGISTRATION_CODE_RESEND_MS -
        (now.getTime() - pending.lastSentAt.getTime())) /
        1000
    );
    if (retryAfter > 0) {
      return NextResponse.json(
        {
          error: `Please wait ${retryAfter} seconds before requesting another code.`,
        },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const code = generateRegistrationCode();
    pending.codeHash = await bcrypt.hash(code, 10);
    pending.expiresAt = new Date(now.getTime() + REGISTRATION_CODE_TTL_MS);
    pending.lastSentAt = now;
    pending.failedAttempts = 0;
    await pending.save();

    try {
      await sendRegistrationCode(email, code);
    } catch (error) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      console.error(
        "[Registration OTP] SES resend failed",
        error instanceof Error
          ? { name: error.name, message: error.message }
          : "Unknown SES error"
      );
      return NextResponse.json(
        {
          error:
            "Could not send a verification email. Check SES credentials, region, verified sender, and sandbox recipient status.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: "A new verification code has been sent.",
    });
  } catch (err) {
    return handleApiError(err, "Failed to resend the verification code.");
  }
}
