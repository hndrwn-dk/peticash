const FIRST_YEAR = 2024;

// Years to offer for the monthly report: from the first year on record to the current one
export function reportYears(now: Date = new Date()): string[] {
  return Array.from({ length: now.getFullYear() - FIRST_YEAR + 1 }, (_, i) => String(FIRST_YEAR + i));
}
