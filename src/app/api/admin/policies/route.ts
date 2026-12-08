import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { LeavePolicy } from "@/models/LeavePolicy";
import "@/models/LeaveType";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await LeavePolicy.find({})
      .populate("rules.leaveTypeId", "code name color unit isPaid")
      .sort({ createdAt: 1 })
      .lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to fetch leave policies.");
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
        { error: "Policy name is required." },
        { status: 400 }
      );
    }

    const created = await LeavePolicy.create({
      name,
      description: String(body.description || "").trim(),
      applicableFilters: body.applicableFilters || {
        locations: [],
        departments: [],
        grades: [],
        genders: ["ALL"],
        employmentTypes: ["FULL_TIME"],
      },
      rules: Array.isArray(body.rules) ? body.rules : [],
      assignments: Array.isArray(body.assignments) ? body.assignments : [],
      isActive: Boolean(body.isActive ?? true),
    });

    const populated = await LeavePolicy.findById(created._id)
      .populate("rules.leaveTypeId", "code name color unit isPaid")
      .lean();

    await logConfigChange(
      auth.session.email,
      "LEAVE_POLICY",
      "CREATE",
      `Created leave policy "${created.name}"`
    );

    return NextResponse.json({ item: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create leave policy.");
  }
}
