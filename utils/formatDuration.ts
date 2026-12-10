/**
 * The time between two dates as "5m 39s" or "1d 2h 5s" (zero units are left out).
 * "" when it is shorter than a second, null when a date is missing or invalid or
 * the end is before the start.
 */
export const formatDuration = (
  start?: string | null,
  end?: string | null,
): string | null => {
  if (!start || !end) return null;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (Number.isNaN(ms) || ms < 0) return null;

  const total = Math.floor(ms / 1000);
  const units: [number, string][] = [
    [Math.floor(total / 86400), "d"],
    [Math.floor((total % 86400) / 3600), "h"],
    [Math.floor((total % 3600) / 60), "m"],
    [total % 60, "s"],
  ];
  return units
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value}${unit}`)
    .join(" ");
};
