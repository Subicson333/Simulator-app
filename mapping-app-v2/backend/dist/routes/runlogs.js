"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const RunLogsService_1 = require("../services/RunLogsService");
const JiraService_1 = require("../services/JiraService");
const router = (0, express_1.Router)();
// Get run logs
router.get('/', async (req, res) => {
    try {
        const limit = req.query.limit ? parseInt(req.query.limit) : 50;
        const logs = await RunLogsService_1.RunLogsService.getRunLogs(limit);
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch run logs' });
    }
});
// Get specific run log
router.get('/:runId', async (req, res) => {
    try {
        const { runId } = req.params;
        const log = await RunLogsService_1.RunLogsService.getRunLogById(runId);
        if (!log) {
            return res.status(404).json({ error: 'Run log not found' });
        }
        res.json(log);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch run log' });
    }
});
// Retry a failed run
router.post('/:runId/retry', async (req, res) => {
    try {
        const { runId } = req.params;
        const log = await RunLogsService_1.RunLogsService.getRunLogById(runId);
        if (!log) {
            return res.status(404).json({ error: 'Run log not found' });
        }
        if (log.status === 'success') {
            return res.status(400).json({ error: 'Cannot retry a successful run' });
        }
        // Use the stored payload and apply current mapping
        const payload = log.payload;
        try {
            const jiraResult = await JiraService_1.JiraService.createIssue(payload);
            const newLog = await RunLogsService_1.RunLogsService.createRunLog(payload, 'success', jiraResult.key, undefined, jiraResult);
            res.json({
                runId: newLog.runId,
                onboardingIssueKey: jiraResult.key,
                status: 'success',
            });
        }
        catch (jiraError) {
            const newLog = await RunLogsService_1.RunLogsService.createRunLog(payload, 'failed', undefined, jiraError.message);
            res.status(400).json({
                runId: newLog.runId,
                status: 'failed',
                error: jiraError.message,
            });
        }
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to retry run' });
    }
});
exports.default = router;
//# sourceMappingURL=runlogs.js.map