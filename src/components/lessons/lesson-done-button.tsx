"use client";

import { useTransition } from "react";
import toast from "react-hot-toast";
import { Check, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setLessonDoneAction } from "@/lib/actions/progress";

export function LessonDoneButton({
  lessonId,
  done,
}: {
  lessonId: string;
  done: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function save(next: boolean) {
    startTransition(async () => {
      const result = await setLessonDoneAction(lessonId, next);
      if (result?.error) toast.error(result.error);
    });
  }

  if (!done) {
    return (
      <Button
        type="button"
        size="lg"
        className="px-4"
        disabled={pending}
        onClick={() => save(true)}
      >
        <Check className="size-4" />
        {pending ? "Saving..." : "Mark as done"}
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="status" className="flex items-center gap-2 font-medium text-success">
        <CircleCheck className="size-5" aria-hidden />
        Done
      </p>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => save(false)}
      >
        {pending ? "Saving..." : "Mark as not done"}
      </Button>
    </div>
  );
}
