import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { SHOPPING_COLUMNS, ShoppingItem, toShoppingItem } from "@/lib/api-schemas/freshtrack";

export const Route = createFileRoute("/api/public/shopping")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listShoppingItems",
        output: z.object({ items: z.array(ShoppingItem) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("shopping_items")
            .select(SHOPPING_COLUMNS)
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(1000);
          if (error) throw error;
          return { items: data.map(toShoppingItem) };
        },
      }),
      apiPost({
        name: "addShoppingItem",
        input: z.object({
          name: z.string().trim().min(1).max(80),
          quantity: z.number().positive().max(100000).optional(),
          unit: z.string().trim().min(1).max(12).optional(),
          category: z.string().trim().min(1).max(40).optional(),
        }),
        output: ShoppingItem,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("shopping_items")
            .insert({
              user_id: userId,
              name: input.name,
              quantity: input.quantity ?? 1,
              unit: input.unit ?? "pcs",
              category: input.category ?? "Other",
            })
            .select(SHOPPING_COLUMNS)
            .single();
          if (error) throw error;
          return toShoppingItem(data);
        },
      }),
    ),
  },
});
