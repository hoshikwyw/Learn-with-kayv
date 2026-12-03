"use client";

import { useTransition } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { toggleBlockUserAction } from "./actions";

export function BlockToggleButton({
  userId,
  name,
  blocked,
}: {
  userId: string;
  /** Whose account, for the button's screen-reader label. */
  name: string;
  blocked: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    if (
      !blocked &&
      !confirm(`Block ${name}? They will be signed out and can't sign in.`)
    ) {
      return;
    }
    startTransition(async () => {
      const result = await toggleBlockUserAction(userId, !blocked);
      if (result?.error) toast.error(result.error);
      else if (result?.success) toast.success(result.success);
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={handleToggle}
      aria-label={`${blocked ? "Unblock" : "Block"} ${name}`}
      className={
        blocked
          ? undefined
          : "text-destructive hover:bg-destructive/10 hover:text-destructive"
      }
    >
      {isPending ? "Saving…" : blocked ? "Unblock" : "Block"}
    </Button>
  );
}
