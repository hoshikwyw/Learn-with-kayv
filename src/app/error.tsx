"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/layout/error-message";

/** For sign-in, and for when a section's own header or sidebar fails. */
export default function RootError(props: ErrorPageProps) {
  return (
    <main className="flex min-h-svh flex-col">
      <ErrorMessage {...props} />
    </main>
  );
}
