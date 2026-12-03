import Link from "next/link";
import { desc } from "drizzle-orm";
import { Newspaper } from "lucide-react";
import { db } from "@/db";
import { newsItems } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { CreateNewsDialog } from "./create-news-dialog";
import { NewsRow, type NewsItem } from "./news-row";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "News" };

export default async function AdminNewsPage() {
  await requireAdmin();

  const list: NewsItem[] = await db
    .select({
      id: newsItems.id,
      title: newsItems.title,
      body: newsItems.body,
      published_on: newsItems.published_on,
      image_url: newsItems.image_url,
    })
    .from(newsItems)
    .orderBy(desc(newsItems.published_on));

  return (
    <>
      <PageHeader
        title="News"
        description={
          <>
            Write it here, then pick what the homepage shows in{" "}
            <Link
              className="font-medium text-primary underline underline-offset-4"
              href="/admin/content"
            >
              Site content
            </Link>
            .
          </>
        }
        action={<CreateNewsDialog />}
      />

      <div className="surface overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={Newspaper} title="No news yet." />
        ) : (
          <ul className="divide-y divide-border">
            {list.map((n) => (
              <NewsRow key={n.id} item={n} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
