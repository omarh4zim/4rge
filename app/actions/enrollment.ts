"use server";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function enrollInCourse(courseId: string): Promise<{ error?: string; firstQuestSlug?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  // Fetch the course (class) to get its name and first quest
  const { data: course, error: courseError } = await supabase
    .from("classes")
    .select("id, name")
    .eq("id", courseId)
    .single();
  if (courseError || !course) return { error: "Course not found." };

  // Find the first quest for this course (or fallback to global first quest)
  const { data: firstQuest } = await supabase
    .from("quests")
    .select("id, slug")
    .order("order_in_module", { ascending: true })
    .limit(1)
    .single();

  const { error: enrollError } = await supabase
    .from("enrollments")
    .upsert(
      {
        user_id: user.id,
        class_id: courseId,
        track_name: course.name,
        first_quest_id: firstQuest?.id ?? null,
      },
      { onConflict: "user_id" }
    );

  if (enrollError) return { error: "Enrollment failed. Please try again." };

  revalidatePath("/dashboard");
  revalidatePath("/courses");
  return { firstQuestSlug: firstQuest?.slug };
}
