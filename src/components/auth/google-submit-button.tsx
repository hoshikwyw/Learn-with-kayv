"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Submit button that locks and shows a spinner while we hand off to Google. */
export function GoogleSubmitButton({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="outline"
      className="h-11 w-full gap-2.5 text-sm shadow-xs"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? (
        <Loader2 className="size-4.5 animate-spin" aria-hidden />
      ) : (
        icon
      )}
      {pending ? "Opening Google…" : label}
    </Button>
  );
}
