import { cn } from "@/lib/utils";

/**
 * Switches between views of one page. The chosen one is a raised pill, like
 * the current page in the sidebar. Scrolls sideways when it runs out of room.
 */
export function TabNav<K extends string>({
  label,
  tabs,
  active,
  onChange,
}: {
  /** What the tabs switch between, for screen readers. */
  label: string;
  tabs: readonly { key: K; label: string; count?: number }[];
  active: K;
  onChange: (key: K) => void;
}) {
  return (
    <nav
      aria-label={label}
      className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-secondary p-1"
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-current={active === t.key ? "true" : undefined}
          onClick={(e) => {
            onChange(t.key);
            // A half-hidden tab slides fully into view.
            e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
          }}
          className={cn(
            "flex h-8 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm sm:px-3.5 font-medium transition-colors pointer-coarse:h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            active === t.key
              ? "bg-card text-foreground shadow-sm"
              : "text-secondary-foreground/75 hover:text-secondary-foreground",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="text-xs tabular-nums">{t.count}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
