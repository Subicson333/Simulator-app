# IT Onboarding Automation - Mapping Application

## 📋 Project Overview

A comprehensive IT onboarding automation system that manages candidate hiring workflows, schedules orientation sessions, and sends automated emails with timezone-awareness. The system integrates with Microsoft Graph API for email delivery and supports real-time tracking of all onboarding activities.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│  - Candidate Management  - Email History  - Scheduling      │
│  - Real-time Stats       - Run Logs       - Settings        │
└────────────────┬────────────────────────────────────────────┘
                 │ HTTP REST API (Port 5173)
                 │
┌────────────────▼────────────────────────────────────────────┐
│                      Backend (Node.js + Express)             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Core Services                            │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │  - SchedulerService      (Orientation Scheduling)     │  │
│  │  - TimezoneService       (Location → Timezone)        │  │
│  │  - EmailService          (MS Graph Integration)       │  │
│  │  - EmailHistoryService   (Tracking & Stats)           │  │
│  │  - MappingService        (Lever → Jira Mapping)       │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Background Jobs                          │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │  - OrientationEmailScheduler  (Every 60s)            │  │
│  │  - OutlookOrientationJob      (Daily at 7 AM)        │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────┬────────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────────┐
│                    Data Storage (JSON Files)                 │
│  - email-history.json           - orientation-schedules.json │
│  - scheduler-config.json        - results.json               │
│  - outlook-orientation-scheduling.json                       │
└─────────────────────────────────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────────────────┐
│              External Integrations                           │
│  - Microsoft Graph API    - Geocoding API (Timezone)         │
│  - Lever API (Candidates) - Jira API (Issue Creation)        │
└─────────────────────────────────────────────────────────────┘
```

## 🎯 Key Features

### 1. **Candidate Management**
- View all candidates with real-time status updates
- Track hiring stages (Application → Interview → Offer → Hired)
- Add new candidates manually
- Sync with Lever API for automated candidate import

### 2. **Intelligent Orientation Scheduling**
- **Automatic Scheduling**: When a candidate is marked as "Hired", orientation is automatically scheduled
- **Timezone-Aware**: Calculates correct timezone based on candidate location
- **Smart Timing**: Schedules orientation 7 days before start date at 10:00 AM local time
- **Supported Timezones**: All US timezones (America/New_York, America/Denver, America/Chicago, America/Los_Angeles, etc.)

### 3. **Email Management**
- **Automated Email Delivery**: Via Microsoft Graph API
- **Orientation Invites**: Sent to candidates with calendar attachments
- **Manager Notifications**: Hiring managers notified of scheduled orientations
- **Email Tracking**: Real-time tracking of sent, failed, and pending emails
- **Email History**: Complete audit trail with timestamps and delivery status

### 4. **Real-Time Monitoring**
- **Auto-Polling**: Stats update every 5 seconds without page refresh
- **Live Statistics**:
  - Total emails sent
  - Success/failure rates
  - Pending orientations
  - Scheduled vs sent counts

### 5. **Run Logs**
- Track all system operations
- View sync history with external systems (Lever, Jira)
- Monitor scheduled job executions
- Debug and audit capabilities

## 🚀 Complete System Flow

### Flow 1: Candidate Onboarding Workflow
```
1. New Candidate Added/Synced
   ↓
2. Candidate Status: "Application" → "Interview" → "Offer"
   ↓
3. Candidate Marked as "Hired" (with Start Date)
   ↓
4. System Triggers: SchedulerService.scheduleOrientation()
   ↓
5. TimezoneService.resolveTimezone(location)
   - Looks up location (e.g., "Denver, CO")
   - Returns timezone (e.g., "America/Denver")
   ↓
6. Calculate Orientation Date
   - Start Date - 7 days (configurable)
   - Time: 10:00 AM local timezone
   ↓
7. Create Schedule Entry
   - Store in orientation-schedules.json
   - Status: "pending"
   ↓
8. Background Job Checks Every 60 Seconds
   - OrientationEmailScheduler runs
   - Checks if current time >= scheduled time
   ↓
9. Send Orientation Email
   - EmailService.sendOrientationInvite()
   - Includes calendar attachment (.ics file)
   - CC: Hiring Manager
   ↓
