import PageHeader from "@/components/shared/PageHeader";
import AssessmentEditor from "@/components/course-editor/AssessmentEditor";

export default async function AdminAssessmentPage({
  params,
}: {
  params: Promise<{ courseId: string; assessmentId: string }>;
}) {
  const { courseId, assessmentId } = await params;
  return (
    <div>
      <PageHeader title="Assessment editor" description={`Course ID: ${courseId}`} />
      <AssessmentEditor assessmentId={assessmentId} basePath="/admin" />
    </div>
  );
}
