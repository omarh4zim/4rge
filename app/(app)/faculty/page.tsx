import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { FacultyClient } from "./FacultyClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Faculty Dashboard | 4RGE",
};

export default async function FacultyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const isDev = process.env.NODE_ENV !== "production";

  // Server-side double lock
  if (profile?.role !== "teacher") {
    redirect("/dashboard");
  }

  const adminClient = createAdminClient();

  // Query classes created by/assigned to this teacher
  const { data: teacherClasses } = await adminClient
    .from("classes")
    .select("id, name, join_code, created_at")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false });

  const classesList = teacherClasses || [];
  const classIds = classesList.map((c) => c.id);

  let enrollments: any[] = [];
  let studentIds: string[] = [];
  let progress: any[] = [];

  if (classIds.length > 0) {
    const enrollmentsRes = await adminClient
      .from("enrollments")
      .select("user_id, class_id, profiles(id, username, display_name, total_xp, streak_count, created_at)")
      .in("class_id", classIds);

    enrollments = enrollmentsRes.data || [];
    studentIds = enrollments.map((e) => e.user_id);

    if (studentIds.length > 0) {
      const progressRes = await adminClient
        .from("quest_progress")
        .select("*")
        .in("user_id", studentIds);
      progress = progressRes.data || [];
    }
  }

  const questsRes = await adminClient
    .from("quests")
    .select("id, title, module");

  const quests = questsRes.data || [];

  return (
    <FacultyClient
      isDev={isDev}
      profile={profile}
      teacherClasses={classesList}
      enrollments={enrollments}
      progress={progress}
      quests={quests}
    />
  );
}
