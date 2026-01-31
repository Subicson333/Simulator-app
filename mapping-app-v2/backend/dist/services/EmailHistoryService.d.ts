export interface EmailRecord {
    id: string;
    recipientName: string;
    recipientEmail: string;
    purpose: "orientation_invite" | "onboarding_info" | "notification" | "reminder" | "other";
    sentAt: string;
    status: "sent" | "failed" | "pending";
    error?: string;
    candidateId?: string;
    candidateName?: string;
    orientation_date?: string;
    orientation_time?: string;
    subject: string;
}
declare class EmailHistoryService {
    private historyFile;
    constructor();
    private ensureDataDirectory;
    private ensureHistoryFile;
    private generateId;
    logEmail(record: Omit<EmailRecord, "id">): EmailRecord;
    getAll(): EmailRecord[];
    getByRecipient(email: string): EmailRecord[];
    getByCandidateId(candidateId: string): EmailRecord[];
    updateStatus(emailId: string, status: "sent" | "failed" | "pending", error?: string): EmailRecord | null;
    getSentToday(): EmailRecord[];
    getStats(): {
        total: number;
        sent: number;
        failed: number;
        pending: number;
    };
}
declare const _default: EmailHistoryService;
export default _default;
//# sourceMappingURL=EmailHistoryService.d.ts.map