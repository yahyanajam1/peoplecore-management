import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { LeaveType } from "@/models/LeaveType";
import { LeavePolicy } from "@/models/LeavePolicy";
import { HolidayCalendar } from "@/models/HolidayCalendar";
import { WeeklyOffPolicy } from "@/models/WeeklyOffPolicy";
import { ApprovalWorkflow } from "@/models/ApprovalWorkflow";
import { SpecialLeaveConfig } from "@/models/SpecialLeaveConfig";
import { ConfigAuditLog } from "@/models/ConfigAuditLog";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const [
      leaveTypes,
      policies,
      calendars,
      weeklyOffs,
      workflows,
      specialConfig,
      recentLogs,
    ] = await Promise.all([
      LeaveType.find({}).lean(),
      LeavePolicy.find({}).lean(),
      HolidayCalendar.find({}).lean(),
      WeeklyOffPolicy.find({}).lean(),
      ApprovalWorkflow.find({}).lean(),
      SpecialLeaveConfig.findOne({ key: "GLOBAL" }).lean(),
      ConfigAuditLog.find({}).sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const totalHolidays = calendars.reduce(
      (sum, cal) => sum + (cal.holidays?.length || 0),
      0
    );

    const totalRules = policies.reduce(
      (sum, p) => sum + (p.rules?.length || 0),
      0
    );

    return NextResponse.json({
      stats: {
        leaveTypesTotal: leaveTypes.length,
        leaveTypesActive: leaveTypes.filter((t) => t.isActive).length,
        policiesTotal: policies.length,
        policiesActive: policies.filter((p) => p.isActive).length,
        totalRules,
        calendarsTotal: calendars.length,
        totalHolidays,
        weeklyOffsTotal: weeklyOffs.length,
        workflowsTotal: workflows.length,
        compOffEnabled: Boolean(specialConfig?.compOff?.enabled),
        wfhEnabled: Boolean(specialConfig?.wfh?.enabled),
      },
      recentLogs,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load configuration overview.");
  }
}
