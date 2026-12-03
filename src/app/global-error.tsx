"use client";

import "./globals.css";
import { fontVariables } from "@/config/fonts";
import { siteConfig } from "@/config/site";
import { ReloadButton } from "@/components/layout/reload-button";
import { StatusMessage } from "@/components/layout/status-message";
import type { ErrorPageProps } from "@/components/layout/error-message";

/** Last resort: replaces the root layout when that is what failed. */
export default function GlobalError({ error }: ErrorPageProps) {
  return (
    <html lang="en" data-theme={siteConfig.theme}>
      <body className={`${fontVariables} bg-background font-sans antialiased`}>
        <title>{siteConfig.name}</title>
        <main className="flex min-h-svh flex-col">
          <StatusMessage
            title="This page didn't load"
            actions={<ReloadButton />}
          >
            <p>Something went wrong on our side. Try again in a moment.</p>
            {error.digest && (
              <p className="mt-3 text-sm">
                Error code: <span className="font-mono">{error.digest}</span>
              </p>
            )}
          </StatusMessage>
        </main>
      </body>
    </html>
  );
}
