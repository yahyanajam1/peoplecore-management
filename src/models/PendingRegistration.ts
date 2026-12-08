import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IPendingRegistration extends Document {
  name: string;
  email: string;
  passwordHash: string;
  codeHash: string;
  expiresAt: Date;
  lastSentAt: Date;
  failedAttempts: number;
}

const PendingRegistrationSchema = new Schema<IPendingRegistration>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    lastSentAt: { type: Date, required: true },
    failedAttempts: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

PendingRegistrationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingRegistration: Model<IPendingRegistration> =
  mongoose.models.PendingRegistration ||
  mongoose.model<IPendingRegistration>(
    "PendingRegistration",
    PendingRegistrationSchema
  );
