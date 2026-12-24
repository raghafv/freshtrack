import { palette } from "./theme";

export const accent = palette.light.primary;
export const accentTint = palette.light.secondary;

export const tabs = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "pantry", title: "Pantry", sf: { default: "shippingbox", selected: "shippingbox.fill" }, md: "inventory_2" },
  { name: "recipes", title: "Recipes", sf: { default: "fork.knife", selected: "fork.knife" }, md: "restaurant" },
  { name: "shopping", title: "Shopping", sf: { default: "cart", selected: "cart.fill" }, md: "shopping_cart" },
  { name: "settings", title: "Settings", sf: { default: "gearshape", selected: "gearshape.fill" }, md: "settings" },
] as const;
