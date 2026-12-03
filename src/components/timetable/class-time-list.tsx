import { formatTimeRange, weekdayLabel, type ClassTime } from "@/lib/timetable";

/** One course's weekly times as a compact list, for a side column. */
export function ClassTimeList({
  times,
  showRooms,
}: {
  times: ClassTime[];
  showRooms: boolean;
}) {
  return (
    <ul className="space-y-2 text-sm">
      {times.map((t) => (
        <li key={t.id}>
          <span className="flex justify-between gap-3">
            <span>{weekdayLabel(t.day_of_week)}</span>
            <span className="font-medium tabular-nums">{formatTimeRange(t)}</span>
          </span>
          {showRooms && t.room && (
            <span className="block break-words text-xs text-muted-foreground">
              {t.room}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
