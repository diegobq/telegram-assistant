#!/bin/bash

# ========================================
# Docker Build Script for Railway
# ========================================

set -e

echo "🐳 Building Telegram Assistant for Railway..."
echo ""

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Please create it first."
    echo ""
    cp .env.example .env
    echo "✅ Copied .env.example to .env (edit with your credentials)"
fi

# Verify .env exists and has values
if grep -q "^TELEGRAM_BOT_TOKEN=" .env && \
   grep -q "^PROVIDER_URL=" .env && \
   grep -q "^PROVIDER_MODEL_NAME=" .env && \
   grep -q "^PROVIDER_API_KEY=" .env; then
    echo "✅ Environment variables configured"
else
    echo "❌ Error: Required environment variables missing in .env"
    exit 1
fi

echo ""
echo "🔨 Building Docker image..."

# Build the main image
docker build -t telegram-assistant .

echo ""
echo "✅ Build complete!"
echo ""
echo "Next steps:"
echo "  1. Push to registry: docker push <your-registry>/telegram-assistant"
echo "  2. Deploy to Railway with this container image"
