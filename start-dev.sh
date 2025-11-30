#!/bin/bash

# Kill any existing processes on ports 8000 and 5173
fuser -k 8000/tcp > /dev/null 2>&1
fuser -k 5173/tcp > /dev/null 2>&1

echo "Starting PHP Server on port 8000..."
php -S localhost:8000 -t server &
PHP_PID=$!

echo "Starting Vite Dev Server..."
cd ui
npm run dev &
VITE_PID=$!

echo "Servers are running!"
echo "PHP API: http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo "Press Ctrl+C to stop both servers."

# Wait for both processes
wait $PHP_PID $VITE_PID
