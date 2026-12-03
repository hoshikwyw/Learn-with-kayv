"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { CourseTile } from "@/components/courses/course-tile";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimeRange, weekdayLabel, type WeekClass } from "@/lib/timetable";
import { useToday } from "./use-today";

/** The first class on a later day, wrapping round to next week. */
function nextClass(classes: WeekClass[], today: number): WeekClass | undefined {
  // `classes` is ordered by day, then time. A class on today's own weekday is
  // only reached when nothing is on today, so it cannot come up here.
  return classes.find((c) => c.day_of_week > today) ?? classes[0];
}

/**
 * The part of a week that falls on the viewer's today. Takes the whole week
 * because only the browser knows which day it is (see `useToday`).
 */
export function TodayClasses({
  classes,
  courseHref,
}: {
  /** A person's week, ordered by day then start time. */
  classes: WeekClass[];
  /** Prefix the course id is appended to, e.g. "/courses/". */
  courseHref: string;
}) {
  const today = useToday();

  if (today === null) {
    return (
      <div className="px-5 py-4">
        <Skeleton className="h-10 w-full max-w-md" />
      </div>
    );
  }

  const todays = classes.filter((c) => c.day_of_week === today);

  if (todays.length === 0) {
    const next = nextClass(classes, today);
    return (
      <p className="px-5 py-5 text-muted-foreground">
        No classes today.
        {next && (
          <>
            {" "}
            Next: {weekdayLabel(next.day_of_week)} {formatTimeRange(next)},{" "}
            {next.title}.
          </>
        )}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {todays.map((c) => (
        <li key={c.id}>
          <Link
            href={`${courseHref}${c.course_id}`}
            className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <CourseTile code={c.code} />
            <span className="min-w-0 flex-1">
              <span className="block break-words font-medium">{c.title}</span>
              <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                {c.code}
                {c.room && (
                  <span className="flex min-w-0 items-center gap-1">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0 break-words">{c.room}</span>
                  </span>
                )}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {formatTimeRange(c)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
