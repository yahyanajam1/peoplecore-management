import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import { AdminUser } from "@/models/AdminUser";
import { LeaveType } from "@/models/LeaveType";
import { LeavePolicy } from "@/models/LeavePolicy";
import { HolidayCalendar } from "@/models/HolidayCalendar";
import { WeeklyOffPolicy } from "@/models/WeeklyOffPolicy";
import { ApprovalWorkflow } from "@/models/ApprovalWorkflow";
import { SpecialLeaveConfig } from "@/models/SpecialLeaveConfig";
import { ConfigAuditLog } from "@/models/ConfigAuditLog";

/**
 * Records an admin configuration change in MongoDB for audit visibility.
 */
export async function logConfigChange(
  adminEmail: string,
  module: string,
  action: string,
  summary: string
): Promise<void> {
  await ConfigAuditLog.create({ adminEmail, module, action, summary });
}

/**
 * Ensures default Admin user exists (safe to run on login/startup).
 */
export async function ensureDefaultAdmin(): Promise<void> {
  await connectDB();
  const existingAdmin = await AdminUser.findOne({
    email: "admin@company.com",
  });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("Admin@123", 10);
    await AdminUser.create({
      name: "PeopleOps Lead",
      email: "admin@company.com",
      passwordHash,
      role: "SUPER_ADMIN",
    });
  }
}

/**
 * Seeds initial HRMS leave configurations if empty, or resets all configs when force=true.
 */
