'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  mode?: 'local' | 'hybrid';
  cost?: number;
  sources?: Array<{
    metadata: {
      title: string;
      folder: string;
      source: string;
    };
    content: string;
    distance: number;
  }>;
}

interface Stats {
  totalChunks: number;
  sampleFiles: string[];
  folders: string[];
  embeddingModel: string;
  complexModel: string;
}

export default function BrainChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [indexing, setIndexing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/brain/status');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  };

  const handleIndex = async () => {
    setIndexing(true);
    try {
      const res = await fetch('/api/brain/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: false }),
      });
      const data = await res.json();
      
      if (data.success) {
        alert(`✅ Indexing complete!\nFiles: ${data.result?.files_indexed || 'N/A'}\nChunks: ${data.result?.chunks_created || 'N/A'}`);
        fetchStats();
      } else {
        alert('❌ Indexing failed: ' + (data.error || 'Unknown error'));
      }
    } catch (e) {
      alert('❌ Indexing failed: ' + String(e));
    } finally {
      setIndexing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const res = await fetch('/api/brain/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMessage, topK: 5 }),
      });

      const data = await res.json();
      
      if (data.success) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.answer,
          mode: data.mode,
          cost: data.cost,
          sources: data.sources,
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '❌ Error: ' + (data.error || 'Query failed'),
        }]);
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '❌ Network error: ' + String(e),
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 p-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">🧠 Second Brain</h1>
          <p className="text-sm text-gray-400">
            {stats ? `${stats.totalChunks} chunks indexed` : 'Loading...'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchStats}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm"
          >
            Refresh
          </button>
          <button
            onClick={handleIndex}
            disabled={indexing}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded text-sm"
          >
            {indexing ? 'Indexing...' : 'Index Vault'}
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 mt-10">
            <p className="text-lg mb-2">Ask me anything about your notes</p>
            <p className="text-sm">Simple lookups are free • Complex queries use Claude (~$0.01-0.10)</p>
            <div className="mt-6 space-x-2">
              <button
                onClick={() => setInput('What are my project ideas?')}
                className="px-3 py-1 bg-gray-800 rounded text-sm hover:bg-gray-700"
              >
                What are my project ideas?
              </button>
              <button
                onClick={() => setInput('Summarize my trading notes')}
                className="px-3 py-1 bg-gray-800 rounded text-sm hover:bg-gray-700"
              >
                Summarize trading notes
              </button>
              <button
                onClick={() => setInput('How do I set up kdash?')}
                className="px-3 py-1 bg-gray-800 rounded text-sm hover:bg-gray-700"
              >
                How do I set up kdash?
              </button>
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-3xl p-4 rounded-lg ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-100'
              }`}
            >
              {m.mode && (
                <div className="flex items-center gap-2 mb-2 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded ${
                      m.mode === 'local'
                        ? 'bg-green-900 text-green-300'
                        : 'bg-purple-900 text-purple-300'
                    }`}
                  >
                    {m.mode === 'local' ? '📍 Local' : '🔮 Hybrid'}
                  </span>
                  {m.cost !== undefined && m.cost > 0 && (
                    <span className="text-gray-400">
                      ~${m.cost.toFixed(4)}
                    </span>
                  )}
                </div>
              )}
              <div className="whitespace-pre-wrap">{m.content}</div>
              
              {m.sources && m.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <p className="text-xs text-gray-400 mb-2">Sources:</p>
                  <div className="flex flex-wrap gap-2">
                    {m.sources.map((s, j) => (
                      <span
                        key={j}
                        className="text-xs px-2 py-1 bg-gray-700 rounded"
                        title={s.content.slice(0, 200)}
                      >
                        {s.metadata.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-gray-800 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your notes..."
            className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg font-medium"
          >
            Send
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Local embeddings • Optional Claude for complex queries • No data leaves machine for simple lookups
        </p>
      </form>
    </div>
  );
}
