import { NextResponse, NextRequest } from 'next/server';
import { compileFlutter } from '@/lib/runner/flutter-compiler';

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();
    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const result = await compileFlutter(code);

    if (!result.success) {
      return NextResponse.json({ 
        success: false, 
        error: result.error 
      }, { status: 400 });
    }

    return NextResponse.json({ 
      success: true, 
      previewUrl: `/api/preview/${result.workspaceId}/index.html`,
      durationMs: result.durationMs 
    });
  } catch (error: any) {
    console.error('Compilation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
