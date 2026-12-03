"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Submits the form it is in, and locks until the action has finished. */
export function SubmitButton({
  disabled,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
    />
  );
}
