"use client";

import { useState } from "react";
import { toast } from "sonner";

import CourseWorkspace from "@/components/admin/courses/CourseWorkspace";
import AssessmentsTab from "@/components/course-editor/AssessmentsTab";
import EnrollmentsTab from "@/components/course-editor/EnrollmentsTab";
import CourseInstructorsTab from "@/components/course-editor/CourseInstructorsTab";
import LiveSessionsTab from "@/components/course-editor/LiveSessionsTab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { publishCourse, unpublishCourse } from "@/lib/api/courses";

type CourseEditorProps = {
  courseId?: string;
  hideCreateCourse?: boolean;
  showAssessments?: boolean;
  showInstructors?: boolean;
  portalBasePath: "/institution" | "/instructor" | "/admin";
};

export default function CourseEditor({
  courseId,
  hideCreateCourse = Boolean(courseId),
  showAssessments = false,
  showInstructors = false,
  portalBasePath,
}: CourseEditorProps) {
  const [tab, setTab] = useState("details");
  const id = courseId ?? "";

  const handlePublish = async (publish: boolean) => {
    if (!id) {
      toast.error("Save the course first");
      return;
    }
    try {
      if (publish) await publishCourse(id);
      else await unpublishCourse(id);
      toast.success(publish ? "Course published" : "Course unpublished");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="space-y-6">
      {id ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => handlePublish(true)}>Publish course</Button>
          <Button variant="outline" onClick={() => handlePublish(false)}>
            Unpublish
          </Button>
        </div>
      ) : null}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="details">Details & content</TabsTrigger>
          {showAssessments ? <TabsTrigger value="assessments">Assessments</TabsTrigger> : null}
          {showInstructors ? <TabsTrigger value="instructors">Instructors</TabsTrigger> : null}
          <TabsTrigger value="live">Live classes</TabsTrigger>
          <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
        </TabsList>
        <TabsContent value="details">
          <CourseWorkspace initialCourseId={courseId} hideCreateCourse={hideCreateCourse} />
        </TabsContent>
        {showAssessments && id ? (
          <TabsContent value="assessments">
            <AssessmentsTab courseId={id} basePath={portalBasePath} />
          </TabsContent>
        ) : null}
        {showInstructors && id ? (
          <TabsContent value="instructors">
            <CourseInstructorsTab courseId={id} />
          </TabsContent>
        ) : null}
        {id ? (
          <TabsContent value="live">
            <LiveSessionsTab courseId={id} />
          </TabsContent>
        ) : (
          <TabsContent value="live">
            <p className="text-sm text-muted-foreground">Save the course before scheduling live sessions.</p>
          </TabsContent>
        )}
        {id ? (
          <TabsContent value="enrollments">
            <EnrollmentsTab courseId={id} />
          </TabsContent>
        ) : (
          <TabsContent value="enrollments">
            <p className="text-sm text-muted-foreground">Save the course to view enrollments.</p>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
