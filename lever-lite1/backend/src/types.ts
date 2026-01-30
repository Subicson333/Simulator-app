export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  workEmail: string;
  personalEmail: string;
  startDate: string;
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
  stage?: string;
}

export interface HireEventPayload {
  eventType: "LEVER_HIRED";
  payload: {
    candidate: Candidate;
  };
}

export interface EventDeliveryStatus {
  lastPayload: HireEventPayload | null;
  lastResponse: any;
  lastError: string | null;
  lastAttemptTime: string | null;
}
