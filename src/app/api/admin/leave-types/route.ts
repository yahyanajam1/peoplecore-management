import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { LeaveType } from "@/models/LeaveType";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await LeaveType.find({}).sort({ createdAt: 1 }).lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to fetch leave types.");
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const body = await req.json();

    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();

    if (!code || !name) {
      return NextResponse.json(
        { error: "Code and name are required." },
        { status: 400 }
      );
    }

    const created = await LeaveType.create({
      code,
      name,
      description: String(body.description || "").trim(),
      isPaid: Boolean(body.isPaid ?? true),
      unit: body.unit || "FULL_DAY",
      allowHalfDay: Boolean(body.allowHalfDay ?? true),
      color: String(body.color || "#4F46E5"),
      requiresAttachmentAfterDays: Math.max(
        0,
        Number(body.requiresAttachmentAfterDays || 0)
      ),
      isActive: Boolean(body.isActive ?? true),
    });

    await logConfigChange(
      auth.session.email,
      "LEAVE_TYPE",
      "CREATE",
      `Created leave type ${created.code} (${created.name})`
    );

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create leave type.");
  }
}
