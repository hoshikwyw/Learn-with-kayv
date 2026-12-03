import { Check, ChevronDown, Circle } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { LessonProgress } from "@/components/lessons/lesson-progress";
import { siteConfig } from "@/config/site";
import { displayName, formatDate, initials, plural } from "@/lib/format";

const { lessons: LESSONS } = siteConfig.terminology;

export type EnrolledStudent = {
  student_id: string;
  enrolled_at: Date;
  profiles: {
    full_name: string | null;
    email: string;
    avatar_url: string | null;
  };
};

export type LessonCompletion = {
  student_id: string;
  lesson_id: string;
  completed_at: Date;
};

/**
 * A course's approved students and how far each has got. Opening a row shows
 * which lessons they marked as done, and when.
 */
export function EnrolledStudents({
  students,
  lessons,
  completions,
}: {
  students: EnrolledStudent[];
  /** The course's lessons, in display order. */
  lessons: { id: string; title: string }[];
  /** This course's completions; rows of former students are ignored. */
  completions: LessonCompletion[];
}) {
  if (students.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No approved students yet.
      </p>
    );
  }

  // student id → lesson id → when
  const doneBy = new Map<string, Map<string, Date>>();
  for (const c of completions) {
    const mine = doneBy.get(c.student_id) ?? new Map<string, Date>();
    mine.set(c.lesson_id, c.completed_at);
    doneBy.set(c.student_id, mine);
  }
  const finished = students.filter(
    (s) => lessons.length > 0 && doneBy.get(s.student_id)?.size === lessons.length,
  ).length;

  return (
    <div className="flex flex-col gap-1">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        {plural(students.length, "student", "students")} enrolled
        {lessons.length > 0 &&
          ` · ${finished} finished all ${LESSONS.toLowerCase()}`}
      </p>
      <ul className="divide-y divide-border rounded-lg border">
        {students.map((s) => {
          const name = displayName(s.profiles);
          const done = doneBy.get(s.student_id);
          const person = (
            <>
              <Avatar className="size-8 shrink-0">
                {s.profiles.avatar_url && (
                  <AvatarImage src={s.profiles.avatar_url} alt="" />
                )}
                <AvatarFallback className="text-xs">
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.profiles.email}
                </p>
              </div>
            </>
          );

          if (lessons.length === 0) {
            return (
              <li key={s.student_id} className="flex items-center gap-3 px-4 py-3">
                {person}
                <span className="shrink-0 text-xs text-muted-foreground">
                  Joined {formatDate(s.enrolled_at)}
                </span>
              </li>
            );
          }

          return (
            <li key={s.student_id}>
              <details className="group/student">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
                  {person}
                  <LessonProgress
                    done={done?.size ?? 0}
                    total={lessons.length}
                    className="w-20 shrink-0 sm:w-40"
                  />
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open/student:rotate-180"
                    aria-hidden
                  />
                </summary>
                <div className="border-t bg-muted/30 px-4 py-3">
                  <p className="mb-2 text-xs text-muted-foreground">
                    Joined {formatDate(s.enrolled_at)}
                  </p>
                  <ol className="space-y-2 text-sm">
                    {lessons.map((lesson, i) => {
                      const when = done?.get(lesson.id);
                      return (
                        <li key={lesson.id} className="flex items-start gap-2.5">
                          {when ? (
                            <Check
                              className="mt-0.5 size-4 shrink-0 text-success"
                              aria-hidden
                            />
                          ) : (
                            <Circle
                              className="mt-0.5 size-4 shrink-0 text-muted-foreground/50"
                              aria-hidden
                            />
                          )}
                          <span className="min-w-0 flex-1 break-words">
                            {i + 1}. {lesson.title}
                          </span>
                          <span className="shrink-0 text-xs leading-5 text-muted-foreground">
                            {when ? `Done ${formatDate(when)}` : "Not done"}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
