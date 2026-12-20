// Pricing constants shared by the planner and shopping list.

import { useEffect, useState } from "react";
import axios from "axios";

// BUD-4 / TBD-1: reference price of one meal eaten out at GIKI, in PKR.
// The live value is the median of single-person meals on the Hot & Spicy,
// Raju and Ayan Garden menus (eating_out_prices table, GET /api/meta/eating-out).
// This constant is only the fallback if that request fails.
export const EATING_OUT_PRICE_PER_MEAL = 375;

let cachedEatingOut = null;

export function useEatingOutPrice() {
  const [info, setInfo] = useState(cachedEatingOut || { median: EATING_OUT_PRICE_PER_MEAL, sample_size: 0 });
  useEffect(() => {
    if (cachedEatingOut) return;
    axios.get(`${process.env.REACT_APP_API_URL}/api/meta/eating-out`)
      .then((res) => {
        if (res.data && res.data.median > 0) { cachedEatingOut = res.data; setInfo(res.data); }
      })
      .catch(() => {});
  }, []);
  return info;
}

// DAT-5: "YYYY-MM-DD" from the API -> "DD/MM/YYYY"
export function formatPriceDate(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = String(isoDate).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