10. Update Status
    - Schedule status: "pending" → "sent"
    - Log in email-history.json
    ↓
11. Real-Time UI Update
    - Frontend polls /api/scheduler/stats
    - Stats update automatically
```

### Flow 2: Email Delivery Process
```
1. EmailService.sendOrientationInvite(candidate)
   ↓
2. Generate Email Content
   - Subject: "Orientation Program Schedule – Welcome to the Team!"
   - Body: Personalized HTML with candidate name, date, time
   - Attachment: Calendar invite (.ics)
   ↓
3. Convert to Microsoft Graph Format
   - Create message object
   - Add attachments
   - Set recipients
   ↓
4. Send via MS Graph API
   POST https://graph.microsoft.com/v1.0/users/{userId}/sendMail
   ↓
5. Log Email Record
   - EmailHistoryService.logEmail()
   - Status: "sent" | "failed"
   - Timestamp, recipient, purpose
   ↓
6. Send Manager Notification
   - Notify hiring manager of scheduled orientation
   - Status: "sent"
   ↓
7. Update Schedule Status
   - orientation-schedules.json: status → "sent"
   - Set sentAt timestamp
```

### Flow 3: Timezone Resolution
```
1. Candidate Location: "Denver, CO"
   ↓
2. TimezoneService.resolveTimezone("Denver, CO")
   ↓
3. Check Cache (US_CITY_TIMEZONE_CACHE)
   - "Denver" → "America/Denver" ✓
   - "Denver, CO" → Normalize to "Denver"
   ↓
4. If Not Found in Cache:
   - Call Geocoding API
   - Get coordinates (lat, lng)
   - Determine timezone via timezone API
   ↓
5. Return Timezone: "America/Denver"
   ↓
6. Use for Scheduling:
   - Convert UTC time to local timezone
   - Calculate orientation datetime
```

### Flow 4: Real-Time Stats Polling
```
1. User Opens Email History Page
   ↓
2. Initial Data Load
   - fetchEmailHistory()
   - Display all emails and stats
   ↓
3. Setup Polling (useEffect)
   - setInterval(() => fetchStatsOnly(), 5000)
   ↓
4. Every 5 Seconds:
   - GET /api/emails/stats
   - GET /api/emails/history
   ↓
5. Backend Calculates Stats
   - Read email-history.json
   - Count: total, sent, failed, pending
   ↓
6. Update Frontend State
   - setStats(newStats)
   - React re-renders components
   ↓
7. User Sees Updated Numbers
   - No page refresh needed
   - Automatic updates
```

## 📦 Installation & Setup

### Prerequisites
- Node.js v18+ 
- npm or yarn
- Microsoft Graph API credentials (for email)
- Geocoding API key (optional, for timezone resolution)

### Environment Variables
Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Authentication
APP_USERNAME=admin
APP_PASSWORD=password

# Microsoft Graph API (for email)
MS_GRAPH_CLIENT_ID=your_client_id
MS_GRAPH_CLIENT_SECRET=your_client_secret
MS_GRAPH_TENANT_ID=your_tenant_id
MS_GRAPH_USER_EMAIL=your_email@company.com

# Geocoding API (optional)
GEOCODING_API_KEY=your_api_key

# External Integrations
LEVER_API_KEY=your_lever_api_key
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_API_TOKEN=your_jira_token
JIRA_EMAIL=your_email@company.com
```

### Installation Steps

