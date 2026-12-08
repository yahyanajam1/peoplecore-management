import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { LeaveType } from "@/models/LeaveType";
import { LeavePolicy } from "@/models/LeavePolicy";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    await connectDB();

    const updated = await LeaveType.findByIdAndUpdate(
      id,
      {
        ...(body.code !== undefined && {
          code: String(body.code).trim().toUpperCase(),
        }),
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.description !== undefined && {
          description: String(body.description).trim(),
        }),
        ...(body.isPaid !== undefined && { isPaid: Boolean(body.isPaid) }),
        ...(body.unit !== undefined && { unit: body.unit }),
        ...(body.allowHalfDay !== undefined && {
          allowHalfDay: Boolean(body.allowHalfDay),
        }),
        ...(body.color !== undefined && { color: String(body.color) }),
        ...(body.requiresAttachmentAfterDays !== undefined && {
          requiresAttachmentAfterDays: Math.max(
            0,
            Number(body.requiresAttachmentAfterDays)
          ),
        }),
        ...(body.isActive !== undefined && {
          isActive: Boolean(body.isActive),
        }),
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Leave type not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "LEAVE_TYPE",
      "UPDATE",
      `Updated leave type ${updated.code} (${updated.name})`
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update leave type.");
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await connectDB();

    const deleted = await LeaveType.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Leave type not found." },
        { status: 404 }
      );
    }

    // Cleanly remove orphaned rules referencing this leave type
    await LeavePolicy.updateMany(
      {},
      { $pull: { rules: { leaveTypeId: deleted._id } } }
    );

    await logConfigChange(
      auth.session.email,
      "LEAVE_TYPE",
      "DELETE",
      `Deleted leave type ${deleted.code} (${deleted.name})`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete leave type.");
  }
}
