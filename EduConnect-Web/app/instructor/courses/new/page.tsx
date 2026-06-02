"use client";

import { useRouter } from "next/navigation";
import CourseCreationWizard from "@/components/course-creation/CourseCreationWizard";

export default function InstructorCourseCreatePage() {
  const router = useRouter();

  return (
    <div className="py-2">
      <CourseCreationWizard
        onComplete={(courseId) => {
          router.push(`/instructor/courses/${courseId}`);
        }}
      />
    </div>
  );
}