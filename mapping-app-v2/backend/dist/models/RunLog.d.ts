import mongoose, { Document } from 'mongoose';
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
export declare const RunLog: mongoose.Model<IRunLog, {}, {}, {}, mongoose.Document<unknown, {}, IRunLog> & IRunLog & {
    _id: mongoose.Types.ObjectId;
}, any>;
export { IRunLog };
//# sourceMappingURL=RunLog.d.ts.map