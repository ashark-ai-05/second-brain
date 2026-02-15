# Second Brain Quick Start

## Prerequisites
1. **Ollama** installed and running
2. **Python 3.9+** with dependencies
3. **Node.js 18+**

## Install

```bash
cd /Users/indibc/.openclaw/workspace/second-brain

# 1. Install Ollama (if not installed)
brew install ollama
ollama serve &
ollama pull nomic-embed-text

# 2. Install Python deps
pip3 install chromadb ollama python-frontmatter markdown numpy

# 3. Install Node deps
npm install

# 4. Create data directory
mkdir -p data/chroma
```

## Configure

Edit `.env.local`:
```bash
OPENROUTER_API_KEY=sk-or-v1-...
OBSIDIAN_VAULT=/Users/YOURNAME/Library/Mobile Documents/iCloud~md~obsidian/Documents/Main
```

## Run

```bash
# Terminal 1: Start Ollama
ollama serve

# Terminal 2: Index your vault
python3 scripts/indexer.py index

# Terminal 3: Start web UI
npm run dev
# Open http://localhost:3001
```

## Test

1. Open http://localhost:3001
2. Click **"Index Vault"** (first time)
3. Ask: "What are my project ideas?"

## Integration with kdash

The Researcher Agent automatically queries Second Brain when relevant.

To enable:
```bash
# Add to kdash .env.local
SECOND_BRAIN_URL=http://localhost:3001
```

Then restart kdash workers.

## Architecture

- **Embeddings**: nomic-embed-text (768-dim) via Ollama
- **Vector DB**: ChromaDB with SQLite backend
- **Web UI**: Next.js on port 3001
- **Query modes**:
  - Local: Vector similarity search ($0)
  - Hybrid: RAG + Claude synthesis (~$0.01)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Ollama connection refused" | Run `ollama serve` |
| "No results" | Check `OBSIDIAN_VAULT` path, run `python3 scripts/indexer.py index` |
| "Import error" | Run `pip3 install -r scripts/requirements.txt` |
| Port 3001 in use | Change PORT in ecosystem.config.js |

## Cost Model

| Operation | Cost |
|-----------|------|
| Index vault | $0 |
| Simple search | $0 |
| Complex synthesis | ~$0.01-0.10/query |

95% of queries run locally for free.
