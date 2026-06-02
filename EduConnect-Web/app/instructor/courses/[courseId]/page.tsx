import InstructorCourseAuthoring from "@/components/course-editor/InstructorCourseAuthoring";
import PageHeader from "@/components/shared/PageHeader";

export default async function InstructorCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Course editor"
        description="Manage content, thumbnails, quizzes, exams, assignments, and live sessions."
      />
      <InstructorCourseAuthoring courseId={courseId} />
    </div>
  );
}
