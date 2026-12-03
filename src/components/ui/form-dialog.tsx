"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * A button that opens a form in a pop-up. The form starts empty every time.
 * Scrolls inside itself when it is taller than the screen.
 */
export function FormDialog({
  icon: Icon,
  label,
  title = label,
  description,
  children,
}: {
  icon: LucideIcon;
  /** The button's text, and the pop-up's heading unless `title` is given. */
  label: string;
  title?: string;
  description?: string;
  /** Receives the function that closes the pop-up. */
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        render={
          <Button size="lg" className="shrink-0">
            <Icon className="size-4" />
            {label}
          </Button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/60" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-popover p-6 text-popover-foreground shadow-2xl ring-1 ring-foreground/10 transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close"
                  className="-mr-2 -mt-1 shrink-0"
                >
                  <X className="size-4" />
                </Button>
              }
            />
          </div>
          {children(() => setOpen(false))}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
