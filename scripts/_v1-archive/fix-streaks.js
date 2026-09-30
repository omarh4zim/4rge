const fs = require('fs');
const { resolve } = require('path');
const { createClient } = require('@supabase/supabase-js');

const envFile = fs.readFileSync(resolve(process.cwd(), '.env.local'), 'utf-8');
envFile.split('\n').forEach(line => {
  const match = line.replace('\r', '').match(/^([^#=]+)=(.*)$/);
  if (match) process.env[match[1].trim()] = match[2].trim();
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
  const { data: users } = await supabase.from('profiles').select('id, total_xp');
  for (const user of users) {
    if (user.total_xp > 0) {
      await supabase.from('profiles').update({ streak_count: 1 }).eq('id', user.id);
    }
  }
  console.log("Updated streaks");
}
run();
