import { z } from "zod/v4";

export const PantryItem = z.object({
  id: z.uuid(),
  name: z.string(),
  brand: z.string().nullable(),
  category: z.string(),
  quantity: z.number(),
  unit: z.string(),
  storage: z.string(),
  expiryDate: z.string(),
  purchaseDate: z.string(),
  price: z.number().nullable(),
});

export type PantryRow = {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  quantity: number;
  unit: string;
  storage: string;
  expiry_date: string;
  purchase_date: string;
  price: number | null;
};

export const PANTRY_COLUMNS = "id, name, brand, category, quantity, unit, storage, expiry_date, purchase_date, price";

export const toPantryItem = (row: PantryRow) => ({
  id: row.id,
  name: row.name,
  brand: row.brand,
  category: row.category,
  quantity: Number(row.quantity),
  unit: row.unit,
  storage: row.storage,
  expiryDate: row.expiry_date,
  purchaseDate: row.purchase_date,
  price: row.price === null ? null : Number(row.price),
});

export const ShoppingItem = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.string(),
  quantity: z.number(),
  unit: z.string(),
  checked: z.boolean(),
});

export type ShoppingRow = { id: string; name: string; category: string; quantity: number; unit: string; checked: boolean };

export const SHOPPING_COLUMNS = "id, name, category, quantity, unit, checked";

export const toShoppingItem = (row: ShoppingRow) => ({ ...row, quantity: Number(row.quantity) });

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const DayString = z.string().regex(DAY);
