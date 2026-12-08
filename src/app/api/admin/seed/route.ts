import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { seedLeaveConfigurations } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";

export async function POST() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await seedLeaveConfigurations(true, auth.session.email);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to reset demo data.");
  }
}
