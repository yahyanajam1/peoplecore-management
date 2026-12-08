import mongoose, { Schema, type Document, type Model } from "mongoose";

export type LeaveUnit = "FULL_DAY" | "HALF_DAY" | "HOURS";

export interface ILeaveType extends Document {
  code: string;
  name: string;
  description: string;
  isPaid: boolean;
  unit: LeaveUnit;
  allowHalfDay: boolean;
  color: string;
  requiresAttachmentAfterDays: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LeaveTypeSchema = new Schema<ILeaveType>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    isPaid: { type: Boolean, default: true },
    unit: {
      type: String,
      enum: ["FULL_DAY", "HALF_DAY", "HOURS"],
      default: "FULL_DAY",
    },
    allowHalfDay: { type: Boolean, default: true },
    color: { type: String, default: "#4F46E5" },
    requiresAttachmentAfterDays: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "leave_types" }
);

export const LeaveType: Model<ILeaveType> =
  mongoose.models.LeaveType ||
  mongoose.model<ILeaveType>("LeaveType", LeaveTypeSchema);
