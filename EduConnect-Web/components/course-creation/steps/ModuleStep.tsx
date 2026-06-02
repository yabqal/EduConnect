"use client";

import { useState } from "react";
import { Plus, GripVertical, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createModule } from "@/lib/api/courses";
import type { CourseRecord, ModuleRecord } from "@/lib/api/types";
import { toast } from "sonner";

type ModuleStepProps = {
  course: CourseRecord;
  initialModules: ModuleRecord[];
  onModulesAdd: (modules: ModuleRecord[]) => void;
};

export default function ModuleStep({ course, initialModules, onModulesAdd }: ModuleStepProps) {
  const [modules, setModules] = useState<ModuleRecord[]>(initialModules);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddModule = async () => {
    if (!title.trim()) {
      toast.error("Module title is required");
      return;
    }
    
    setLoading(true);
    try {
      const newModule = await createModule({
        courseId: course.courseId,
        title: title.trim(),
        description: description.trim(),
        orderIndex: modules.length,
        moduleStatus: 0,
      });
      
      const updatedModules = [...modules, { ...newModule, courseId: course.courseId }];
      setModules(updatedModules);
      setTitle("");
      setDescription("");
      toast.success("Module added successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add module");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">Add Modules</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Organize your course into broad sections or weeks. You must add at least one module.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Module Form */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="space-y-2">
            <Label htmlFor="module-title">Module Title *</Label>
            <Input
              id="module-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Week 1: Introduction"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="module-description">Description (Optional)</Label>
            <Textarea
              id="module-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of what will be covered..."
              rows={3}
            />
          </div>
          <Button 
            onClick={handleAddModule} 
            disabled={loading || !title.trim()} 
            className="w-full gap-2"
          >
            <Plus className="h-4 w-4" />
            {loading ? "Adding..." : "Add Module"}
          </Button>
        </div>

        {/* Modules List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Created Modules ({modules.length})
            </h3>
          </div>
          
          {modules.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
              <p className="text-sm">No modules added yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {modules.map((mod, i) => (
                <div key={mod.moduleId || i} className="flex items-center gap-3 rounded-lg border border-border bg-background p-3 shadow-sm transition hover:border-primary/50">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold">{mod.title}</p>
                    {mod.description && (
                      <p className="truncate text-xs text-muted-foreground">{mod.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button 
          onClick={() => onModulesAdd(modules)} 
          disabled={modules.length === 0}
          className="gap-2"
        >
          <CheckCircle2 className="h-4 w-4" />
          Confirm Modules
        </Button>
      </div>
    </div>
  );
}
