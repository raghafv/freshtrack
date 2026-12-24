// Same lists the FreshTrack website uses.
export const CATEGORIES = ["Dairy", "Fruits", "Vegetables", "Produce", "Meat & Seafood", "Bakery", "Frozen", "Beverages", "Grains & Pasta", "Snacks", "Condiments", "Spices", "Other"] as const;
export const STORAGE_TYPES = ["Fridge", "Freezer", "Pantry"] as const;
export const UNITS = ["pcs", "g", "kg", "mL", "L"] as const;

export function toDay(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/** Whole days from today until the expiry day; negative once expired. */
export function daysLeft(expiryDate: string): number {
  const [y, m, d] = expiryDate.split("-").map(Number);
  const expiry = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((expiry - today) / 86400000);
}

export function expiryLabel(days: number): string {
  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return "Expired yesterday";
  if (days === 0) return "Use today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function formatQuantity(quantity: number, unit: string): string {
  const n = Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2).replace(/\.?0+$/, "");
  return `${n} ${unit}`;
}
