import mongoose, { Schema, type Document, type Model } from "mongoose";

export type WeeklyOffPattern = "FIXED" | "ALTERNATE_SATURDAYS" | "ROTATING";

export interface IWeeklyOffPolicy extends Document {
  name: string;
  description: string;
  locations: string[];
  patternType: WeeklyOffPattern;
  offDays: string[];
  alternateWeeks: number[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WeeklyOffPolicySchema = new Schema<IWeeklyOffPolicy>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    locations: { type: [String], default: [] },
    patternType: {
      type: String,
      enum: ["FIXED", "ALTERNATE_SATURDAYS", "ROTATING"],
      default: "FIXED",
    },
    offDays: { type: [String], default: ["SATURDAY", "SUNDAY"] },
    alternateWeeks: { type: [Number], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "weekly_off_policies" }
);

export const WeeklyOffPolicy: Model<IWeeklyOffPolicy> =
  mongoose.models.WeeklyOffPolicy ||
  mongoose.model<IWeeklyOffPolicy>("WeeklyOffPolicy", WeeklyOffPolicySchema);
