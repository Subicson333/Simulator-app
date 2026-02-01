/**
 * Outlook Orientation Types
 * 
 * TypeScript type definitions for the Outlook-based orientation scheduling feature.
 * These types are shared between backend and frontend for type safety.
 */

/**
 * Orientation scheduling status enum
 */
export enum OrientationSchedulingStatus {
  PENDING = 'pending',        // Waiting to be scheduled (7 days before start)
  SCHEDULED = 'scheduled',    // Successfully assigned to orientation session
  FAILED = 'failed',          // Scheduling attempt failed
  FULL = 'full'               // Session was at capacity
}

/**
 * Outlook orientation session interface
 * Represents a calendar event in PX Ops Outlook calendar
 */
export interface OutlookOrientationSession {
  id: string;
  subject: string;
  startDate: string;          // ISO 8601 format
  startTimeZone: string;
  endDate: string;            // ISO 8601 format
  endTimeZone: string;
  location?: string;
  organizer: {
    name?: string;
    address: string;
  };
  teamsLink?: string;
  capacity: SessionCapacity;
  attendeeCount: number;
}

/**
 * Session capacity information
 */
export interface SessionCapacity {
  current: number;            // Current number of attendees
  max: number;                // Maximum capacity (from config)
  available: number;          // Available slots (max - current)
  isFull: boolean;            // True if current >= max
  isNearCapacity: boolean;    // True if current >= 80% of max
}

/**
 * Orientation scheduling record
 * Stored in database (file-based storage)
 */
export interface OutlookOrientationScheduling {
  id: string;
  hire_id: string;
  hire_name: string;
  hire_email: string;
  start_date: string;                    // YYYY-MM-DD format
  orientation_date: string;              // Calculated: start_date - advance_days
  schedule_trigger_date: string;         // Date to trigger scheduling
  status: OrientationSchedulingStatus;
  orientation_session_id: string | null; // Outlook calendar event ID
  outlook_event_id: string | null;       // Same as orientation_session_id
  teams_meeting_link?: string;           // Microsoft Teams meeting URL
  capacity_at_scheduling?: {
    current: number;
    max: number;
    available: number;
  };
  created_at: string;                    // ISO 8601 timestamp
  scheduled_at?: string;                 // ISO 8601 timestamp
  updated_at: string;                    // ISO 8601 timestamp
  error_message?: string;                // Error details if failed
  retry_count?: number;                  // Number of scheduling attempts
  last_retry_at?: string;                // Timestamp of last retry
}

/**
 * Capacity alert interface
 * Represents a session that is full or near capacity
 */
export interface CapacityAlert {
  sessionId: string;
  subject: string;
  startDate: string;
  currentAttendees: number;
  maxCapacity: number;
  availableSlots: number;
  isFull: boolean;
  isNearCapacity: boolean;
}

/**
 * Orientation scheduling result
 * Returned from scheduling operations
 */
export interface OrientationSchedulingResult {
  success: boolean;
  hireId: string;
  hireName: string;
  orientationDate: string;
  sessionId?: string;
  eventId?: string;
  teamsLink?: string;
  capacity?: SessionCapacity;
  error?: string;
  warning?: string;
}

/**
 * Job run statistics
 * Statistics from orientation scheduling job execution
 */
export interface JobRunStatistics {
  runDate: string;
  startTime: string;
  endTime: string;
  durationMs: number;
  totalProcessed: number;
  successful: number;
  failed: number;
  errors: string[];
}

/**
 * Database statistics
 * Overall statistics about orientation scheduling
 */
export interface DatabaseStatistics {
  total: number;
  pending: number;
  scheduled: number;
  failed: number;
  full: number;
  successRate: string;
}

/**
 * API Response: Get sessions
 */
export interface GetSessionsResponse {
  success: boolean;
  count: number;
  sessions: OutlookOrientationSession[];
}

/**
 * API Response: Get hire scheduling status
 */
export interface GetHireStatusResponse {
  success: boolean;
  hireId: string;
  count: number;
  latestStatus: OrientationSchedulingStatus;
  records: OutlookOrientationScheduling[];
}

/**
 * API Response: Retry scheduling
 */
export interface RetrySchedulingResponse {
  success: boolean;
  result: OrientationSchedulingResult;
}

/**
 * API Response: Get capacity alerts
 */
export interface GetCapacityAlertsResponse {
  success: boolean;
  count: number;
  alerts: CapacityAlert[];
}

/**
 * API Response: Get statistics
 */
export interface GetStatisticsResponse {
  success: boolean;
  configured: boolean;
  config: {
    advanceDays: number;
    maxCapacity: number;
    calendarEmail: string;
  };
  database: DatabaseStatistics;
  job: {
    isRunning: boolean;
    lastRun: JobRunStatistics | null;
  };
}

/**
 * API Response: Run scheduling job
 */
export interface RunJobResponse {
  success: boolean;
  message: string;
  stats: JobRunStatistics;
}

/**
 * API Response: Test authentication
 */
export interface TestAuthResponse {
  success: boolean;
  message: string;
  config?: {
    tenantId: string;
    clientId: string;
    calendarEmail: string;
  };
}

/**
 * API Response: Get upcoming orientations
 */
export interface GetUpcomingResponse {
  success: boolean;
  count: number;
  daysAhead: number;
  orientations: OutlookOrientationScheduling[];
}

/**
 * API Response: Get all records
 */
export interface GetRecordsResponse {
  success: boolean;
  count: number;
  records: OutlookOrientationScheduling[];
}

/**
 * API Error Response
 */
export interface ApiErrorResponse {
  error: string;
  message: string;
  hireId?: string;
}

/**
 * Helper function to get status display name
 */
export function getStatusDisplayName(status: OrientationSchedulingStatus): string {
  switch (status) {
    case OrientationSchedulingStatus.PENDING:
      return 'Pending';
    case OrientationSchedulingStatus.SCHEDULED:
      return 'Scheduled';
    case OrientationSchedulingStatus.FAILED:
      return 'Failed';
    case OrientationSchedulingStatus.FULL:
      return 'Full';
    default:
      return 'Unknown';
  }
}

/**
 * Helper function to get status color/variant
 */
export function getStatusColor(status: OrientationSchedulingStatus): string {
  switch (status) {
    case OrientationSchedulingStatus.PENDING:
      return 'yellow';
    case OrientationSchedulingStatus.SCHEDULED:
      return 'green';
    case OrientationSchedulingStatus.FAILED:
      return 'red';
    case OrientationSchedulingStatus.FULL:
      return 'orange';
    default:
      return 'gray';
  }
}

/**
 * Helper function to format date for display
 */
export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateString;
  }
}

/**
 * Helper function to format datetime for display
 */
export function formatDateTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return dateString;
  }
}

export default {
  OrientationSchedulingStatus,
  getStatusDisplayName,
  getStatusColor,
  formatDate,
  formatDateTime
};
