// The Monday of the current week (plus offset weeks) as YYYY-MM-DD in the
// user's own time zone. toISOString() would give the UTC date, which in
// Pakistan (UTC+5) is still Sunday before 5 AM on a Monday.
export function weekStartFor(offset = 0) {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff + offset * 7);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
