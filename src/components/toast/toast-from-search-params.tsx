"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

const MESSAGES: Record<string, { kind: "success" | "error"; text: string }> = {
  signed_in: { kind: "success", text: "Signed in successfully." },
  signed_out: { kind: "success", text: "You've been signed out." },
};

/**
 * `?error=` values that are codes, not sentences: ours, plus the ones Better
 * Auth puts on the URL when a Google sign-in fails.
 */
const ERROR_CODES: Record<string, string> = {
  account_blocked:
    "This account has been blocked. Contact the school if you think this is a mistake.",
  // Better Auth: the session-create hook refused (blocked account).
  unable_to_create_session:
    "This account has been blocked. Contact the school if you think this is a mistake.",
  no_session: "Sign-in didn't complete. Please try again.",
  access_denied:
    "Google sign-in was cancelled, or this Google account isn't allowed to use the app yet.",
  state_mismatch: "Your sign-in link expired. Please try again.",
  state_not_found: "Your sign-in link expired. Please try again.",
  please_restart_the_process: "Your sign-in link expired. Please try again.",
  unable_to_get_user_info: "Google didn't share your profile. Please try again.",
  email_not_found: "Your Google account has no email address we can use.",
  unable_to_link_account:
    "We couldn't link this Google account to your existing account. Ask an admin for help.",
  internal_server_error: "Something went wrong on our side. Please try again.",
};

/** Params this component consumes; all are removed from the URL together. */
const HANDLED = ["toast", "error", "error_description"];

function errorText(value: string): string {
  if (ERROR_CODES[value]) return ERROR_CODES[value];
  // An unknown snake_case code: don't show it raw as if it were a sentence.
  if (/^[a-z0-9_]+$/.test(value)) return `Sign-in failed (${value}). Please try again.`;
  return value; // already a human-readable message from a server action
}

export function ToastFromSearchParams() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const lastFiredRef = useRef<string | null>(null);

  useEffect(() => {
    const toastKey = searchParams.get("toast");
    const error = searchParams.get("error");
    if (!toastKey && !error) return;

    const fingerprint = `${toastKey ?? ""}|${error ?? ""}`;
    if (lastFiredRef.current === fingerprint) return;
    lastFiredRef.current = fingerprint;

    const m = toastKey ? MESSAGES[toastKey] : undefined;
    if (m) {
      if (m.kind === "success") toast.success(m.text);
      else toast.error(m.text);
    }
    if (error) toast.error(errorText(error));

    // Strip every handled param in ONE replace — two separate replaces each
    // started from the original URL, so the second put the first param back.
    const params = new URLSearchParams(searchParams.toString());
    for (const name of HANDLED) params.delete(name);
    const search = params.toString();
    router.replace(`${pathname}${search ? `?${search}` : ""}`, { scroll: false });
  }, [searchParams, router, pathname]);

  return null;
}
