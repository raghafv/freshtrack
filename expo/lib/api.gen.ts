// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AddPantryItemInput {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  storage: string;
  expiryDate: string;
}
export interface AddPantryItemOutput {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  quantity: number;
  unit: string;
  storage: string;
  expiryDate: string;
  purchaseDate: string;
  price: number | null;
}
export function addPantryItem(input: AddPantryItemInput): Promise<AddPantryItemOutput> {
  return api.post<AddPantryItemOutput>(`/api/public/pantry`, input);
}

export interface AddShoppingItemInput {
  name: string;
  quantity?: number;
  unit?: string;
  category?: string;
}
export interface AddShoppingItemOutput {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  checked: boolean;
}
export function addShoppingItem(input: AddShoppingItemInput): Promise<AddShoppingItemOutput> {
  return api.post<AddShoppingItemOutput>(`/api/public/shopping`, input);
}

export interface DeletePantryItemInput {
  id: string;
}
export interface DeletePantryItemOutput {
  id: string;
}
export function deletePantryItem(input: DeletePantryItemInput): Promise<DeletePantryItemOutput> {
  const { id, ...rest } = input;
  return api.delete<DeletePantryItemOutput>(`/api/public/pantry/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteShoppingItemInput {
  id: string;
}
export interface DeleteShoppingItemOutput {
  id: string;
}
export function deleteShoppingItem(input: DeleteShoppingItemInput): Promise<DeleteShoppingItemOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteShoppingItemOutput>(`/api/public/shopping/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetAccountOutput {
  email: string | null;
  fullName: string | null;
  currency: string;
}
export function getAccount(): Promise<GetAccountOutput> {
  return api.get<GetAccountOutput>(`/api/public/account`);
}

export interface ListCookbookRecipesOutput {
  recipes: {
    title: string;
    cuisine: string;
    difficulty: string;
    servings: number;
    prepMinutes: number;
    cookMinutes: number;
    minutes: number;
    description: string;
    ingredients: {
      name: string;
      amount: string;
    }[];
    steps: string[];
    tips: string[];
    pantryPercent: number;
    have: string[];
    missing: string[];
  }[];
}
export function listCookbookRecipes(): Promise<ListCookbookRecipesOutput> {
  return api.get<ListCookbookRecipesOutput>(`/api/public/recipes`);
}

export interface ListPantryItemsOutput {
  items: {
    id: string;
    name: string;
    brand: string | null;
    category: string;
    quantity: number;
    unit: string;
    storage: string;
    expiryDate: string;
    purchaseDate: string;
    price: number | null;
  }[];
}
export function listPantryItems(): Promise<ListPantryItemsOutput> {
  return api.get<ListPantryItemsOutput>(`/api/public/pantry`);
}

export interface ListShoppingItemsOutput {
  items: {
    id: string;
    name: string;
    category: string;
    quantity: number;
    unit: string;
    checked: boolean;
  }[];
}
export function listShoppingItems(): Promise<ListShoppingItemsOutput> {
  return api.get<ListShoppingItemsOutput>(`/api/public/shopping`);
}

export interface SetShoppingItemCheckedInput {
  id: string;
  checked: boolean;
}
export interface SetShoppingItemCheckedOutput {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  checked: boolean;
}
export function setShoppingItemChecked(input: SetShoppingItemCheckedInput): Promise<SetShoppingItemCheckedOutput> {
  const { id, ...rest } = input;
  return api.patch<SetShoppingItemCheckedOutput>(`/api/public/shopping/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdatePantryItemInput {
  id: string;
  quantity?: number;
  expiryDate?: string;
}
export interface UpdatePantryItemOutput {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  quantity: number;
  unit: string;
  storage: string;
  expiryDate: string;
  purchaseDate: string;
  price: number | null;
}
export function updatePantryItem(input: UpdatePantryItemInput): Promise<UpdatePantryItemOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdatePantryItemOutput>(`/api/public/pantry/${encodeURIComponent(String(id))}`, rest);
}
