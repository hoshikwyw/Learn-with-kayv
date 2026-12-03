"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/dashboard/panel";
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
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { ABOUT_ICONS, aboutIconKey } from "@/lib/about-icons";
import {
  createAboutItemAction,
  deleteAboutItemAction,
  moveAboutItemAction,
  updateAboutItemAction,
} from "./actions";
import { MoveButtons } from "./row-controls";

export type AboutItem = {
  id: string;
  icon: string;
  title: string;
  body: string;
  display_order: number;
};

const ICON_LABELS = Object.fromEntries(
  Object.entries(ABOUT_ICONS).map(([key, { label }]) => [key, label]),
);

export function AboutTab({ items }: { items: AboutItem[] }) {
  const [adding, setAdding] = useState(false);

  return (
    <Panel
      title="What makes you different"
      description="This section is hidden when the list is empty."
      flush
    >
      <div className="divide-y divide-border">
        {items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((item, i) => (
              <AboutRow
                key={item.id}
                item={item}
                isFirst={i === 0}
                isLast={i === items.length - 1}
              />
            ))}
          </ul>
        )}
        <div className="p-5">
          {adding ? (
            <AboutForm action={createAboutItemAction} onDone={() => setAdding(false)} />
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus className="size-4" />
              Add item
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

/** Writes a new item, or edits `item`. */
function AboutForm({
  action,
  item,
  onDone,
}: {
  action: typeof createAboutItemAction;
  item?: AboutItem;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const seenRef = useRef<unknown>(undefined);
  const id = useId();

  useEffect(() => {
    if (!state || state === seenRef.current) return;
    seenRef.current = state;
    if (state.success) {
      toast.success(state.success);
      onDone();
    } else if (state.error) toast.error(state.error);
  }, [state, onDone]);

  return (
    <form action={formAction} className="max-w-xl space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      {/* flex gap, not space-y: Select renders a hidden input after the trigger. */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-icon`}>Icon</Label>
        <Select
          name="icon"
          defaultValue={aboutIconKey(item?.icon ?? "BookOpen")}
          items={ICON_LABELS}
          required
        >
          <SelectTrigger id={`${id}-icon`} className="sm:w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ABOUT_ICONS).map(([key, { label, icon: Icon }]) => (
              <SelectItem key={key} value={key}>
                <span className="flex items-center gap-2.5">
                  <Icon className="size-4 text-primary" aria-hidden />
                  {label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input id={`${id}-title`} name="title" defaultValue={item?.title} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-body`}>Text</Label>
        <Textarea id={`${id}-body`} name="body" defaultValue={item?.body} required />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : item ? "Save" : "Add item"}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AboutRow({
  item,
  isFirst,
  isLast,
}: {
  item: AboutItem;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-5">
        <AboutForm
          action={updateAboutItemAction}
          item={item}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }

  const { icon: Icon } = ABOUT_ICONS[aboutIconKey(item.icon)];

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4 sm:flex-nowrap">
      <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 basis-52">
        <p className="break-words font-medium">{item.title}</p>
        <p className="mt-0.5 break-words text-muted-foreground">{item.body}</p>
      </div>
      <div className="ml-auto flex shrink-0">
        <MoveButtons
          id={item.id}
          name={item.title}
          action={moveAboutItemAction}
          isFirst={isFirst}
          isLast={isLast}
        />
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Edit ${item.title}`}
          onClick={() => setEditing(true)}
        >
          <Pencil className="size-4" />
        </Button>
        <form
          action={deleteAboutItemAction}
          onSubmit={(e) => {
            if (!confirm(`Delete "${item.title}"?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={item.id} />
          <SubmitButton size="icon-sm" variant="ghost" aria-label={`Delete ${item.title}`}>
            <Trash2 className="size-4" />
          </SubmitButton>
        </form>
      </div>
    </li>
  );
}
