"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";
import { Upload } from "lucide-react";
import { CourseArt } from "@/components/courses/course-art";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { uploadCourseImageAction } from "./actions";
import { IMAGE_ACCEPT, imageHint } from "@/config/uploads";
import { pickImage } from "@/lib/pick-image";
import { cn } from "@/lib/utils";

export function CourseImageUpload({
  courseId,
  code,
  initialImageUrl,
}: {
  courseId: string;
  /** The course code, for the generated cover shown until there is a photo. */
  code: string;
  initialImageUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    uploadCourseImageAction,
    undefined,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      setPreviewUrl(null);
    } else if (state.error) toast.error(state.error);
  }, [state]);

  // Clear preview when server-rendered image changes (i.e. successful save)
  useEffect(() => {
    setPreviewUrl(null);
  }, [initialImageUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = pickImage(e, "course");
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  const displayed = previewUrl ?? initialImageUrl;

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="course_id" value={courseId} />

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-muted">
        {displayed ? (
          <Image
            src={displayed}
            alt="Course image"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            unoptimized={displayed.startsWith("blob:")}
          />
        ) : (
          <CourseArt code={code} className="size-full" />
        )}
      </div>

      <div className="flex items-center gap-2">
        <Label
          className={cn(
            buttonVariants({ variant: "outline" }),
            "relative cursor-pointer has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
          )}
        >
          <Upload className="size-4" />
          {previewUrl ? "Change photo" : initialImageUrl ? "Replace photo" : "Upload photo"}
          <input
            name="image"
            type="file"
            accept={IMAGE_ACCEPT}
            className="sr-only"
            onChange={handleFileChange}
          />
        </Label>
        {previewUrl && (
          <Button type="submit" disabled={pending}>
            {pending ? "Uploading..." : "Save"}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {imageHint("course")}. Recommended 16:9 (e.g. 1280×720).
      </p>
    </form>
  );
}
