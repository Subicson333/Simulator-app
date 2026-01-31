export interface SlaEscalationData {
    issueKey: string;
    issueSummary: string;
    startDate: string;
    daysUntilStart: number;
    candidateName: string;
    candidateEmail: string;
    jobTitle: string;
    hiringManagerEmail: string;
}
export declare class SlaEscalationService {
    /**
     * Check if SLA escalation should be triggered
     * Condition: Start Date - Today <= 5 days
     * @param startDate - Start date in ISO format or YYYY-MM-DD
     * @returns true if escalation should be triggered
     */
    static shouldEscalate(startDate: string): boolean;
    /**
     * Calculate days until start date
     */
    static calculateDaysUntilStart(startDate: string): number;
    /**
     * Escalate JIRA issue by setting Priority to Highest
     */
    static escalateJiraIssue(issueKey: string): Promise<boolean>;
    /**
     * Send Teams notification for SLA escalation
     */
    static notifyTeams(data: SlaEscalationData): Promise<boolean>;
    catch(error: any): boolean;
}
export default SlaEscalationService;
//# sourceMappingURL=SlaEscalationService.d.ts.map