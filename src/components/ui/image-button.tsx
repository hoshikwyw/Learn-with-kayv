"use client";

import { Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { IMAGE_ACCEPT } from "@/config/uploads";
import { cn } from "@/lib/utils";

/**
 * Picks an image file. Looks like a button; the file input inside it keeps
 * the keyboard, so its focus shows on the button.
 */
export function ImageButton({
  children,
  ...input
}: Omit<React.ComponentProps<"input">, "type" | "accept" | "className">) {
  return (
    <label
      className={cn(
        buttonVariants({ variant: "outline" }),
        "relative cursor-pointer has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
      )}
    >
      <Upload aria-hidden />
      {children}
      <input type="file" accept={IMAGE_ACCEPT} className="sr-only" {...input} />
    </label>
  );
}
