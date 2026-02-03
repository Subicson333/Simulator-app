// Mapping App - Orientation Scheduling Routes
// File: backend/src/routes/orientation.ts

import { Router, Request, Response } from "express";
import { OrientationSchedulerService } from "../services/OrientationSchedulerService";
import { BackgroundSchedulerService } from "../services/BackgroundSchedulerService";

// Define the type locally since the external module doesn't exist
interface EnhancedHireEventPayload {
  payload: {
    candidate: {
      id: string;
      firstName: string;
      lastName: string;
      workEmail: string;
      location: string;
    };
    startDate: string;
  };
}

const router = Router();

/**
 * POST /api/orientation/schedule
 * Receive real-time start date and schedule orientation
 * Called by Lever Lite when Hired + start date confirmed
 */
router.post("/schedule", async (req: Request, res: Response) => {
  try {
    const payload: EnhancedHireEventPayload = req.body;

    // Validate payload
    if (!payload.payload.startDate) {
      console.warn("⚠️  Start date missing from payload - failing silently");
      return res.status(400).json({
        success: false,
        error: "Start date missing from payload",
      });
    }

    const { candidate, startDate } = payload.payload;

    // Schedule orientation (now async)
    const schedule = await OrientationSchedulerService.scheduleOrientation(
      candidate.id,
      `${candidate.firstName} ${candidate.lastName}`,
      candidate.workEmail,
      candidate.location,
      startDate,
      parseInt(process.env.ORIENTATION_OFFSET || "7", 10)
    );

    console.log(
      `✅ Orientation scheduled for ${candidate.firstName} ${candidate.lastName}`
    );

    return res.json({
      success: true,
      message: "Orientation scheduled",
      schedule,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("❌ Orientation scheduling error:", errorMsg);

    return res.status(500).json({
      success: false,
      error: errorMsg,
    });
  }
});

/**
 * GET /api/orientation/schedule/:scheduleId
 * Get orientation schedule details
 */
router.get("/schedule/:scheduleId", (req: Request, res: Response) => {
  const schedule = OrientationSchedulerService.getSchedule(
    req.params.scheduleId
  );

  if (!schedule) {
    return res.status(404).json({ error: "Schedule not found" });
  }

  return res.json({
    success: true,
    schedule,
  });
});

/**
 * GET /api/orientation/email-tracks/:candidateId
 * Get email tracking history for a candidate
 */
router.get("/email-tracks/:candidateId", (req: Request, res: Response) => {
  const tracks = OrientationSchedulerService.getEmailTracks(
    req.params.candidateId
  );

  return res.json({
    success: true,
    candidateId: req.params.candidateId,
    emailTracks: tracks,
    totalEmails: tracks.length,
    deliveredEmails: tracks.filter((t) => t.deliveryStatus === "delivered")
      .length,
    failedEmails: tracks.filter((t) => t.deliveryStatus === "failed").length,
  });
});

/**
 * GET /api/orientation/schedules
 * Get all orientation schedules (admin dashboard)
 */
router.get("/schedules", (req: Request, res: Response) => {
  const schedules = OrientationSchedulerService.getAllSchedules();

  return res.json({
    success: true,
    total: schedules.length,
    scheduled: schedules.filter((s) => s.status === "scheduled").length,
    emailSent: schedules.filter((s) => s.status === "email_sent").length,
    completed: schedules.filter((s) => s.status === "completed").length,
    failed: schedules.filter((s) => s.status === "failed").length,
    schedules,
  });
});

/**
 * POST /api/orientation/scheduler/start
 * Start background scheduler
 */
router.post("/scheduler/start", (req: Request, res: Response) => {
  BackgroundSchedulerService.startScheduler();
  const status = BackgroundSchedulerService.getSchedulerStatus();

  return res.json({
    success: true,
    message: "Scheduler started",
    status,
  });
});

/**
 * POST /api/orientation/scheduler/stop
 * Stop background scheduler
 */
router.post("/scheduler/stop", (req: Request, res: Response) => {
  BackgroundSchedulerService.stopScheduler();

  return res.json({
    success: true,
    message: "Scheduler stopped",
  });
});

/**
 * GET /api/orientation/scheduler/status
 * Get scheduler status
 */
router.get("/scheduler/status", (req: Request, res: Response) => {
  const status = BackgroundSchedulerService.getSchedulerStatus();

  return res.json({
    success: true,
    status,
  });
});

/**
 * POST /api/orientation/scheduler/reset
 * Reset scheduler (for testing)
 */
router.post("/scheduler/reset", (req: Request, res: Response) => {
  BackgroundSchedulerService.resetScheduler();

  return res.json({
    success: true,
    message: "Scheduler reset",
  });
});

export default router;
