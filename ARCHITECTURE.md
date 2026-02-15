# Hybrid Second Brain Architecture

## Overview
100% local knowledge storage + retrieval with optional AI enhancement for complex queries.

## Stack
- **Embeddings:** Ollama + nomic-embed-text (768-dim, local, $0)
- **Vector DB:** ChromaDB with SQLite backend (local, file-based)
- **Source:** Obsidian vault (Markdown files)
- **Complex Queries:** Claude 3.5 Sonnet via OpenRouter (pay-per-use, ~$3/1M tokens in, $15/1M out)

## Cost Model
| Operation | Cost | Privacy |
|-----------|------|---------|
| Index vault | $0 | 100% local |
| Simple search | $0 | 100% local |
| Complex synthesis | ~$0.01-0.10/query | Sent to Claude |

## Components

### 1. Indexer (`scripts/indexer.py`)
- Watches Obsidian vault for changes
- Chunks Markdown files (semantic + fixed)
- Generates embeddings via Ollama
- Stores in ChromaDB

### 2. Query Engine (`lib/second-brain.ts`)
- Hybrid search: vector similarity + keyword
- Auto-detect complexity:
  - Simple lookup → Local only
  - Complex reasoning → RAG + Claude

### 3. API Routes
- `POST /api/brain/index` - Trigger indexing
- `POST /api/brain/query` - Query with auto-routing
- `GET /api/brain/status` - Stats (docs, chunks, last index)

## File Structure
```
second-brain/
├── app/
│   ├── api/brain/index/route.ts
│   ├── api/brain/query/route.ts
│   ├── api/brain/status/route.ts
│   └── components/BrainChat.tsx
├── scripts/
│   ├── indexer.py          # Python indexer (Ollama + Chroma)
│   └── requirements.txt
├── lib/
│   └── second-brain.ts     # Query engine
└── data/
    └── chroma/             # Vector DB files
```

## Usage Flow
1. User adds notes to Obsidian vault
2. Run indexer (manual or cron) → Embeds locally
3. Query via kassistant interface
4. Simple queries: Local vector search
5. Complex queries: RAG (top 5 chunks) + Claude synthesis
