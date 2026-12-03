"use client";

import { useTransition } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import type { addFeaturedNewsAction } from "./actions";

type RowAction = (formData: FormData) => Promise<void>;

/** Up and down arrows for one row of an ordered list. */
export function MoveButtons({
  id,
  name,
  action,
  isFirst,
  isLast,
}: {
  id: string;
  /** The row's title, for the screen-reader labels. */
  name: string;
  action: RowAction;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <>
      <MoveButton id={id} name={name} action={action} direction="up" atEnd={isFirst} />
      <MoveButton id={id} name={name} action={action} direction="down" atEnd={isLast} />
    </>
  );
}

function MoveButton({
  id,
  name,
  action,
  direction,
  atEnd,
}: {
  id: string;
  name: string;
  action: RowAction;
  direction: "up" | "down";
  atEnd: boolean;
}) {
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <SubmitButton
        size="icon-sm"
        variant="ghost"
        aria-label={`Move ${name} ${direction}`}
        disabled={atEnd}
      >
        <Icon className="size-4" />
      </SubmitButton>
    </form>
  );
}

/** Takes a row off the homepage. What it stands for is not deleted. */
export function RemoveButton({
  id,
  name,
  action,
}: {
  id: string;
  name: string;
  action: RowAction;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        size="icon-sm"
        variant="ghost"
        aria-label={`Take ${name} off the homepage`}
      >
        <X className="size-4" />
      </SubmitButton>
    </form>
  );
}

/** Puts something on the homepage. */
export function ShowButton({
  id,
  name,
  field = "id",
  action,
  full,
}: {
  id: string;
  name: string;
  /** What the action calls the id. */
  field?: string;
  action: typeof addFeaturedNewsAction;
  /** True when the homepage has no room for another. */
  full: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    const fd = new FormData();
    fd.append(field, id);
    startTransition(async () => {
      const result = await action(fd);
      if (result?.error) toast.error(result.error);
      else if (result?.success) toast.success(result.success);
    });
  }

  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={`Show ${name} on the homepage`}
      onClick={handleClick}
      disabled={pending || full}
      className="shrink-0"
    >
      <Plus className="size-4" />
      Show
    </Button>
  );
}
