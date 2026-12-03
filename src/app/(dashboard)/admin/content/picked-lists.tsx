import { Panel } from "@/components/dashboard/panel";

/** "On the homepage" above "Not shown": what every picking tab is made of. */
export function PickedLists({
  shown,
  max,
  emptyText,
  rest,
  restEmptyText,
}: {
  /** List rows (`<li>`) in homepage order. */
  shown: React.ReactNode[];
  max: number;
  emptyText: string;
  rest: React.ReactNode[];
  restEmptyText: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <Panel
        title="On the homepage"
        description={`${shown.length} of ${max} places used, in this order.`}
        flush
      >
        <Rows rows={shown} emptyText={emptyText} />
      </Panel>
      <Panel
        title="Not shown"
        description={
          shown.length >= max && rest.length > 0
            ? "The homepage is full. Take something off to add another."
            : undefined
        }
        flush
      >
        <Rows rows={rest} emptyText={restEmptyText} />
      </Panel>
    </div>
  );
}

function Rows({
  rows,
  emptyText,
}: {
  rows: React.ReactNode[];
  emptyText: React.ReactNode;
}) {
  return rows.length === 0 ? (
    <p className="px-5 py-6 text-muted-foreground">{emptyText}</p>
  ) : (
    <ul className="divide-y divide-border">{rows}</ul>
  );
}
