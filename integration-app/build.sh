#!/bin/bash

echo "Building Mapping App..."
echo ""

# Build backend
echo "🔨 Building backend..."
cd backend
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Backend build failed"
    exit 1
fi
cd ..

# Build frontend
echo "🔨 Building frontend..."
cd frontend
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Frontend build failed"
    exit 1
fi
cd ..

echo ""
echo "✅ Build completed successfully!"
echo ""
echo "Backend: /backend/dist"
echo "Frontend: /frontend/dist"
echo ""
echo "To start production server:"
echo "cd backend && npm start"
