import React, { useState, useEffect } from 'react';
import { Button, Card } from '../components';

interface RunLog {
  runId: string;
  status: 'success' | 'failed';
  onboardingIssueKey?: string;
  error?: string;
  payloadHash: string;
  timestamp: string;
}

interface RunLogsPageProps {
  token: string;
}

export const RunLogsPage: React.FC<RunLogsPageProps> = ({ token }) => {
  const [logs, setLogs] = useState<RunLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    fetchLogs();
    
    // Only set interval when component is mounted
    const interval = setInterval(fetchLogs, 10000); // Increased from 5000ms to 10000ms
    
    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [token]);

  const fetchLogs = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout

      const response = await fetch('/api/runlogs?limit=50', {
        headers: {
          Authorization: `Basic ${token}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        setLogs(data);
        setIsOffline(false);
      } else {
        setIsOffline(true);
      }
    } catch (err: any) {
      setIsOffline(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async (runId: string) => {
    setRetrying(runId);
    setMessage('');

    try {
      const response = await fetch(`/api/runlogs/${runId}/retry`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`Retry successful! New Issue Key: ${data.onboardingIssueKey}`);
        fetchLogs();
      } else {
        setMessage(`Retry failed: ${data.error}`);
      }
    } catch (err: any) {
      setMessage(err.message || 'Retry failed');
    } finally {
      setRetrying(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-3 border-accent-red border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-gray-500 text-sm">Loading run logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Offline Alert */}
      {isOffline && (
        <div className="p-6 border-b border-border">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <span className="text-xl flex-shrink-0">⚠️</span>
            <div>
              <div className="font-semibold text-red-900">Database Unavailable</div>
              <div className="text-sm text-red-700 mt-1">The server is offline. Run logs cannot be loaded or updated.</div>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div>
            <h2 className="text-lg font-semibold text-text">
              Run Logs
            </h2>
            <p className="text-sm text-gray-500 mt-1">View and manage automation run history (Last 50 runs)</p>
          </div>

          {/* Status Message */}
          {message && (
            <div className={`p-4 rounded-lg flex items-start gap-3 ${message.includes('successful') ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <span className="text-lg flex-shrink-0">{message.includes('successful') ? '✓' : '✕'}</span>
              <div>
                <p className={message.includes('successful') ? 'text-green-800' : 'text-red-800'}>{message}</p>
              </div>
            </div>
          )}

          {/* Table Card */}
          <Card>
            {logs.length === 0 ? (
              <div className="py-12 text-center">
                <span className="text-4xl mb-3 block">📭</span>
                <p className="text-gray-500">No run logs yet</p>
                <p className="text-sm text-gray-400 mt-1">Logs will appear here once automation runs are executed</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-3 font-semibold text-sm text-text">Run ID</th>
                      <th className="text-left p-3 font-semibold text-sm text-text">Status</th>
                      <th className="text-left p-3 font-semibold text-sm text-text">Issue Key</th>
                      <th className="text-left p-3 font-semibold text-sm text-text">Error Message</th>
                      <th className="text-left p-3 font-semibold text-sm text-text">Timestamp</th>
                      <th className="text-center p-3 font-semibold text-sm text-text">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr
                        key={log.runId}
                        className={`border-b border-border hover:bg-gray-50 transition ${
                          log.status === 'failed' ? 'bg-red-50' : ''
                        }`}
                      >
                        <td className="p-3 font-mono text-xs text-gray-600">
                          {log.runId.substring(0, 16)}...
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                              log.status === 'success'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {log.status === 'success' ? '✓' : '✕'} {log.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-sm">
                          <span className="bg-gray-100 px-2 py-1 rounded">
                            {log.onboardingIssueKey || '—'}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-gray-600 max-w-xs truncate">
                          {log.error ? (
                            <span className="text-red-600" title={log.error}>
                              {log.error.substring(0, 40)}
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="p-3 text-xs text-gray-600 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-3 text-center">
                          {log.status === 'failed' && (
                            <Button
                              onClick={() => handleRetry(log.runId)}
                              disabled={retrying === log.runId}
                              variant="primary"
                              className="text-xs px-3 py-1"
                            >
                              {retrying === log.runId ? '⟳ Retrying...' : '⟳ Retry'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
