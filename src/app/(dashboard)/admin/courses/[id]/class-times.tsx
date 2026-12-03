"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import toast from "react-hot-toast";
import { MapPin, Plus, X } from "lucide-react";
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
import {
  formatTimeRange,
  ROOM_MAX_LENGTH,
  WEEKDAYS,
  weekdayLabel,
  type ClassTime,
} from "@/lib/timetable";
import { addClassTimeAction, deleteClassTimeAction } from "./actions";

const DAY_ITEMS = Object.fromEntries(
  WEEKDAYS.map((d) => [String(d.value), d.label]),
);

export function ClassTimes({
  courseId,
  times,
}: {
  courseId: string;
  times: ClassTime[];
}) {
  return (
    <div className="space-y-4">
      {times.length === 0 ? (
        <p className="text-sm text-muted-foreground">No class times yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border">
          {times.map((t) => (
            <ClassTimeRow key={t.id} time={t} />
          ))}
        </ul>
      )}
      <AddClassTimeForm courseId={courseId} />
    </div>
  );
}

function ClassTimeRow({ time }: { time: ClassTime }) {
  const [pending, startDelete] = useTransition();
  const day = weekdayLabel(time.day_of_week);
  const range = formatTimeRange(time);

  function handleDelete() {
    const fd = new FormData();
    fd.append("id", time.id);
    startDelete(async () => {
      await deleteClassTimeAction(fd);
      toast.success(`Removed ${day} ${range}.`);
    });
  }

  return (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-0.5">
        <span className="w-24 font-medium">{day}</span>
        <span className="tabular-nums">{range}</span>
        {time.room && (
          <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{time.room}</span>
          </span>
        )}
      </div>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Remove ${day} ${range}`}
        disabled={pending}
        onClick={handleDelete}
      >
        <X className="size-4" />
      </Button>
    </li>
  );
}

function AddClassTimeForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(
    addClassTimeAction,
    undefined,
  );
  const seenRef = useRef<unknown>(undefined);

  // Controlled, so a rejected submit keeps what was typed. After a successful
  // one the room stays (most courses keep theirs) and the times clear.
  const [day, setDay] = useState<string | null>("1");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [room, setRoom] = useState("");

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      setStart("");
      setEnd("");
    } else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form
      action={formAction}
      className="grid grid-cols-2 items-end gap-3 border-t pt-4 md:grid-cols-[1.2fr_1fr_1fr_1.5fr_auto]"
    >
      <input type="hidden" name="course_id" value={courseId} />

      {/* flex gap, not space-y: Select renders a hidden input after the trigger. */}
      <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
        <Label htmlFor="class-day">Day</Label>
        <Select
          name="day_of_week"
          value={day}
          items={DAY_ITEMS}
          onValueChange={(v) => setDay(v as string | null)}
          required
        >
          <SelectTrigger id="class-day">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WEEKDAYS.map((d) => (
              <SelectItem key={d.value} value={String(d.value)}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="class-start">Starts</Label>
        <Input
          id="class-start"
          name="start_time"
          type="time"
          className="h-9"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="class-end">Ends</Label>
        <Input
          id="class-end"
          name="end_time"
          type="time"
          className="h-9"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          required
        />
      </div>

      <div className="col-span-2 space-y-1.5 md:col-span-1">
        <Label htmlFor="class-room">Room (optional)</Label>
        <Input
          id="class-room"
          name="room"
          className="h-9"
          placeholder="Room 4"
          maxLength={ROOM_MAX_LENGTH}
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        className="col-span-2 md:col-span-1"
        disabled={pending}
      >
        <Plus className="size-4" />
        {pending ? "Adding..." : "Add time"}
      </Button>
    </form>
  );
}
