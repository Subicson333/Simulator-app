import { Router, Request, Response } from "express";
import { mockCandidates } from "../mockData_new";
import axios from "axios";
import { HireEventPayload, EventDeliveryStatus, Candidate } from "../types";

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

  // Prepare hire event payload - mapping-app-v2 expects the raw candidate data with eventType
  const hireEventPayload: HireEventPayload = {
    eventType: "LEVER_HIRED",
    payload: {
      candidate: candidate,
    },
  };

  // Store the payload
  eventDeliveryStatus.lastPayload = hireEventPayload;
  eventDeliveryStatus.lastAttemptTime = new Date().toISOString();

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

    // Send to mapping app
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

      // Only mark as hired if event sent successfully
      candidate.status = "Hired";
      candidate.stage = "Hired";

      return res.json({
        success: true,
        message: "Candidate marked as hired and event sent",
        candidate: candidate,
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

export default router;
