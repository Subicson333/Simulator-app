import * as fs from "fs";
import * as path from "path";

export interface EmailRecord {
  id: string;
  recipientName: string;
  recipientEmail: string;
  purpose: "orientation_invite" | "onboarding_info" | "notification" | "reminder" | "other";
  sentAt: string; // ISO timestamp
  status: "sent" | "failed" | "pending";
  error?: string;
  candidateId?: string;
  candidateName?: string;
  orientation_date?: string;
  orientation_time?: string;
  subject: string;
}

class EmailHistoryService {
  private historyFile = path.join(__dirname, "../../data/email-history.json");

  constructor() {
    this.ensureDataDirectory();
    this.ensureHistoryFile();
  }

  private ensureDataDirectory() {
    const dir = path.dirname(this.historyFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private ensureHistoryFile() {
    if (!fs.existsSync(this.historyFile)) {
      fs.writeFileSync(this.historyFile, JSON.stringify([], null, 2));
    }
  }

  private generateId(): string {
    return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  logEmail(record: Omit<EmailRecord, "id">): EmailRecord {
    const emails = this.getAll();
    const newRecord: EmailRecord = {
      id: this.generateId(),
      ...record,
    };

    emails.push(newRecord);
    fs.writeFileSync(this.historyFile, JSON.stringify(emails, null, 2));

    console.log(`✉️ Email logged: ${record.recipientEmail} (${record.purpose})`);
    return newRecord;
  }

  getAll(): EmailRecord[] {
    try {
      const data = fs.readFileSync(this.historyFile, "utf-8");
      return JSON.parse(data) || [];
    } catch (error) {
      console.error("Error reading email history:", error);
      return [];
    }
  }

  getByRecipient(email: string): EmailRecord[] {
    return this.getAll().filter((record) => record.recipientEmail === email);
  }

  getByCandidateId(candidateId: string): EmailRecord[] {
    return this.getAll().filter((record) => record.candidateId === candidateId);
  }

  updateStatus(
    emailId: string,
    status: "sent" | "failed" | "pending",
    error?: string
  ): EmailRecord | null {
    const emails = this.getAll();
    const index = emails.findIndex((e) => e.id === emailId);

    if (index === -1) return null;

    emails[index].status = status;
    if (error) emails[index].error = error;

    fs.writeFileSync(this.historyFile, JSON.stringify(emails, null, 2));
    return emails[index];
  }

  getSentToday(): EmailRecord[] {
    const today = new Date().toISOString().split("T")[0];
    return this.getAll().filter((record) => record.sentAt.startsWith(today));
  }

  getStats() {
    const emails = this.getAll();
    return {
      total: emails.length,
      sent: emails.filter((e) => e.status === "sent").length,
      failed: emails.filter((e) => e.status === "failed").length,
      pending: emails.filter((e) => e.status === "pending").length,
    };
  }
}

export default new EmailHistoryService();
