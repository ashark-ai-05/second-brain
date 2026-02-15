import { NextRequest, NextResponse } from 'next/server';
import { secondBrain } from '@/lib/second-brain';

export async function GET(req: NextRequest) {
  try {
    await secondBrain.init();
    const stats = await secondBrain.stats();
    
    return NextResponse.json({
      success: true,
      stats,
      config: {
        vaultPath: process.env.OBSIDIAN_VAULT,
        chromaPath: process.env.CHROMA_DB_PATH || './data/chroma',
        embeddingModel: process.env.EMBEDDING_MODEL || 'nomic-embed-text',
        complexModel: process.env.COMPLEX_MODEL || 'anthropic/claude-3.5-sonnet',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to get status', details: String(error) },
      { status: 500 }
    );
  }
}
