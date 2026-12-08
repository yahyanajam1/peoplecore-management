import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "hrms_admin_token";

export interface AdminSessionPayload {
  userId: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "HR_ADMIN";
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "hrms-leave-admin-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

/**
 * Signs an Admin JWT valid for 24 hours.
 */
export async function signAdminToken(
  payload: AdminSessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

/**
 * Verifies an Admin JWT and returns the typed payload or null.
 */
export async function verifyAdminToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.email) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name || "PeopleOps Lead"),
      role:
        payload.role === "HR_ADMIN" ? "HR_ADMIN" : ("SUPER_ADMIN" as const),
    };
  } catch {
    return null;
  }
}

/**
 * Reads and verifies the current Admin session from cookies (Server Components & API routes).
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

/**
 * Guards an API route handler, returning either the authenticated session or a 401 JSON response.
 */
export async function requireAdminApi(): Promise<
  | { session: AdminSessionPayload; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Please sign in to PeopleOps." },
        { status: 401 }
      ),
    };
  }
  return { session };
}
