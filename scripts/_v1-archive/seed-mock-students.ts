
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function seedStudents() {
  console.log("Seeding mock students for Faculty Dashboard...");
  
  const mockStudents = [
    { email: "alice.wu@university.edu", handle: "alicew", name: "Alice Wu", xp: 1250, streak: 5 },
    { email: "bob.smith@university.edu", handle: "bobsmith", name: "Bob Smith", xp: 450, streak: 1 },
    { email: "charlie.d@university.edu", handle: "charlied", name: "Charlie Davis", xp: 300, streak: 0 },
    { email: "diana.p@university.edu", handle: "dianap", name: "Diana Prince", xp: 2100, streak: 14 },
    { email: "evan.m@university.edu", handle: "evanm", name: "Evan Miller", xp: 850, streak: 3 },
    { email: "fiona.g@university.edu", handle: "fionag", name: "Fiona Gallagher", xp: 1500, streak: 7 },
    { email: "george.h@university.edu", handle: "georgeh", name: "George Harrison", xp: 100, streak: 0 },
  ];

  for (const stu of mockStudents) {
    // Check if user exists
    const { data: users } = await supabase.auth.admin.listUsers();
    const existingUser = users.users.find(u => u.email === stu.email);
    let userId;

    if (!existingUser) {
      const { data: newUser, error } = await supabase.auth.admin.createUser({
        email: stu.email,
        password: "password123",
        email_confirm: true,
      });
      if (error) {
        console.error(`Error creating user ${stu.email}:`, error);
        continue;
      }
      userId = newUser.user.id;
    } else {
      userId = existingUser.id;
    }

    // Upsert profile
    await supabase.from("profiles").upsert({
      id: userId,
      username: stu.handle,
      display_name: stu.name,
      total_xp: stu.xp,
      streak_count: stu.streak,
      role: 'student'
    });

    // Upsert enrollment
    const { error: err2 } = await supabase.from("enrollments").upsert({
      user_id: userId,
      class_id: "00000000-0000-0000-0000-000000000001",
      track_name: "Dart Foundations"
    }, { onConflict: "user_id" });
    if (err2) console.error("Enrollment error:", err2);

    // Mock progress (random quests)
    const { data: quests } = await supabase.from("quests").select("id").limit(5);
    if (quests) {
      const numCompleted = Math.floor(Math.random() * 5); // 0 to 4
      for (let i = 0; i < numCompleted; i++) {
        const q = quests[i];
        const { error: err3 } = await supabase.from("quest_progress").upsert({
          user_id: userId,
          quest_id: q.id,
          status: "completed",
          completed_at: new Date().toISOString()
        }, { onConflict: "user_id,quest_id" });
        if (err3) console.error("Quest Progress error:", err3);
      }
      // Add one in-progress
      if (quests[numCompleted]) {
        const { error: err4 } = await supabase.from("quest_progress").upsert({
          user_id: userId,
          quest_id: quests[numCompleted].id,
          status: "in_progress",
        }, { onConflict: "user_id,quest_id" });
        if (err4) console.error("Quest Progress error (in-progress):", err4);
      }
    }
  }

  console.log("Mock students seeded successfully!");
}

seedStudents().catch(console.error);
