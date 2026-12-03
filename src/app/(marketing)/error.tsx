"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/layout/error-message";

/** Shown inside the public site's header and footer. */
export default function MarketingError(props: ErrorPageProps) {
  return <ErrorMessage {...props} />;
}
