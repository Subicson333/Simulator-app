import mongoose, { Document } from 'mongoose';
interface ISettings extends Document {
    jiraBaseUrl: string;
    jiraUserEmail: string;
    jiraApiToken: string;
    jiraProjectKey: string;
    jiraIssueTypeOnboarding: string;
    teamsWebhookUrl?: string;
    notifyMode: 'teams' | 'log';
}
export declare const Settings: mongoose.Model<ISettings, {}, {}, {}, mongoose.Document<unknown, {}, ISettings> & ISettings & {
    _id: mongoose.Types.ObjectId;
}, any>;
export { ISettings };
//# sourceMappingURL=Settings.d.ts.map