// In-memory storage fallback for when MongoDB is unavailable
export class InMemoryStorage {
  private settings: any = {
    jiraBaseUrl: '',
    jiraUserEmail: '',
    jiraApiToken: '',
    jiraProjectKey: '',
    jiraIssueTypeOnboarding: 'New Hire Onboarding Request',
    teamsWebhookUrl: '',
    notifyMode: 'log' as 'teams' | 'log',
  };

  private mappings: Map<string, any> = new Map();
  private runLogs: Map<string, any> = new Map();

  // Settings
  getSettings() {
    return this.settings;
  }

  updateSettings(newSettings: any) {
    this.settings = { ...this.settings, ...newSettings };
    return this.settings;
  }

  // Mappings
  getAllMappings() {
    return Array.from(this.mappings.values());
  }

  saveMappings(mappings: any[]) {
    this.mappings.clear();
    mappings.forEach((m) => this.mappings.set(m.id, m));
    return mappings;
  }

  getMapping(id: string) {
    return this.mappings.get(id);
  }

  updateMapping(id: string, data: any) {
    const existing = this.mappings.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...data };
    this.mappings.set(id, updated);
    return updated;
  }

  deleteMapping(id: string) {
    this.mappings.delete(id);
  }

  // Run Logs
  getRunLogs(limit: number = 50) {
    return Array.from(this.runLogs.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  addRunLog(log: any) {
    this.runLogs.set(log.runId, log);
    return log;
  }

  getRunLog(runId: string) {
    return this.runLogs.get(runId);
  }
}

export const memoryStore = new InMemoryStorage();
