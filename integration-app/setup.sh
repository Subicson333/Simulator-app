#!/bin/bash

# Quick setup script for first-time users
# This handles MongoDB setup and dependencies

echo "🚀 Setting up Mapping App..."
echo ""

# Check if Docker is available for MongoDB
if command -v docker &> /dev/null; then
    echo "Starting MongoDB in Docker..."
    docker-compose up -d mongodb
    echo "Waiting for MongoDB to be ready..."
    sleep 3
else
    echo "⚠️  Docker not found. Please ensure MongoDB is running on localhost:27017"
    echo "   Or install Docker and run: docker-compose up -d mongodb"
fi

echo ""
echo "Installing dependencies..."
echo ""

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Configuration:"
echo "1. Copy .env.example to .env"
echo "2. Update .env with your JIRA credentials"
echo ""
echo "🚀 To start the application, run:"
echo "   ./run.sh"
echo ""
echo "🌐 Access points:"
echo "   Frontend: http://localhost:5173"
echo "   Backend: http://localhost:5000"
echo "   MongoDB: localhost:27017"
