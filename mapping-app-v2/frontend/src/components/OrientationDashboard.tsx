/**
 * Orientation Dashboard Component
 * 
 * Displays upcoming orientation sessions from PX Ops Outlook calendar
 * with capacity information and attendee counts.
 * 
 * Features:
 * - List of upcoming orientation sessions (next 30 days)
 * - Real-time capacity indicators (X/15 attendees)
 * - Color-coded capacity status (green: available, yellow: near capacity, red: full)
 * - Teams meeting links
 * - Auto-refresh every 5 minutes
 */

import React, { useEffect, useState } from 'react';
import { outlookOrientationApi } from '../api/outlookOrientationApi';
import {
  OutlookOrientationSession,
  formatDateTime
} from '../types/outlookOrientation.types';

const OrientationDashboard: React.FC = () => {
  const [sessions, setSessions] = useState<OutlookOrientationSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Fetch sessions
  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await outlookOrientationApi.getSessions(30);
      setSessions(response.sessions);
      setLastRefresh(new Date());
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load orientation sessions');
      console.error('Error fetching sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();

    // Auto-refresh every 5 minutes
    const intervalId = setInterval(fetchSessions, 5 * 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  // Get capacity status color
  const getCapacityColor = (session: OutlookOrientationSession): string => {
    if (session.capacity.isFull) return 'bg-red-100 text-red-800 border-red-300';
    if (session.capacity.isNearCapacity) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-green-100 text-green-800 border-green-300';
  };

  // Get capacity status text
  const getCapacityStatus = (session: OutlookOrientationSession): string => {
    if (session.capacity.isFull) return 'FULL';
    if (session.capacity.isNearCapacity) return 'NEAR CAPACITY';
    return 'AVAILABLE';
  };

  if (loading && sessions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading orientation sessions...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading sessions</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              <button
                onClick={fetchSessions}
                className="mt-2 text-sm font-medium text-red-600 hover:text-red-500"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Upcoming Orientation Sessions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Next 30 days • Last updated: {lastRefresh.toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={fetchSessions}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <svg className={`-ml-1 mr-2 h-5 w-5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Sessions List */}
      <div className="divide-y divide-gray-200">
        {sessions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No orientation sessions scheduled</h3>
            <p className="mt-1 text-sm text-gray-500">
              No orientation sessions found in the next 30 days.
            </p>
          </div>
        ) : (
          sessions.map((session) => (
            <div key={session.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* Session Title */}
                  <h3 className="text-lg font-medium text-gray-900">
                    {session.subject}
                  </h3>

                  {/* Date and Time */}
                  <div className="mt-1 flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {formatDateTime(session.startDate)}
                  </div>

                  {/* Location */}
                  {session.location && (
                    <div className="mt-1 flex items-center text-sm text-gray-500">
                      <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {session.location}
                    </div>
                  )}

                  {/* Teams Link */}
                  {session.teamsLink && (
                    <div className="mt-2">
                      <a
                        href={session.teamsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                      >
                        <svg className="mr-1.5 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
                          <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
                        </svg>
                        Join Teams Meeting
                      </a>
                    </div>
                  )}
                </div>

                {/* Capacity Badge */}
                <div className="ml-4">
                  <div className={`inline-flex flex-col items-center px-4 py-2 rounded-lg border-2 ${getCapacityColor(session)}`}>
                    <div className="text-2xl font-bold">
                      {session.capacity.current}/{session.capacity.max}
                    </div>
                    <div className="text-xs font-semibold uppercase mt-1">
                      {getCapacityStatus(session)}
                    </div>
                    {session.capacity.available > 0 && (
                      <div className="text-xs mt-1">
                        {session.capacity.available} slot{session.capacity.available !== 1 ? 's' : ''} available
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default OrientationDashboard;
