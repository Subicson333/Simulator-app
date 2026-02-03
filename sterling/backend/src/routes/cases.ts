/**
 * Enterprise Background Check Routes
 * 
 * Endpoints for case management, check updates, and admin actions
 */

import { Router, Request, Response } from "express";
import { CaseStorage } from "../storage";
import { BackgroundCheckManager } from "../services/BackgroundCheckManager";
import { StatusDerivation } from "../services/StatusDerivation";
import * as fs from "fs";
import * as path from "path";
import axios from "axios";
import { 
  CreateBackgroundCheckPayload, 
  UpdateCheckStatusPayload,
  AdminDecisionPayload,
  VendorWebhookPayload,
  BackgroundCheckCase,
  BackgroundCheck,
  TimelineEvent
} from "../types";

const router = Router();

/**
 * POST /api/cases
 * Create a new background check case
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const payload = req.body as CreateBackgroundCheckPayload;
    
    const newCase = BackgroundCheckManager.createNewCase(payload);
    CaseStorage.saveCase(newCase);
    
    res.status(201).json(newCase);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/cases
 * List all cases with optional filters (status, owner, startDate range)
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { status, owner, startDateFrom, startDateTo } = req.query;
    let cases = CaseStorage.getAllCases();
    
    // Filter by status
    if (status) {
      cases = cases.filter((c: BackgroundCheckCase) => c.overallStatus === status);
    }
    
    // Filter by owner
    if (owner) {
      cases = cases.filter((c: BackgroundCheckCase) => c.owner === owner);
    }
    
    // Filter by start date range
    if (startDateFrom) {
      const from = new Date(startDateFrom as string);
      cases = cases.filter((c: BackgroundCheckCase) => new Date(c.startDate) >= from);
    }
    if (startDateTo) {
      const to = new Date(startDateTo as string);
      cases = cases.filter((c: BackgroundCheckCase) => new Date(c.startDate) <= to);
    }
    
    res.json(cases);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/cases/:id
 * Get specific case with full timeline
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const backgroundCase = CaseStorage.findCaseById(id);
    
    if (!backgroundCase) {
      res.status(404).json({ error: "Case not found" });
      return;
    }
    
    res.json(backgroundCase);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * PATCH /api/cases/:id/checks/:checkType
 * Update individual check status
 */
