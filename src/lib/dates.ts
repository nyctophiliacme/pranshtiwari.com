/** "Aug 2023 – Present": the en dash range used on the page, in text and in markdown. */
export function formatDateRange(start: string, end: string | null): string {
  return `${start} – ${end ?? "Present"}`;
}
