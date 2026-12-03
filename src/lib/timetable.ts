/**
 * Weekly class times. Plain wall-clock values ("Monday 08:30"), with no date
 * and no time zone: a class at 08:30 is at 08:30 wherever the server runs.
 * Safe to import from client components.
 */

/** ISO weekday numbers, as stored in `class_times.day_of_week`. */
export const WEEKDAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
] as const;

export const ROOM_MAX_LENGTH = 60;

export type ClassTime = {
  id: string;
  day_of_week: number;
  /** "08:30:00", as Postgres returns a `time`. */
  start_time: string;
  end_time: string;
  room: string | null;
};

/** A class time plus the course it belongs to, for a person's week. */
export type WeekClass = ClassTime & {
  course_id: string;
  code: string;
  title: string;
  teacherName: string | null;
};

export function weekdayLabel(day: number): string {
  return WEEKDAYS.find((d) => d.value === day)?.label ?? "—";
}

/** "08:30:00" → "08:30". */
export function formatTime(time: string): string {
  return time.slice(0, 5);
}

/** "08:30–09:30" */
export function formatTimeRange(t: { start_time: string; end_time: string }) {
  return `${formatTime(t.start_time)}–${formatTime(t.end_time)}`;
}

/** True for what <input type="time"> submits: "HH:MM", 24-hour. */
export function isTimeInput(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
