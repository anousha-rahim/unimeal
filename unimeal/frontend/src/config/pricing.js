// Pricing constants shared by the planner and shopping list.

// BUD-4: reference price of one eating-out meal near GIKI, in PKR.
// SRS Appendix C lists this as TBD-1: replace it once the team agrees a value.
export const EATING_OUT_PRICE_PER_MEAL = 400;

// DAT-5: "YYYY-MM-DD" from the API -> "DD/MM/YYYY"
export function formatPriceDate(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = String(isoDate).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
