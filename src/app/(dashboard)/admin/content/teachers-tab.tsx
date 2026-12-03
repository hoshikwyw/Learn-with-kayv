"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, RefreshCw } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { displayName, initials } from "@/lib/format";
import {
  addFeaturedTeacherAction,
  moveFeaturedTeacherAction,
  removeFeaturedTeacherAction,
  syncFeaturedTeacherFromProfileAction,
  updateFeaturedTeacherAction,
} from "./actions";
import { PickedLists } from "./picked-lists";
import { MoveButtons, RemoveButton, ShowButton } from "./row-controls";

export type FeaturedTeacher = {
  id: string;
  profile_id: string;
  display_order: number;
  full_name: string;
  avatar_url: string | null;
  bio: string;
};

export type AvailableTeacher = {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
};

const MAX = 5;

export function TeachersTab({
  featured,
  available,
}: {
  featured: FeaturedTeacher[];
  available: AvailableTeacher[];
}) {
  return (
    <PickedLists
      max={MAX}
      emptyText="Nobody picked, so the homepage has no teachers section."
      shown={featured.map((t, i) => (
        <FeaturedTeacherRow
          key={t.id}
          teacher={t}
          isFirst={i === 0}
          isLast={i === featured.length - 1}
        />
      ))}
      restEmptyText="No other teachers."
      rest={available.map((t) => (
        <li key={t.id} className="flex items-center gap-4 px-5 py-3.5">
          <Avatar className="size-10">
            {t.avatar_url && <AvatarImage src={t.avatar_url} alt="" />}
            <AvatarFallback>{initials(displayName(t))}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{displayName(t)}</p>
            <p className="truncate text-xs text-muted-foreground">{t.email}</p>
          </div>
          <ShowButton
            id={t.id}
            name={displayName(t)}
            field="profile_id"
            action={addFeaturedTeacherAction}
            full={featured.length >= MAX}
          />
        </li>
      ))}
    />
  );
}

function FeaturedTeacherRow({
  teacher,
  isFirst,
  isLast,
}: {
  teacher: FeaturedTeacher;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateFeaturedTeacherAction, undefined);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      setEditing(false);
    } else if (state.error) toast.error(state.error);
  }, [state]);

  const name = teacher.full_name;

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4 sm:flex-nowrap">
      <Avatar className="size-12">
        {teacher.avatar_url && <AvatarImage src={teacher.avatar_url} alt="" />}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>

      {editing ? (
        <form action={formAction} className="min-w-0 max-w-xl flex-1 space-y-4">
          <input type="hidden" name="id" value={teacher.id} />
          <div className="space-y-1.5">
            <Label htmlFor={`name-${teacher.id}`}>Name on the homepage</Label>
            <Input
              id={`name-${teacher.id}`}
              name="full_name"
              defaultValue={name}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`bio-${teacher.id}`}>About them</Label>
            <Textarea id={`bio-${teacher.id}`} name="bio" defaultValue={teacher.bio} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1 basis-40">
            <p className="break-words font-medium">{name || "No name"}</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-muted-foreground">
              {teacher.bio || "Nothing written about them yet."}
            </p>
          </div>
          <div className="ml-auto flex shrink-0">
            <MoveButtons
              id={teacher.id}
              name={name}
              action={moveFeaturedTeacherAction}
              isFirst={isFirst}
              isLast={isLast}
            />
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Edit ${name}`}
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" />
            </Button>
            <form action={syncFeaturedTeacherFromProfileAction}>
              <input type="hidden" name="id" value={teacher.id} />
              <SubmitButton
                size="icon-sm"
                variant="ghost"
                aria-label={`Use the name and photo from ${name}'s profile`}
                title="Use the name and photo from their profile"
              >
                <RefreshCw className="size-4" />
              </SubmitButton>
            </form>
            <RemoveButton
              id={teacher.id}
              name={name}
              action={removeFeaturedTeacherAction}
            />
          </div>
        </>
      )}
    </li>
  );
}
