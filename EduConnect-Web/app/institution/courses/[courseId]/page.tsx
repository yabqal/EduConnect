import CourseEditor from "@/components/course-editor/CourseEditor";
import PageHeader from "@/components/shared/PageHeader";

export default async function InstitutionCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return (
    <div>
      <PageHeader title="Course editor" />
      <CourseEditor
        courseId={courseId}
        hideCreateCourse
        showInstructors
        portalBasePath="/institution"
      />
    </div>
  );
}
