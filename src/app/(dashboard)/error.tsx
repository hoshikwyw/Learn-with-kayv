"use client";

import { usePathname } from "next/navigation";
import { ErrorMessage, type ErrorPageProps } from "@/components/layout/error-message";

/** Shown beside the sidebar, so the rest of the dashboard stays in reach. */
export default function DashboardError(props: ErrorPageProps) {
  const area = usePathname().split("/")[1];
  // /profile belongs to every role, so it has no dashboard of its own.
  const hasDashboard = ["admin", "teacher", "student"].includes(area);
  return hasDashboard ? (
    <ErrorMessage {...props} homeHref={`/${area}`} homeLabel="Go to dashboard" />
  ) : (
    <ErrorMessage {...props} />
  );
}
