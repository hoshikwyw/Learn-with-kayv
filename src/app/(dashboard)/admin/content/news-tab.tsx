"use client";

import Link from "next/link";
import { formatDate } from "@/lib/format";
import {
  addFeaturedNewsAction,
  moveFeaturedNewsAction,
  removeFeaturedNewsAction,
} from "./actions";
import { PickedLists } from "./picked-lists";
import { MoveButtons, RemoveButton, ShowButton } from "./row-controls";

export type NewsItem = {
  id: string;
  title: string;
  body: string;
  published_on: string;
};

const MAX = 5;

export function NewsTab({
  featured,
  available,
}: {
  featured: NewsItem[];
  available: NewsItem[];
}) {
  return (
    <PickedLists
      max={MAX}
      emptyText="Nothing picked, so the homepage has no news section."
      shown={featured.map((n, i) => (
        <Row key={n.id} item={n}>
          <MoveButtons
            id={n.id}
            name={n.title}
            action={moveFeaturedNewsAction}
            isFirst={i === 0}
            isLast={i === featured.length - 1}
          />
          <RemoveButton id={n.id} name={n.title} action={removeFeaturedNewsAction} />
        </Row>
      ))}
      restEmptyText={
        <>
          Nothing else to pick.{" "}
          <Link
            href="/admin/news"
            className="font-medium text-primary underline underline-offset-4"
          >
            Write some news
          </Link>
        </>
      }
      rest={available.map((n) => (
        <Row key={n.id} item={n}>
          <ShowButton
            id={n.id}
            name={n.title}
            action={addFeaturedNewsAction}
            full={featured.length >= MAX}
          />
        </Row>
      ))}
    />
  );
}

function Row({ item, children }: { item: NewsItem; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="break-words font-medium">{item.title}</p>
        <p className="text-xs text-muted-foreground">
          {formatDate(item.published_on)}
        </p>
      </div>
      <div className="flex shrink-0">{children}</div>
    </li>
  );
}
