#!/bin/bash

# Example hire event for testing
# This simulates an external HR system sending a new hire notification

BACKEND_URL="http://localhost:5000"

echo "Testing POST /api/events/hire endpoint..."
echo ""

curl -X POST $BACKEND_URL/api/events/hire \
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
  }' | jq '.'

echo ""
echo ""
echo "Expected response (if successful):"
echo '{'
echo '  "onboardingIssueKey": "PROJ-123",'
echo '  "runId": "run_1234567890_abc123",'
echo '  "status": "success"'
echo '}'
