"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JiraService = void 0;
const axios_1 = __importDefault(require("axios"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
class JiraService {
    /**
     * Get Jira configuration from environment variables
     */
    static getConfig() {
        const jiraBaseUrl = process.env.JIRA_BASE_URL;
        const jiraUserEmail = process.env.JIRA_USER_EMAIL;
        const jiraApiToken = process.env.JIRA_API_TOKEN;
        if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
            throw new Error('JIRA settings not configured in environment variables');
        }
        const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');
        return { jiraBaseUrl, auth };
    }
    /**
     * Search for a Jira user by email address
     * Returns the accountId needed for User Picker fields
     * @param email - The email address to search for
     * @returns JiraUser object with accountId, or null if not found
     */
    static async searchUserByEmail(email) {
        if (!email || !email.trim()) {
            console.warn('⚠️ Empty email provided for user search');
            return null;
        }
        try {
            const { jiraBaseUrl, auth } = this.getConfig();
            // Use Jira's User Search API (REST API v3)
            const response = await axios_1.default.get(`${jiraBaseUrl}/rest/api/3/user/search`, {
                params: {
                    query: email.trim(),
                    maxResults: 10,
                },
                headers: {
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/json',
                },
            });
            const users = response.data;
            if (!users || users.length === 0) {
                console.warn(`⚠️ No Jira user found for email: ${email}`);
                return null;
            }
            // Find exact email match if available, otherwise return first result
            const exactMatch = users.find((user) => user.emailAddress?.toLowerCase() === email.toLowerCase());
            const matchedUser = exactMatch || users[0];
            console.log(`✅ Found Jira user for ${email}: accountId=${matchedUser.accountId}, displayName=${matchedUser.displayName}`);
            return matchedUser;
        }
        catch (error) {
            console.error(`❌ Error searching Jira user by email (${email}):`, error.response?.data || error.message);
            return null;
        }
    }
    /**
     * Get accountId for a user by email (convenience method)
     * @param email - The email address to search for
     * @returns accountId string or null if not found
     */
    static async getAccountIdByEmail(email) {
        const user = await this.searchUserByEmail(email);
        return user?.accountId || null;
    }
    static async createIssue(issuePayload) {
        const { jiraBaseUrl, auth } = this.getConfig();
        const response = await axios_1.default.post(`${jiraBaseUrl}/rest/api/3/issue`, issuePayload, {
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
        });
        return {
            key: response.data.key,
            id: response.data.id,
        };
    }
    static async getIssue(issueKey) {
        const { jiraBaseUrl, auth } = this.getConfig();
        const response = await axios_1.default.get(`${jiraBaseUrl}/rest/api/3/issue/${issueKey}`, {
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
        });
        return response.data;
    }
}
exports.JiraService = JiraService;
//# sourceMappingURL=JiraService.js.map