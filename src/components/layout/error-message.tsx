"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusMessage } from "@/components/layout/status-message";
import { Button } from "@/components/ui/button";

export type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * What every `error.tsx` shows. The real message never reaches the browser in
 * production; the digest is how to find it in the server logs.
 */
export function ErrorMessage({
  error,
  reset,
  homeHref = "/",
  homeLabel = "Go to homepage",
}: ErrorPageProps & { homeHref?: string; homeLabel?: string }) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  function retry() {
    // `reset` alone re-renders the failed result; `refresh` fetches a new one.
    startRetry(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <StatusMessage
      title="This page didn't load"
      actions={
        <>
          <Button size="lg" onClick={retry} disabled={retrying}>
            {retrying ? "Trying again…" : "Try again"}
          </Button>
          <Button size="lg" variant="outline" render={<Link href={homeHref} />}>
            {homeLabel}
          </Button>
        </>
      }
    >
      <p>
        Something went wrong on our side. Try again in a moment. If it keeps
        happening, please tell the school.
      </p>
      {error.digest && (
        <p className="mt-3 text-sm">
          Error code: <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </StatusMessage>
  );
}
