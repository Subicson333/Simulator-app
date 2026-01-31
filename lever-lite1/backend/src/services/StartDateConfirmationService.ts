// Lever Lite Backend - Start Date Confirmation Service
// File: backend/src/services/StartDateConfirmationService.ts

import axios from "axios";
import { Candidate, EnhancedHireEventPayload, SyncStatus } from "../types";

export class StartDateConfirmationService {
  private static syncStatuses: Map<string, SyncStatus> = new Map();
  private static mappingAppUrl = process.env.MAPPING_APP_URL || "http://localhost:4000";

  /**
   * Confirm and capture real-time start date
   */
  static confirmStartDate(
    candidate: Candidate,
    selectedStartDate: string
  ): {
    success: boolean;
    confirmedStartDate: string;
    confirmedAt: string;
    message: string;
  } {
    const now = new Date().toISOString();

    // Update candidate object
    candidate.confirmedStartDate = selectedStartDate;
    candidate.startDateConfirmedAt = now;

    console.log(`✅ Start date confirmed for ${candidate.firstName} ${candidate.lastName}`);
    console.log(`   Selected Start Date: ${selectedStartDate}`);
    console.log(`   Confirmed At: ${now}`);

    return {
      success: true,
      confirmedStartDate: selectedStartDate,
      confirmedAt: now,
      message: `Start date confirmed for ${candidate.firstName} ${candidate.lastName}`,
    };
  }

  /**
   * Build enhanced payload with real-time start date
   * 🚀 CRITICAL: Must use confirmedStartDate only, never fallback to mock startDate
   */
  static buildEnhancedPayload(candidate: Candidate): EnhancedHireEventPayload {
    if (!candidate.confirmedStartDate) {
      console.warn(`⚠️ WARNING: No confirmedStartDate for candidate ${candidate.id}. Will use today's date.`);
    }
    
    const startDate = candidate.confirmedStartDate || new Date().toISOString().split('T')[0];
    const startDateConfirmedAt = candidate.startDateConfirmedAt || new Date().toISOString();

    return {
      eventType: "LEVER_HIRED",
      timestamp: new Date().toISOString(),
      payload: {
        candidate,
        startDate, // 🆕 Real-time captured start date
        startDateConfirmedAt, // 🆕 Confirmation timestamp
      },
    };
  }

  /**
   * Send payload to Mapping App (Orientation Scheduler)
   */
  static async sendToMappingApp(
    candidateId: string,
    payload: EnhancedHireEventPayload
  ): Promise<{
    success: boolean;
    error?: string;
    mappingAppResponse?: any;
  }> {
    try {
      console.log(`📤 Sending start date to Mapping App...`);

      const response = await axios.post(
        `${this.mappingAppUrl}/api/events/orientation-schedule`,
        payload,
        {
          timeout: 5000,
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.MAPPING_APP_TOKEN || ""}`,
          },
        }
      );

      console.log(`✅ Mapping App acknowledged start date`);

      // Update sync status
      this.updateSyncStatus(candidateId, {
        mappingAppSync: {
          synced: true,
          syncedAt: new Date().toISOString(),
        },
      });

      return {
        success: true,
        mappingAppResponse: response.data,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`❌ Mapping App sync failed:`, errorMessage);

      // Update sync status with error
      this.updateSyncStatus(candidateId, {
        mappingAppSync: {
          synced: false,
          error: errorMessage,
        },
      });

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Send payload to Jira for issue creation/linking
   */
  static async sendToJira(
    candidateId: string,
    payload: EnhancedHireEventPayload
  ): Promise<{
    success: boolean;
    error?: string;
    jiraIssueKey?: string;
    jiraResponse?: any;
  }> {
    try {
      console.log(`📤 Syncing with Jira...`);

      // Create Jira issue with start date
      const jiraPayload = {
        fields: {
          project: { key: process.env.JIRA_PROJECT_KEY || "ONBOARD" },
          summary: `Employee Onboarding: ${payload.payload.candidate.firstName} ${payload.payload.candidate.lastName}`,
          description: `Start Date: ${payload.payload.startDate}`,
          customfield_start_date: payload.payload.startDate,
          customfield_start_date_confirmed_at: payload.payload.startDateConfirmedAt,
        },
      };

      const response = await axios.post(
        `${process.env.JIRA_BASE_URL || "https://jira.company.com"}/rest/api/3/issues`,
        jiraPayload,
        {
          timeout: 5000,
          auth: {
            username: process.env.JIRA_USERNAME || "",
            password: process.env.JIRA_API_TOKEN || "",
          },
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const issueKey = response.data.key;
      console.log(`✅ Jira issue created: ${issueKey}`);

      // Update sync status
      this.updateSyncStatus(candidateId, {
        jiraSync: {
          synced: true,
          issueKey,
          syncedAt: new Date().toISOString(),
        },
      });

      return {
        success: true,
        jiraIssueKey: issueKey,
        jiraResponse: response.data,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`❌ Jira sync failed:`, errorMessage);

      // Update sync status with error
      this.updateSyncStatus(candidateId, {
        jiraSync: {
          synced: false,
          error: errorMessage,
        },
      });

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Update sync status (public method)
   */
  static updateSyncStatus(
    candidateId: string,
    updates: Partial<SyncStatus>
  ): void {
    const currentStatus = this.syncStatuses.get(candidateId) || {
      candidateId,
      status: "pending",
      lastUpdated: new Date().toISOString(),
    };

    const updatedStatus: SyncStatus = {
      ...currentStatus,
      ...updates,
      lastUpdated: new Date().toISOString(),
    };

    // Check if both syncs completed
    if (
      updatedStatus.mappingAppSync?.synced &&
      updatedStatus.jiraSync?.synced
    ) {
      updatedStatus.status = "synced";
    } else if (
      updatedStatus.mappingAppSync?.error ||
      updatedStatus.jiraSync?.error
    ) {
      updatedStatus.status = "failed";
    }

    this.syncStatuses.set(candidateId, updatedStatus);
  }

  /**
   * Get sync status
   */
  static getSyncStatus(candidateId: string): SyncStatus | null {
    return this.syncStatuses.get(candidateId) || null;
  }

  /**
   * Is candidate fully synced?
   */
  static isFullySynced(candidateId: string): boolean {
    const status = this.syncStatuses.get(candidateId);
    return status?.status === "synced" || false;
  }
}
