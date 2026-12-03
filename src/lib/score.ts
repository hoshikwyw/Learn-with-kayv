/**
 * Reads a typed score: 0 to 100, at most two decimals, which is what the
 * numeric(5,2) column holds without rounding. Checked as text, because
 * arithmetic on decimals gets it wrong (1.1 * 100 is 110.00000000000001).
 */
export function parseScore(
  value: FormDataEntryValue | null,
): { score: number } | { error: string } {
  const text = String(value ?? "").trim();
  const score = Number(text);
  if (text === "" || !Number.isFinite(score) || score < 0 || score > 100) {
    return { error: "Score must be a number from 0 to 100." };
  }
  if (!/^\d*(\.\d{0,2})?$/.test(text)) {
    return { error: "Use at most two decimal places." };
  }
  return { score };
}
