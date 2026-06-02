"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader, ImageIcon, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createCourse, uploadCourseThumbnail } from "@/lib/api/courses";
import { fetchActiveCategories, type CategoryRecord } from "@/lib/api/category";
import { CourseStatus, Mode } from "@/lib/api/enums";
import type { CourseRecord } from "@/lib/api/types";

type CourseStepProps = {
  onCourseCreate: (course: CourseRecord) => void;
  course: CourseRecord | null;
};

export default function CourseStep({ onCourseCreate, course: initialCourse }: CourseStepProps) {
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: initialCourse?.title ?? "",
    description: initialCourse?.description ?? "",
    category: initialCourse?.category ?? "",
    mode: initialCourse?.mode ?? Mode.SelfPaced,
    price: initialCourse?.price ?? 0,
    level: initialCourse?.level ?? "Beginner",
  });

  useEffect(() => {
    const loadCategories = async () => {
      try {
        setLoadingCategories(true);
        const data = await fetchActiveCategories();
        setCategories(data);
      } catch (error) {
        toast.error("Failed to load categories");
        setCategories([]);
      } finally {
        setLoadingCategories(false);
      }
    };

    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.title.trim()) {
      toast.error("Course title is required");
      return;
    }

    if (!form.category) {
      toast.error("Category is required");
      return;
    }

    if (form.price < 0) {
      toast.error("Price cannot be negative");
      return;
    }

    try {
      setLoading(true);
      const newCourse = await createCourse({
        title: form.title,
        description: form.description,
        category: form.category,
        mode: form.mode as any,
        price: form.price,
        level: form.level,
        courseStatus: CourseStatus.Draft,
        thumbnail: thumbnailFile ?? undefined,
      });

      toast.success("Course created successfully");
      onCourseCreate(newCourse);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create course");
      setLoading(false);
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please choose an image file");
        return;
      }
      setThumbnailFile(file);
      const url = URL.createObjectURL(file);
      setThumbnailPreview(url);
    } else {
      setThumbnailFile(null);
      setThumbnailPreview(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      <div className="space-y-2">
        <Label htmlFor="title">Course Title *</Label>
        <Input
          id="title"
          placeholder="e.g., Introduction to Python"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Course Description</Label>
        <Textarea
          id="description"
          placeholder="Describe what your course is about..."
          rows={4}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
        />
      </div>

      <div className="space-y-3">
        <Label>Course Thumbnail</Label>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative flex h-36 w-full max-w-xs items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-muted/30">
            {thumbnailPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbnailPreview} alt="Thumbnail preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <ImageIcon className="h-8 w-8" />
                <span className="text-xs">No thumbnail yet</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Label
              htmlFor="thumbnail-upload"
              className="flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              <Upload className="h-4 w-4" />
              Select Image
            </Label>
            <input
              id="thumbnail-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleThumbnailChange}
            />
            {thumbnailPreview && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setThumbnailFile(null);
                  setThumbnailPreview(null);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
          {loadingCategories ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select value={form.category} onValueChange={(value) => setForm((p) => ({ ...p, category: value }))}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.length === 0 ? (
                  <div className="p-2 text-sm text-muted-foreground">No categories available</div>
                ) : (
                  categories.map((cat) => (
                    <SelectItem key={cat.categoryId ?? cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="level">Level</Label>
          <Select value={form.level} onValueChange={(value) => setForm((p) => ({ ...p, level: value }))}>
            <SelectTrigger id="level">
              <SelectValue placeholder="Select level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Beginner">Beginner</SelectItem>
              <SelectItem value="Intermediate">Intermediate</SelectItem>
              <SelectItem value="Advanced">Advanced</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mode">Course Mode</Label>
          <Select
            value={form.mode.toString()}
            onValueChange={(value) => setForm((p) => ({ ...p, mode: parseInt(value) as any }))}
          >
            <SelectTrigger id="mode">
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={Mode.SelfPaced.toString()}>Self-Paced</SelectItem>
              <SelectItem value={Mode.InstructorLed.toString()}>Instructor-Led</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price (ETB)</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
          />
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? (
          <>
            <Loader className="mr-2 h-4 w-4 animate-spin" />
            Creating...
          </>
        ) : (
          "Create Course"
        )}
      </Button>

      {initialCourse && (
        <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
          ✓ Course created: <span className="font-semibold">{initialCourse.title}</span>
        </div>
      )}
    </form>
  );
}
