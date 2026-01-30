import mongoose, { Schema, Document } from 'mongoose';

interface IRunLog extends Document {
  runId: string;
  status: 'success' | 'failed';
  onboardingIssueKey?: string;
  error?: string;
  payloadHash: string;
  payload: Record<string, any>;
  jiraResponse?: Record<string, any>;
  timestamp: Date;
}

const runLogSchema = new Schema(
  {
    runId: { type: String, required: true, unique: true },
    status: { type: String, enum: ['success', 'failed'], required: true },
    onboardingIssueKey: String,
    error: String,
    payloadHash: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    jiraResponse: Schema.Types.Mixed,
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const RunLog = mongoose.model<IRunLog>('RunLog', runLogSchema);
export { IRunLog };