export async function seedLeaveConfigurations(
  force = false,
  actorEmail = "system@company.com"
): Promise<{ seeded: boolean }> {
  await ensureDefaultAdmin();

  if (force) {
    await Promise.all([
      LeaveType.deleteMany({}),
      LeavePolicy.deleteMany({}),
      HolidayCalendar.deleteMany({}),
      WeeklyOffPolicy.deleteMany({}),
      ApprovalWorkflow.deleteMany({}),
      SpecialLeaveConfig.deleteMany({}),
    ]);
  }

  const leaveTypeCount = await LeaveType.countDocuments();
  if (leaveTypeCount > 0 && !force) {
    return { seeded: false };
  }

  const leaveTypes = await LeaveType.insertMany([
    {
      code: "CL",
      name: "Casual Leave",
      description: "Short-term personal or unforeseen time off",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: true,
      color: "#4F46E5",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
    {
      code: "SL",
      name: "Sick Leave",
      description: "Medical leave for illness or recovery",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: true,
      color: "#DC2626",
      requiresAttachmentAfterDays: 2,
      isActive: true,
    },
    {
      code: "EL",
      name: "Earned / Privilege Leave",
      description: "Planned annual vacation accrued by tenure",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: true,
      color: "#059669",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
    {
      code: "ML",
      name: "Maternity Leave",
      description: "Statutory maternity benefit leave",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: false,
      color: "#DB2777",
      requiresAttachmentAfterDays: 1,
      isActive: true,
    },
    {
      code: "PL",
      name: "Paternity Leave",
      description: "Leave for new fathers around childbirth",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: false,
      color: "#0284C7",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
    {
      code: "CO",
      name: "Compensatory Off",
      description: "Earned by working on a holiday or weekly off",
      isPaid: true,
      unit: "HALF_DAY",
      allowHalfDay: true,
      color: "#D97706",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
    {
      code: "BL",
      name: "Bereavement Leave",
      description: "Compassionate leave for family bereavement",
      isPaid: true,
      unit: "FULL_DAY",
      allowHalfDay: false,
      color: "#475569",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
    {
      code: "LOP",
      name: "Loss of Pay",
      description: "Unpaid leave when paid balances are exhausted",
      isPaid: false,
      unit: "FULL_DAY",
      allowHalfDay: true,
      color: "#6B7280",
      requiresAttachmentAfterDays: 0,
      isActive: true,
    },
  ]);

  const byCode = Object.fromEntries(leaveTypes.map((lt) => [lt.code, lt._id]));

  await LeavePolicy.create([
    {
      name: "India Full-Time Standard Policy",
      description:
        "Default leave policy for full-time India employees across Bangalore & Delhi offices",
      applicableFilters: {
        locations: ["Bangalore", "Delhi"],
        departments: ["Engineering", "Product", "HR", "Operations"],
        grades: ["L1", "L2", "L3", "M1", "M2"],
        genders: ["ALL"],
        employmentTypes: ["FULL_TIME"],
      },
      rules: [
        {
          leaveTypeId: byCode.CL,
          accrualType: "UPFRONT",
          accrualAmount: 12,
          daysWorkedPerCredit: 0,
          cycle: "CALENDAR_YEAR",
          proRataForNewJoiners: true,
          carryForwardMax: 0,
          encashMax: 0,
          encashTiming: "NONE",
          lapseUnusedAtCycleEnd: true,
          maxBalanceCap: 12,
          negativeBalanceAllowed: false,
          negativeBalanceLimit: 0,
          probationAllowed: true,
          minServiceDays: 0,
          eligibleGenders: "ALL",
          sandwichRuleEnabled: false,
          minNoticeDays: 0,
          maxConsecutiveDays: 3,
          backdatingLimitDays: 7,
          blackoutPeriods: [],
          teamCapacityWarningThreshold: 3,
          allowEmployeeCancelApproved: true,
        },
        {
          leaveTypeId: byCode.SL,
          accrualType: "MONTHLY",
          accrualAmount: 1,
          daysWorkedPerCredit: 0,
          cycle: "CALENDAR_YEAR",
          proRataForNewJoiners: true,
          carryForwardMax: 6,
          encashMax: 0,
          encashTiming: "NONE",
          lapseUnusedAtCycleEnd: false,
          maxBalanceCap: 18,
          negativeBalanceAllowed: true,
          negativeBalanceLimit: 2,
          probationAllowed: true,
          minServiceDays: 0,
          eligibleGenders: "ALL",
          sandwichRuleEnabled: false,
          minNoticeDays: 0,
          maxConsecutiveDays: 10,
          backdatingLimitDays: 7,
          blackoutPeriods: [],
          teamCapacityWarningThreshold: 0,
          allowEmployeeCancelApproved: true,
        },
        {
          leaveTypeId: byCode.EL,
          accrualType: "MONTHLY",
          accrualAmount: 1.5,
          daysWorkedPerCredit: 0,
          cycle: "CALENDAR_YEAR",
          proRataForNewJoiners: true,
          carryForwardMax: 30,
          encashMax: 15,
          encashTiming: "BOTH",
          lapseUnusedAtCycleEnd: false,
          maxBalanceCap: 45,
          negativeBalanceAllowed: false,
          negativeBalanceLimit: 0,
          probationAllowed: false,
          minServiceDays: 90,
          eligibleGenders: "ALL",
          sandwichRuleEnabled: true,
          minNoticeDays: 3,
          maxConsecutiveDays: 15,
          backdatingLimitDays: 3,
          blackoutPeriods: [
            {
              name: "Year-End Financial Closing",
              startDate: "2026-12-26",
              endDate: "2026-12-31",
            },
          ],
          teamCapacityWarningThreshold: 3,
          allowEmployeeCancelApproved: true,
        },
        {
          leaveTypeId: byCode.ML,
          accrualType: "UPFRONT",
          accrualAmount: 182,
          daysWorkedPerCredit: 0,
          cycle: "JOINING_ANNIVERSARY",
          proRataForNewJoiners: false,
          carryForwardMax: 0,
          encashMax: 0,
          encashTiming: "NONE",
          lapseUnusedAtCycleEnd: true,
          maxBalanceCap: 182,
          negativeBalanceAllowed: false,
          negativeBalanceLimit: 0,
          probationAllowed: true,
          minServiceDays: 80,
          eligibleGenders: "FEMALE",
          sandwichRuleEnabled: true,
          minNoticeDays: 14,
          maxConsecutiveDays: 182,
          backdatingLimitDays: 0,
          blackoutPeriods: [],
          teamCapacityWarningThreshold: 0,
          allowEmployeeCancelApproved: false,
        },
        {
          leaveTypeId: byCode.PL,
          accrualType: "UPFRONT",
          accrualAmount: 15,
          daysWorkedPerCredit: 0,
          cycle: "CALENDAR_YEAR",
          proRataForNewJoiners: false,
          carryForwardMax: 0,
          encashMax: 0,
          encashTiming: "NONE",
          lapseUnusedAtCycleEnd: true,
          maxBalanceCap: 15,
          negativeBalanceAllowed: false,
          negativeBalanceLimit: 0,
          probationAllowed: true,
          minServiceDays: 0,
          eligibleGenders: "MALE",
          sandwichRuleEnabled: false,
          minNoticeDays: 3,
          maxConsecutiveDays: 15,
          backdatingLimitDays: 7,
          blackoutPeriods: [],
          teamCapacityWarningThreshold: 0,
          allowEmployeeCancelApproved: true,
        },
      ],
      assignments: [
        {
          employeeId: "EMP-1001",
          employeeName: "Aarav Sharma",
          department: "Engineering",
          location: "Bangalore",
          effectiveFrom: "2026-01-01",
        },
        {
          employeeId: "EMP-1002",
          employeeName: "Priya Nair",
          department: "Product",
          location: "Delhi",
          effectiveFrom: "2026-01-01",
        },
      ],
      isActive: true,
    },
  ]);

  await HolidayCalendar.create([
    {
      name: "Bangalore Office 2026",
      year: 2026,
      legalEntity: "Acme Tech India Pvt Ltd",
      state: "Karnataka",
      locations: ["Bangalore"],
      optionalHolidayQuota: 2,
      isActive: true,
      holidays: [
        {
          date: "2026-01-26",
          name: "Republic Day",
          type: "MANDATORY",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
        {
          date: "2026-05-01",
          name: "May Day / Labour Day",
          type: "MANDATORY",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
        {
          date: "2026-08-15",
          name: "Independence Day",
          type: "MANDATORY",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
        {
          date: "2026-10-02",
          name: "Gandhi Jayanti",
          type: "MANDATORY",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
        {
          date: "2026-11-01",
          name: "Kannada Rajyotsava",
          type: "MANDATORY",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
        {
          date: "2026-03-04",
          name: "Holi (Optional)",
          type: "OPTIONAL",
          applicableLocations: ["Bangalore"],
          isRecurring: false,
        },
        {
          date: "2026-09-14",
          name: "Ganesh Chaturthi (Optional)",
          type: "OPTIONAL",
          applicableLocations: ["Bangalore"],
          isRecurring: false,
        },
        {
          date: "2026-12-25",
          name: "Christmas Day (Optional)",
          type: "OPTIONAL",
          applicableLocations: ["Bangalore"],
          isRecurring: true,
        },
      ],
    },
    {
      name: "Delhi NCR Office 2026",
      year: 2026,
      legalEntity: "Acme Tech India Pvt Ltd",
      state: "Delhi",
      locations: ["Delhi"],
      optionalHolidayQuota: 2,
      isActive: true,
      holidays: [
        {
          date: "2026-01-26",
          name: "Republic Day",
          type: "MANDATORY",
          applicableLocations: ["Delhi"],
          isRecurring: true,
        },
        {
          date: "2026-03-04",
          name: "Holi",
          type: "MANDATORY",
          applicableLocations: ["Delhi"],
          isRecurring: false,
        },
        {
          date: "2026-08-15",
          name: "Independence Day",
          type: "MANDATORY",
          applicableLocations: ["Delhi"],
          isRecurring: true,
        },
        {
          date: "2026-10-02",
          name: "Gandhi Jayanti",
          type: "MANDATORY",
          applicableLocations: ["Delhi"],
          isRecurring: true,
        },
        {
          date: "2026-11-08",
          name: "Diwali",
          type: "MANDATORY",
          applicableLocations: ["Delhi"],
          isRecurring: false,
        },
        {
          date: "2026-12-25",
          name: "Christmas Day (Optional)",
          type: "OPTIONAL",
          applicableLocations: ["Delhi"],
          isRecurring: true,
        },
      ],
    },
  ]);

  await WeeklyOffPolicy.create([
    {
      name: "Standard 5-Day Week (Sat & Sun)",
      description: "Every Saturday and Sunday marked as weekly off",
      locations: ["Bangalore", "Delhi"],
      patternType: "FIXED",
      offDays: ["SATURDAY", "SUNDAY"],
      alternateWeeks: [],
      isActive: true,
    },
    {
      name: "Alternate Saturdays (2nd & 4th Sat)",
      description: "Sundays plus 2nd and 4th Saturday of each month",
      locations: ["Mumbai", "Pune"],
      patternType: "ALTERNATE_SATURDAYS",
      offDays: ["SUNDAY", "SATURDAY"],
      alternateWeeks: [2, 4],
      isActive: true,
    },
  ]);

  await ApprovalWorkflow.create([
    {
      name: "Standard Leave Approval Workflow",
      description:
        "L1 Reporting Manager approves standard requests; >5 days escalates to HR; Maternity routes directly to HR",
      isDefault: true,
      isActive: true,
      steps: [
        {
          level: 1,
          approverRole: "REPORTING_MANAGER",
          customApproverEmail: "",
        },
        {
          level: 2,
          approverRole: "SKIP_LEVEL_MANAGER",
          customApproverEmail: "",
        },
      ],
      conditionalRules: [
        {
          conditionType: "DAYS_GREATER_THAN",
          thresholdDays: 5,
          leaveTypeCode: "",
          action: "ADD_HR_APPROVAL",
          description: "Requests longer than 5 days require HR sign-off",
        },
        {
          conditionType: "LEAVE_TYPE_IS",
          thresholdDays: 0,
          leaveTypeCode: "ML",
          action: "ROUTE_STRAIGHT_TO_HR",
          description: "Maternity leave goes straight to HR",
        },
      ],
      slaDays: 3,
      onSlaExpiry: "AUTO_ESCALATE",
      allowDelegation: true,
      requireCommentOnReject: true,
      allowBulkApprove: true,
    },
  ]);

  await SpecialLeaveConfig.create({
    key: "GLOBAL",
    compOff: {
      enabled: true,
      autoDetectFromAttendance: true,
      allowManualRequest: true,
      minHoursHalfDay: 4,
      minHoursFullDay: 8,
      monthlyCapDays: 2,
      expiryDays: 90,
      consumptionOrder: "FIFO",
      encashable: false,
    },
    wfh: {
      enabled: true,
      monthlyQuota: 4,
      annualQuota: 48,
      noticeDays: 1,
      requiresLocation: true,
      waiveGeoFencing: true,
      eligibleRoles: ["ENGINEERING", "PRODUCT", "DESIGN", "OPERATIONS"],
    },
    onDuty: {
      enabled: true,
      requiresApproval: true,
      allowedCategories: ["Client Visit", "Field Work", "Conference / Offsite"],
    },
  });

  await logConfigChange(
    actorEmail,
    "SYSTEM",
    force ? "RESET_SEED" : "INITIAL_SEED",
    "Seeded default leave types, policies, holiday calendars, weekly-offs, workflows, and Comp-Off/WFH configs."
  );

  return { seeded: true };
}
