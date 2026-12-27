export function calendarDay(date: Date): string {
  return date.toISOString().slice(0, "YYYY-MM-DD".length);
}
