import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { LeavePolicy } from "@/models/LeavePolicy";
import "@/models/LeaveType";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    await connectDB();

    const updateDoc: Record<string, unknown> = {};
    if (body.name !== undefined) updateDoc.name = String(body.name).trim();
    if (body.description !== undefined)
      updateDoc.description = String(body.description).trim();
    if (body.applicableFilters !== undefined)
      updateDoc.applicableFilters = body.applicableFilters;
    if (body.rules !== undefined) updateDoc.rules = body.rules;
    if (body.assignments !== undefined)
      updateDoc.assignments = body.assignments;
    if (body.isActive !== undefined)
      updateDoc.isActive = Boolean(body.isActive);

    const updated = await LeavePolicy.findByIdAndUpdate(id, updateDoc, {
      new: true,
      runValidators: true,
    })
      .populate("rules.leaveTypeId", "code name color unit isPaid")
      .lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Leave policy not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "LEAVE_POLICY",
      "UPDATE",
      `Updated policy "${updated.name}" (${updated.rules?.length || 0} rules)`
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update leave policy.");
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await connectDB();

    const deleted = await LeavePolicy.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Leave policy not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "LEAVE_POLICY",
      "DELETE",
      `Deleted policy "${deleted.name}"`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete leave policy.");
  }
}
