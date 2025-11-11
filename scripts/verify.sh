#!/bin/bash
# Quick verification script

set -e

echo "🔧 Installing dependencies..."
npm install

echo "✅ Type checking..."
npm run typecheck

echo "🧪 Running tests..."
npm test

echo "🏗️  Building..."
npm run build

echo ""
echo "✨ All checks passed!"
echo ""
echo "To start the server:"
echo "  1. Copy .env.example to .env"
echo "  2. Edit .env with your configuration"
echo "  3. Run: npm start"
echo ""
echo "Or use Docker:"
echo "  docker-compose up -d"