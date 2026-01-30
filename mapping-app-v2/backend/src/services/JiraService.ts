import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

export class JiraService {
  static async createIssue(issuePayload: Record<string, any>): Promise<{ key: string; id: string }> {
    // Get settings from environment variables
    const jiraBaseUrl = process.env.JIRA_BASE_URL;
    const jiraUserEmail = process.env.JIRA_USER_EMAIL;
    const jiraApiToken = process.env.JIRA_API_TOKEN;

    if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
      throw new Error('JIRA settings not configured in environment variables');
    }

    const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');

    const response = await axios.post(
      `${jiraBaseUrl}/rest/api/3/issue`,
      issuePayload,
      {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return {
      key: response.data.key,
      id: response.data.id,
    };
  }

  static async getIssue(issueKey: string): Promise<Record<string, any>> {
    // Get settings from environment variables
    const jiraBaseUrl = process.env.JIRA_BASE_URL;
    const jiraUserEmail = process.env.JIRA_USER_EMAIL;
    const jiraApiToken = process.env.JIRA_API_TOKEN;

    if (!jiraBaseUrl || !jiraUserEmail || !jiraApiToken) {
      throw new Error('JIRA settings not configured in environment variables');
    }

    const auth = Buffer.from(`${jiraUserEmail}:${jiraApiToken}`).toString('base64');

    const response = await axios.get(
      `${jiraBaseUrl}/rest/api/3/issue/${issueKey}`,
      {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  }
}

