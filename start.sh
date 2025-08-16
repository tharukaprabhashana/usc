#!/bin/bash

# School Management System - Quick Start Script

echo "🏫 Starting School Management System..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first."
    echo "   You can start it with: sudo systemctl start mongod"
fi

# Kill any existing processes on ports 5000 and 5173
echo "🔍 Checking for existing processes..."
if lsof -ti :5000 > /dev/null 2>&1; then
    echo "⚠️  Port 5000 is in use, stopping existing backend..."
    pkill -f "node server.js" || true
    sleep 2
fi

if lsof -ti :5173 > /dev/null 2>&1; then
    echo "⚠️  Port 5173 is in use, stopping existing frontend..."
    pkill -f "vite" || true
    sleep 2
fi

echo "📦 Installing dependencies..."

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
if [ ! -d "node_modules" ]; then
    npm install
fi

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd ../frontend
if [ ! -d "node_modules" ]; then
    npm install
fi

cd ..

echo "🚀 Starting servers..."

# Create .env files if they don't exist
if [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env
    echo "✅ Created backend/.env from example"
fi

if [ ! -f "frontend/.env" ]; then
    cp frontend/.env.example frontend/.env
    echo "✅ Created frontend/.env from example"
fi

# Start backend in background
echo "Starting backend server on http://localhost:5000..."
cd backend
npm start &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 3

# Check if backend started successfully
if ! curl -s http://localhost:5000/ > /dev/null; then
    echo "❌ Backend failed to start properly"
    kill $BACKEND_PID 2>/dev/null || true
    exit 1
fi

echo "✅ Backend server started successfully"

# Start frontend
echo "Starting frontend server on http://localhost:5173..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "🎉 School Management System is running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:5000"
echo ""
echo "📝 Demo Login Credentials:"
echo "   Admin:   admin@school.com / admin123"
echo "   (Teacher accounts available after adding sample data)"
echo ""
echo "🔧 Troubleshooting:"
echo "   ✅ Page refresh now maintains login state"
echo "   ✅ Automatic token refresh every hour"
echo "   ✅ Backend statistics endpoint fixed"
echo "   ✅ Frontend Reports.jsx error handling added"
echo "   ✅ Defensive coding applied to all pages"
echo "   ✅ DataGrid columns optimized for data safety"
echo "   ✅ Array filtering prevents null/undefined crashes"
echo "   If still having issues:"
echo "   1. Hard refresh: Ctrl+F5 (Windows/Linux) or Cmd+Shift+R (Mac)"
echo "   2. Clear browser cache: F12 → Application → Storage → Clear All"
echo "   3. Or use incognito/private mode"
echo "   4. Or run: localStorage.clear(); location.reload();"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for Ctrl+C
trap 'echo "Stopping servers..."; kill $BACKEND_PID $FRONTEND_PID; exit' INT
wait
