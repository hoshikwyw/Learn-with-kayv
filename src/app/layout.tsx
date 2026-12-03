import { Suspense } from "react";
import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { TransitionNudge } from "@/components/layout/transition-nudge";
import { ToastFromSearchParams } from "@/components/toast/toast-from-search-params";
import { siteConfig } from "@/config/site";
import { pageMetadata, siteUrl } from "@/lib/page-metadata";
import { fontVariables } from "@/config/fonts";
import NextTopLoader from "nextjs-toploader";

export const metadata: Metadata = {
  ...pageMetadata({ description: siteConfig.description, path: "/" }),
  // Each public page sets its own; the rest have no public address.
  alternates: undefined,
  metadataBase: new URL(siteUrl()),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  // Google Search Console → Settings → Ownership verification → HTML tag.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `data-theme` picks the colour preset; next-themes owns the `class`
    // attribute for light/dark, so the two never collide.
    <html lang="en" data-theme={siteConfig.theme} suppressHydrationWarning>
      <body
        className={`${fontVariables} min-h-screen bg-background font-sans antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextTopLoader
            color="var(--primary)"
            showSpinner={false}
            height={3}
          />
          <TooltipProvider delay={200}>{children}</TooltipProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              success: { duration: 3000 },
              error: { duration: 5000 },
              className: "!bg-background !text-foreground !border !border-border",
              style: { borderRadius: "10px", fontSize: "14px" },
            }}
          />
          <TransitionNudge />
          <Suspense fallback={null}>
            <ToastFromSearchParams />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
