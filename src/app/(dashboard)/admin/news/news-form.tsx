"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import toast from "react-hot-toast";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ImageButton } from "@/components/ui/image-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { imageHint } from "@/config/uploads";
import { pickImage } from "@/lib/pick-image";
import type { createNewsAction } from "./actions";
import type { NewsItem } from "./news-row";

/** Today on the admin's own calendar, as <input type="date"> wants it. */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Writes a new item, or edits `item`. */
export function NewsForm({
  action,
  item,
  submitLabel,
  onSuccess,
  onCancel,
}: {
  action: typeof createNewsAction;
  item?: NewsItem;
  submitLabel: string;
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const seenRef = useRef<unknown>(undefined);
  const id = useId();

  // Controlled, so a rejected submit keeps what was typed.
  const [date, setDate] = useState(() => item?.published_on ?? today());
  const [title, setTitle] = useState(item?.title ?? "");
  const [body, setBody] = useState(item?.body ?? "");

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      onSuccess();
    } else if (state.error) {
      toast.error(state.error);
      // React empties the file input after any submit; don't show a photo
      // that would no longer be sent.
      setPreviewUrl(null);
    }
  }, [state, onSuccess]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = pickImage(e, "news");
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  const image = previewUrl ?? item?.image_url ?? null;

  return (
    <form action={formAction} className="space-y-5">
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="space-y-2">
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input
          id={`${id}-title`}
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Spring term timetable published"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-body`}>Text</Label>
        <Textarea
          id={`${id}-body`}
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-28"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-date`}>Date</Label>
        <Input
          id={`${id}-date`}
          name="published_on"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="sm:w-48"
        />
      </div>

      <div className="space-y-3">
        {image && (
          <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-lg bg-muted">
            <Image
              src={image}
              alt=""
              fill
              sizes="24rem"
              className="object-cover"
              unoptimized={image.startsWith("blob:")}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ImageButton ref={fileRef} name="image" onChange={handleFileChange}>
            {image ? "Change photo" : "Add photo"}
          </ImageButton>
          {previewUrl && (
            <Button
              variant="ghost"
              onClick={() => {
                setPreviewUrl(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              Undo
            </Button>
          )}
          <span className="text-xs text-muted-foreground">
            Optional. {imageHint("news")}
          </span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        {onCancel && (
          <Button size="lg" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
