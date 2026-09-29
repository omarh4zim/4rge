import { NextRequest, NextResponse } from 'next/server';
import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs/promises';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; slug: string[] }> }
) {
  try {
    const params = await context.params;
    const { id, slug } = params;

    if (!id || !slug || slug.length === 0) {
      return new NextResponse('Not Found', { status: 404 });
    }

    // Security check: ensure id matches flutter-compile- format
    if (!id.startsWith('flutter-compile-') || id.includes('/') || id.includes('\\')) {
      return new NextResponse('Invalid Workspace ID', { status: 400 });
    }

    const requestedPath = slug.join('/');
    // Prevent directory traversal
    if (requestedPath.includes('..')) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    // Reconstruct the path to the temporary build directory
    const tempDir = path.join(os.tmpdir(), id);
    const webBuildDir = path.join(tempDir, 'preview_app', 'build', 'web');
    const filePath = path.join(webBuildDir, requestedPath);

    try {
      const stat = await fs.stat(filePath);
      if (!stat.isFile()) {
        return new NextResponse('Not Found', { status: 404 });
      }
    } catch {
      return new NextResponse('Not Found', { status: 404 });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.html') {
      let html = await fs.readFile(filePath, 'utf-8');
      // Replace base href to point to this preview's isolated path
      if (html.includes('<base href="')) {
        html = html.replace(/<base href="[^"]*">/, `<base href="/api/preview/${id}/">`);
      } else if (html.includes('<head>')) {
        html = html.replace('<head>', `<head><base href="/api/preview/${id}/">`);
      }
      return new NextResponse(html, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
        },
      });
    }

    const fileBuffer = await fs.readFile(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        // Optional caching headers for assets
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Preview error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
