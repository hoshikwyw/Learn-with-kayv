"use client";

import { useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateHeroAction } from "./actions";
import type { Hero } from "@/config/site";

// Re-exported so the content tabs keep importing their prop types from the
// tab that owns them.
export type { Hero };

export function HeroTab({ initial }: { initial: Hero }) {
  const [state, formAction, pending] = useActionState(updateHeroAction, undefined);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="surface max-w-2xl space-y-5 p-6">
      <div className="space-y-2">
        <Label htmlFor="badge">Badge text</Label>
        <Input id="badge" name="badge" defaultValue={initial.badge} />
        <p className="text-xs text-muted-foreground">
          Small line above the headline. Leave blank to hide.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={initial.title} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="subtitle">Subtitle</Label>
        <Textarea
          id="subtitle"
          name="subtitle"
          defaultValue={initial.subtitle}
          required
          rows={3}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save hero"}
      </Button>
    </form>
  );
}
