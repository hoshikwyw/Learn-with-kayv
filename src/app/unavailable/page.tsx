import type { Metadata } from "next";
import { ReloadButton } from "@/components/layout/reload-button";
import { StatusMessage } from "@/components/layout/status-message";

export const metadata: Metadata = {
  title: "Unavailable",
  robots: { index: false },
};

/**
 * Shown by the middleware, at the address that was asked for, when it can't
 * check who is signed in. Static, so it works with the database down.
 */
export default function UnavailablePage() {
  return (
    <main className="flex min-h-svh flex-col">
      <StatusMessage
        title="We'll be right back"
        actions={<ReloadButton />}
      >
        <p>
          We can&apos;t reach your account right now. Try
          again in a moment.
        </p>
      </StatusMessage>
    </main>
  );
}
