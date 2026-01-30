# API Testing Guide

## Authentication

All protected endpoints require Basic Auth header with base64 encoded credentials:

```bash
# Encode credentials
echo -n "admin:password" | base64
# Output: YWRtaW46cGFzc3dvcmQ=

# Use in headers
-H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

## Endpoints

### 1. Login

**Endpoint**: `POST /api/login`

**Request**:
```bash
curl -X POST http://localhost:5001/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "password"
  }'
```

**Response**:
```json
{
  "success": true,
  "token": "YWRtaW46cGFzc3dvcmQ="
}
```

### 2. Get Settings

**Endpoint**: `GET /api/settings`

**Request**:
```bash
curl -X GET http://localhost:5001/api/settings \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

**Response**:
```json
{
  "jiraBaseUrl": "https://your-domain.atlassian.net",
  "jiraUserEmail": "user@example.com",
  "jiraApiToken": "your-token",
  "jiraProjectKey": "PROJ",
  "jiraIssueTypeOnboarding": "New Hire Onboarding Request",
  "teamsWebhookUrl": "",
  "notifyMode": "log"
}
```

### 3. Save Settings

**Endpoint**: `POST /api/settings`

**Request**:
```bash
curl -X POST http://localhost:5001/api/settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  -d '{
    "jiraBaseUrl": "https://your-domain.atlassian.net",
    "jiraUserEmail": "user@example.com",
    "jiraApiToken": "your-token",
    "jiraProjectKey": "PROJ",
    "jiraIssueTypeOnboarding": "New Hire Onboarding Request",
    "notifyMode": "log"
  }'
```

**Response**:
```json
{
  "success": true,
  "message": "Settings saved successfully"
}
```

### 4. Get All Mappings

**Endpoint**: `GET /api/mapping`

**Request**:
```bash
curl -X GET http://localhost:5001/api/mapping \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

**Response**:
```json
[
  {
    "_id": "60a1b2c3d4e5f6g7h8i9j0k1",
    "id": "map_1234567890",
    "sourcePath": "hire.firstName",
    "targetField": "summary",
    "rules": [
      {
        "operation": "trim"
      },
      {
        "operation": "concat",
        "value": " Onboarding"
      }
    ],
    "createdAt": "2024-01-28T10:00:00.000Z",
    "updatedAt": "2024-01-28T10:00:00.000Z"
  }
]
```

### 5. Save All Mappings (Bulk)

**Endpoint**: `POST /api/mapping/bulk`

**Request**:
```bash
curl -X POST http://localhost:5001/api/mapping/bulk \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  -d '[
    {
      "sourcePath": "hire.firstName",
      "targetField": "summary",
      "rules": [
        { "operation": "trim" }
      ]
    },
    {
      "sourcePath": "hire.email",
      "targetField": "description",
      "rules": []
    }
  ]'
```

**Response**:
```json
{
  "success": true,
  "message": "Mappings saved successfully",
  "count": 2
}
```

### 6. Create Single Mapping

**Endpoint**: `POST /api/mapping`

**Request**:
```bash
curl -X POST http://localhost:5001/api/mapping \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  -d '{
    "sourcePath": "hire.startDate",
    "targetField": "customfield_10000",
    "rules": [
      { "operation": "dateToISO" }
    ]
  }'
```

### 7. Update Mapping

**Endpoint**: `PUT /api/mapping/:id`

**Request**:
```bash
curl -X PUT http://localhost:5001/api/mapping/map_1234567890 \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ=" \
  -d '{
    "rules": [
      { "operation": "toUpperCase" }
    ]
  }'
```

### 8. Delete Mapping

**Endpoint**: `DELETE /api/mapping/:id`

**Request**:
```bash
curl -X DELETE http://localhost:5001/api/mapping/map_1234567890 \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

### 9. Process Hire Event

**Endpoint**: `POST /api/events/hire` (No auth required)

**Request**:
```bash
curl -X POST http://localhost:5001/api/events/hire \
  -H "Content-Type: application/json" \
  -d '{
    "hire": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "department": "Engineering",
      "manager": "Jane Smith",
      "startDate": "2024-02-15",
      "title": "Senior Software Engineer",
      "location": "New York"
    }
  }'
```