router.patch("/:id/checks/:checkType", async (req: Request, res: Response) => {
  try {
    const { id, checkType } = req.params;
    const payload = req.body as UpdateCheckStatusPayload;
    
    const backgroundCase = CaseStorage.findCaseById(id);
    if (!backgroundCase) {
      res.status(404).json({ error: "Case not found" });
      return;
    }
    
    const updatedCase = BackgroundCheckManager.updateCheckStatus(
      backgroundCase,
      checkType as any,
      payload.status,
      {
        vendorReferenceId: payload.vendorReference,
        notes: payload.notes,
        completedAt: payload.completedAt
      }
    );
    
    CaseStorage.saveCase(updatedCase);
    
    res.json(updatedCase);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/cases/:id/admin-decision
 * Admin decision endpoint (APPROVE, NEEDS_REVIEW, BLOCK)
 */
router.post("/:id/admin-decision", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const payload = req.body as AdminDecisionPayload;
    
    const backgroundCase = CaseStorage.findCaseById(id);
    if (!backgroundCase) {
      res.status(404).json({ error: "Case not found" });
      return;
    }
    
    // Record admin decision
    backgroundCase.adminDecision = payload.decision;
    
    // Add timeline event
    const timelineEvent: TimelineEvent = {
      id: `evt-${Date.now()}`,
      timestamp: new Date().toISOString(),
      eventType: "ADMIN_DECISION",
      title: `Admin Decision: ${payload.decision}`,
      description: payload.reasoning,
      actor: payload.decidedBy,
      metadata: { decision: payload.decision }
    };
    backgroundCase.timeline.push(timelineEvent);
    
    CaseStorage.saveCase(backgroundCase);
    
    res.json(backgroundCase);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/cases/webhook/vendor
 * Webhook endpoint for vendor updates (Sterling, etc.)
 */
router.post("/webhook/vendor", async (req: Request, res: Response) => {
  try {
    const payload = req.body as VendorWebhookPayload;
    
    // Find case by vendor reference
    let backgroundCase = CaseStorage.getAllCases().find(c => 
      c.checks.some(ch => ch.vendorReference === payload.vendorReference)
    );
    
    if (!backgroundCase) {
      // Create new case if not found
      const newPayload: CreateBackgroundCheckPayload = {
        candidateName: payload.vendorData?.candidateName || "Unknown",
        candidateEmail: payload.vendorData?.candidateEmail || "",
        orderId: payload.vendorData?.orderId || "",
        startDate: payload.vendorData?.startDate || new Date().toISOString(),
        owner: "system"
      };
      backgroundCase = BackgroundCheckManager.createNewCase(newPayload);
    }
    
    // Find matching check and update status
    const check = backgroundCase.checks.find(ch => ch.vendorReference === payload.vendorReference);
    if (check) {
      check.status = payload.status;
      check.updatedAt = new Date().toISOString();
      check.vendorMetadata = payload.vendorData;
      
      // Re-derive overall metrics
      backgroundCase.overallStatus = StatusDerivation.deriveOverallStatus(backgroundCase.checks);
      backgroundCase.overallScore = StatusDerivation.deriveOverallScore(backgroundCase.checks);
      backgroundCase.slaRisk = StatusDerivation.checkSLARisk(backgroundCase.startDate);
      
      // Add timeline event
      const timelineEvent: TimelineEvent = {
        id: `evt-${Date.now()}`,
        timestamp: new Date().toISOString(),
        eventType: "CHECK_UPDATED",
        title: `${check.checkType} updated to ${payload.status}`,
        description: `Vendor: ${payload.vendor}`,
        actor: payload.vendor,
        metadata: { checkType: check.checkType, status: payload.status }
      };
      backgroundCase.timeline.push(timelineEvent);
      
      CaseStorage.saveCase(backgroundCase);
    }
    
    res.json({ success: true, caseId: backgroundCase.caseId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/cases/:id/checklist-summary
 * Get summary of checks (counts of completed, clear, needs_review, etc.)
 */
router.get("/:id/checklist-summary", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const backgroundCase = CaseStorage.findCaseById(id);
    
    if (!backgroundCase) {
      res.status(404).json({ error: "Case not found" });
      return;
    }
    
    const summary = BackgroundCheckManager.getChecklistSummary(backgroundCase);
    
    res.json({
      caseId: id,
      ...summary,
      overallStatus: backgroundCase.overallStatus,
      overallScore: backgroundCase.overallScore
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/verification-submissions
 * Save a verification review submission and update case status
 * Status updates ONLY happen on Submit button click
 * Status: APPROVED (all required checks cleared) or NEEDS_REVIEW (any check not cleared)
 */
router.post("/verification-submissions", async (req: Request, res: Response) => {
  try {
    const submission = req.body;
    const { caseId, verifications } = submission;
    
    console.log('Received verification submission:', { caseId, verificationsCount: verifications?.length });
    
    // Find the case - try different ID formats
    let backgroundCase = CaseStorage.findCaseById(caseId);
    
    // If not found with hyphen, try without hyphen
    if (!backgroundCase && caseId.includes('-')) {
      const caseIdWithoutHyphen = caseId.replace(/-/g, '');
      backgroundCase = CaseStorage.findCaseById(caseIdWithoutHyphen);
      console.log(`Tried without hyphen: ${caseIdWithoutHyphen}, found: ${!!backgroundCase}`);
    }
    
    // If still not found, try with underscore
    if (!backgroundCase) {
      const caseIdWithUnderscore = caseId.replace(/-/g, '_');
      backgroundCase = CaseStorage.findCaseById(caseIdWithUnderscore);
      console.log(`Tried with underscore: ${caseIdWithUnderscore}, found: ${!!backgroundCase}`);
    }
    
    if (!backgroundCase) {
      console.error(`Case not found for ID: ${caseId}`);
      res.status(404).json({ error: `Case not found: ${caseId}` });
      return;
    }
    
    console.log(`Found case: ${backgroundCase.caseId} (${backgroundCase.candidateName})`);
    
    // Save submission to JSON file for audit trail
    const dataDir = path.join(__dirname, "../..", "data");
    const submissionsFile = path.join(dataDir, "verification_submissions.json");

    // Ensure data directory exists
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Read existing submissions or create new array
    let submissions: any[] = [];
    if (fs.existsSync(submissionsFile)) {
      const content = fs.readFileSync(submissionsFile, "utf-8");
      const data = JSON.parse(content);
      submissions = data.submissions || [];
    }

    // Append new submission with candidateId and computed status
    const enrichedSubmission = {
      ...submission,
      candidateId: backgroundCase.candidateId,
      verificationStatus: backgroundCase.overallStatus === "COMPLETED_CLEAR" ? "COMPLETED_CLEAR" : 
                         backgroundCase.overallStatus === "COMPLETED_REVIEW" ? "COMPLETED_REVIEW" : 
                         "PENDING",
      candidateName: backgroundCase.candidateName,
      candidateEmail: backgroundCase.candidateEmail
    };
    submissions.push(enrichedSubmission);

    // Write back to file
    fs.writeFileSync(
      submissionsFile,
      JSON.stringify({ submissions }, null, 2)
    );

    // Update case status based on verification results
    // SIMPLE DETERMINISTIC LOGIC:
    // - If ALL submitted verdicts are "Clear" → COMPLETED_CLEAR (Approved)
    // - If ANY submitted verdict is "Not Clear" → COMPLETED_REVIEW (Needs Review)
    
    let hasAnyNotCleared = false;
    let hasAnyCleared = false;

    console.log(`Processing ${verifications.length} verifications...`);

    verifications.forEach((verification: any) => {
      console.log(`  - ${verification.type}: verdict = "${verification.status}"`);
      
      // Find matching check
      const check = backgroundCase.checks.find((c) => {
        const checkLabel = c.checkType.split('_').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        ).join(' ');
        return verification.type.includes(checkLabel) || checkLabel.includes(verification.type);
      });

      if (check) {
        // Update check status based on verdict
        if (verification.status === "Clear") {
          check.status = "COMPLETED_CLEAR";
          check.completedAt = new Date().toISOString();
          hasAnyCleared = true;
          console.log(`    ✓ Check ${check.checkType} marked as COMPLETED_CLEAR`);
        } else if (verification.status === "Not Clear") {
          check.status = "COMPLETED_REVIEW";
          check.completedAt = new Date().toISOString();
          check.notes = verification.comment || "";
          hasAnyNotCleared = true;
          console.log(`    ✗ Check ${check.checkType} marked as COMPLETED_REVIEW`);
        }
        check.updatedAt = new Date().toISOString();
      }
    });

    // SIMPLE STATUS DETERMINATION:
    // Rule 1: If ANY verdict is "Not Clear" → NEEDS_REVIEW
    // Rule 2: If ALL verdicts are "Clear" → APPROVED
    // Rule 3: If no verifications submitted → stay PENDING
    
    console.log(`\nStatus calculation:`);
    console.log(`  hasAnyNotCleared: ${hasAnyNotCleared}`);
    console.log(`  hasAnyCleared: ${hasAnyCleared}`);
    console.log(`  verifications.length: ${verifications.length}`);
    
    if (verifications.length === 0) {
      // No checks reviewed, keep as PENDING
      backgroundCase.overallStatus = "PENDING";
      console.log(`  → Result: PENDING (no verifications submitted)`);
    } else if (hasAnyNotCleared) {
      // ANY check marked "Not Clear" = NEEDS_REVIEW
      backgroundCase.overallStatus = "COMPLETED_REVIEW";
      console.log(`  → Result: COMPLETED_REVIEW (at least one "Not Clear")`);
    } else {
      // ALL submitted checks are "Clear" = APPROVED
      backgroundCase.overallStatus = "COMPLETED_CLEAR";
      console.log(`  → Result: COMPLETED_CLEAR (all verdicts are "Clear")`);
    }

    // Re-derive overall score
    backgroundCase.overallScore = StatusDerivation.deriveOverallScore(backgroundCase.checks);
    backgroundCase.updatedAt = new Date().toISOString();

    console.log(`Updated case overall status to: ${backgroundCase.overallStatus}`);

    // Add timeline event
    const timelineEvent: TimelineEvent = {
      id: `evt-${Date.now()}`,
      timestamp: new Date().toISOString(),
      eventType: "STATUS_CHANGE",
      title: `Verification review submitted`,
      description: `Case status updated to ${backgroundCase.overallStatus}. ${verifications.length} check(s) reviewed.`,
      actor: submission.submittedBy || "system",
      metadata: { 
        verificationCount: verifications.length,
        newStatus: backgroundCase.overallStatus 
      }
    };
    backgroundCase.timeline.push(timelineEvent);

    // Save updated case
    CaseStorage.saveCase(backgroundCase);

    // 🆕 Send callback to Lever Lite to update candidate status in real-time
    if (backgroundCase.candidateId) {
      try {
        console.log(`📤 Sending BGV result to Lever Lite for candidate ${backgroundCase.candidateId}`);
        const leverLiteResponse = await axios.post(
          "http://localhost:5000/api/candidates/bgv-result",
          {
            candidateId: backgroundCase.candidateId,
            bgvStatus: backgroundCase.overallStatus,
            caseId: backgroundCase.caseId,
          },
          { timeout: 5000 }
        );
        console.log(`✅ Lever Lite callback successful:`, leverLiteResponse.data.message);
      } catch (callbackError: any) {
        console.error(`⚠️ Failed to send callback to Lever Lite:`, callbackError.message);
        // Don't fail the main request - callback is best-effort
      }
    }

    res.status(201).json({
      success: true,
      message: "Verification review submitted and case status updated",
      submission,
      updatedCase: backgroundCase
    });
  } catch (error: any) {
    console.error("Error saving verification submission:", error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/bgv-status/:candidateId
 * Get BGV status for a candidate (for Lever-Lite integration)
 */
router.get("/bgv-status/:candidateId", async (req: Request, res: Response) => {
  try {
    const { candidateId } = req.params;
    
    console.log(`Fetching BGV status for candidate: ${candidateId}`);
    
    // Find the case by candidateId
    const cases = CaseStorage.getAllCases();
    const backgroundCase = cases.find(c => c.candidateId === candidateId);
    
    if (!backgroundCase) {
      // No case found = PENDING status
      res.json({
        candidateId,
        bgvStatus: "PENDING",
        message: "No background check case found"
      });
      return;
    }
    
    // Map overallStatus to BGV status
    let bgvStatus = "PENDING";
    if (backgroundCase.overallStatus === "COMPLETED_CLEAR") {
      bgvStatus = "COMPLETED_CLEAR";
    } else if (backgroundCase.overallStatus === "COMPLETED_REVIEW") {
      bgvStatus = "COMPLETED_REVIEW";
    } else if (backgroundCase.overallStatus === "IN_PROGRESS") {
      bgvStatus = "IN_PROGRESS";
    }
    
    res.json({
      candidateId,
      bgvStatus,
      caseId: backgroundCase.caseId,
      overallStatus: backgroundCase.overallStatus,
      overallScore: backgroundCase.overallScore,
      updatedAt: backgroundCase.updatedAt
    });
  } catch (error: any) {
    console.error("Error fetching BGV status:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
