import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { ApprovalWorkflow } from "@/models/ApprovalWorkflow";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await ApprovalWorkflow.find({})
      .sort({ isDefault: -1, createdAt: 1 })
      .lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to fetch approval workflows.");
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Workflow name is required." },
        { status: 400 }
      );
    }

    if (body.isDefault) {
      await ApprovalWorkflow.updateMany({}, { isDefault: false });
    }

    const created = await ApprovalWorkflow.create({
      name,
      description: String(body.description || "").trim(),
      isDefault: Boolean(body.isDefault),
      isActive: Boolean(body.isActive ?? true),
      steps: Array.isArray(body.steps) ? body.steps : [],
      conditionalRules: Array.isArray(body.conditionalRules)
        ? body.conditionalRules
        : [],
      slaDays: Math.max(0, Number(body.slaDays ?? 3)),
      onSlaExpiry: body.onSlaExpiry || "AUTO_ESCALATE",
      allowDelegation: Boolean(body.allowDelegation ?? true),
      requireCommentOnReject: Boolean(body.requireCommentOnReject ?? true),
      allowBulkApprove: Boolean(body.allowBulkApprove ?? true),
    });

    await logConfigChange(
      auth.session.email,
      "APPROVAL_WORKFLOW",
      "CREATE",
      `Created approval workflow "${created.name}"`
    );

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create approval workflow.");
  }
}
