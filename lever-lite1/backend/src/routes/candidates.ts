import { Router, Request, Response } from "express";
import { mockCandidates } from "../mockData_new";
import axios from "axios";
import { HireEventPayload, EventDeliveryStatus, Candidate, EnhancedHireEventPayload } from "../types";
import { StartDateConfirmationService } from "../services/StartDateConfirmationService";

const router = Router();

// Store event delivery status in memory
let eventDeliveryStatus: EventDeliveryStatus = {
  lastPayload: null,
  lastResponse: null,
  lastError: null,
  lastAttemptTime: null,
};

// Get all candidates
router.get("/", (req: Request, res: Response) => {
  res.json(mockCandidates);
});

// Get candidate by ID
router.get("/:id", (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);

  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  res.json(candidate);
});

// Create a new candidate
router.post("/", (req: Request, res: Response) => {
  const { firstName, lastName, workEmail, personalEmail, startDate, hiringManagerEmail, location, jobTitle, laptopNeeds, accessProfile, costCenter, hiringTeamContact, citizenshipFlag, itarRequired } = req.body;

  // Validate required fields
  if (!firstName || !lastName || !workEmail || !jobTitle) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const newCandidate: Candidate = {
    id: `cand-${Date.now()}`,
    firstName,
    lastName,
    workEmail,
    personalEmail: personalEmail || "",
    startDate: startDate || new Date().toISOString().split("T")[0],
    hiringManagerEmail: hiringManagerEmail || "",
    location: location || "",
    jobTitle,
    laptopNeeds: laptopNeeds || "",
    accessProfile: accessProfile || [],
    costCenter: costCenter || "",
    hiringTeamContact: hiringTeamContact || "",
    citizenshipFlag: citizenshipFlag || "US",
    itarRequired: itarRequired || false,
    status: "Draft",
  };

  mockCandidates.push(newCandidate);

  return res.status(201).json({
    success: true,
    message: "Candidate created successfully",
    candidate: newCandidate,
  });
});

// Update candidate
router.put("/:id", (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);

  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  const { firstName, lastName, workEmail, personalEmail, startDate, hiringManagerEmail, location, jobTitle, laptopNeeds, accessProfile, costCenter, hiringTeamContact, citizenshipFlag, itarRequired, status, stage } = req.body;

  // Update fields if provided
  if (firstName) candidate.firstName = firstName;
  if (lastName) candidate.lastName = lastName;
  if (workEmail) candidate.workEmail = workEmail;
  if (personalEmail) candidate.personalEmail = personalEmail;
  if (startDate) candidate.startDate = startDate;
  if (hiringManagerEmail) candidate.hiringManagerEmail = hiringManagerEmail;
  if (location) candidate.location = location;
  if (jobTitle) candidate.jobTitle = jobTitle;
  if (laptopNeeds) candidate.laptopNeeds = laptopNeeds;
  if (accessProfile) candidate.accessProfile = accessProfile;
  if (costCenter) candidate.costCenter = costCenter;
  if (hiringTeamContact) candidate.hiringTeamContact = hiringTeamContact;
  if (citizenshipFlag) candidate.citizenshipFlag = citizenshipFlag;
  if (itarRequired !== undefined) candidate.itarRequired = itarRequired;
  if (status) {
    candidate.status = status;
    // When moving to Interview status, set initial stage if not provided
    if (status === "Interview" && !stage && !candidate.stage) {
      candidate.stage = "Recruiter Screen";
    }
    // Clear stage when moving back to Draft or Applicant
    if (status === "Draft" || status === "Applicant") {
      candidate.stage = undefined;
    }
  }
  if (stage) candidate.stage = stage;

  return res.json({
    success: true,
    message: "Candidate updated successfully",
    candidate,
  });
});

