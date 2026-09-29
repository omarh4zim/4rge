import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { CourseCard } from "./CourseCard";

export const metadata: Metadata = {
  title: "Course Catalog | 4RGE",
  description: "Browse and enroll in courses on 4RGE.",
};

export default async function CoursesCatalogPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const userId = user.id;

  // Fetch all courses (classes)
  const { data: courses, error } = await supabase
    .from("classes")
    .select("id, name, join_code")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching courses:", error.message);
  }

  // Fetch user's active enrollment
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("class_id, track_name")
    .eq("user_id", userId)
    .maybeSingle();

  const enrolledClassId = enrollment?.class_id ?? null;
  const safeCourses = courses ?? [];

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      {/* Page Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12]">
        <div>
          <h1 className="text-sm font-black uppercase tracking-tight text-[#E8EAF0]">
            Course Catalog
          </h1>
        </div>
        <Badge variant="cyan" size="sm">
          BROWSE & ENROLL
        </Badge>
      </div>

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {safeCourses.length === 0 ? (
          <div className="border-2 border-[#262B38] bg-[#12151C] p-8 text-center text-[#8A92A6]">
            No courses available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {safeCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isEnrolled={course.id === enrolledClassId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
