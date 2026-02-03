import { Router, Request, Response } from 'express';
import { FileStorage } from '../utils/fileStorage';

const router = Router();

// Get settings
router.get('/', async (req: Request, res: Response) => {
  try {
    const settings = FileStorage.getSettings();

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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Save settings
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      jiraBaseUrl,
      jiraUserEmail,
      jiraApiToken,
      jiraProjectKey,
      jiraIssueTypeOnboarding,
      teamsWebhookUrl,
      notifyMode,
    } = req.body;

    FileStorage.saveSettings({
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

export default router;
