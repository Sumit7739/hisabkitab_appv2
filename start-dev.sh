#!/bin/bash

# Kill any existing processes on port 5173
fuser -k 5173/tcp > /dev/null 2>&1

echo "Starting Vite Dev Server..."
npm run dev &
VITE_PID=$!

echo "Frontend server is running!"
echo "Frontend: http://localhost:5173"
echo "Press Ctrl+C to stop the server."

# Wait for the process
wait $VITE_PID
