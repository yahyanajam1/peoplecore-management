import mongoose, { Schema, type Document, type Model } from "mongoose";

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

export interface IBlackoutPeriod {
  name: string;
  startDate: string;
  endDate: string;
}

export interface IPolicyRule {
  leaveTypeId: mongoose.Types.ObjectId;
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
  blackoutPeriods: IBlackoutPeriod[];
  teamCapacityWarningThreshold: number;
  allowEmployeeCancelApproved: boolean;
}

export interface IEmployeeAssignment {
  employeeId: string;
  employeeName: string;
  department: string;
  location: string;
  effectiveFrom: string;
}

export interface ILeavePolicy extends Document {
  name: string;
  description: string;
  applicableFilters: {
    locations: string[];
    departments: string[];
    grades: string[];
    genders: string[];
    employmentTypes: string[];
  };
  rules: IPolicyRule[];
  assignments: IEmployeeAssignment[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BlackoutPeriodSchema = new Schema<IBlackoutPeriod>(
  {
    name: { type: String, required: true, trim: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
  },
  { _id: false }
);

const PolicyRuleSchema = new Schema<IPolicyRule>(
  {
    leaveTypeId: {
      type: Schema.Types.ObjectId,
      ref: "LeaveType",
      required: true,
    },
    accrualType: {
      type: String,
      enum: ["UPFRONT", "MONTHLY", "QUARTERLY", "BY_DAYS_WORKED", "NONE"],
      default: "MONTHLY",
    },
    accrualAmount: { type: Number, default: 1, min: 0 },
    daysWorkedPerCredit: { type: Number, default: 20, min: 0 },
    cycle: {
      type: String,
      enum: ["CALENDAR_YEAR", "FINANCIAL_YEAR", "JOINING_ANNIVERSARY"],
      default: "CALENDAR_YEAR",
    },
    proRataForNewJoiners: { type: Boolean, default: true },
    carryForwardMax: { type: Number, default: 0, min: 0 },
    encashMax: { type: Number, default: 0, min: 0 },
    encashTiming: {
      type: String,
      enum: ["NONE", "YEAR_END", "ON_EXIT", "BOTH"],
      default: "NONE",
    },
    lapseUnusedAtCycleEnd: { type: Boolean, default: true },
    maxBalanceCap: { type: Number, default: 0, min: 0 },
    negativeBalanceAllowed: { type: Boolean, default: false },
    negativeBalanceLimit: { type: Number, default: 0, min: 0 },
    probationAllowed: { type: Boolean, default: false },
    minServiceDays: { type: Number, default: 0, min: 0 },
    eligibleGenders: {
      type: String,
      enum: ["ALL", "MALE", "FEMALE", "OTHER"],
      default: "ALL",
    },
    sandwichRuleEnabled: { type: Boolean, default: false },
    minNoticeDays: { type: Number, default: 0, min: 0 },
    maxConsecutiveDays: { type: Number, default: 0, min: 0 },
    backdatingLimitDays: { type: Number, default: 7, min: 0 },
    blackoutPeriods: { type: [BlackoutPeriodSchema], default: [] },
    teamCapacityWarningThreshold: { type: Number, default: 0, min: 0 },
    allowEmployeeCancelApproved: { type: Boolean, default: true },
  },
  { _id: false }
);

const EmployeeAssignmentSchema = new Schema<IEmployeeAssignment>(
  {
    employeeId: { type: String, required: true, trim: true },
    employeeName: { type: String, required: true, trim: true },
    department: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    effectiveFrom: { type: String, required: true },
  },
  { _id: false }
);

const LeavePolicySchema = new Schema<ILeavePolicy>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "", trim: true },
    applicableFilters: {
      locations: { type: [String], default: [] },
      departments: { type: [String], default: [] },
      grades: { type: [String], default: [] },
      genders: { type: [String], default: ["ALL"] },
      employmentTypes: { type: [String], default: ["FULL_TIME"] },
    },
    rules: { type: [PolicyRuleSchema], default: [] },
    assignments: { type: [EmployeeAssignmentSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "leave_policies" }
);

export const LeavePolicy: Model<ILeavePolicy> =
  mongoose.models.LeavePolicy ||
  mongoose.model<ILeavePolicy>("LeavePolicy", LeavePolicySchema);
