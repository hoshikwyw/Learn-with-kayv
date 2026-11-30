/**
 * Moves `id` one step up or down in an ordered list. Returns the new order,
 * or null when the move is a no-op (unknown id, already at the edge).
 *
 * Callers re-number every row from the result (0, 1, 2, …) rather than
 * swapping the two `display_order` values: a swap does nothing when the two
 * values are equal, which happens after concurrent inserts.
 */
export function moveStep<T>(
  items: T[],
  id: string,
  direction: "up" | "down",
  getId: (item: T) => string,
): T[] | null {
  const idx = items.findIndex((item) => getId(item) === id);
  if (idx === -1) return null;
  const swap = direction === "up" ? idx - 1 : idx + 1;
  if (swap < 0 || swap >= items.length) return null;
  const next = [...items];
  [next[idx], next[swap]] = [next[swap], next[idx]];
  return next;
}

/** Parses the `direction` form field. */
export function parseDirection(value: FormDataEntryValue | null): "up" | "down" | null {
  return value === "up" || value === "down" ? value : null;
}
