"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fileStorage_1 = require("../utils/fileStorage");
const router = (0, express_1.Router)();
// Get settings
router.get('/', async (req, res) => {
    try {
        const settings = fileStorage_1.FileStorage.getSettings();
        if (!settings) {
            // Return empty settings template
            return res.json({
                jiraBaseUrl: '',
                jiraUserEmail: '',
                jiraApiToken: '',
                jiraProjectKey: '',
                jiraIssueTypeOnboarding: 'New Hire Onboarding Request',
                teamsWebhookUrl: '',
                notifyMode: 'log',
            });
        }
        res.json({
            jiraBaseUrl: settings.jiraBaseUrl || '',
            jiraUserEmail: settings.jiraUserEmail || '',
            jiraApiToken: settings.jiraApiToken || '',
            jiraProjectKey: settings.jiraProjectKey || '',
            jiraIssueTypeOnboarding: settings.jiraIssueTypeOnboarding || 'New Hire Onboarding Request',
            teamsWebhookUrl: settings.teamsWebhookUrl || '',
            notifyMode: settings.notifyMode || 'log',
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});
// Save settings
router.post('/', async (req, res) => {
    try {
        const { jiraBaseUrl, jiraUserEmail, jiraApiToken, jiraProjectKey, jiraIssueTypeOnboarding, teamsWebhookUrl, notifyMode, } = req.body;
        fileStorage_1.FileStorage.saveSettings({
            jiraBaseUrl,
            jiraUserEmail,
            jiraApiToken,
            jiraProjectKey,
            jiraIssueTypeOnboarding: jiraIssueTypeOnboarding || 'New Hire Onboarding Request',
            teamsWebhookUrl,
            notifyMode: notifyMode || 'log',
        });
        res.json({
            success: true,
            message: 'Settings saved successfully',
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to save settings' });
    }
});
exports.default = router;
//# sourceMappingURL=settings.js.map