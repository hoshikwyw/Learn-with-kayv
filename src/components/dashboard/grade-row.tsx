"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import toast from "react-hot-toast";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GRADE_LABEL_MAX_LENGTH } from "@/lib/grade-input";
import { deleteGradeAction, updateGradeAction } from "@/lib/actions/grades";

/** One recorded grade, editable in place. */
export function GradeRow({
  grade,
  leading,
  detail,
  canEdit,
}: {
  grade: {
    id: string;
    code: string;
    /** What it was for; null on older grades. */
    label: string | null;
    score: number;
    studentName: string;
  };
  /** The picture in front: the course's tile, or the student's. */
  leading: React.ReactNode;
  /** Small line under the name, after what the grade was for. */
  detail: string;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  // After an edit, focus goes back to the pencil instead of getting lost.
  const [wasEdited, setWasEdited] = useState(false);
  const [state, formAction, saving] = useActionState(updateGradeAction, undefined);
  const [deleting, startDelete] = useTransition();
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      setEditing(false);
    } else if (state.error) toast.error(state.error);
  }, [state]);

  function startEditing() {
    setWasEdited(true);
    setEditing(true);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  function handleDelete() {
    if (!confirm(`Delete ${grade.score} for ${about}? The student will no longer see it.`)) return;
    startDelete(async () => {
      const result = await deleteGradeAction(grade.id);
      if (result?.error) toast.error(result.error);
      else if (result?.success) toast.success(result.success);
    });
  }

  const about = [grade.studentName, grade.label, grade.code].filter(Boolean).join(", ");

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
      {leading}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{grade.studentName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {grade.label && (
            <span className="font-medium text-foreground">{grade.label} · </span>
          )}
          {detail}
        </p>
      </div>

      {editing ? (
        <form
          // Not `action`: that empties the form afterwards, so a rejected score
          // would jump back to the old one.
          onSubmit={handleSubmit}
          className="flex w-full flex-wrap items-center gap-2"
          onKeyDown={(e) => {
            if (e.key === "Escape") setEditing(false);
          }}
        >
          <input type="hidden" name="id" value={grade.id} />
          <Input
            name="label"
            maxLength={GRADE_LABEL_MAX_LENGTH}
            // Older grades may stay without a name.
            required={grade.label !== null}
            placeholder="What is it for?"
            aria-label={`What the grade is for: ${about}`}
            defaultValue={grade.label ?? ""}
            className="w-full sm:w-auto sm:flex-1"
          />
          <Input
            name="score"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.01"
            required
            autoFocus
            aria-label={`Score for ${about}`}
            defaultValue={grade.score}
            onFocus={(e) => e.target.select()}
            className="w-24"
          />
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-lg font-semibold tabular-nums">{grade.score}</span>
          {canEdit && (
            <span className="flex">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Change grade: ${about}`}
                autoFocus={wasEdited}
                onClick={startEditing}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete grade: ${about}`}
                disabled={deleting}
                onClick={handleDelete}
              >
                <Trash2 className="size-4" />
              </Button>
            </span>
          )}
        </div>
      )}
    </li>
  );
}
