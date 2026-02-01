/**
 * Orientation Capacity Alert Component
 * 
 * Alert banner that displays when orientation sessions are full or near capacity.
 * Shows a warning message with:
 * - Number of sessions at/near capacity
 * - Call to action button to request additional sessions
 * - Dismissible for current session
 * 
 * Features:
 * - Auto-fetches capacity alerts on mount
 * - Displays prominent warning banner
 * - "Request Additional Session" button (could trigger email to PX Ops)
 * - Can be dismissed (stored in session storage)
 */

import React, { useEffect, useState } from 'react';
import { outlookOrientationApi } from '../api/outlookOrientationApi';
import { CapacityAlert } from '../types/outlookOrientation.types';

const OrientationCapacityAlert: React.FC = () => {
  const [alerts, setAlerts] = useState<CapacityAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    // Check if alert was dismissed in this session
    const wasDismissed = sessionStorage.getItem('orientationAlertDismissed') === 'true';
    setDismissed(wasDismissed);

    if (!wasDismissed) {
      fetchAlerts();
    }
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const response = await outlookOrientationApi.getCapacityAlerts();
      setAlerts(response.alerts);
    } catch (err) {
      console.error('Error fetching capacity alerts:', err);
      // Don't show error - this is a non-critical feature
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('orientationAlertDismissed', 'true');
  };

  const handleRequestSession = () => {
    // TODO: Implement email to PX Ops or open a modal
    alert('Request additional session functionality would be implemented here.\n\nThis could:\n- Send email to PX Ops team\n- Create a JIRA ticket\n- Open a form modal');
  };

  // Don't show anything if loading, dismissed, or no alerts
  if (loading || dismissed || alerts.length === 0) {
    return null;
  }

  const fullSessions = alerts.filter(a => a.isFull);
  const nearCapacitySessions = alerts.filter(a => !a.isFull && a.isNearCapacity);

  return (
    <div className="mb-6 rounded-lg bg-orange-50 border-2 border-orange-400 p-4 shadow-md">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg
            className="h-6 w-6 text-orange-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <div className="ml-3 flex-1">
          <h3 className="text-lg font-semibold text-orange-900">
            Orientation Sessions Capacity Alert
          </h3>

          <div className="mt-2 text-sm text-orange-800">
            {fullSessions.length > 0 && (
              <p className="font-medium">
                {fullSessions.length} session{fullSessions.length !== 1 ? 's are' : ' is'} at full capacity ({fullSessions[0]?.maxCapacity} attendees)
              </p>
            )}
            {nearCapacitySessions.length > 0 && (
              <p className={fullSessions.length > 0 ? 'mt-1' : 'font-medium'}>
                {nearCapacitySessions.length} session{nearCapacitySessions.length !== 1 ? 's are' : ' is'} near capacity (&gt;80% full)
              </p>
            )}
            
            <p className="mt-2">
              New hires may not be automatically assigned to orientation. Please review the schedule and consider adding additional sessions.
            </p>
          </div>

          <div className="mt-4 flex items-center space-x-3">
            <button
              onClick={handleRequestSession}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              <svg
                className="-ml-1 mr-2 h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Request Additional Session
            </button>

            <button
              onClick={handleDismiss}
              className="text-sm font-medium text-orange-800 hover:text-orange-900 underline"
            >
              Dismiss for now
            </button>
          </div>

          {/* List of affected sessions */}
          <div className="mt-4 border-t border-orange-200 pt-3">
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-orange-900 hover:text-orange-800">
                View affected sessions ({alerts.length})
              </summary>
              <ul className="mt-2 space-y-2">
                {alerts.map((alert) => (
                  <li key={alert.sessionId} className="flex items-center justify-between py-1">
                    <span className="text-orange-800">
                      {alert.subject} - {new Date(alert.startDate).toLocaleDateString()}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      alert.isFull
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {alert.currentAttendees}/{alert.maxCapacity}
                      {alert.isFull ? ' FULL' : ' Near Capacity'}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>

        <div className="ml-4 flex-shrink-0">
          <button
            onClick={handleDismiss}
            className="inline-flex rounded-md text-orange-400 hover:text-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
          >
            <span className="sr-only">Dismiss</span>
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrientationCapacityAlert;
