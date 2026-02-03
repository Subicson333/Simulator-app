export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  personalEmail: string;
  startDate?: string; // 📝 SEED ONLY - replaced by confirmedStartDate when user input provided
  hiringManagerEmail: string;
  location: string;
  jobTitle: string;
  laptopNeeds: string;
  accessProfile: string[];
  costCenter: string;
  hiringTeamContact: string;
  citizenshipFlag: "US" | "FN";
  itarRequired: boolean;
  status: "Draft" | "Applicant" | "Interview" | "Offer" | "ReferenceCheck" | "BackgroundCheck" | "Hired" | "Rejected";
  stage?: "Recruiter Screen" | "HM Screen" | "On-site Interview" | "Panel Interview" | "Reference Check" | "Offer" | "Background Check" | "Hired";
  // 🆕 Real-time start date capture - SOURCE OF TRUTH
  confirmedStartDate?: string;
  startDateConfirmedAt?: string;
  // 🆕 BGV Status from Verify App
  bgvStatus?: "PENDING" | "IN_PROGRESS" | "COMPLETED_CLEAR" | "COMPLETED_REVIEW";
  bgvUpdatedAt?: string;
}

export interface EventDeliveryStatus {
  lastPayload: any;
  lastResponse: any;
  lastError: string | null;
  lastAttemptTime: string | null;
}
