import { NextRequest, NextResponse } from 'next/server';
import { secondBrain } from '@/lib/second-brain';

export async function POST(req: NextRequest) {
  try {
    await secondBrain.init();
    
    const { query, topK = 5 } = await req.json();
    
    if (!query) {
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
      );
    }

    const result = await secondBrain.query(query, topK);
    
    return NextResponse.json({
      success: true,
      query,
      ...result,
    });
  } catch (error) {
    console.error('Query error:', error);
    return NextResponse.json(
      { error: 'Query failed', details: String(error) },
      { status: 500 }
    );
  }
}
