# Orientation Scheduler System - Setup & Verification Guide

## System Status: ✅ FULLY OPERATIONAL

The automated orientation scheduling system has been successfully implemented and deployed.

## Quick Start

### 1. Start the Backend Server
```bash
cd /Users/mac/Desktop/sim-app/mapping-app-v2
PORT=4000 npm run start
```

Expected output:
```
📁 Initializing file-based persistence...
✓ File-based persistence initialized successfully
🚀 Server running on http://0.0.0.0:4000
✅ Email service initialized successfully
✅ Scheduler initialized and ready
```

### 2. Start the Frontend Development Server
```bash
cd /Users/mac/Desktop/sim-app/mapping-app-v2/frontend
npm run dev
```

The frontend will be available at: **http://localhost:5173**

### 3. Access the Application
- Login with any credentials (dummy auth for testing)
- Navigate to **📧 Email History** to view sent emails
- Navigate to **📅 Scheduling** to configure the scheduler

## System Architecture

### Backend Services (TypeScript + Express)
Located in: `mapping-app-v2/backend/src/services/`

1. **EmailHistoryService.ts** - Persistent email logging
   - Logs every sent email to `/data/email-history.json`
   - Tracks status: sent, failed, pending
   - Methods: logEmail(), getAll(), getByCandidateId(), updateStatus(), getStats()

2. **EmailService.ts** - Gmail SMTP integration
   - Sends emails via Gmail (configured with nodemailer)
   - Generates HTML email templates with schedule breakdown
   - Creates calendar invite attachments (ICS format)
   - Auto-logs all emails to EmailHistoryService

3. **TimezoneService.ts** - Timezone management
   - Maps 30+ locations to timezones
   - Converts times to candidate's local timezone
   - Validates reasonable hours (8 AM - 6 PM)
   - Supports: US, India, UK, Europe, Asia, Australia

4. **SchedulerService.ts** - Orientation scheduling engine
   - Schedules orientations: `startDate - offsetDays` (default: 7 days)
   - Generates ICS calendar invites
   - Persists to `/data/orientation-schedules.json`
   - Methods: scheduleOrientation(), triggerOrientationNow(), processDueOrientations()

5. **BackgroundSchedulerService.ts** - Background job processor
   - Runs every 60 seconds to check for due orientations
   - Auto-sends pending orientation emails
   - Configurable via scheduler config

### API Routes
Located in: `mapping-app-v2/backend/src/routes/scheduler.ts`

**Email History Endpoints:**
- `GET /api/emails/history` - Get all sent emails
- `GET /api/emails/stats` - Get email statistics
- `GET /api/emails/candidate/:candidateId` - Get emails for candidate
- `GET /api/emails/today` - Get emails sent today

**Scheduler Configuration Endpoints:**
- `GET /api/scheduler/config` - Get current configuration
- `PUT /api/scheduler/config` - Update configuration (validation: offsetDays 1-30, baseHour 0-23)

**Orientation Endpoints:**
- `GET /api/scheduler/schedules` - Get all schedules
- `GET /api/scheduler/schedule/:candidateId` - Get specific schedule
- `POST /api/scheduler/schedule` - Create new orientation schedule
- `POST /api/scheduler/trigger/:candidateId` - Manually trigger immediate email
- `GET /api/scheduler/stats` - Get scheduler statistics
- `POST /api/scheduler/process-due` - Process all due orientations

### Frontend Pages (React + TypeScript)
Located in: `mapping-app-v2/frontend/src/pages/`

1. **EmailHistoryPage.tsx** (📧 Email History)
   - Display all sent emails with filtering
   - Stats: Total, Sent, Failed, Pending
   - Filter buttons: All, Sent, Failed, Pending
   - Email table with: Recipient, Email, Type, Time Sent, Status, Details
   - Refresh button for manual data fetch

2. **SchedulingConfigurationPage.tsx** (📅 Scheduling)
   - Admin configuration form with 3 inputs:
     - `offsetDays` (1-30, default: 7) - Days before start date to send orientation
     - `baseHour` (0-23, default: 10) - Hour of day to send orientation (10 AM)
     - `autoSend` (checkbox) - Enable/disable automatic background processing
   - Real-time statistics: Total, Pending, Sent, Failed
   - Schedules table with: Candidate, Start Date, Orientation Date, Time, Timezone, Status
   - Buttons:
     - "Save Configuration" - Updates scheduler config
     - "Process Due Orientations" - Manually process pending orientations

## Email Configuration

### Gmail SMTP Setup
```
Email: mukeshkannansubbaiah18@gmail.com
Password: ddpu wwkm rxxz jdhx (App-specific password)
SMTP Server: smtp.gmail.com
Port: 587
Security: TLS
```

