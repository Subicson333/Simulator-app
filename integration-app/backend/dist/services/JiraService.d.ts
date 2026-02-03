export interface JiraUser {
    accountId: string;
    accountType: string;
    emailAddress?: string;
    displayName: string;
    active: boolean;
}
export declare class JiraService {
    /**
     * Get Jira configuration from environment variables
     */
    private static getConfig;
    /**
     * Search for a Jira user by email address
     * Returns the accountId needed for User Picker fields
     * @param email - The email address to search for
     * @returns JiraUser object with accountId, or null if not found
     */
    static searchUserByEmail(email: string): Promise<JiraUser | null>;
    /**
     * Get accountId for a user by email (convenience method)
     * @param email - The email address to search for
     * @returns accountId string or null if not found
     */
    static getAccountIdByEmail(email: string): Promise<string | null>;
    static createIssue(issuePayload: Record<string, any>): Promise<{
        key: string;
        id: string;
    }>;
    static getIssue(issueKey: string): Promise<Record<string, any>>;
}
//# sourceMappingURL=JiraService.d.ts.map