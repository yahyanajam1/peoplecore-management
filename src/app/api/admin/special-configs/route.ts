import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { logConfigChange } from "@/lib/seed";
import { SpecialLeaveConfig } from "@/models/SpecialLeaveConfig";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    let config = await SpecialLeaveConfig.findOne({ key: "GLOBAL" }).lean();
    if (!config) {
      config = (await SpecialLeaveConfig.create({ key: "GLOBAL" })).toObject();
    }
    return NextResponse.json({ item: config });
  } catch (err) {
    return handleApiError(err, "Failed to fetch Comp-Off & WFH settings.");
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const body = await req.json();

    const updated = await SpecialLeaveConfig.findOneAndUpdate(
      { key: "GLOBAL" },
      {
        ...(body.compOff && { compOff: body.compOff }),
        ...(body.wfh && { wfh: body.wfh }),
        ...(body.onDuty && { onDuty: body.onDuty }),
      },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    await logConfigChange(
      auth.session.email,
      "COMP_OFF_WFH",
      "UPDATE",
      "Updated Comp-Off, WFH, and On-Duty configuration rules"
    );

    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err, "Failed to save Comp-Off & WFH settings.");
  }
}
