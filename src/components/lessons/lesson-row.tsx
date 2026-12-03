"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import toast from "react-hot-toast";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Pencil,
  PlayCircle,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  deleteLessonAction,
  moveLessonAction,
  updateLessonAction,
} from "./actions";
import { getYouTubeEmbedUrl, parseHttpUrl } from "./youtube";

export type Lesson = {
  id: string;
  course_id: string;
  title: string;
  body: string;
  video_url: string | null;
  display_order: number;
};

/**
 * One lesson in the staff list: closed to its title, opening to show the text
 * and video. Editing happens in place.
 */
export function LessonRow({
  lesson,
  index,
  isFirst,
  isLast,
  canEdit,
}: {
  lesson: Lesson;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateLessonAction, undefined);
  const [isDeleting, startDelete] = useTransition();
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      setEditing(false);
    } else if (state.error) toast.error(state.error);
  }, [state]);

  function handleDelete() {
    if (!confirm(`Delete "${lesson.title}"?`)) return;
    const fd = new FormData();
    fd.append("id", lesson.id);
    fd.append("course_id", lesson.course_id);
    startDelete(async () => {
      await deleteLessonAction(fd);
      toast.success("Lesson deleted.");
    });
  }

  if (editing) {
    return (
      <li className="p-5">
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={lesson.id} />
          <input type="hidden" name="course_id" value={lesson.course_id} />
          <div className="space-y-1.5">
            <Label htmlFor={`title-${lesson.id}`}>Title</Label>
            <Input id={`title-${lesson.id}`} name="title" defaultValue={lesson.title} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`body-${lesson.id}`}>Body</Label>
            <Textarea
              id={`body-${lesson.id}`}
              name="body"
              defaultValue={lesson.body}
              rows={5}
              placeholder="Write the lesson content here."
              className="min-h-32"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`video-${lesson.id}`}>YouTube URL (optional)</Label>
            <Input
              id={`video-${lesson.id}`}
              name="video_url"
              defaultValue={lesson.video_url ?? ""}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  const embedUrl = getYouTubeEmbedUrl(lesson.video_url);
  const hasContent = Boolean(lesson.body || embedUrl);
  const panelId = `lesson-${lesson.id}`;

  const title = (
    <>
      <span className="w-5 shrink-0 text-muted-foreground tabular-nums">
        {index + 1}
      </span>
      <span className="min-w-0 break-words font-medium">{lesson.title}</span>
    </>
  );

  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-nowrap">
        <h3 className="min-w-0 flex-1 basis-52">
          {hasContent ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen(!open)}
              className="flex w-full items-center gap-2 rounded-md py-1.5 text-left pointer-coarse:py-2.5"
            >
              {title}
              {embedUrl && (
                <PlayCircle
                  role="img"
                  aria-label="Has a video"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              )}
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform",
                  open && "rotate-180",
                )}
              />
            </button>
          ) : (
            <span className="flex items-center gap-2 py-1.5">{title}</span>
          )}
        </h3>

        {canEdit && (
          <div className="ml-auto flex shrink-0">
            <form action={moveLessonAction}>
              <input type="hidden" name="id" value={lesson.id} />
              <input type="hidden" name="course_id" value={lesson.course_id} />
              <input type="hidden" name="direction" value="up" />
              <Button type="submit" size="icon-sm" aria-label={`Move ${lesson.title} up`} variant="ghost" disabled={isFirst}>
                <ArrowUp className="size-4" />
              </Button>
            </form>
            <form action={moveLessonAction}>
              <input type="hidden" name="id" value={lesson.id} />
              <input type="hidden" name="course_id" value={lesson.course_id} />
              <input type="hidden" name="direction" value="down" />
              <Button type="submit" size="icon-sm" aria-label={`Move ${lesson.title} down`} variant="ghost" disabled={isLast}>
                <ArrowDown className="size-4" />
              </Button>
            </form>
            <Button
              type="button"
              size="icon-sm"
              aria-label={`Edit ${lesson.title}`}
              variant="ghost"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              aria-label={`Delete ${lesson.title}`}
              variant="ghost"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Problems with the link stay visible while the lesson is closed. */}
      {!embedUrl &&
        lesson.video_url &&
        (parseHttpUrl(lesson.video_url) ? (
          <p className="pb-1 pl-7 text-xs text-muted-foreground">
            Not a YouTube video link, so students get a button that opens it
            in a new tab.
          </p>
        ) : (
          <p className="pb-1 pl-7 text-xs text-destructive">
            This video link isn&apos;t a web address, so students won&apos;t
            see it.
          </p>
        ))}

      {hasContent && (
        <div id={panelId} hidden={!open} className="space-y-4 pb-2 pl-7 pt-1">
          {lesson.body && (
            <p className="whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">
              {lesson.body}
            </p>
          )}
          {/* Loaded only when opened: a player per lesson is slow. */}
          {open && embedUrl && (
            <div className="aspect-video overflow-hidden rounded-lg bg-black">
              <iframe
                src={embedUrl}
                title={lesson.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}
        </div>
      )}
    </li>
  );
}
