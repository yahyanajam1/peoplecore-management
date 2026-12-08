import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IConfigAuditLog extends Document {
  adminEmail: string;
  module: string;
  action: string;
  summary: string;
  createdAt: Date;
}

const ConfigAuditLogSchema = new Schema<IConfigAuditLog>(
  {
    adminEmail: { type: String, required: true },
    module: { type: String, required: true },
    action: { type: String, required: true },
    summary: { type: String, required: true },
  },
  { timestamps: true, collection: "config_audit_logs" }
);

export const ConfigAuditLog: Model<IConfigAuditLog> =
  mongoose.models.ConfigAuditLog ||
  mongoose.model<IConfigAuditLog>("ConfigAuditLog", ConfigAuditLogSchema);
