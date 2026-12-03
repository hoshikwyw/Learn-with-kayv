"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import Image from "next/image";
import { Newspaper, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { deleteNewsAction, updateNewsAction } from "./actions";
import { NewsForm } from "./news-form";

export type NewsItem = {
  id: string;
  title: string;
  body: string;
  published_on: string;
  image_url?: string | null;
};

export function NewsRow({ item }: { item: NewsItem }) {
  const [editing, setEditing] = useState(false);
  const [isDeleting, startDelete] = useTransition();

  function handleDelete() {
    if (!confirm(`Delete "${item.title}"?`)) return;
    const fd = new FormData();
    fd.append("id", item.id);
    startDelete(async () => {
      await deleteNewsAction(fd);
      toast.success("News item deleted.");
    });
  }

  if (editing) {
    return (
      <li className="p-5">
        <div className="max-w-2xl">
          <NewsForm
            action={updateNewsAction}
            item={item}
            submitLabel="Save"
            onSuccess={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          />
        </div>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4 text-sm sm:flex-nowrap">
      <div className="relative flex aspect-[4/3] w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
        {item.image_url ? (
          <Image src={item.image_url} alt="" fill sizes="80px" className="object-cover" />
        ) : (
          <Newspaper className="size-5" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="break-words text-base font-semibold leading-snug">{item.title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatDate(item.published_on)}
        </p>
        <p className="mt-1.5 line-clamp-2 max-w-prose break-words text-muted-foreground">
          {item.body}
        </p>
      </div>
      <div className="ml-auto flex shrink-0">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Edit ${item.title}`}
          onClick={() => setEditing(true)}
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Delete ${item.title}`}
          disabled={isDeleting}
          onClick={handleDelete}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}
