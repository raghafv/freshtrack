const EVALUATOR_DEMO_ITEMS = [
  { name: "Milk", brand: "Amul Taaza", category: "Dairy", quantity: 500, unit: "mL", storage: "Fridge", purchaseOffset: -4, expiryOffset: -1, price: 28 },
  { name: "Paneer", brand: "Amul Malai", category: "Dairy", quantity: 200, unit: "g", storage: "Fridge", purchaseOffset: -3, expiryOffset: 1, price: 90 },
  { name: "Tomato", brand: null, category: "Vegetables", quantity: 500, unit: "g", storage: "Fridge", purchaseOffset: -4, expiryOffset: 2, price: 20 },
  { name: "Atta", brand: "Aashirvaad", category: "Grains & Pasta", quantity: 5, unit: "kg", storage: "Pantry", purchaseOffset: -10, expiryOffset: 120, price: 260 },
  { name: "Basmati Rice", brand: "India Gate", category: "Grains & Pasta", quantity: 1, unit: "kg", storage: "Pantry", purchaseOffset: -10, expiryOffset: 300, price: 150 },
  { name: "Toor Dal", brand: "Tata Sampann", category: "Grains & Pasta", quantity: 1, unit: "kg", storage: "Pantry", purchaseOffset: -10, expiryOffset: 180, price: 170 },
  { name: "Onion", brand: null, category: "Vegetables", quantity: 1, unit: "kg", storage: "Pantry", purchaseOffset: -2, expiryOffset: 20, price: 40 },
];

function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function buildEvaluatorDemoRows(userId: string) {
  return EVALUATOR_DEMO_ITEMS.map(({ purchaseOffset, expiryOffset, ...item }) => ({
    ...item,
    purchase_date: day(purchaseOffset),
    expiry_date: day(expiryOffset),
    source: "demo",
    user_id: userId,
  }));
}