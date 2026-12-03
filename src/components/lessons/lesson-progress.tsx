import { cn } from "@/lib/utils";

/** "2 of 4 done" over a bar. The text carries the value; the bar is visual. */
export function LessonProgress({
  done,
  total,
  className,
}: {
  done: number;
  total: number;
  className?: string;
}) {
  const percent = total > 0 ? (done / total) * 100 : 0;

  return (
    <div className={className}>
      <p className="text-xs text-muted-foreground tabular-nums">
        {done} of {total} done
      </p>
      <div
        aria-hidden
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300",
            done === total ? "bg-success" : "bg-primary",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
