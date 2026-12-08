import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ApproverRole =
  | "REPORTING_MANAGER"
  | "SKIP_LEVEL_MANAGER"
  | "HR"
  | "CUSTOM_USER";

export type SlaExpiryAction =
  | "NONE"
  | "AUTO_APPROVE"
  | "AUTO_REJECT"
  | "AUTO_ESCALATE";

export interface IApprovalStepConfig {
  level: number;
  approverRole: ApproverRole;
  customApproverEmail: string;
}

export interface IConditionalRule {
  conditionType: "DAYS_GREATER_THAN" | "LEAVE_TYPE_IS";
  thresholdDays: number;
  leaveTypeCode: string;
  action: "ADD_HR_APPROVAL" | "ROUTE_STRAIGHT_TO_HR";
  description: string;
}

export interface IApprovalWorkflow extends Document {
  name: string;
  description: string;
  isDefault: boolean;
  isActive: boolean;
  steps: IApprovalStepConfig[];
  conditionalRules: IConditionalRule[];
  slaDays: number;
  onSlaExpiry: SlaExpiryAction;
  allowDelegation: boolean;
  requireCommentOnReject: boolean;
  allowBulkApprove: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ApprovalStepConfigSchema = new Schema<IApprovalStepConfig>(
  {
    level: { type: Number, required: true, min: 1 },
    approverRole: {
      type: String,
      enum: ["REPORTING_MANAGER", "SKIP_LEVEL_MANAGER", "HR", "CUSTOM_USER"],
      default: "REPORTING_MANAGER",
    },
    customApproverEmail: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const ConditionalRuleSchema = new Schema<IConditionalRule>(
  {
    conditionType: {
      type: String,
      enum: ["DAYS_GREATER_THAN", "LEAVE_TYPE_IS"],
      required: true,
    },
    thresholdDays: { type: Number, default: 5, min: 0 },
    leaveTypeCode: { type: String, default: "", uppercase: true, trim: true },
    action: {
      type: String,
      enum: ["ADD_HR_APPROVAL", "ROUTE_STRAIGHT_TO_HR"],
      default: "ADD_HR_APPROVAL",
    },
    description: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const ApprovalWorkflowSchema = new Schema<IApprovalWorkflow>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "", trim: true },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    steps: { type: [ApprovalStepConfigSchema], default: [] },
    conditionalRules: { type: [ConditionalRuleSchema], default: [] },
    slaDays: { type: Number, default: 3, min: 0 },
    onSlaExpiry: {
      type: String,
      enum: ["NONE", "AUTO_APPROVE", "AUTO_REJECT", "AUTO_ESCALATE"],
      default: "AUTO_ESCALATE",
    },
    allowDelegation: { type: Boolean, default: true },
    requireCommentOnReject: { type: Boolean, default: true },
    allowBulkApprove: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "approval_workflows" }
);

export const ApprovalWorkflow: Model<IApprovalWorkflow> =
  mongoose.models.ApprovalWorkflow ||
  mongoose.model<IApprovalWorkflow>("ApprovalWorkflow", ApprovalWorkflowSchema);