1. **Clone the repository**
   ```bash
   cd mapping-app-v2
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   This starts both frontend (port 5173) and backend (port 5001)

4. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5001

### Build for Production
```bash
npm run build
npm start
```

## 🔌 API Endpoints

### Email History
- `GET /api/emails/history` - Get all email records
- `GET /api/emails/stats` - Get email statistics (total, sent, failed, pending)
- `GET /api/emails/candidate/:candidateId` - Get emails for specific candidate
- `GET /api/emails/today` - Get emails sent today

### Scheduler
- `GET /api/scheduler/config` - Get scheduler configuration
- `PUT /api/scheduler/config` - Update scheduler settings
- `GET /api/scheduler/schedules` - Get all orientation schedules
- `GET /api/scheduler/stats` - Get scheduler statistics
- `POST /api/scheduler/schedule` - Create new orientation schedule
- `POST /api/scheduler/process-due` - Manually trigger due orientations
- `POST /api/scheduler/trigger/:candidateId` - Send orientation email immediately

### Settings & Mapping
- `GET /api/settings` - Get application settings
- `PUT /api/settings` - Update settings
- `GET /api/mapping` - Get Lever→Jira field mappings
- `POST /api/mapping` - Update field mappings

### Events (Webhooks)
- `POST /api/events/hire` - Webhook for hire events (triggers orientation scheduling)

## 📁 Project Structure

```
mapping-app-v2/
├── backend/
│   ├── src/
│   │   ├── index.ts                    # Express server setup
│   │   ├── config/
│   │   │   └── msGraph.config.ts       # MS Graph configuration
│   │   ├── controllers/
│   │   ├── routes/
│   │   │   ├── emails.ts               # Email history routes
│   │   │   ├── scheduler.ts            # Scheduling routes
│   │   │   ├── settings.ts             # Settings routes
│   │   │   ├── mapping.ts              # Mapping routes
│   │   │   └── events.ts               # Webhook routes
│   │   ├── services/
│   │   │   ├── SchedulerService.ts     # Orientation scheduling logic
│   │   │   ├── TimezoneService.ts      # Timezone resolution
│   │   │   ├── EmailService.ts         # Email sending via MS Graph
│   │   │   ├── EmailHistoryService.ts  # Email tracking
│   │   │   ├── MappingService.ts       # Field mapping logic
│   │   │   └── RulebookService.ts      # Business rules
│   │   ├── jobs/
│   │   │   └── OutlookOrientationScheduleJob.ts  # Daily cron job
│   │   └── utils/
│   │       └── fileStorage.ts          # JSON file operations
│   └── data/
│       ├── email-history.json          # All sent emails
│       ├── orientation-schedules.json  # Scheduled orientations
│       ├── scheduler-config.json       # Scheduler settings
│       └── results.json                # General data storage
├── frontend/
│   ├── src/
│   │   ├── App.tsx                     # Main app component
│   │   ├── api.ts                      # Axios client setup
│   │   ├── pages/
│   │   │   ├── CandidatesListPage.tsx  # Candidate management
│   │   │   ├── EmailHistoryPage.tsx    # Email tracking
│   │   │   ├── SchedulingConfigurationPage.tsx  # Scheduling UI
│   │   │   ├── MappingSheetPage.tsx    # Field mapping UI
│   │   │   ├── RunLogsPage.tsx         # System logs
│   │   │   └── SettingsPage.tsx        # Settings UI
│   │   └── components/
│   │       └── (reusable components)
│   └── public/
├── package.json
└── README.md
```

## 🔧 Key Configuration Files

### Scheduler Configuration (`scheduler-config.json`)
```json
{
  "offsetDays": 7,       // Days before start date to schedule orientation
  "baseHour": 10,        // Hour of day (0-23) to schedule orientation
  "autoSend": true       // Automatically send emails when time is reached
}
```

### Orientation Schedule Entry (`orientation-schedules.json`)
```json
{
  "id": "schedule_1234567890_abc123",
  "candidateId": "cand-001",
  "candidateName": "John Doe",
  "candidateEmail": "john.doe@example.com",
  "candidateLocation": "Denver, CO",
  "startDate": "2026-02-20",
  "orientationDate": "2026-02-13",
  "orientationTime": "10:00 AM",
  "timezone": "America/Denver",
  "status": "pending",     // pending | sent | failed
  "scheduledAt": "2026-02-02T10:00:00.000Z",
  "sentAt": null
}
```

### Email History Entry (`email-history.json`)
```json
{
  "id": "email_1234567890_xyz789",
  "recipientName": "John Doe",
  "recipientEmail": "john.doe@example.com",
  "purpose": "orientation_invite",
  "sentAt": "2026-02-13T10:00:00.000Z",
  "status": "sent",
  "candidateId": "cand-001",
  "candidateName": "John Doe",
  "orientation_date": "2026-02-13",
  "orientation_time": "10:00 AM",
  "subject": "Orientation Program Schedule – Welcome to the Team!"
}
```

## 🌍 Timezone Support

### Supported US Timezones
- **America/New_York** - Eastern Time (ET)
- **America/Chicago** - Central Time (CT)
- **America/Denver** - Mountain Time (MT)
- **America/Los_Angeles** - Pacific Time (PT)
- **America/Phoenix** - Arizona Time (no DST)
- **America/Anchorage** - Alaska Time (AKT)
- **Pacific/Honolulu** - Hawaii Time (HST)

### Location Resolution
The system automatically resolves locations to timezones:
- "Denver, CO" → America/Denver
- "New York, NY" → America/New_York
- "San Francisco, CA" → America/Los_Angeles
- "Chicago, IL" → America/Chicago

### Fallback Behavior
If timezone cannot be resolved:
1. Check US city cache
2. Call geocoding API
3. Fallback to UTC
4. Log warning for manual review

## 🔄 Background Jobs

### 1. Orientation Email Scheduler
- **Frequency**: Every 60 seconds
- **Purpose**: Check for due orientation emails and send them
- **Process**:
  1. Read all pending schedules
  2. Check if current time >= scheduled time
  3. Send orientation email + manager notification
  4. Update schedule status to "sent"

### 2. Outlook Orientation Schedule Job
- **Frequency**: Daily at 7:00 AM
- **Purpose**: Sync with Outlook calendar for orientation scheduling
- **Cron**: `0 7 * * *`

## 📊 Real-Time Features

### Auto-Polling Implementation
Frontend polls backend every 5 seconds for:
- Email statistics
- Scheduler statistics
- Schedule updates

**Implementation**:
```typescript
useEffect(() => {
  fetchData(); // Initial load
  
  const pollInterval = setInterval(() => {
    fetchStatsOnly(); // Background polling
  }, 5000);

  return () => clearInterval(pollInterval); // Cleanup
}, []);
```

### Benefits
- ✅ No page refresh needed
- ✅ Always up-to-date information
- ✅ Real-time monitoring
- ✅ Silent background updates

## 🔐 Security

- Basic authentication for protected routes
- Token-based session management
- CORS enabled for cross-origin requests
- Environment-based configuration
- Secure credential storage

## 🐛 Debugging

### Enable Console Logging
The application includes debug logging in key areas:
- Email polling: `[Polling] Email stats updated:`
- Scheduler polling: `[Polling] Scheduler stats updated:`
- Backend requests: Logged in terminal

### Check Backend Logs
```bash
# Backend logs show all incoming requests
2026-02-02T10:15:08.916Z - GET /api/emails/history
2026-02-02T10:15:08.932Z - GET /api/emails/stats
```

### Verify Data Files
```bash
cat backend/data/email-history.json | jq .
cat backend/data/orientation-schedules.json | jq .
```

## 📝 Common Tasks

### Add New Candidate
1. Navigate to Candidates page
2. Click "Add Candidate"
3. Fill in details (name, email, location, start date)
4. Set status to "Hired"
5. Orientation automatically scheduled

### Manually Trigger Orientation Email
```bash
curl -X POST http://localhost:5001/api/scheduler/trigger/{candidateId}
```

### Update Scheduler Configuration
1. Navigate to Scheduling page
2. Modify settings (offset days, base hour)
3. Click "Save Configuration"

### View Email Delivery Status
1. Navigate to Email History page
2. Use filter buttons (All, Sent, Failed, Pending)
3. Click on email for details

## 🚀 Deployment

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Configure production MS Graph credentials
- [ ] Set strong authentication credentials
- [ ] Build frontend: `npm run build`
- [ ] Configure reverse proxy (nginx/Apache)
- [ ] Set up SSL certificates
- [ ] Configure backup for data files
- [ ] Set up monitoring and logging

### Docker Deployment (Optional)
```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN cd frontend && npm run build
EXPOSE 5001
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is proprietary software for internal use.

## 📞 Support

For issues or questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation in `/docs` folder

---

**Version**: 1.0.0  
**Last Updated**: February 2026  
**Maintained by**: IT Onboarding Team
