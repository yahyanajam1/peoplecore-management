import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { ApprovalWorkflow } from "@/models/ApprovalWorkflow";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();
    await connectDB();

    if (body.isDefault) {
      await ApprovalWorkflow.updateMany({ _id: { $ne: id } }, { isDefault: false });
    }

    const updated = await ApprovalWorkflow.findByIdAndUpdate(
      id,
      {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.description !== undefined && {
          description: String(body.description).trim(),
        }),
        ...(body.isDefault !== undefined && {
          isDefault: Boolean(body.isDefault),
        }),
        ...(body.isActive !== undefined && {
          isActive: Boolean(body.isActive),
        }),
        ...(body.steps !== undefined && { steps: body.steps }),
        ...(body.conditionalRules !== undefined && {
          conditionalRules: body.conditionalRules,
        }),
        ...(body.slaDays !== undefined && {
          slaDays: Math.max(0, Number(body.slaDays)),
        }),
        ...(body.onSlaExpiry !== undefined && {
          onSlaExpiry: body.onSlaExpiry,
        }),
        ...(body.allowDelegation !== undefined && {
          allowDelegation: Boolean(body.allowDelegation),
        }),
        ...(body.requireCommentOnReject !== undefined && {
          requireCommentOnReject: Boolean(body.requireCommentOnReject),
        }),
        ...(body.allowBulkApprove !== undefined && {
          allowBulkApprove: Boolean(body.allowBulkApprove),
        }),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Approval workflow not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "APPROVAL_WORKFLOW",
      "UPDATE",
      `Updated workflow "${updated.name}" (${updated.steps?.length || 0} levels)`
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update approval workflow.");
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    await connectDB();

    const deleted = await ApprovalWorkflow.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Approval workflow not found." },
        { status: 404 }
      );
    }

    await logConfigChange(
      auth.session.email,
      "APPROVAL_WORKFLOW",
      "DELETE",
      `Deleted workflow "${deleted.name}"`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete approval workflow.");
  }
}
