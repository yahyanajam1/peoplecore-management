import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISpecialLeaveConfig extends Document {
  key: string;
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
  updatedAt: Date;
}

const SpecialLeaveConfigSchema = new Schema<ISpecialLeaveConfig>(
  {
    key: { type: String, default: "GLOBAL", unique: true },
    compOff: {
      enabled: { type: Boolean, default: true },
      autoDetectFromAttendance: { type: Boolean, default: true },
      allowManualRequest: { type: Boolean, default: true },
      minHoursHalfDay: { type: Number, default: 4, min: 1 },
      minHoursFullDay: { type: Number, default: 8, min: 1 },
      monthlyCapDays: { type: Number, default: 2, min: 0 },
      expiryDays: { type: Number, default: 90, min: 1 },
      consumptionOrder: { type: String, enum: ["FIFO"], default: "FIFO" },
      encashable: { type: Boolean, default: false },
    },
    wfh: {
      enabled: { type: Boolean, default: true },
      monthlyQuota: { type: Number, default: 4, min: 0 },
      annualQuota: { type: Number, default: 48, min: 0 },
      noticeDays: { type: Number, default: 1, min: 0 },
      requiresLocation: { type: Boolean, default: true },
      waiveGeoFencing: { type: Boolean, default: true },
      eligibleRoles: {
        type: [String],
        default: ["ENGINEERING", "PRODUCT", "DESIGN", "OPERATIONS"],
      },
    },
    onDuty: {
      enabled: { type: Boolean, default: true },
      requiresApproval: { type: Boolean, default: true },
      allowedCategories: {
        type: [String],
        default: ["Client Visit", "Field Work", "Conference / Offsite"],
      },
    },
  },
  { timestamps: true, collection: "special_leave_configs" }
);

export const SpecialLeaveConfig: Model<ISpecialLeaveConfig> =
  mongoose.models.SpecialLeaveConfig ||
  mongoose.model<ISpecialLeaveConfig>(
    "SpecialLeaveConfig",
    SpecialLeaveConfigSchema
  );
