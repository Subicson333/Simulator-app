# Quick Start Guide

## 1. Initial Setup (5 minutes)

### Option A: Using Docker Compose (Recommended)
```bash
cd mapping-app-v1
./setup.sh
cp .env.example .env
# Edit .env with your JIRA credentials
./run.sh
```

### Option B: Manual Setup
```bash
# Start MongoDB (ensure it's running)
docker run -d -p 27017:27017 mongo

# Or if you have local MongoDB:
mongod

# Then:
cd mapping-app-v1
./install.sh
cp .env.example .env
# Edit .env with your JIRA credentials
./run.sh
```

## 2. Configuration

### Get JIRA API Token
1. Go to your JIRA account settings: https://id.atlassian.com/manage-profile/security/api-tokens
2. Create API token
3. Copy the token

### Update .env
```bash
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_USER_EMAIL=your-email@company.com
JIRA_API_TOKEN=your-token-here
JIRA_PROJECT_KEY=PROJ
JIRA_ISSUE_TYPE_ONBOARDING=New Hire Onboarding Request
```

## 3. Access Application

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:5000
- **Default Login**: admin / password

## 4. Create Your First Mapping

1. Go to **Settings** page and configure JIRA
2. Go to **Mapping Sheet** and create a mapping:
   - **Source Path**: `hire.firstName` (dot notation for nested fields)
   - **Target Field**: `summary` (JIRA field name)
   - **Rules**: Add transformations (e.g., concat "Onboard ")
3. Save mappings

### Example Mapping

| Source Path | Target Field | Rules |
|---|---|---|
| hire.firstName | summary | concat "Onboard " |
| hire.email | description | (none) |
| hire.startDate | customfield_10000 | dateToISO |

## 5. Test Hire Event

```bash
./test-hire-event.sh
```

Or manually:
```bash
curl -X POST http://localhost:5000/api/events/hire \
  -H "Content-Type: application/json" \
  -d '{
    "hire": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "startDate": "2024-02-15"
    }
  }'
```

## 6. Check Run Logs

- Go to **Run Logs** page
- See all processed hire events
- Retry failed runs with the same payload

## Troubleshooting

### MongoDB Connection Error
```bash
# Check if MongoDB is running
mongo
# or
mongosh

# If not running with Docker:
docker-compose up -d mongodb
```

### JIRA Authentication Failed
- Check JIRA Base URL (must be HTTPS)
- Verify email matches JIRA account
- Confirm API token is correct (not your password)
- Check project key exists

### Port Already in Use
- Backend (5000): Change `PORT=5001` in .env
- Frontend (5173): Vite will suggest alternate port

### TypeScript Errors
```bash
# Rebuild
npm run build

# Type check
npm run type-check
```

## Development Tips

### Modify Mappings Programmatically
```javascript
// POST /api/mapping/bulk
[
  {
    sourcePath: "employee.name",
    targetField: "summary",
    rules: [
      { operation: "toTitleCase" }
    ]
  }
]
```

### View Run Details
```bash
curl -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  http://localhost:5000/api/runlogs
```

### Retry a Failed Run
```bash
curl -X POST -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  http://localhost:5000/api/runlogs/run_xxx_yyy/retry
```

## Production Deployment

### Build
```bash
./build.sh
```

### Start Backend
```bash
cd backend
npm start
```

### Serve Frontend
```bash
cd frontend
npm run preview
# Or use nginx/Apache to serve dist/
```

## API Reference

### Login
```
POST /api/login
{ "username": "admin", "password": "password" }
```

### Settings (requires auth)
```
GET /api/settings
POST /api/settings
```

### Mappings (requires auth)
```
GET /api/mapping
POST /api/mapping/bulk
DELETE /api/mapping/:id
```

### Run Logs (requires auth)
```
GET /api/runlogs?limit=50
POST /api/runlogs/:runId/retry
```

### Hire Events (public)
```
POST /api/events/hire
```

## Theme Customization

Edit `frontend/src/index.css` to change colors:
```css
:root {
  --bg: #FFFFFF;
  --text: #111111;
  --border: #E5E7EB;
  --accent-red: #DC2626;
}
```

## Support

Check logs for debugging:
- Backend: stdout in terminal
- Frontend: Browser DevTools Console
- Database: MongoDB logs

For issues, check:
1. MongoDB is running (`mongo` or Docker)
2. JIRA credentials are correct
3. Network connectivity to JIRA
4. Environment variables in .env
