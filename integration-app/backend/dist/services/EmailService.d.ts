import { EmailRecord } from "./EmailHistoryService";
interface EmailOptions {
    to: string;
    recipientName: string;
    subject: string;
    html: string;
    purpose: "orientation_invite" | "onboarding_info" | "notification" | "reminder" | "other";
    candidateId?: string;
    candidateName?: string;
    orientation_date?: string;
    orientation_time?: string;
    attachments?: any[];
}
declare class EmailService {
    private static graphClient;
    private static credential;
    private initialized;
    constructor();
    /**
     * Initialize Microsoft Graph client for sending emails
     */
    private initializeGraphClient;
    sendEmail(options: EmailOptions): Promise<EmailRecord>;
    /**
     * Send orientation email to candidate
     */
    sendOrientationEmail(candidateEmail: string, candidateName: string, candidateId: string, orientationDate: string, orientationTime: string, companyName?: string, hrName?: string, hrEmail?: string, timezone?: string, calendarInviteIcs?: string, teamsLink?: string): Promise<EmailRecord>;
    /**
     * Send notification email to hiring manager
     */
    sendHiringManagerNotification(hiringManagerEmail: string, hiringManagerName: string, candidateName: string, candidateEmail: string, startDate: string, orientationDate: string): Promise<EmailRecord>;
    getEmailStats(): {
        total: number;
        sent: number;
        failed: number;
        pending: number;
    };
    getAllEmails(): EmailRecord[];
    getEmailsByCandidateId(candidateId: string): EmailRecord[];
}
declare const _default: EmailService;
export default _default;
//# sourceMappingURL=EmailService.d.ts.map