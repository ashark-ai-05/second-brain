#!/usr/bin/env python3
"""
Second Brain Indexer
Indexes Obsidian vault into ChromaDB using Ollama embeddings.
100% local - no data leaves the machine.
"""

import os
import sys
import glob
import frontmatter
import chromadb
from chromadb.config import Settings
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Optional
import re

# Configuration
VAULT_PATH = os.getenv("OBSIDIAN_VAULT", "/Users/indibc/Library/Mobile Documents/iCloud~md~obsidian/Documents/Main")
CHROMA_PATH = os.getenv("CHROMA_DB_PATH", "./data/chroma")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "nomic-embed-text")
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "500"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "100"))

class SecondBrainIndexer:
    def __init__(self):
        self.client = chromadb.Client(Settings(
            persist_directory=CHROMA_PATH,
            anonymized_telemetry=False
        ))
        self.collection = self.client.get_or_create_collection(
            name="second_brain",
            metadata={"hnsw:space": "cosine"}
        )
        
    def chunk_text(self, text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[str]:
        """Split text into overlapping chunks."""
        # Clean up text
        text = re.sub(r'\n+', '\n', text).strip()
        
        chunks = []
        start = 0
        text_len = len(text)
        
        while start < text_len:
            end = min(start + size, text_len)
            
            # Try to break at sentence or paragraph boundary
            if end < text_len:
                # Look for sentence boundary
                for i in range(min(50, end - start)):
                    if text[end - i - 1] in '.!?\n':
                        end = end - i
                        break
            
            chunk = text[start:end].strip()
            if len(chunk) > 50:  # Ignore tiny chunks
                chunks.append(chunk)
            
            start = end - overlap
            
        return chunks
    
    def parse_markdown(self, filepath: str) -> Optional[Dict]:
        """Parse a Markdown file with frontmatter."""
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            post = frontmatter.loads(content)
            
            return {
                'title': post.get('title', Path(filepath).stem),
                'content': post.content,
                'tags': post.get('tags', []),
                'date': post.get('date', datetime.fromtimestamp(os.path.getmtime(filepath))),
                'filepath': filepath,
                'folder': Path(filepath).parent.name
            }
        except Exception as e:
            print(f"⚠️  Error parsing {filepath}: {e}")
            return None
    
    def get_embedding(self, text: str) -> List[float]:
        """Get embedding from Ollama."""
        import requests
        
        try:
            response = requests.post(
                f"{OLLAMA_HOST}/api/embeddings",
                json={
                    "model": EMBEDDING_MODEL,
                    "prompt": text[:8000]  # Truncate if too long
                },
                timeout=30
            )
            response.raise_for_status()
            return response.json()['embedding']
        except Exception as e:
            print(f"❌ Embedding error: {e}")
            raise
    
    def index_file(self, filepath: str, force: bool = False) -> int:
        """Index a single file. Returns number of chunks indexed."""
        doc = self.parse_markdown(filepath)
        if not doc:
            return 0
        
        # Check if already indexed and unchanged
        file_hash = str(hash(doc['content']))
        existing = self.collection.get(
            where={"source": filepath},
            include=['metadatas']
        )
        
        if existing['ids'] and not force:
            old_hash = existing['metadatas'][0].get('content_hash')
            if old_hash == file_hash:
                print(f"⏭️  Skipping (unchanged): {filepath}")
                return 0
            else:
                # Delete old chunks
                self.collection.delete(where={"source": filepath})
                print(f"🔄 Updating: {filepath}")
        else:
            print(f"📝 Indexing: {filepath}")
        
        # Chunk content
        full_text = f"{doc['title']}\n\n{doc['content']}"
        chunks = self.chunk_text(full_text)
        
        if not chunks:
            return 0
        
        # Generate embeddings and store
        ids = []
        embeddings = []
        documents = []
        metadatas = []
        
        for i, chunk in enumerate(chunks):
            chunk_id = f"{filepath}::{i}"
            ids.append(chunk_id)
            documents.append(chunk)
            
            # Get embedding
            embedding = self.get_embedding(chunk)
            embeddings.append(embedding)
            
            metadatas.append({
                'source': filepath,
                'title': doc['title'],
                'folder': doc['folder'],
                'tags': ','.join(doc['tags']) if doc['tags'] else '',
                'chunk_index': i,
                'total_chunks': len(chunks),
                'content_hash': file_hash,
                'indexed_at': datetime.now().isoformat()
            })
        
        # Batch add to ChromaDB
        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas
        )
        
        return len(chunks)
    
    def index_vault(self, force: bool = False):
        """Index entire vault."""
        print(f"\n📚 Indexing Obsidian Vault")
        print(f"   Path: {VAULT_PATH}")
        print(f"   ChromaDB: {CHROMA_PATH}")
        print(f"   Model: {EMBEDDING_MODEL}")
        print()
        
        # Find all markdown files
        pattern = os.path.join(VAULT_PATH, "**/*.md")
        files = glob.glob(pattern, recursive=True)
        
        # Exclude common patterns
        exclude = ['.obsidian', '.git', '.trash', '_templates']
        files = [f for f in files if not any(x in f for x in exclude)]
        
        print(f"Found {len(files)} Markdown files\n")
        
        total_chunks = 0
        indexed_files = 0
        
        for filepath in files:
            try:
                chunks = self.index_file(filepath, force=force)
                if chunks > 0:
                    total_chunks += chunks
                    indexed_files += 1
            except Exception as e:
                print(f"❌ Failed to index {filepath}: {e}")
        
        print(f"\n✅ Indexed {indexed_files} files → {total_chunks} chunks")
        
        # Persist
        print(f"💾 Saved to: {CHROMA_PATH}")
        
        return {
            'files_indexed': indexed_files,
            'chunks_created': total_chunks,
            'vault_path': VAULT_PATH
        }
    
    def query(self, q: str, n_results: int = 5) -> List[Dict]:
        """Query the index."""
        embedding = self.get_embedding(q)
        
        results = self.collection.query(
            query_embeddings=[embedding],
            n_results=n_results,
            include=['documents', 'metadatas', 'distances']
        )
        
        return [
            {
                'content': doc,
                'metadata': meta,
                'distance': dist
            }
            for doc, meta, dist in zip(
                results['documents'][0],
                results['metadatas'][0],
                results['distances'][0]
            )
        ]
    
    def stats(self) -> Dict:
        """Get index statistics."""
        count = self.collection.count()
        
        # Get unique files
        all_meta = self.collection.get(include=['metadatas'])
        files = set()
        folders = set()
        
        if all_meta['metadatas']:
            for meta in all_meta['metadatas']:
                files.add(meta.get('source', 'unknown'))
                folders.add(meta.get('folder', 'unknown'))
        
        return {
            'total_chunks': count,
            'unique_files': len(files),
            'folders': sorted(folders),
            'vault_path': VAULT_PATH,
            'db_path': CHROMA_PATH,
            'embedding_model': EMBEDDING_MODEL
        }

def main():
    import argparse
    
    parser = argparse.ArgumentParser(description='Second Brain Indexer')
    parser.add_argument('action', choices=['index', 'query', 'stats', 'reset'])
    parser.add_argument('--query', '-q', help='Query string')
    parser.add_argument('--force', '-f', action='store_true', help='Force reindex')
    
    args = parser.parse_args()
    
    indexer = SecondBrainIndexer()
    
    if args.action == 'index':
        result = indexer.index_vault(force=args.force)
        print("\n" + json.dumps(result, indent=2, default=str))
    
    elif args.action == 'query':
        if not args.query:
            print("❌ --query required")
            sys.exit(1)
        results = indexer.query(args.query)
        print(json.dumps(results, indent=2, default=str))
    
    elif args.action == 'stats':
        stats = indexer.stats()
        print(json.dumps(stats, indent=2, default=str))
    
    elif args.action == 'reset':
        indexer.client.delete_collection("second_brain")
        print("✅ Collection deleted. Run 'index' to rebuild.")

if __name__ == "__main__":
    import json
    main()