**Response (Success)**:
```json
{
  "onboardingIssueKey": "PROJ-123",
  "runId": "run_1705331234567_abc123",
  "status": "success"
}
```

**Response (Failure)**:
```json
{
  "runId": "run_1705331234567_abc123",
  "status": "failed",
  "error": "JIRA authentication failed"
}
```

### 10. Get Run Logs

**Endpoint**: `GET /api/runlogs?limit=50`

**Request**:
```bash
curl -X GET "http://localhost:5000/api/runlogs?limit=50" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

**Response**:
```json
[
  {
    "_id": "60a1b2c3d4e5f6g7h8i9j0k1",
    "runId": "run_1705331234567_abc123",
    "status": "success",
    "onboardingIssueKey": "PROJ-123",
    "error": null,
    "payloadHash": "abc123def456",
    "payload": {
      "fields": {
        "project": { "key": "PROJ" },
        "summary": "John Onboarding",
        "description": "john.doe@example.com"
      }
    },
    "timestamp": "2024-01-28T10:00:00.000Z"
  }
]
```

### 11. Get Single Run Log

**Endpoint**: `GET /api/runlogs/:runId`

**Request**:
```bash
curl -X GET "http://localhost:5000/api/runlogs/run_1705331234567_abc123" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

### 12. Retry Failed Run

**Endpoint**: `POST /api/runlogs/:runId/retry`

**Request**:
```bash
curl -X POST "http://localhost:5000/api/runlogs/run_1705331234567_abc123/retry" \
  -H "Authorization: Basic YWRtaW46cGFzc3dvcmQ="
```

**Response (Success)**:
```json
{
  "runId": "run_1705331567890_xyz789",
  "onboardingIssueKey": "PROJ-124",
  "status": "success"
}
```

**Response (Failure)**:
```json
{
  "runId": "run_1705331567890_xyz789",
  "status": "failed",
  "error": "JIRA API error: Project not found"
}
```

## Rule Examples

### Trim Whitespace
```json
{
  "operation": "trim"
}
```

### Case Conversion
```json
[
  { "operation": "toLowerCase" },
  { "operation": "toUpperCase" },
  { "operation": "toTitleCase" }
]
```

### String Replacement
```json
{
  "operation": "replace",
  "value": {
    "old_value": "new_value",
    "test": "prod"
  }
}
```

### Regex Replacement
```json
{
  "operation": "regexReplace",
  "regex": "\\d{3}",
  "flags": "g",
  "value": "XXX"
}
```

### Date Formatting
```json
[
  { "operation": "dateToISO" },
  { "operation": "formatDate", "format": "YYYY-MM-DD" }
]
```

### Value Mapping
```json
{
  "operation": "mapValues",
  "value": {
    "junior": "Low",
    "senior": "High",
    "manager": "Highest"
  }
}
```

### Default Values
```json
[
  { "operation": "nullIfEmpty" },
  { "operation": "defaultValue", "defaultValue": "N/A" }
]
```

### Array Operations
```json
[
  { "operation": "join", "value": ", " },
  { "operation": "concat", "value": " Team" }
]
```

### Priority Computation
```json
{
  "operation": "computePriorityByStartDate"
}
```

## Error Handling

### Common Errors

**401 Unauthorized**:
```json
{
  "error": "Invalid credentials"
}
```

**400 Bad Request**:
```json
{
  "error": "JIRA settings not configured"
}
```

**404 Not Found**:
```json
{
  "error": "Mapping not found"
}
```

**500 Internal Server Error**:
```json
{
  "error": "Internal server error"
}
```

## Testing with Postman

1. Import into Postman:
   - Create environment variable: `auth_token` = `YWRtaW46cGFzc3dvcmQ=`
   - Use header: `Authorization: Basic {{auth_token}}`

2. Create requests for each endpoint

3. Test in order:
   - Login → Get Token
   - Save Settings
   - Create Mappings
   - Process Hire Event
   - Check Run Logs

## Performance Notes

- Each hire event is hashed for deduplication detection
- Run logs are stored with full payload for retry capability
- Mappings are cached at startup
- JIRA API calls are authenticated with Basic Auth (consider using OAuth in production)
