"use client";

import Link from "next/link";
import { MapPin, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { courseColorStyle } from "@/lib/course-color";
import { formatTimeRange, WEEKDAYS, type WeekClass } from "@/lib/timetable";
import { cn } from "@/lib/utils";
import { useToday } from "./use-today";

/**
 * A person's week: a column per day on wide screens, stacked days on phones.
 * Saturday and Sunday appear only when something is on.
 */
export function WeekTimetable({
  classes,
  courseHref,
  showTeacher = false,
}: {
  classes: WeekClass[];
  /** Prefix the course id is appended to, e.g. "/courses/". */
  courseHref: string;
  showTeacher?: boolean;
}) {
  const today = useToday();
  const days = WEEKDAYS.map((d) => ({
    ...d,
    classes: classes.filter((c) => c.day_of_week === d.value),
  })).filter((d) => d.value <= 5 || d.classes.length > 0);

  return (
    <div
      className={cn(
        "grid gap-4 md:grid-cols-2",
        days.length === 5 && "xl:grid-cols-5",
        days.length === 6 && "xl:grid-cols-3 2xl:grid-cols-6",
        days.length === 7 && "xl:grid-cols-4 2xl:grid-cols-7",
      )}
    >
      {days.map((day) => {
        const isToday = day.value === today;
        return (
          <section
            key={day.value}
            aria-labelledby={`day-${day.value}`}
            className={cn(
              "flex min-w-0 flex-col gap-3 surface p-4",
              isToday && "outline-2 outline-primary",
            )}
          >
            <div className="flex min-h-5 items-center justify-between gap-2">
              <h2 id={`day-${day.value}`} className="font-semibold">
                {day.label}
              </h2>
              {isToday && <Badge>Today</Badge>}
            </div>

            {day.classes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes</p>
            ) : (
              <ul className="space-y-2">
                {day.classes.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`${courseHref}${c.course_id}`}
                      style={courseColorStyle(c.code)}
                      className="course-color block rounded-lg bg-course-soft px-3 py-2.5 text-sm text-course-ink transition-shadow hover:ring-2 hover:ring-course-strong"
                    >
                      <span className="block font-bold tabular-nums">
                        {formatTimeRange(c)}
                      </span>
                      <span className="mt-0.5 block break-words font-medium">{c.title}</span>
                      <span className="mt-1 block text-xs">
                        {c.code}
                      </span>
                      {c.room && (
                        <span className="mt-1 flex items-start gap-1 text-xs">
                          <MapPin className="mt-px size-3.5 shrink-0" aria-hidden />
                          <span className="min-w-0 break-words">{c.room}</span>
                        </span>
                      )}
                      {showTeacher && c.teacherName && (
                        <span className="mt-1 flex items-start gap-1 text-xs">
                          <User className="mt-px size-3.5 shrink-0" aria-hidden />
                          <span className="min-w-0 break-words">
                            {c.teacherName}
                          </span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
