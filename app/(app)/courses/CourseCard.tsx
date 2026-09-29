"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { enrollInCourse } from "@/app/actions/enrollment";

interface Course {
  id: string;
  name: string;
  join_code: string;
  description?: string | null;
}

interface CourseCardProps {
  course: Course;
  isEnrolled: boolean;
}

export function CourseCard({ course, isEnrolled }: CourseCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const handleEnroll = () => {
    startTransition(async () => {
      const result = await enrollInCourse(course.id);
      if (result.error) {
        setError(result.error);
      } else {
        router.push(`/courses/${course.id}`);
      }
    });
  };

  return (
    <div
      className={`border-2 flex flex-col h-full bg-[#12151C] transition-colors p-5 ${
        isEnrolled
          ? "border-[#00F0FF] [box-shadow:4px_4px_0_0_#00F0FF]"
          : "border-[#262B38] hover:border-[#00F0FF] hover:[box-shadow:4px_4px_0_0_#00F0FF]"
      }`}
    >
      <div className="flex-1">
        <h3 className="font-black text-lg text-[#E8EAF0] uppercase tracking-tight mb-2">
          {course.name}
        </h3>
        <p className="text-sm text-[#8A92A6]">
          {course.description || "No description available."}
        </p>
      </div>

      <div className="mt-6">
        {error && (
          <p className="text-[#FF0055] text-xs font-mono uppercase mb-2">
            ERR: {error}
          </p>
        )}
        {isEnrolled ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#00F0FF]" />
              <span className="font-mono text-xs font-bold text-[#00F0FF] uppercase tracking-widest">
                Enrolled
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/courses/${course.id}`)}
              className="border-[#00F0FF] text-[#00F0FF] hover:bg-[#00F0FF] hover:text-black gap-2"
            >
              Go to Course <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Button
            variant="primary"
            size="md"
            className="w-full justify-between group"
            onClick={handleEnroll}
            disabled={isPending}
          >
            {isPending ? "Enrolling..." : "Enroll"}
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Button>
        )}
      </div>
    </div>
  );
}