// Mark candidate as hired
router.post("/:id/hire", async (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);

  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  // Get bypass flag from request body
  const bypassBgvCheck = req.body.bypassBgvCheck || false;

  // 🔍 CHECK BGV STATUS BEFORE HIRING (unless bypassed)
  // Fetch BGV status from Verify App
  let bgvStatus = "PENDING";
  try {
    const bgvResponse = await axios.get(`http://localhost:5002/api/cases/bgv-status/${candidate.id}`);
    bgvStatus = bgvResponse.data.bgvStatus || "PENDING";
    console.log(`✅ BGV Status for ${candidate.id}: ${bgvStatus}`);
  } catch (error) {
    console.log(`⚠️ No BGV status found for ${candidate.id}, defaulting to PENDING`);
  }

  // 🚀 BUILD PAYLOAD WITH REAL-TIME CONFIRMED START DATE ONLY
  // CRITICAL: Must use confirmedStartDate (user input), never fallback to mock startDate
  if (!candidate.confirmedStartDate) {
    console.warn(`⚠️ WARNING: No confirmedStartDate for candidate ${candidate.id}. Will use today's date.`);
  }
  
  const hireEventPayload: EnhancedHireEventPayload = {
    eventType: "LEVER_HIRED" as const,
    timestamp: new Date().toISOString(),
    payload: {
      candidate: candidate,
      startDate: candidate.confirmedStartDate || new Date().toISOString().split('T')[0],
      startDateConfirmedAt: candidate.startDateConfirmedAt || new Date().toISOString(),
    },
  };

  // Store the payload
  eventDeliveryStatus.lastPayload = hireEventPayload;
  eventDeliveryStatus.lastAttemptTime = new Date().toISOString();

  // 🎯 GUARD RULE: Only check BGV if not bypassed
  if (!bypassBgvCheck && bgvStatus !== "COMPLETED_CLEAR") {
    console.log(`⚠️ Guard Rule Active - BGV status is ${bgvStatus}, not COMPLETED_CLEAR`);
    console.log(`   → Do NOT send to Jira`);
    console.log(`   → Do NOT mark as hired`);
    console.log(`   → Button remains unchanged`);
    
    return res.json({
      success: true,
      message: `BGV status is ${bgvStatus}. Cannot complete hiring until BGV is COMPLETED_CLEAR.`,
      candidate: candidate,
      bgvStatus: bgvStatus,
      hiredStatus: "not_hired",
      jiraTriggered: false,
    });
  }

  // Proceed with hiring (either BGV is COMPLETED_CLEAR or bypassed)
  if (bypassBgvCheck) {
    console.log(`🔓 BGV check bypassed - proceeding with hiring directly`);
  } else {
    console.log(`✅ BGV status is COMPLETED_CLEAR - proceeding with Jira integration`);
  }

  try {
    const mappingAppUrl = process.env.MAPPING_APP_URL;

    // MAPPING_APP_URL must be set to mark as hired
    if (!mappingAppUrl) {
      eventDeliveryStatus.lastError = "MAPPING_APP_URL environment variable not set";
      eventDeliveryStatus.lastResponse = null;

      return res.status(400).json({
        success: false,
        message: "Cannot mark as hired - mapping app URL not configured",
        error: "MAPPING_APP_URL environment variable not set",
        eventDelivery: eventDeliveryStatus,
      });
    }

    // Send to mapping app with enhanced payload
    try {
      const response = await axios.post(
        `${mappingAppUrl}/api/events/hire`,
        hireEventPayload,
        {
          timeout: 10000,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      eventDeliveryStatus.lastResponse = response.data;
      eventDeliveryStatus.lastError = null;

      // 🆕 Update sync status - mapping app received the payload
      StartDateConfirmationService.updateSyncStatus(candidate.id, {
        mappingAppSync: {
          synced: true,
          syncedAt: new Date().toISOString(),
        },
      });

      // Only mark as hired if event sent successfully AND BGV is COMPLETED_CLEAR
      candidate.status = "Hired";
      candidate.stage = "Hired";

      return res.json({
        success: true,
        message: "Candidate marked as hired and event sent to Jira",
        candidate: candidate,
        bgvStatus: bgvStatus,
        hiredStatus: "hired",
        jiraTriggered: true,
        eventDelivery: eventDeliveryStatus,
      });
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to send hire event";

      eventDeliveryStatus.lastError = errorMessage;
      eventDeliveryStatus.lastResponse = error.response?.data || null;

      // 🆕 Update sync status with error
      StartDateConfirmationService.updateSyncStatus(candidate.id, {
        mappingAppSync: {
          synced: false,
          error: errorMessage,
        },
      });

      return res.status(500).json({
        success: false,
        message: "Failed to send hire event - candidate NOT marked as hired",
        error: errorMessage,
        eventDelivery: eventDeliveryStatus,
      });
    }
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to process hire request";

    eventDeliveryStatus.lastError = errorMessage;
    eventDeliveryStatus.lastResponse = error.response?.data || null;

    return res.status(500).json({
      success: false,
      message: "Error processing hire request",
      error: errorMessage,
      eventDelivery: eventDeliveryStatus,
    });
  }
});

// Get event delivery status
router.get("/:id/event-status", (req: Request, res: Response) => {
  res.json(eventDeliveryStatus);
});

// Retry sending the last event
router.post("/event/retry", async (req: Request, res: Response) => {
  if (!eventDeliveryStatus.lastPayload) {
    return res.status(400).json({ error: "No previous event to retry" });
  }

  eventDeliveryStatus.lastAttemptTime = new Date().toISOString();

  try {
    const mappingAppUrl = process.env.MAPPING_APP_URL;

    if (!mappingAppUrl) {
      throw new Error("MAPPING_APP_URL environment variable not set");
    }

    const response = await axios.post(
      `${mappingAppUrl}/api/events/hire`,
      eventDeliveryStatus.lastPayload,
      {
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    eventDeliveryStatus.lastResponse = response.data;
    eventDeliveryStatus.lastError = null;

    return res.json({
      success: true,
      message: "Event sent successfully",
      eventDelivery: eventDeliveryStatus,
    });
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "Failed to send hire event";

    eventDeliveryStatus.lastError = errorMessage;
    eventDeliveryStatus.lastResponse = error.response?.data || null;

    return res.status(500).json({
      success: false,
      error: errorMessage,
      eventDelivery: eventDeliveryStatus,
    });
  }
});

// 🆕 Confirm real-time start date and trigger orientation scheduling
router.post("/:id/confirm-start-date", async (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  const { startDate } = req.body;
  if (!startDate) {
    return res.status(400).json({ error: "Start date is required" });
  }

  // Validate date is in future
  const selected = new Date(startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (selected <= today) {
    return res.status(400).json({ error: "Start date must be in the future" });
  }

  // Confirm start date
  candidate.confirmedStartDate = startDate;
  candidate.startDateConfirmedAt = new Date().toISOString();
  
  console.log(`✅ Start date confirmed for ${candidate.firstName} ${candidate.lastName}: ${startDate}`);

  return res.json({
    success: true,
    message: "Start date confirmed",
    candidate,
    confirmedAt: candidate.startDateConfirmedAt,
  });
});

// 🆕 Get sync status for candidate
router.get("/:id/sync-status", (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  // Get sync status from StartDateConfirmationService
  const syncStatus = StartDateConfirmationService.getSyncStatus(req.params.id);

  return res.json({
    candidateId: candidate.id,
    candidateName: `${candidate.firstName} ${candidate.lastName}`,
    startDateConfirmed: !!candidate.confirmedStartDate,
    confirmedStartDate: candidate.confirmedStartDate,
    syncStatus: syncStatus || {
      candidateId: candidate.id,
      status: "pending",
      mappingAppSync: { synced: false },
      jiraSync: { synced: false },
      lastUpdated: new Date().toISOString(),
    },
    lastSync: eventDeliveryStatus.lastAttemptTime,
    error: eventDeliveryStatus.lastError,
  });
});

// 🆕 Receive sync update from Mapping App (Jira sync complete)
router.post("/:id/sync-update", (req: Request, res: Response) => {
  const candidate = mockCandidates.find((c) => c.id === req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: "Candidate not found" });
  }

  const { syncType, synced, jiraKey, error } = req.body;
  
  console.log(`📡 Sync update received for ${candidate.firstName} ${candidate.lastName}`);
  console.log(`   Sync Type: ${syncType}, Synced: ${synced}, JiraKey: ${jiraKey}`);

  if (syncType === "jira") {
    StartDateConfirmationService.updateSyncStatus(candidate.id, {
      jiraSync: {
        synced: synced || false,
        issueKey: jiraKey,
        syncedAt: synced ? new Date().toISOString() : undefined,
        error: error || undefined,
      },
    });

    console.log(`✅ Jira sync status updated for candidate ${candidate.id}`);
  }

  return res.json({
    success: true,
    message: "Sync status updated",
    candidateId: candidate.id,
  });
});

// 🆕 Receive BGV result callback from Verify App
// POST /api/candidates/bgv-result
// When BGV App submits ALL CLEAR, candidate moves to Hired
router.post("/bgv-result", (req: Request, res: Response) => {
  const { candidateId, bgvStatus, caseId } = req.body;
  
  console.log(`📡 BGV Result received for candidate: ${candidateId}`);
  console.log(`   Status: ${bgvStatus}, CaseId: ${caseId}`);
  
  if (!candidateId || !bgvStatus) {
    return res.status(400).json({ 
      error: "Missing required fields",
      required: ["candidateId", "bgvStatus"]
    });
  }
  
  // Find the candidate
  const candidate = mockCandidates.find((c) => c.id === candidateId);
  if (!candidate) {
    console.log(`⚠️ Candidate ${candidateId} not found`);
    return res.status(404).json({ error: "Candidate not found" });
  }
  
  // Update candidate with BGV result
  (candidate as any).bgvStatus = bgvStatus;
  (candidate as any).bgvUpdatedAt = new Date().toISOString();
  
  console.log(`✅ BGV status updated for ${candidate.firstName} ${candidate.lastName}: ${bgvStatus}`);
  
  // If BGV is COMPLETED_CLEAR, automatically move to Hired
  if (bgvStatus === "COMPLETED_CLEAR") {
    candidate.status = "Hired";
    candidate.stage = "Hired";
    console.log(`🎉 ${candidate.firstName} ${candidate.lastName} automatically moved to HIRED`);
  } else if (bgvStatus === "COMPLETED_REVIEW") {
    // Keep in Background Check stage but update status
    console.log(`⚠️ ${candidate.firstName} ${candidate.lastName} needs review - staying in BGV`);
  }
  
  return res.json({
    success: true,
    message: `BGV result processed - candidate ${bgvStatus === "COMPLETED_CLEAR" ? "moved to Hired" : "status updated"}`,
    candidate: candidate,
    newStatus: candidate.status,
    newStage: candidate.stage,
  });
});

export default router;
