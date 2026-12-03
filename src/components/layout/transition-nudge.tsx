"use client";

import { useEffect, useReducer } from "react";

/** When to re-render after a click or submit, in ms. */
const NUDGE_AT = [150, 300, 500, 800, 1200, 2000, 3000, 5000, 8000, 12000];

/**
 * Workaround for a framework bug: forms stuck on "Saving…" after the server
 * had already saved and replied.
 *
 * With the React build inside Next 15.5 (seen on 15.5.15 and 15.5.29), the
 * update that follows a Server Action can suspend while the response streams
 * in and then miss its wake-up, so it never finishes. Any other state update
 * makes React retry it. This component renders nothing and supplies that
 * update for a few seconds after each interaction.
 *
 * To check whether it is still needed after upgrading Next: remove it, then
 * save a course description about ten times on a production build.
 */
export function TransitionNudge() {
  const [, nudge] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let timers: number[] = [];
    const clear = () => timers.forEach((t) => window.clearTimeout(t));
    const schedule = () => {
      clear();
      timers = NUDGE_AT.map((ms) => window.setTimeout(nudge, ms));
    };

    // Capture phase, so a handler calling stopPropagation() can't hide it.
    document.addEventListener("submit", schedule, true);
    document.addEventListener("click", schedule, true);
    return () => {
      clear();
      document.removeEventListener("submit", schedule, true);
      document.removeEventListener("click", schedule, true);
    };
  }, []);

  return null;
}