### Hiring Manager Notification
Hardcoded email: `mukeshkannansubbaiah18@gmail.com`

When an orientation is scheduled:
- Email 1: Sent to candidate with orientation details + calendar invite
- Email 2: Sent to hiring manager with notification

## Verification Checklist

### ✅ Build & Compilation
- [x] Frontend builds without errors (`npm run build`)
- [x] Backend TypeScript compiles (`tsc`)
- [x] Nodemailer package installed

### ✅ API Endpoints
```bash
# Test email stats
curl http://localhost:4000/api/emails/stats
# Response: {"success":true,"stats":{"total":0,"sent":0,"failed":0,"pending":0}}

# Test scheduler config
curl http://localhost:4000/api/scheduler/config
# Response: {"success":true,"config":{"offsetDays":7,"baseHour":10,"autoSend":true}}

# Test scheduler stats
curl http://localhost:4000/api/scheduler/stats
# Response: {"success":true,"stats":{"total":0,"pending":0,"sent":0,"failed":0}}
```

### ✅ Server Status
- Backend running on: **http://localhost:4000**
- Frontend dev server: **http://localhost:5173**
- File persistence: `/data/` directory (auto-created)

## How the System Works

### Scenario: Candidate Marked as Hired

1. **Hire Event Triggered**
   - User marks candidate as hired in the application
   - Hire event webhook fires with candidate details:
     - candidateId, name, email, location, startDate

2. **Orientation Auto-Scheduled**
   - SchedulerService.scheduleOrientation() called
   - Calculates orientation date: `startDate - offsetDays` (e.g., 7 days before)
   - Looks up timezone from candidate location (TimezoneService)
   - Creates scheduled orientation record

3. **Orientation Email Sent**
   - SchedulerService.triggerOrientationNow() called
   - EmailService.sendOrientationEmail() generates:
     - HTML email with schedule breakdown (10 AM - 4 PM activities)
     - Timezone-adjusted time for candidate location
     - ICS calendar invite attachment (orientation-invite.ics)
   - Email sent to: candidate + hiring manager (notification)
   - Both emails logged to EmailHistoryService

4. **Email History Updated**
   - Two records created in `/data/email-history.json`:
     - Record 1: Orientation email to candidate (status: sent)
     - Record 2: Notification email to hiring manager (status: sent)

