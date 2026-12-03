"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import toast from "react-hot-toast";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { assignTeacherAction, unassignTeacherAction } from "./actions";
import { displayName, initials } from "@/lib/format";

export type AssignedTeacher = {
  teacher_id: string;
  role: "main" | "assistant";
  full_name: string | null;
  email: string;
  avatar_url: string | null;
};

export type AvailableTeacher = {
  id: string;
  full_name: string | null;
  email: string;
  avatar_url: string | null;
};

export function TeacherAssignment({
  courseId,
  assigned,
  available,
}: {
  courseId: string;
  assigned: AssignedTeacher[];
  available: AvailableTeacher[];
}) {
  return (
    <div className="space-y-5">
      {assigned.length === 0 ? (
        <p className="text-muted-foreground">No teachers assigned yet.</p>
      ) : (
        <ul className="space-y-3">
          {/* Main teacher first: the query orders them. */}
          {assigned.map((t) => (
            <TeacherRow key={t.teacher_id} courseId={courseId} teacher={t} />
          ))}
        </ul>
      )}

      <div className="border-t pt-5">
        <AssignForm
          courseId={courseId}
          available={available}
          hasMain={assigned.some((t) => t.role === "main")}
        />
      </div>
    </div>
  );
}

function TeacherRow({
  courseId,
  teacher,
}: {
  courseId: string;
  teacher: AssignedTeacher;
}) {
  const [pending, startUnassign] = useTransition();

  function handleUnassign() {
    const fd = new FormData();
    fd.append("course_id", courseId);
    fd.append("teacher_id", teacher.teacher_id);
    startUnassign(async () => {
      await unassignTeacherAction(fd);
      toast.success(
        teacher.role === "main"
          ? "Main teacher removed."
          : "Assistant removed.",
      );
    });
  }

  const fallback = initials(displayName(teacher));

  return (
    <li className="flex items-center gap-3">
      <Avatar className="size-10 shrink-0">
        {teacher.avatar_url && <AvatarImage src={teacher.avatar_url} alt="" />}
        <AvatarFallback>{fallback}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{displayName(teacher)}</p>
        <p className="truncate text-xs text-muted-foreground">
          {teacher.role === "main" ? "Main teacher" : "Assistant"} ·{" "}
          {teacher.email}
        </p>
      </div>
      <Button
        type="button"
        size="icon-sm"
        aria-label={`Remove ${displayName(teacher)}`}
        variant="ghost"
        disabled={pending}
        onClick={handleUnassign}
      >
        <X className="size-4" />
      </Button>
    </li>
  );
}

function AssignForm({
  courseId,
  available,
  hasMain,
}: {
  courseId: string;
  available: AvailableTeacher[];
  hasMain: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    assignTeacherAction,
    undefined,
  );
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  if (available.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        All teachers are already assigned to this course.
      </p>
    );
  }

  // If a main teacher exists, default new assignments to "assistant".
  const defaultRole = hasMain ? "assistant" : "main";

  // Labels for the closed trigger — without these, Base UI shows the raw
  // value (the teacher's UUID) once something is picked.
  const teacherItems = Object.fromEntries(
    available.map((t) => [t.id, t.full_name ?? t.email]),
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3"
      // Starts over after a success, and when the default role changes.
      key={`${hasMain}-${state?.success}`}
    >
      <input type="hidden" name="course_id" value={courseId} />

      <Select name="teacher_id" items={teacherItems} required>
        <SelectTrigger aria-label="Teacher">
          <SelectValue placeholder="Select a teacher..." />
        </SelectTrigger>
        <SelectContent>
          {available.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              <div className="flex flex-col">
                <span>{t.full_name ?? "—"}</span>
                <span className="text-xs text-muted-foreground">{t.email}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex gap-3">
        <Select
          name="role"
          defaultValue={defaultRole}
          items={{ main: "Main", assistant: "Assistant" }}
          required
        >
          <SelectTrigger aria-label="Teacher role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="main">Main</SelectItem>
            <SelectItem value="assistant">Assistant</SelectItem>
          </SelectContent>
        </Select>

        <Button type="submit" size="lg" disabled={pending}>
          <Plus className="size-4" />
          {pending ? "Assigning..." : "Assign"}
        </Button>
      </div>
    </form>
  );
}
