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
    static async createIssue(issuePayload) {
        // Get settings from environment variables
        const jiraBaseUrl = process.env.JIRA_BASE_URL;
        const jiraUserEmail = process.env.JIRA_USER_EMAIL;
        const jiraApiToken = process.env.JIRA_API_TOKEN;
        if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
            throw new Error('JIRA settings not configured in environment variables');
        }
        const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');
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
        // Get settings from environment variables
        const jiraBaseUrl = process.env.JIRA_BASE_URL;
        const jiraUserEmail = process.env.JIRA_USER_EMAIL;
        const jiraApiToken = process.env.JIRA_API_TOKEN;
        if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
            throw new Error('JIRA settings not configured in environment variables');
        }
        const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');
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