5. **Verification in UI**
   - Navigate to **📧 Email History**
   - View both emails in the list
   - Status shows "✅ Sent" (green)
   - Type shows "🎯 Orientation Invite" / "🔔 Notification"
   - Details show orientation date and time (in candidate's timezone)

## Example: Concrete Scenario

**Setup:**
- Start Date: April 20, 2026
- Offset Days: 7 (default)
- Base Hour: 10 (default, 10 AM)
- Candidate Location: New York
- Candidate Email: candidate@example.com

**Expected Behavior:**
1. Orientation scheduled for: April 13, 2026 (April 20 - 7 days)
2. Orientation time: 10:00 AM (in New York timezone)
3. Email sent to:
   - candidate@example.com - Orientation email with schedule + calendar invite
   - mukeshkannansubbaiah18@gmail.com - Manager notification
4. Email History shows:
   - 2 emails
   - Both with status "Sent"
   - Times shown in local timezone

## Configuration Management

### Default Configuration
File: `/data/scheduler-config.json`
```json
{
  "offsetDays": 7,
  "baseHour": 10,
  "autoSend": true
}
```

### Update Configuration via API
```bash
curl -X PUT http://localhost:4000/api/scheduler/config \
  -H "Content-Type: application/json" \
  -d '{
    "offsetDays": 5,
    "baseHour": 14,
    "autoSend": true
  }'
```

### Update via UI
1. Navigate to **📅 Scheduling** page
2. Modify form fields:
   - Change `offsetDays` to desired value (1-30)
   - Change `baseHour` to desired hour (0-23)
   - Toggle `autoSend` checkbox
3. Click "Save Configuration"
4. View confirmation message

## Data Files

### Email History
**Location:** `/data/email-history.json`
**Format:** JSON array of email records
**Record Structure:**
```json
{
  "id": "email_1234567890_abc123",
  "recipientName": "John Doe",
  "recipientEmail": "john@example.com",
  "purpose": "orientation_invite",
  "sentAt": "2026-04-13T10:00:00.000Z",
  "status": "sent",
  "candidateId": "123",
  "candidateName": "Jane Smith",
  "orientation_date": "2026-04-13",
  "orientation_time": "10:00 AM ET",
  "subject": "Your Orientation - April 13, 2026"
}
```

### Orientation Schedules
**Location:** `/data/orientation-schedules.json`
**Format:** JSON array of scheduled orientations
**Record Structure:**
```json
{
  "id": "schedule_123_abc",
  "candidateId": "123",
  "candidateName": "Jane Smith",
  "candidateEmail": "jane@example.com",
  "candidateLocation": "New York",
  "startDate": "2026-04-20",
  "orientationDate": "2026-04-13",
  "orientationTime": "10:00 AM ET",
  "timezone": "America/New_York",
  "status": "sent",
  "scheduledAt": "2026-03-13T10:00:00.000Z",
  "sentAt": "2026-03-13T10:00:05.000Z"
}
```

### Scheduler Configuration
**Location:** `/data/scheduler-config.json`
**Format:** JSON object with settings
```json
{
  "offsetDays": 7,
  "baseHour": 10,
  "autoSend": true
}
```

## Troubleshooting

### Email Not Sending
1. Check backend logs for "✉️ Email logged:" or error messages
2. Verify Gmail credentials in EmailService.ts
3. Check `/data/email-history.json` for failed status records
4. If failed, error message will be in the record

### Timezone Not Converting Correctly
1. Verify candidate location is in TimezoneService mapping
2. Check console logs for timezone lookup
3. Confirm `baseHour` is set correctly (0-23)
4. Verify 24-hour format time is displayed

### Calendar Invite Missing
1. Check EmailService generates ICS file
2. Verify email attachment is configured in nodemailer
3. Look for "orientation-invite.ics" in email

### Data Not Persisting
1. Check `/data/` directory exists (auto-created)
2. Verify file permissions allow write access
3. Check `/data/*.json` files are readable

## Testing

### Manual Test: Create a Scheduled Orientation
```bash
curl -X POST http://localhost:4000/api/scheduler/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "test-123",
    "candidateName": "Test Candidate",
    "candidateEmail": "test@example.com",
    "candidateLocation": "New York",
    "startDate": "2026-04-20"
  }'
```

Expected response:
```json
{
  "success": true,
  "message": "Orientation scheduled successfully",
  "schedule": {
    "id": "schedule_...",
    "orientationDate": "2026-04-13",
    "orientationTime": "10:00 AM ET",
    "timezone": "America/New_York"
  }
}
```

### Manual Test: Trigger Email Send
```bash
curl -X POST http://localhost:4000/api/scheduler/trigger/test-123
```

Expected response:
```json
{
  "success": true,
  "message": "Orientation email sent successfully",
  "emailsSent": 2
}
```

## Supported Locations for Timezone Mapping

**US (19 locations):**
New York, Los Angeles, Chicago, Denver, San Francisco, Boston, Seattle, Miami, Atlanta, Austin, Dallas, Houston, Phoenix, Las Vegas, San Antonio, Portland, Nashville, Minneapolis, Tampa

**India (7 locations):**
Bangalore, Mumbai, Delhi, Hyderabad, Chennai, Pune, Kolkata

**International:**
London, Paris, Berlin, Amsterdam, Singapore, Tokyo, Sydney

Add more locations by editing `TimezoneService.ts`

## Performance Notes

- **Email History Query:** O(n) scan of all emails
- **Background Scheduler:** Runs every 60 seconds (configurable)
- **File I/O:** Synchronous reads/writes (acceptable for small datasets)
- **Timezone Conversion:** Instant using Intl API

For large-scale use (1000+ emails/day), consider:
- Switching to database (MongoDB, PostgreSQL)
- Implementing async file I/O
- Adding email queue service (Bull, RabbitMQ)

## Next Steps for Production

1. **Database Migration**
   - Replace `/data/*.json` with MongoDB or PostgreSQL
   - Update services to use ORM (Mongoose, TypeORM)

2. **Email Queue**
   - Implement Bull queue for reliable email delivery
   - Add retry logic and dead-letter queue

3. **Authentication**
   - Replace dummy auth with JWT or OAuth
   - Add user roles and permissions

4. **Monitoring**
   - Add Winston or Bunyan logging
   - Implement health checks and metrics
   - Add error tracking (Sentry)

5. **Testing**
   - Add Jest unit tests
   - Add integration tests for email service
   - Add E2E tests for full flow

6. **Deployment**
   - Containerize with Docker
   - Deploy to AWS/GCP/Azure
   - Add CI/CD pipeline (GitHub Actions, GitLab CI)

## Support & Debugging

For detailed debugging:
1. Check backend console logs (PORT 4000)
2. Check frontend console (F12 → Console tab)
3. Inspect network requests (F12 → Network tab)
4. Check `/data/` JSON files for record content
5. Review EmailService logs for SMTP issues

All errors are logged to console and persisted in email history records with error messages.
