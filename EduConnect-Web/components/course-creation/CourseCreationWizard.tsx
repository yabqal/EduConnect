"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CourseStep from "./steps/CourseStep";
import ModuleStep from "./steps/ModuleStep";
import LessonStep from "./steps/LessonStep";
import MaterialsStep from "./steps/MaterialsStep";
import type { CourseRecord, ModuleRecord, LessonRecord } from "@/lib/api/types";

export type CourseCreationState = {
  course: CourseRecord | null;
  modules: ModuleRecord[];
  lessons: LessonRecord[];
  selectedModuleId: string | null;
};

const STEPS = [
  { id: 1, label: "Course", description: "Create your course" },
  { id: 2, label: "Modules", description: "Organize with modules" },
  { id: 3, label: "Lessons", description: "Add lessons to modules" },
  { id: 4, label: "Materials", description: "Add course materials" },
];

type CourseCreationWizardProps = {
  onComplete?: (courseId: string) => void;
};

export default function CourseCreationWizard({ onComplete }: CourseCreationWizardProps) {
  const [step, setStep] = useState(1);
  const [state, setState] = useState<CourseCreationState>({
    course: null,
    modules: [],
    lessons: [],
    selectedModuleId: null,
  });

  const handleNext = () => {
    if (step < STEPS.length) setStep(step + 1);
  };

  const handlePrevious = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleCourseCreate = (course: CourseRecord) => {
    setState((prev) => ({ ...prev, course }));
    handleNext();
  };

  const handleModulesAdd = (modules: ModuleRecord[]) => {
    setState((prev) => ({ ...prev, modules }));
    handleNext();
  };

  const handleModulesChange = (modules: ModuleRecord[]) => {
    setState((prev) => ({ ...prev, modules }));
  };

  const handleLessonsAdd = (lessons: LessonRecord[], selectedModuleId: string | null) => {
    setState((prev) => ({ ...prev, lessons, selectedModuleId }));
    handleNext();
  };

  const handleLessonsChange = (lessons: LessonRecord[], selectedModuleId: string | null) => {
    setState((prev) => ({ ...prev, lessons, selectedModuleId }));
  };

  const handleMaterialsComplete = () => {
    if (state.course) {
      onComplete?.(state.course.courseId);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Create a New Course</h1>
        <p className="mt-2 text-sm text-muted-foreground">Follow these steps to build your course from the ground up.</p>
      </div>

      {/* Progress Steps Indicator */}
      <div className="relative">
        <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-border/50" />
        <div className="relative flex justify-between">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            return (
              <div key={s.id} className="flex flex-col items-center bg-background px-2 relative z-10 w-24">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full font-semibold transition-all duration-300 shadow-sm",
                    isActive
                      ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                      : isCompleted
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground border-2 border-border"
                  )}
                >
                  {isCompleted ? <Check className="h-5 w-5" /> : s.id}
                </div>
                <div className="mt-3 text-center">
                  <p className={cn("text-sm font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>{s.label}</p>
                  <p className="text-[10px] text-muted-foreground hidden sm:block mt-1 leading-tight">{s.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="soft-panel relative overflow-hidden bg-card/50 min-h-[400px]">
        <div className="p-6 sm:p-8">
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <CourseStep
                onCourseCreate={handleCourseCreate}
                course={state.course}
              />
            </div>
          )}
          {step === 2 && state.course && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <ModuleStep
                course={state.course}
                initialModules={state.modules}
                onModulesAdd={handleModulesAdd}
              />
            </div>
          )}
          {step === 3 && state.course && state.modules.length > 0 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <LessonStep
                course={state.course}
                modules={state.modules}
                initialLessons={state.lessons}
                onModulesChange={handleModulesChange}
                onLessonsChange={handleLessonsChange}
                onLessonsAdd={handleLessonsAdd}
              />
            </div>
          )}
          {step === 4 && state.course && state.modules.length > 0 && state.lessons.length > 0 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <MaterialsStep
                course={state.course}
                modules={state.modules}
                lessons={state.lessons}
                onModulesChange={handleModulesChange}
                onLessonsChange={handleLessonsChange}
                onComplete={handleMaterialsComplete}
              />
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between border-t border-border pt-6">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={step === 1}
          className="gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous Step
        </Button>

        {step < STEPS.length && (
          <Button
            onClick={handleNext}
            disabled={
              (step === 1 && !state.course) ||
              (step === 2 && state.modules.length === 0) ||
              (step === 3 && state.lessons.length === 0)
            }
            className="gap-2"
          >
            Next Step
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
