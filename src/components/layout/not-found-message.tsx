import Link from "next/link";
import { StatusMessage } from "@/components/layout/status-message";
import { Button } from "@/components/ui/button";

/** What every `not-found.tsx` shows. */
export function NotFoundMessage() {
  return (
    <StatusMessage
      title="We can't find that page"
      actions={
        <Button size="lg" render={<Link href="/" />}>
          Go to homepage
        </Button>
      }
    >
      <p>The link may be wrong, or the page may have been removed.</p>
    </StatusMessage>
  );
}
