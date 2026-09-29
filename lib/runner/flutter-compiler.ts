import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export async function compileFlutter(source: string) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'flutter-compile-'));
  const workspaceId = path.basename(tempDir);
  try {
    const start = Date.now();
    // Scaffold minimal flutter web project
    await execAsync('flutter create --platforms web --empty preview_app', { cwd: tempDir, shell: process.platform === 'win32' });
    const appDir = path.join(tempDir, 'preview_app');
    
    // Inject the student's code
    await fs.writeFile(path.join(appDir, 'lib', 'main.dart'), source);
    
    // Compile using dart2js (simulating dart-services compilation)
    try {
      await execAsync(`flutter build web --profile --base-href /api/preview/${workspaceId}/`, { cwd: appDir, shell: process.platform === 'win32' });
      // On success, do NOT delete the temp directory. Return the workspaceId.
      return { success: true, durationMs: Date.now() - start, workspaceId };
    } catch (e: any) {
      const errorStr = e.stdout || e.stderr || e.message || '';
      return { success: false, durationMs: Date.now() - start, error: errorStr };
    }
  } catch (e: any) {
     return { success: false, durationMs: 0, error: e.message };
  }
}
