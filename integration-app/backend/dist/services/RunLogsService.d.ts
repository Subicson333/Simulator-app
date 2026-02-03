export interface IRunLog {
    id: string;
    runId: string;
    status: 'success' | 'failed';
    onboardingIssueKey?: string;
    error?: string;
    payloadHash: string;
    payload: Record<string, any>;
    jiraResponse?: Record<string, any>;
    timestamp: string;
}
export declare class RunLogsService {
    static generateRunId(): string;
    static generatePayloadHash(payload: Record<string, any>): string;
    static createRunLog(payload: Record<string, any>, status: 'success' | 'failed', onboardingIssueKey?: string, error?: string, jiraResponse?: Record<string, any>): Promise<IRunLog>;
    static getRunLogs(limit?: number): Promise<IRunLog[]>;
    static getRunLogById(runId: string): Promise<IRunLog | null>;
    static getRunLogByIssueKey(issueKey: string): Promise<IRunLog | null>;
    static updateRunLog(runId: string, updates: Partial<IRunLog>): Promise<IRunLog | null>;
}
//# sourceMappingURL=RunLogsService.d.ts.map