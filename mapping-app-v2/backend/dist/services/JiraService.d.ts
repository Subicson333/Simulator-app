export declare class JiraService {
    static createIssue(issuePayload: Record<string, any>): Promise<{
        key: string;
        id: string;
    }>;
    static getIssue(issueKey: string): Promise<Record<string, any>>;
}
//# sourceMappingURL=JiraService.d.ts.map