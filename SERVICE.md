# Second Brain Service

## Overview
Hybrid RAG system integrated with kdash agent ecosystem.

## Environment Variables
```bash
# Core
OPENROUTER_API_KEY=sk-or-v1-...
OBSIDIAN_VAULT=/Users/indibc/Library/Mobile Documents/iCloud~md~obsidian/Documents/Main

# Optional
CHROMA_DB_PATH=./data/chroma
OLLAMA_HOST=http://localhost:11434
EMBEDDING_MODEL=nomic-embed-text
COMPLEX_MODEL=anthropic/claude-3.5-sonnet
```

## Services

### 1. Web Interface (Next.js)
```bash
cd /Users/indibc/.openclaw/workspace/second-brain
npm run dev     # Development
npm start       # Production (after build)
```

### 2. Indexer Service (Python)
```bash
# Manual indexing
python3 scripts/indexer.py index

# Watch mode (auto-reindex on changes)
python3 scripts/indexer.py watch

# Stats
python3 scripts/indexer.py stats
```

## Integration with kdash

The Researcher Agent can query the Second Brain:

```typescript
// In Researcher agent
const querySecondBrain = async (question: string) => {
  const res = await fetch('http://localhost:3001/api/brain/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: question }),
  });
  return res.json();
};
```

## Ports
- Web UI: `3001` (separate from kdash on 3000)
- Ollama: `11434` (default)

## PM2 Config
```javascript
// second-brain/ecosystem.config.js
module.exports = {
  apps: [{
    name: 'second-brain',
    cwd: '/Users/indibc/.openclaw/workspace/second-brain',
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    env: {
      PORT: 3001,
      NODE_ENV: 'production',
    },
    instances: 1,
    autorestart: true,
  }]
};
```
