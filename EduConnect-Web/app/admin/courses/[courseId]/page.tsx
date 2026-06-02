import CourseEditor from "@/components/course-editor/CourseEditor";
import PageHeader from "@/components/shared/PageHeader";

export default async function AdminCourseEditPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <div>
      <PageHeader title="Edit course" description={`Course ID: ${courseId}`} />
      <CourseEditor courseId={courseId} hideCreateCourse portalBasePath="/admin" showAssessments />
    </div>
  );
}
