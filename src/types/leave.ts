export type LeaveUnit = "FULL_DAY" | "HALF_DAY" | "HOURS";

export interface LeaveTypeItem {
  _id: string;
  code: string;
  name: string;
  description: string;
  isPaid: boolean;
  unit: LeaveUnit;
  allowHalfDay: boolean;
  color: string;
  requiresAttachmentAfterDays: number;
  isActive: boolean;
}

export type AccrualType =
  | "UPFRONT"
  | "MONTHLY"
  | "QUARTERLY"
  | "BY_DAYS_WORKED"
  | "NONE";

export type PolicyCycle =
  | "CALENDAR_YEAR"
  | "FINANCIAL_YEAR"
  | "JOINING_ANNIVERSARY";

export type EncashTiming = "NONE" | "YEAR_END" | "ON_EXIT" | "BOTH";
export type EligibleGender = "ALL" | "MALE" | "FEMALE" | "OTHER";

export interface BlackoutPeriod {
  name: string;
  startDate: string;
  endDate: string;
}

export interface PolicyRuleItem {
  leaveTypeId:
    | string
    | {
        _id: string;
        code: string;
        name: string;
        color: string;
        unit: LeaveUnit;
        isPaid: boolean;
      };
  accrualType: AccrualType;
  accrualAmount: number;
  daysWorkedPerCredit: number;
  cycle: PolicyCycle;
  proRataForNewJoiners: boolean;
  carryForwardMax: number;
  encashMax: number;
  encashTiming: EncashTiming;
  lapseUnusedAtCycleEnd: boolean;
  maxBalanceCap: number;
  negativeBalanceAllowed: boolean;
  negativeBalanceLimit: number;
  probationAllowed: boolean;
  minServiceDays: number;
  eligibleGenders: EligibleGender;
  sandwichRuleEnabled: boolean;
  minNoticeDays: number;
  maxConsecutiveDays: number;
  backdatingLimitDays: number;
  blackoutPeriods: BlackoutPeriod[];
  teamCapacityWarningThreshold: number;
  allowEmployeeCancelApproved: boolean;
}

export interface EmployeeAssignmentItem {
  employeeId: string;
  employeeName: string;
  department: string;
  location: string;
  effectiveFrom: string;
}

export interface LeavePolicyItem {
  _id: string;
  name: string;
  description: string;
  applicableFilters: {
    locations: string[];
    departments: string[];
    grades: string[];
    genders: string[];
    employmentTypes: string[];
  };
  rules: PolicyRuleItem[];
  assignments: EmployeeAssignmentItem[];
  isActive: boolean;
}

export interface HolidayEntry {
  _id?: string;
  date: string;
  name: string;
  type: "MANDATORY" | "OPTIONAL";
  applicableLocations: string[];
  isRecurring: boolean;
}

export interface HolidayCalendarItem {
  _id: string;
  name: string;
  year: number;
  legalEntity: string;
  state: string;
  locations: string[];
  optionalHolidayQuota: number;
  holidays: HolidayEntry[];
  isActive: boolean;
}

export type WeeklyOffPattern = "FIXED" | "ALTERNATE_SATURDAYS" | "ROTATING";

export interface WeeklyOffItem {
  _id: string;
  name: string;
  description: string;
  locations: string[];
  patternType: WeeklyOffPattern;
  offDays: string[];
  alternateWeeks: number[];
  isActive: boolean;
}

export interface ApprovalWorkflowItem {
  _id: string;
  name: string;
  description: string;
  isDefault: boolean;
  isActive: boolean;
  steps: {
    level: number;
    approverRole:
      | "REPORTING_MANAGER"
      | "SKIP_LEVEL_MANAGER"
      | "HR"
      | "CUSTOM_USER";
    customApproverEmail: string;
  }[];
  conditionalRules: {
    conditionType: "DAYS_GREATER_THAN" | "LEAVE_TYPE_IS";
    thresholdDays: number;
    leaveTypeCode: string;
    action: "ADD_HR_APPROVAL" | "ROUTE_STRAIGHT_TO_HR";
    description: string;
  }[];
  slaDays: number;
  onSlaExpiry: "NONE" | "AUTO_APPROVE" | "AUTO_REJECT" | "AUTO_ESCALATE";
  allowDelegation: boolean;
  requireCommentOnReject: boolean;
  allowBulkApprove: boolean;
}

export interface SpecialLeaveConfigItem {
  compOff: {
    enabled: boolean;
    autoDetectFromAttendance: boolean;
    allowManualRequest: boolean;
    minHoursHalfDay: number;
    minHoursFullDay: number;
    monthlyCapDays: number;
    expiryDays: number;
    consumptionOrder: "FIFO";
    encashable: boolean;
  };
  wfh: {
    enabled: boolean;
    monthlyQuota: number;
    annualQuota: number;
    noticeDays: number;
    requiresLocation: boolean;
    waiveGeoFencing: boolean;
    eligibleRoles: string[];
  };
  onDuty: {
    enabled: boolean;
    requiresApproval: boolean;
    allowedCategories: string[];
  };
}
