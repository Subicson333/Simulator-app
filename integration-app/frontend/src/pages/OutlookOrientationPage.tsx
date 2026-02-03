/**
 * Outlook Orientation Page
 * 
 * Main page for managing Outlook-based orientation scheduling.
 * 
 * Features:
 * - Capacity alerts at the top
 * - Upcoming orientation sessions dashboard
 * - Statistics panel
 * - Manual job trigger button (admin)
 * - Test authentication button
 */

import React, { useEffect, useState } from 'react';
import OrientationDashboard from '../components/OrientationDashboard';
import OrientationCapacityAlert from '../components/OrientationCapacityAlert';
import { outlookOrientationApi } from '../api/outlookOrientationApi';
import { GetStatisticsResponse } from '../types/outlookOrientation.types';

const OutlookOrientationPage: React.FC = () => {
  const [stats, setStats] = useState<GetStatisticsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [runningJob, setRunningJob] = useState<boolean>(false);
  const [testingAuth, setTestingAuth] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoadingStats(true);
      const response = await outlookOrientationApi.getStatistics();
      setStats(response);
    } catch (err: any) {
      console.error('Error fetching statistics:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleRunJob = async () => {
    if (!confirm('Are you sure you want to manually trigger the orientation scheduling job?\n\nThis will process all pending orientations immediately.')) {
      return;
    }

    try {
      setRunningJob(true);
      setMessage(null);
      const response = await outlookOrientationApi.runSchedulingJob();
      setMessage({
        type: 'success',
        text: `Job completed! Processed: ${response.stats.totalProcessed}, Successful: ${response.stats.successful}, Failed: ${response.stats.failed}`
      });
      await fetchStatistics(); // Refresh stats
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to run job'
      });
    } finally {
      setRunningJob(false);
    }
  };

  const handleTestAuth = async () => {
    try {
      setTestingAuth(true);
      setMessage(null);
      const response = await outlookOrientationApi.testAuthentication();
      setMessage({
        type: response.success ? 'success' : 'error',
        text: response.message
      });
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Authentication test failed'
      });
    } finally {
      setTestingAuth(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Outlook Orientation Scheduling
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Manage orientation sessions and new hire assignments via PX Ops Outlook calendar
          </p>
        </div>

        {/* Message Banner */}
        {message && (
          <div className={`mb-6 rounded-lg p-4 ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' :
            message.type === 'error' ? 'bg-red-50 border border-red-200' :
            'bg-blue-50 border border-blue-200'
          }`}>
            <div className="flex">
              <div className="flex-shrink-0">
                {message.type === 'success' ? (
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : message.type === 'error' ? (
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <div className="ml-3 flex-1">
                <p className={`text-sm ${
                  message.type === 'success' ? 'text-green-800' :
                  message.type === 'error' ? 'text-red-800' :
                  'text-blue-800'
                }`}>
                  {message.text}
                </p>
              </div>
              <button
                onClick={() => setMessage(null)}
                className="ml-3 flex-shrink-0"
              >
                <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Capacity Alerts */}
        <OrientationCapacityAlert />

        {/* Statistics and Actions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Statistics Panel */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h2>
            
            {loadingStats ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : stats ? (
              <div>
                {/* Configuration Status */}
                <div className="mb-6">
                  <div className="flex items-center">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      stats.configured ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {stats.configured ? '✓ Configured' : '⚠ Not Configured'}
                    </span>
                    {stats.configured && (
                      <span className="ml-3 text-sm text-gray-600">
                        {stats.config.calendarEmail}
                      </span>
                    )}
                  </div>
                  {stats.configured && (
                    <div className="mt-2 text-sm text-gray-600">
                      Orientation scheduled {stats.config.advanceDays} days before start date • Max capacity: {stats.config.maxCapacity} per session
                    </div>
                  )}
                </div>

                {/* Database Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-2xl font-bold text-gray-900">{stats.database.total}</div>
                    <div className="text-xs text-gray-500 uppercase mt-1">Total</div>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-4">
                    <div className="text-2xl font-bold text-yellow-900">{stats.database.pending}</div>
                    <div className="text-xs text-yellow-700 uppercase mt-1">Pending</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="text-2xl font-bold text-green-900">{stats.database.scheduled}</div>
                    <div className="text-xs text-green-700 uppercase mt-1">Scheduled</div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <div className="text-2xl font-bold text-red-900">{stats.database.failed}</div>
                    <div className="text-xs text-red-700 uppercase mt-1">Failed</div>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="text-2xl font-bold text-blue-900">{stats.database.successRate}</div>
                    <div className="text-xs text-blue-700 uppercase mt-1">Success Rate</div>
                  </div>
                </div>

                {/* Last Job Run */}
                {stats.job.lastRun && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Last Job Run</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Run Date:</span>
                        <span className="ml-2 font-medium">{stats.job.lastRun.runDate}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Duration:</span>
                        <span className="ml-2 font-medium">{(stats.job.lastRun.durationMs / 1000).toFixed(2)}s</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Processed:</span>
                        <span className="ml-2 font-medium">{stats.job.lastRun.totalProcessed}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Successful:</span>
                        <span className="ml-2 font-medium text-green-600">{stats.job.lastRun.successful}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500">Failed to load statistics</p>
            )}
          </div>

          {/* Actions Panel */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Actions</h2>
            
            <div className="space-y-3">
              <button
                onClick={handleTestAuth}
                disabled={testingAuth}
                className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {testingAuth ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Testing...
                  </>
                ) : (
                  <>
                    <svg className="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Test Authentication
                  </>
                )}
              </button>

              <button
                onClick={handleRunJob}
                disabled={runningJob || stats?.job.isRunning}
                className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {runningJob || stats?.job.isRunning ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Running Job...
                  </>
                ) : (
                  <>
                    <svg className="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Run Scheduling Job
                  </>
                )}
              </button>

              <button
                onClick={fetchStatistics}
                disabled={loadingStats}
                className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
              >
                <svg className="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Statistics
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                The scheduling job runs automatically every day at 7:00 AM to process pending orientations.
              </p>
            </div>
          </div>
        </div>

        {/* Orientation Sessions Dashboard */}
        <OrientationDashboard />
      </div>
    </div>
  );
};

export default OutlookOrientationPage;
