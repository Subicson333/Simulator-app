import crypto from 'crypto';
import { FileStorage } from '../utils/fileStorage';

export interface IRunLog {
  id: string;
  runId: string;
  status: 'success' | 'failed';
  onboardingIssueKey?: string;
  error?: string;
  payloadHash: string;
  payload: Record<string, any>;
  jiraResponse?: Record<string, any>;
  timestamp: string;
}

export class RunLogsService {
  static generateRunId(): string {
    return `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  static generatePayloadHash(payload: Record<string, any>): string {
    return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  static async createRunLog(
    payload: Record<string, any>,
    status: 'success' | 'failed',
    onboardingIssueKey?: string,
    error?: string,
    jiraResponse?: Record<string, any>
  ): Promise<IRunLog> {
    const runId = this.generateRunId();
    const payloadHash = this.generatePayloadHash(payload);

    const logData = {
      runId,
      status,
      onboardingIssueKey,
      error,
      payloadHash,
      payload,
      jiraResponse,
    };

    const record = FileStorage.createRunLog(logData, runId);

    return {
      id: record.id,
      ...logData,
      timestamp: record.timestamp,
    };
  }

  static async getRunLogs(limit: number = 50): Promise<IRunLog[]> {
    return FileStorage.getRunLogs(limit) as IRunLog[];
  }

  static async getRunLogById(runId: string): Promise<IRunLog | null> {
    const log = FileStorage.getRunLogById(runId);
    return log as IRunLog | null;
  }

  static async getRunLogByIssueKey(issueKey: string): Promise<IRunLog | null> {
    const logs = await this.getRunLogs(100);
    return logs.find((log) => log.onboardingIssueKey === issueKey) || null;
  }

  static async updateRunLog(
    runId: string,
    updates: Partial<IRunLog>
  ): Promise<IRunLog | null> {
    const updated = FileStorage.updateRunLog(runId, updates);
    return updated as IRunLog | null;
  }
}

