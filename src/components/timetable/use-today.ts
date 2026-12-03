"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  // Catches a tab left open overnight, without a running timer.
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** ISO weekday: 1 = Monday … 7 = Sunday (JS counts Sunday as 0). */
const isoToday = () => new Date().getDay() || 7;

/**
 * Today's ISO weekday on the viewer's device; null during server rendering.
 * Not computed on the server: that runs in UTC, so for part of every day it
 * would point at the wrong column.
 */
export function useToday(): number | null {
  return useSyncExternalStore<number | null>(subscribe, isoToday, () => null);
}
