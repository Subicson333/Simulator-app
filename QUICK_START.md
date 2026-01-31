# Quick Start Guide - Orientation Scheduler

## 🚀 Start the System (3 Commands)

### Terminal 1: Backend Server
```bash
cd /Users/mac/Desktop/sim-app/mapping-app-v2
PORT=4000 npm run start
```

Expected output:
```
📁 Initializing file-based persistence...
🚀 Server running on http://0.0.0.0:4000
✅ Email service initialized successfully
✅ Scheduler initialized and ready
```

### Terminal 2: Frontend Dev Server
```bash
cd /Users/mac/Desktop/sim-app/mapping-app-v2
npm run dev
```

Expected output:
```
➜  Local:   http://localhost:5173/
```

### Access the Application
Open browser: **http://localhost:5173**

---

## 📧 How to Use

### 1. Email History
- Click **"📧 Email History"** in sidebar
- See all sent orientation emails
- Filter by status: All, Sent, Failed, Pending
- View email details: recipient, time sent, timezone details

### 2. Scheduler Configuration
- Click **"📅 Scheduling"** in sidebar
- View current settings:
  - **offsetDays:** 7 (schedule orientation 7 days before start)
  - **baseHour:** 10 (send at 10 AM candidate's local time)
  - **autoSend:** On (background job processes automatically)
- Modify settings and click "Save Configuration"
- View scheduled orientations in table
- Click "Process Due Orientations" to send pending emails

### 3. Testing (Create a Test Schedule)
```bash
curl -X POST http://localhost:4000/api/scheduler/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "test-1",
    "candidateName": "Test User",
    "candidateEmail": "your-email@example.com",
    "candidateLocation": "New York",
    "startDate": "2026-04-20"
  }'
```

Then trigger the email:
```bash
curl -X POST http://localhost:4000/api/scheduler/trigger/test-1
```

Check Email History page - you should see 2 new emails!

---

## 🔑 Key Endpoints

### Check Email Stats
```bash
curl http://localhost:4000/api/emails/stats
# Response: {"success":true,"stats":{"total":X,"sent":X,"failed":0,"pending":0}}
```

### Check Scheduler Config
```bash
curl http://localhost:4000/api/scheduler/config
# Response: {"success":true,"config":{"offsetDays":7,"baseHour":10,"autoSend":true}}
```

### View All Schedules
```bash
curl http://localhost:4000/api/scheduler/schedules
# Response: {"success":true,"schedules":[...]}
```

### Update Configuration
```bash
curl -X PUT http://localhost:4000/api/scheduler/config \
  -H "Content-Type: application/json" \
  -d '{"offsetDays":5,"baseHour":14,"autoSend":true}'
```

---

## 📍 Supported Candidate Locations

**US:**
New York, Los Angeles, Chicago, Denver, San Francisco, Boston, Seattle, Miami, Atlanta, Austin, Dallas, Houston, Phoenix, Las Vegas, San Antonio, Portland, Nashville, Minneapolis, Tampa

**India:**
Bangalore, Mumbai, Delhi, Hyderabad, Chennai, Pune, Kolkata

**International:**
London, Paris, Berlin, Amsterdam, Singapore, Tokyo, Sydney

---

## ⚙️ Configuration Files

### Scheduler Configuration
**Location:** `/data/scheduler-config.json`

```json
{
  "offsetDays": 7,
  "baseHour": 10,
  "autoSend": true
}
```

### Email History
**Location:** `/data/email-history.json`
- Auto-created on first email
- Contains all sent emails with status

### Orientation Schedules
**Location:** `/data/orientation-schedules.json`
- Auto-created on first schedule
- Contains all created schedules

---

## 🧪 Testing Scenarios

### Scenario 1: Basic Email Send
1. Backend running: `PORT=4000 npm run start`
2. Create schedule: `POST /api/scheduler/schedule` (see command above)
3. Trigger email: `POST /api/scheduler/trigger/{candidateId}`
4. Check history: Visit Email History page → See 2 emails

### Scenario 2: Timezone Conversion
1. Create schedule with location: "San Francisco"
2. Check baseHour: 10 (10 AM)
3. Expected time in email: "10:00 AM PDT" (Pacific timezone)
4. Verify in email history details

### Scenario 3: Configuration Update
1. Go to Scheduling page
2. Change offsetDays from 7 to 5
3. Change baseHour from 10 to 14 (2 PM)
4. Click "Save Configuration"
5. Create new schedule
6. Verify orientation date is 5 days before (not 7)
7. Verify time shows 2 PM in email

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if port 4000 is in use
lsof -i :4000
# If in use, kill process
kill -9 <PID>
# Or use different port
PORT=5000 npm run start
```

### Frontend not loading
```bash
# Check if running
curl http://localhost:5173
# Restart if needed
npm run dev
```

### Email not sending
1. Check backend logs for errors
2. Verify `/data/email-history.json` exists
3. Check email record status (should be "sent" or "failed")
4. If failed, error message is in the record

### Timezone not converting correctly
1. Check location in TimezoneService matches exactly
2. Verify baseHour is 0-23
3. Check email shows timezone abbreviation (ET, PT, IST, etc.)

---

## 📊 Data Structures

### Email Record (in history)
```json
{
  "id": "email_1234567890_abc",
  "recipientName": "John Doe",
  "recipientEmail": "john@example.com",
  "purpose": "orientation_invite",
  "sentAt": "2026-04-13T10:00:00Z",
  "status": "sent",
  "candidateId": "123",
  "candidateName": "Jane Smith",
  "orientation_date": "2026-04-13",
  "orientation_time": "10:00 AM ET",
  "subject": "Your Orientation - April 13, 2026"
}
```

### Schedule Record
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
  "status": "sent"
}
```

---

## 🎯 Real Workflow Integration

When a candidate is marked as hired in your application:

1. **Hire Event Triggered** → Backend receives webhook
2. **Orientation Auto-Scheduled** → Date calculated (startDate - 7 days)
3. **Email Auto-Sent** → 
   - Candidate gets orientation email + calendar invite
   - Manager (mukeshkannansubbaiah18@gmail.com) gets notification
4. **History Logged** → Both emails recorded in Email History
5. **Status Visible** → Email History page shows both emails sent

---

## 📝 Examples

### Example 1: New Hire - John Smith

**Data:**
- Name: John Smith
- Email: john@company.com
- Location: Austin, Texas (Central timezone)
- Start Date: May 20, 2026

**System Actions:**
1. Calculates orientation date: May 13, 2026
2. Looks up timezone: America/Chicago (Central)
3. Calculates local time: 10:00 AM CDT
4. Sends orientation email with:
   - Schedule showing: 10 AM - 4 PM activities
   - All times in CDT
   - Calendar invite (orientation-invite.ics)
5. Sends manager notification
6. Logs 2 emails in history

**Result:** When John checks email, he sees orientation scheduled for May 13 at 10:00 AM his time!

### Example 2: International Hire - Priya Sharma

**Data:**
- Name: Priya Sharma
- Email: priya@company.com
- Location: Bangalore, India
- Start Date: June 1, 2026

**System Actions:**
1. Calculates orientation date: May 25, 2026
2. Looks up timezone: Asia/Kolkata (India Standard Time)
3. Calculates local time: 10:00 AM IST
4. Sends orientation email with:
   - Schedule in IST (India Standard Time)
   - Calendar invite with IST times
5. Priya receives email and can import to her calendar
6. Time is correct for her timezone!

---

## 💡 Tips & Best Practices

1. **Backup Data**
   - Regularly backup `/data/` directory
   - Contains all email history and schedules

2. **Monitor Logs**
   - Check backend console for errors
   - Watch for "✅ Email sent" confirmations

3. **Test with Your Email**
   - Create test schedule with your email address
   - Verify you receive orientation email
   - Check calendar invite imports correctly

4. **Verify Timezones**
   - Test with different candidate locations
   - Check that times are correct for each timezone
   - Adjust baseHour if needed (default 10 AM)

5. **Use Configuration UI**
   - Don't manually edit JSON files
   - Use Scheduling page to update settings
   - See changes reflected immediately

---

## 🔄 Background Scheduler

**How it works:**
- Runs every 60 seconds automatically (if autoSend is enabled)
- Checks for orientations where date <= today
- Sends emails for any pending orientations
- Updates status to "sent" or "failed"

**Manual Processing:**
- Go to Scheduling page
- Click "Process Due Orientations"
- Sends all pending emails immediately

---

## 📞 Support Resources

1. **API Documentation** - See `ORIENTATION_SCHEDULER_SETUP.md`
2. **Implementation Details** - See `IMPLEMENTATION_COMPLETE.md`
3. **Code Comments** - Check source files in `src/services/` and `src/routes/`
4. **Backend Logs** - Terminal output when running backend
5. **Browser Console** - Frontend errors and debug info (F12)

---

## ✅ Verification Checklist

Use this to verify everything is working:

- [ ] Backend starts without errors
- [ ] Frontend loads at http://localhost:5173
- [ ] Email History page is accessible
- [ ] Scheduling page is accessible
- [ ] API endpoints return data (test with curl)
- [ ] Can create a test schedule
- [ ] Can trigger email send
- [ ] Email appears in Email History
- [ ] Scheduler config can be updated
- [ ] Configuration persists across page refresh

---

## 🎉 You're Ready!

The system is fully operational. Start the servers and begin using it!

**Questions?** Check the detailed documentation in:
- `ORIENTATION_SCHEDULER_SETUP.md` - Full setup guide
- `IMPLEMENTATION_COMPLETE.md` - Complete implementation details
