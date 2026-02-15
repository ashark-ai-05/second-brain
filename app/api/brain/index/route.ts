import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const { force = false } = await req.json();
    
    // Run Python indexer
    const scriptPath = path.join(process.cwd(), 'scripts', 'indexer.py');
    const args = ['index', force ? '--force' : ''];
    
    return new Promise((resolve) => {
      const python = spawn('python3', [scriptPath, ...args.filter(Boolean)], {
        env: {
          ...process.env,
          OBSIDIAN_VAULT: process.env.OBSIDIAN_VAULT,
          CHROMA_DB_PATH: process.env.CHROMA_DB_PATH || './data/chroma',
          OLLAMA_HOST: process.env.OLLAMA_HOST || 'http://localhost:11434',
          EMBEDDING_MODEL: process.env.EMBEDDING_MODEL || 'nomic-embed-text',
        },
      });

      let output = '';
      let error = '';

      python.stdout.on('data', (data) => {
        output += data.toString();
      });

      python.stderr.on('data', (data) => {
        error += data.toString();
      });

      python.on('close', (code) => {
        if (code !== 0) {
          resolve(NextResponse.json(
            { error: 'Indexing failed', details: error },
            { status: 500 }
          ));
        } else {
          // Parse the JSON result from output
          try {
            const lines = output.split('\n');
            const jsonLine = lines.find(l => l.startsWith('{'));
            const result = jsonLine ? JSON.parse(jsonLine) : { success: true };
            
            resolve(NextResponse.json({
              success: true,
              output: output.split('\n').filter(l => l && !l.startsWith('{')),
              result,
            }));
          } catch {
            resolve(NextResponse.json({
              success: true,
              output: output.split('\n').filter(Boolean),
            }));
          }
        }
      });
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to trigger index', details: String(error) },
      { status: 500 }
    );
  }
}
