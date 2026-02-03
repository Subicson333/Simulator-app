import mongoose, { Schema, Document } from 'mongoose';

interface ISettings extends Document {
  jiraBaseUrl: string;
  jiraUserEmail: string;
  jiraApiToken: string;
  jiraProjectKey: string;
  jiraIssueTypeOnboarding: string;
  teamsWebhookUrl?: string;
  notifyMode: 'teams' | 'log';
}

const settingsSchema = new Schema(
  {
    jiraBaseUrl: { type: String, required: true },
    jiraUserEmail: { type: String, required: true },
    jiraApiToken: { type: String, required: true },
    jiraProjectKey: { type: String, required: true },
    jiraIssueTypeOnboarding: { type: String, default: 'New Hire Onboarding Request' },
    teamsWebhookUrl: String,
    notifyMode: { type: String, enum: ['teams', 'log'], default: 'log' },
  },
  { timestamps: true }
);

export const Settings = mongoose.model<ISettings>('Settings', settingsSchema);
export { ISettings };
