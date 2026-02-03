import { Router, Request, Response } from 'express';
import { RunLogsService } from '../services/RunLogsService';
import { MappingService } from '../services/MappingService';
import { JiraService } from '../services/JiraService';

const router = Router();

// Get run logs
router.get('/', async (req: Request, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const logs = await RunLogsService.getRunLogs(limit);

    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch run logs' });
  }
});

// Get specific run log
router.get('/:runId', async (req: Request, res: Response) => {
  try {
    const { runId } = req.params;
    const log = await RunLogsService.getRunLogById(runId);

    if (!log) {
      return res.status(404).json({ error: 'Run log not found' });
    }

    res.json(log);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch run log' });
  }
});

// Retry a failed run
router.post('/:runId/retry', async (req: Request, res: Response) => {
  try {
    const { runId } = req.params;
    const log = await RunLogsService.getRunLogById(runId);

    if (!log) {
      return res.status(404).json({ error: 'Run log not found' });
    }

    if (log.status === 'success') {
      return res.status(400).json({ error: 'Cannot retry a successful run' });
    }

    // Use the stored payload and apply current mapping
    const payload = log.payload;

    try {
      const jiraResult = await JiraService.createIssue(payload);

      const newLog = await RunLogsService.createRunLog(
        payload,
        'success',
        jiraResult.key,
        undefined,
        jiraResult
      );

      res.json({
        runId: newLog.runId,
        onboardingIssueKey: jiraResult.key,
        status: 'success',
      });
    } catch (jiraError: any) {
      const newLog = await RunLogsService.createRunLog(
        payload,
        'failed',
        undefined,
        jiraError.message
      );

      res.status(400).json({
        runId: newLog.runId,
        status: 'failed',
        error: jiraError.message,
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retry run' });
  }
});

export default router;
