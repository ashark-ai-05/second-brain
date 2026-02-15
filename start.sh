#!/bin/bash
# Start Second Brain services

echo "🧠 Starting Second Brain..."

# Check Ollama
if ! curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "⚠️  Starting Ollama..."
    ollama serve &
    sleep 3
fi

# Check if model exists
if ! ollama list | grep -q "nomic-embed-text"; then
    echo "📦 Pulling nomic-embed-text model..."
    ollama pull nomic-embed-text
fi

echo "✅ Ollama is ready"

# Start Second Brain web UI
echo "🚀 Starting Second Brain web UI on http://localhost:3001"
cd /Users/indibc/.openclaw/workspace/second-brain
npm run dev
