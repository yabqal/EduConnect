"use client";

import { useRef, useState } from "react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { removeCourseThumbnail, resolveCourseThumbnailUrl, uploadCourseThumbnail } from "@/lib/api/courses";
import type { CourseRecord } from "@/lib/api/types";

type CourseThumbnailFieldProps = {
  course: CourseRecord;
  onUpdated: (course: CourseRecord) => void;
};

export default function CourseThumbnailField({ course, onUpdated }: CourseThumbnailFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const previewUrl = resolveCourseThumbnailUrl(course.thumbnailUrl);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }

    setUploading(true);
    try {
      const updated = await uploadCourseThumbnail(course.courseId, file);
      onUpdated(updated);
      toast.success("Thumbnail updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload thumbnail");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    setUploading(true);
    try {
      const updated = await removeCourseThumbnail(course.courseId);
      onUpdated(updated);
      toast.success("Thumbnail removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove thumbnail");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <Label>Course thumbnail</Label>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative flex h-36 w-full max-w-xs items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-muted/30">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt={`${course.title} thumbnail`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImageIcon className="h-8 w-8" />
              <span className="text-xs">No thumbnail yet</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
          />
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="gap-2"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload image
          </Button>
          {previewUrl ? (
            <Button type="button" variant="outline" disabled={uploading} onClick={handleRemove} className="gap-2">
              <Trash2 className="h-4 w-4" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Recommended: landscape image, at least 800×450px.</p>
    </div>
  );
}
