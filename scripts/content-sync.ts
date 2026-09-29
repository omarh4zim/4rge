import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function syncContent() {
  const contentDir = path.join(process.cwd(), 'content');
  if (!fs.existsSync(contentDir)) {
    console.log('No content directory found, skipping sync.');
    return;
  }

  const files = fs.readdirSync(contentDir);
  for (const file of files) {
    if (file.endsWith('.md')) {
      const content = fs.readFileSync(path.join(contentDir, file), 'utf-8');
      
      // Basic frontmatter parser for testing
      const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
      const metadata: any = {};
      let instructions_md = content;
      
      if (frontmatterMatch) {
        instructions_md = content.slice(frontmatterMatch[0].length).trim();
        const lines = frontmatterMatch[1].split('\n');
        for (const line of lines) {
          const [key, ...rest] = line.split(':');
          if (key && rest.length) {
            metadata[key.trim()] = rest.join(':').trim();
          }
        }
      }

      if (metadata.slug && metadata.title) {
        console.log(`Syncing quest: ${metadata.slug}`);
        const { error } = await supabase.from('quests').upsert({
          slug: metadata.slug,
          title: metadata.title,
          track: metadata.track || 'A',
          xp_bounty: parseInt(metadata.xp_bounty || '20', 10),
          instructions_md,
          starter_code: metadata.starter_code || '',
        }, { onConflict: 'slug' });

        if (error) {
          console.error(`Failed to sync ${metadata.slug}:`, error);
        }
      }
    }
  }
  console.log('Content sync complete.');
}

syncContent().catch(console.error);
