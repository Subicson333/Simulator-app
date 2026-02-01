import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

// Interface for Jira User search response
export interface JiraUser {
  accountId: string;
  accountType: string;
  emailAddress?: string;
  displayName: string;
  active: boolean;
}

export class JiraService {
  /**
   * Get Jira configuration from environment variables
   */
  private static getConfig() {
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
  static async searchUserByEmail(email: string): Promise<JiraUser | null> {
    if (!email || !email.trim()) {
      console.warn('⚠️ Empty email provided for user search');
      return null;
    }

    try {
      const { jiraBaseUrl, auth } = this.getConfig();

      // Use Jira's User Search API (REST API v3)
      // https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-user-search/#api-rest-api-3-user-search-get
      const response = await axios.get(
        `${jiraBaseUrl}/rest/api/3/user/search`,
        {
          params: {
            query: email.trim(),
            maxResults: 10,
          },
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const users: JiraUser[] = response.data;

      if (!users || users.length === 0) {
        console.warn(`⚠️ No Jira user found for email: ${email}`);
        return null;
      }

      // Find exact email match if available, otherwise return first result
      const exactMatch = users.find(
        (user) => user.emailAddress?.toLowerCase() === email.toLowerCase()
      );

      const matchedUser = exactMatch || users[0];
      console.log(`✅ Found Jira user for ${email}: accountId=${matchedUser.accountId}, displayName=${matchedUser.displayName}`);

      return matchedUser;
    } catch (error: any) {
      console.error(`❌ Error searching Jira user by email (${email}):`, error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Get accountId for a user by email (convenience method)
   * @param email - The email address to search for
   * @returns accountId string or null if not found
   */
  static async getAccountIdByEmail(email: string): Promise<string | null> {
    const user = await this.searchUserByEmail(email);
    return user?.accountId || null;
  }

  static async createIssue(issuePayload: Record<string, any>): Promise<{ key: string; id: string }> {
    const { jiraBaseUrl, auth } = this.getConfig();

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
    const { jiraBaseUrl, auth } = this.getConfig();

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
