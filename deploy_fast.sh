#!/bin/bash
set -e

echo "Pulling latest changes..."
git pull origin main

echo "Updating server..."
cd server
npx prisma generate
pm2 restart all

echo "Building client..."
cd ../client
npm run build

echo "Deploy complete!"
