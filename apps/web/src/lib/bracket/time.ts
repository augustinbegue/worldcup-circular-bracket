/** "in 3h 20m", "in 2d 5h", "soon" — null once kickoff has passed. */
export function untilKickoff(
  utcDate: string | Date | null,
  now: Date,
): string | null {
  if (!utcDate) return null;
  const ms = new Date(utcDate).getTime() - now.getTime();
  if (ms <= 0) return null;
  const mins = Math.round(ms / 60_000);
  if (mins < 1) return 'soon';
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${m}m`;
}
