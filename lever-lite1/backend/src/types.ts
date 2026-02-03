export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  personalEmail: string;
  startDate?: string; // 📝 SEED ONLY - replaced by confirmedStartDate when user input provided
  hiringManagerEmail?: string;
  hiringManager?: string; // Jira accountId
  hiringManagerAccountId?: string; // Jira accountId
  location: string;
  jobTitle: string;
  laptopNeeds: string;
  accessProfile: string[];
  costCenter: string;
  hiringTeamContact: string;
  citizenshipFlag: "US" | "FN";
  itarRequired: boolean;
  status: "Draft" | "Applicant" | "Interview" | "Offer" | "ReferenceCheck" | "BackgroundCheck" | "Hired" | "Rejected";
  stage?: string;
  // 🆕 Real-time start date capture - SOURCE OF TRUTH
  confirmedStartDate?: string;
  startDateConfirmedAt?: string;
  // 🆕 BGV Status from Verify App
  bgvStatus?: "PENDING" | "IN_PROGRESS" | "COMPLETED_CLEAR" | "COMPLETED_REVIEW";
  bgvUpdatedAt?: string;
}

// 🆕 Enhanced Payload with real-time start date
export interface EnhancedHireEventPayload {
  eventType: "LEVER_HIRED";
  timestamp: string;
  payload: {
    candidate: Candidate;
    startDate: string; // 🆕 Real-time captured start date (YYYY-MM-DD)
    startDateConfirmedAt: string; // 🆕 ISO timestamp of confirmation
  };
}

// 🆕 Legacy payload format (backward compatible)
export interface HireEventPayload {
  eventType: "LEVER_HIRED";
  payload: {
    candidate: Candidate;
  };
}

// 🆕 Sync status tracking
export interface SyncStatus {
  candidateId: string;
  status: "pending" | "synced" | "failed";
  mappingAppSync?: {
    synced: boolean;
    syncedAt?: string;
    error?: string;
  };
  jiraSync?: {
    synced: boolean;
    issueKey?: string;
    syncedAt?: string;
    error?: string;
  };
  lastUpdated: string;
}

export interface EventDeliveryStatus {
  lastPayload: HireEventPayload | EnhancedHireEventPayload | null;
  lastResponse: any;
  lastError: string | null;
  lastAttemptTime: string | null;
  syncStatus?: Map<string, SyncStatus>;
}
