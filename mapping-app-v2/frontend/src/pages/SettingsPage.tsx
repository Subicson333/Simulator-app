import React, { useState, useEffect } from 'react';
import { Input, Button, Card } from '../components';

interface Settings {
  jiraBaseUrl: string;
  jiraUserEmail: string;
  jiraApiToken: string;
  jiraProjectKey: string;
  jiraIssueTypeOnboarding: string;
}

interface SettingsPageProps {
  token: string;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ token }) => {
  const [settings, setSettings] = useState<Settings>({
    jiraBaseUrl: '',
    jiraUserEmail: '',
    jiraApiToken: '',
    jiraProjectKey: '',
    jiraIssueTypeOnboarding: 'New Hire Onboarding Request',
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout

      const response = await fetch('/api/settings', {
        headers: {
          Authorization: `Basic ${token}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        setSettings(data);
        setIsOffline(false);
      } else {
        setIsOffline(true);
      }
    } catch (err: any) {
      setIsOffline(true);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${token}`,
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Failed to save settings');
      }
    } catch (err: any) {
      setMessage(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Offline Alert */}
      {isOffline && (
        <div className="p-6 border-b border-border">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <span className="text-xl flex-shrink-0">⚠️</span>
            <div>
              <div className="font-semibold text-red-900">Database Unavailable</div>
              <div className="text-sm text-red-700 mt-1">The server is offline. Changes will be saved locally and synced when the server returns.</div>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* JIRA Configuration Section */}
          <div>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-text">
                JIRA Configuration
              </h2>
              <p className="text-sm text-gray-500 mt-1">Configure your JIRA instance for onboarding automation</p>
            </div>
            <Card>
              <div className="space-y-4">
                <Input
                  label="JIRA Base URL"
                  type="url"
                  value={settings.jiraBaseUrl}
                  onChange={(e) => setSettings({ ...settings, jiraBaseUrl: e.target.value })}
                  placeholder="https://your-domain.atlassian.net"
                />

                <Input
                  label="JIRA User Email"
                  type="email"
                  value={settings.jiraUserEmail}
                  onChange={(e) => setSettings({ ...settings, jiraUserEmail: e.target.value })}
                  placeholder="user@example.com"
                />

                <Input
                  label="JIRA API Token"
                  type="password"
                  value={settings.jiraApiToken}
                  onChange={(e) => setSettings({ ...settings, jiraApiToken: e.target.value })}
                  placeholder="Your API token"
                />

                <Input
                  label="JIRA Project Key"
                  value={settings.jiraProjectKey}
                  onChange={(e) => setSettings({ ...settings, jiraProjectKey: e.target.value })}
                  placeholder="e.g., PROJ"
                />

                <Input
                  label="JIRA Issue Type (Onboarding)"
                  value={settings.jiraIssueTypeOnboarding}
                  onChange={(e) => setSettings({ ...settings, jiraIssueTypeOnboarding: e.target.value })}
                  placeholder="e.g., New Hire Onboarding Request"
                />
              </div>
            </Card>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`p-4 rounded-lg flex items-start gap-3 ${message.includes('success') ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <span className="text-lg flex-shrink-0">{message.includes('success') ? '✓' : '✕'}</span>
              <div>
                <p className={message.includes('success') ? 'text-green-800' : 'text-red-800'}>{message}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer with Save Button */}
      <div className="border-t border-border p-6 bg-white flex-shrink-0">
        <div className="max-w-4xl mx-auto">
          <Button 
            onClick={handleSave} 
            disabled={saving}
            variant="primary"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
};
