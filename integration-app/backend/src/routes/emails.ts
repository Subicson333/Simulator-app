import { Router, Request, Response } from "express";
import EmailHistoryService from "../services/EmailHistoryService";

const router = Router();

/**
 * GET /api/emails/history
 * Get all email records
 */
router.get("/history", (req: Request, res: Response) => {
  try {
    const emails = EmailHistoryService.getAll();
    res.json({
      success: true,
      count: emails.length,
      emails,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/emails/stats
 * Get email statistics
 */
router.get("/stats", (req: Request, res: Response) => {
  try {
    const stats = EmailHistoryService.getStats();
    res.json({
      success: true,
      stats,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/emails/candidate/:candidateId
 * Get emails for a specific candidate
 */
router.get("/candidate/:candidateId", (req: Request, res: Response) => {
  try {
    const { candidateId } = req.params;
    const emails = EmailHistoryService.getByCandidateId(candidateId);
    res.json({
      success: true,
      candidateId,
      count: emails.length,
      emails,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/emails/today
 * Get emails sent today
 */
router.get("/today", (req: Request, res: Response) => {
  try {
    const emails = EmailHistoryService.getSentToday();
    res.json({
      success: true,
      count: emails.length,
      emails,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
