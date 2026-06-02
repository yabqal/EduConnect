"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { ASSESSMENT_STATUS_LABELS, ASSESSMENT_TYPE_LABELS } from "@/lib/api/enums";
import { fetchAssessmentsByCourse, type AssessmentRecord } from "@/lib/api/assessment";
import AssessmentCreateForm, { type LessonOption } from "./AssessmentCreateForm";

export default function AssessmentsTab({
  courseId,
  basePath,
  lessons = [],
}: {
  courseId: string;
  basePath: string;
  lessons?: LessonOption[];
}) {
  const [list, setList] = useState<AssessmentRecord[]>([]);
  const [showForm, setShowForm] = useState(false);

  const load = () => fetchAssessmentsByCourse(courseId).then(setList).catch(() => setList([]));

  useEffect(() => {
    load();
  }, [courseId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Create quizzes, assignments, and exams for this course. Link them to a lesson or keep them course-wide.
        </p>
        <Button onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Cancel" : "New assessment"}
        </Button>
      </div>

      {showForm ? (
        <AssessmentCreateForm
          courseId={courseId}
          lessons={lessons}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      <div className="soft-panel divide-y divide-border">
        {list.map((assessment) => (
          <div key={assessment.assessmentId} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <p className="font-medium">{assessment.title}</p>
              <p className="text-xs text-muted-foreground">
                {ASSESSMENT_TYPE_LABELS[assessment.assessmentType]} ·{" "}
                {ASSESSMENT_STATUS_LABELS[assessment.assessmentStatus]}
                {assessment.dueDate
                  ? ` · Due ${new Date(assessment.dueDate).toLocaleString()}`
                  : ""}
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href={`${basePath}/courses/${courseId}/assessments/${assessment.assessmentId}`}>
                Edit
              </Link>
            </Button>
          </div>
        ))}
        {list.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No assessments yet</p>
        ) : null}
      </div>
    </div>
  );
}
