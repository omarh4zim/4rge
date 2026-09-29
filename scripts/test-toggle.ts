
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function run() {
  const mode = process.argv[2];
  
  // Find my main user (the one logged in)
  const { data: users } = await supabase.auth.admin.listUsers();
  const mainUser = users.users.find(u => !u.email?.includes("university.edu")); // The mock students have university.edu
  if (!mainUser) {
    console.log("No main user found.");
    return;
  }
  
  if (mode === "student") {
    await supabase.from("profiles").update({ role: "student" }).eq("id", mainUser.id);
    console.log("Set main user to student.");
  } else if (mode === "teacher") {
    await supabase.from("profiles").update({ role: "teacher" }).eq("id", mainUser.id);
    console.log("Set main user to teacher.");
  } else if (mode === "no-class") {
    await supabase.from("enrollments").update({ class_id: null }).eq("user_id", mainUser.id);
    console.log("Removed class_id from main user.");
  } else {
    console.log("Usage: npx tsx scripts/test-toggle.ts [student|teacher|no-class]");
  }
}
run();
