import mongoose, { Schema, type Document, type Model } from "mongoose";

export type HolidayType = "MANDATORY" | "OPTIONAL";

export interface IHolidayItem {
  _id?: mongoose.Types.ObjectId;
  date: string;
  name: string;
  type: HolidayType;
  applicableLocations: string[];
  isRecurring: boolean;
}

export interface IHolidayCalendar extends Document {
  name: string;
  year: number;
  legalEntity: string;
  state: string;
  locations: string[];
  optionalHolidayQuota: number;
  holidays: IHolidayItem[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HolidayItemSchema = new Schema<IHolidayItem>(
  {
    date: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["MANDATORY", "OPTIONAL"],
      default: "MANDATORY",
    },
    applicableLocations: { type: [String], default: [] },
    isRecurring: { type: Boolean, default: false },
  },
  { _id: true }
);

const HolidayCalendarSchema = new Schema<IHolidayCalendar>(
  {
    name: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    legalEntity: { type: String, default: "Default Entity", trim: true },
    state: { type: String, default: "", trim: true },
    locations: { type: [String], default: [] },
    optionalHolidayQuota: { type: Number, default: 2, min: 0 },
    holidays: { type: [HolidayItemSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "holiday_calendars" }
);

export const HolidayCalendar: Model<IHolidayCalendar> =
  mongoose.models.HolidayCalendar ||
  mongoose.model<IHolidayCalendar>("HolidayCalendar", HolidayCalendarSchema);
