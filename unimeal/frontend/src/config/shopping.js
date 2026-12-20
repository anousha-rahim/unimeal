// Shared by the personal Shopping List and the Group Kitchen list,
// so both look and read the same.

export const CATEGORY_META = {
  produce:  { label: "Fresh Produce",   color: "#7E8C5E" },
  meat:     { label: "Meat & Fish",     color: "#C1440E" },
  protein:  { label: "Protein",         color: "#C1440E" },
  dairy:    { label: "Dairy",           color: "#DDA528" },
  frozen:   { label: "Frozen",          color: "#4A7BA6" },
  carbs:    { label: "Carbs & Grains",  color: "#8B6B3D" },
  pantry:   { label: "Pantry Staples",  color: "#8B6B3D" },
  custom:   { label: "My Custom Items", color: "#8B5E3C" },
  other:    { label: "Other",           color: "#888" },
};

// 50 g, 1.5 kg, 200 ml, 2 L, 3 (items). Drops needless decimals.
export function formatQuantity(quantity, unit) {
  const n = parseFloat(quantity);
  if (!Number.isFinite(n)) return "";
  const trim = (x) => String(Math.round(x * 10) / 10);
  if (unit === "each") return `${trim(n)}`;
  if ((unit === "g" || unit === "ml") && n >= 1000) return `${trim(n / 1000)} ${unit === "g" ? "kg" : "L"}`;
  return `${trim(n)}${unit ? ` ${unit}` : ""}`;
}

// A list line's quantity: custom items carry free text ("2 packs")
export function itemQuantityText(item) {
  if (item.custom_quantity) return item.custom_quantity;
  if (item.total_quantity == null) return "";
  return formatQuantity(item.total_quantity, item.unit);
}
