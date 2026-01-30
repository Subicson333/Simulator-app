#!/bin/bash

# Lever Lite Mock App - Start Script
# Starts both backend and frontend in parallel

set -e

echo "Starting Lever Lite Mock App..."
echo ""

# Install dependencies if needed
if [ ! -d "backend/node_modules" ]; then
    echo "Installing backend dependencies..."
    cd backend
    npm install
    cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
fi

# Create .env files if they don't exist
if [ ! -f "backend/.env" ]; then
    echo "Creating backend/.env from template..."
    cp backend/.env.example backend/.env
fi

echo ""
echo "Starting backend server (port 5000)..."
cd backend
npm run dev &
BACKEND_PID=$!

cd ..
sleep 2

echo "Starting frontend server (port 3000)..."
cd frontend
npm start &
FRONTEND_PID=$!

cd ..

echo ""
echo "Lever Lite is starting up..."
echo "Backend: http://0.0.0.0:5000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Network Access:"
echo "Backend: http://$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}'):5000"
echo "Frontend: http://$(ipconfig getifaddr en0 2>/dev/null || hostname -I | awk '{print $1}'):3000"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
