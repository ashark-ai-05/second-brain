# Second Brain - Hybrid RAG System

**100% local knowledge retrieval** with optional Claude enhancement for complex queries.

## Architecture

| Component | Technology | Privacy | Cost |
|-----------|------------|---------|------|
| **Embeddings** | Ollama + nomic-embed-text | Local | $0 |
| **Vector DB** | ChromaDB (SQLite) | Local | $0 |
| **Source** | Obsidian vault | Local | $0 |
| **Complex Queries** | Claude 3.5 Sonnet (optional) | Cloud | ~$0.01/query |

## Prerequisites

1. **Ollama** - Local LLM runner
   ```bash
   # macOS
   brew install ollama
   
   # Start Ollama
   ollama serve
   
   # Pull embedding model
   ollama pull nomic-embed-text
   ```

2. **Python** - For indexer
   ```bash
   cd scripts
   pip3 install -r requirements.txt
   ```

3. **Node.js** - For web app
   ```bash
   npm install
   ```

## Environment Setup

Copy `.env.local` and configure:

```bash
# Required
OPENROUTER_API_KEY=sk-or-v1-...
OBSIDIAN_VAULT=/Users/YOURNAME/Library/Mobile Documents/iCloud~md~obsidian/Documents/Main

# Optional (defaults shown)
CHROMA_DB_PATH=./data/chroma
OLLAMA_HOST=http://localhost:11434
EMBEDDING_MODEL=nomic-embed-text
COMPLEX_MODEL=anthropic/claude-3.5-sonnet
```

## Usage

### 1. Index Your Vault

```bash
# First time / full reindex
npm run index

# Force reindex all files
npm run index:force

# Check stats
npm run stats
```

Or use the web UI:
- Click **"Index Vault"** in the header

### 2. Start the App

```bash
npm run dev
# Open http://localhost:3000
```

### 3. Query

- **Simple lookups** (facts, specific notes) → Local search, $0 cost
- **Complex questions** (synthesize, compare, analyze) → Hybrid mode, ~$0.01

## Query Examples

| Type | Example | Mode | Cost |
|------|---------|------|------|
| Lookup | "What are my project ideas?" | Local | $0 |
| Lookup | "Find my kdash notes" | Local | $0 |
| Complex | "Summarize my trading strategy" | Hybrid | ~$0.01 |
| Complex | "Compare my approaches to X" | Hybrid | ~$0.02 |
| Complex | "What patterns do I notice in Y?" | Hybrid | ~$0.01 |

## How It Works

### Auto-Detection

The system automatically detects query complexity:

**Local Mode:**
- Short queries (< 100 chars)
- Keywords: find, what, where, list, show
- Returns top N matching chunks

**Hybrid Mode:**
- Long queries (> 100 chars)
- Keywords: analyze, compare, summarize, why, how, relationship
- Performs RAG: retrieve top 5 chunks + Claude synthesis

### Cost Control

- 95% of queries run locally → $0
- Complex queries estimated before sending
- Shows actual cost in UI

## Development

### Project Structure

```
second-brain/
├── app/
│   ├── api/brain/
│   │   ├── index/route.ts    # Trigger indexing
│   │   ├── query/route.ts    # Query endpoint
│   │   └── status/route.ts   # Stats endpoint
│   ├── components/
│   │   └── BrainChat.tsx     # Main UI
│   └── page.tsx              # Entry point
├── lib/
│   └── second-brain.ts       # Query engine
├── scripts/
│   ├── indexer.py            # Python indexer
│   └── requirements.txt      # Python deps
└── data/chroma/              # Vector DB (auto-created)
```

### Adding Features

**New embedding model:**
```python
# scripts/indexer.py
EMBEDDING_MODEL = "your-model"  # Must be in Ollama
```

**Different complex model:**
```bash
# .env.local
COMPLEX_MODEL=anthropic/claude-3-opus  # More expensive, better reasoning
```

## Troubleshooting

### "Ollama connection refused"
```bash
# Make sure Ollama is running
ollama serve

# Test
curl http://localhost:11434/api/tags
```

### "No results found"
```bash
# Check if vault path is correct
ls "$OBSIDIAN_VAULT"

# Force reindex
npm run index:force
```

### Python import errors
```bash
cd scripts
pip3 install -r requirements.txt --upgrade
```

## Security

- ✅ Embeddings: Local Ollama (no network)
- ✅ Vector DB: Local SQLite (no cloud)
- ✅ Vault: Local filesystem only
- ⚠️ Complex queries: Sent to Anthropic via OpenRouter
  - Only when explicitly triggered
  - Context limited to top 5 chunks
  - No full vault data leaves machine

## License

MIT - Part of kdash ecosystem
