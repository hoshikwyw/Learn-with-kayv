"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addGradeAction } from "./actions";

export type GradeFormCourse = {
  id: string;
  code: string;
  title: string;
  students: { id: string; name: string; email: string }[];
};

export function GradeForm({ courses }: { courses: GradeFormCourse[] }) {
  const [state, formAction, pending] = useActionState(addGradeAction, undefined);
  const [courseId, setCourseId] = useState<string | null>(
    courses.length === 1 ? courses[0].id : null,
  );
  const [studentId, setStudentId] = useState<string | null>(null);
  const [scoreKey, setScoreKey] = useState(0);
  const seenRef = useRef<unknown>(undefined);

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      // Keep the course (teachers usually grade a whole class in a row);
      // clear the student and the score for the next entry.
      setStudentId(null);
      setScoreKey((k) => k + 1);
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const course = courses.find((c) => c.id === courseId) ?? null;
  const students = course?.students ?? [];

  const courseItems = Object.fromEntries(
    courses.map((c) => [c.id, `${c.code} · ${c.title}`]),
  );
  const studentItems = Object.fromEntries(students.map((s) => [s.id, s.name]));

  return (
    <form action={formAction} className="space-y-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="grade-course">Course</Label>
        <Select
          name="course_id"
          value={courseId}
          items={courseItems}
          onValueChange={(v) => {
            setCourseId(v as string | null);
            setStudentId(null);
          }}
          required
        >
          <SelectTrigger id="grade-course">
            <SelectValue placeholder="Select a course…" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code} · {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="grade-student">Student</Label>
        <Select
          name="student_id"
          value={studentId}
          items={studentItems}
          onValueChange={(v) => setStudentId(v as string | null)}
          disabled={!course || students.length === 0}
          required
        >
          <SelectTrigger id="grade-student">
            <SelectValue
              placeholder={
                !course
                  ? "Pick a course first"
                  : students.length === 0
                    ? "No approved students in this course"
                    : "Select a student…"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {students.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                <div className="flex flex-col">
                  <span>{s.name}</span>
                  <span className="text-xs text-muted-foreground">{s.email}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="score">Score (0–100)</Label>
        <Input
          key={scoreKey}
          id="score"
          name="score"
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="0.01"
          required
          placeholder="e.g. 87.5"
        />
      </div>

      <Button type="submit" size="lg" disabled={pending || !studentId}>
        {pending ? "Saving…" : "Save grade"}
      </Button>
    </form>
  );
}
