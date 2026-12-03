"use client";

import { useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createLessonAction } from "./actions";

export function CreateLessonForm({
  courseId,
  onDone,
}: {
  courseId: string;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(createLessonAction, undefined);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      onDone();
    } else if (state.error) toast.error(state.error);
  }, [state, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="course_id" value={courseId} />
      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          required
          placeholder="Lesson 1: Introduction"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="body">Body</Label>
        <Textarea
          id="body"
          name="body"
          rows={5}
          placeholder="Write the lesson content here."
          className="min-h-32"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="video_url">YouTube URL (optional)</Label>
        <Input
          id="video_url"
          name="video_url"
          placeholder="https://www.youtube.com/watch?v=..."
        />
        <p className="text-xs text-muted-foreground">
          Accepts youtube.com/watch?v=… and youtu.be/… formats.
        </p>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding..." : "Add lesson"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onDone}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
