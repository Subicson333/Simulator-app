#!/bin/bash

echo "🚀 Starting Mapping App..."
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "📝 Please update .env with your JIRA credentials"
fi

# Check if MongoDB is running
if ! nc -z localhost 27017 2>/dev/null; then
    echo "⚠️  MongoDB is not running on localhost:27017"
    echo "   Start MongoDB before running this script, or use:"
    echo "   docker run -d -p 27017:27017 --name mongodb mongo"
    exit 1
fi

echo "Starting backend server..."
cd backend
npm run dev &
BACKEND_PID=$!

cd ../frontend
echo "Starting frontend dev server..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Application started!"
echo ""
echo "Frontend: http://localhost:5173"
echo "Backend: http://localhost:5001"
echo ""
echo "Default credentials: admin / password"
echo ""
echo "Press Ctrl+C to stop both servers"

wait
