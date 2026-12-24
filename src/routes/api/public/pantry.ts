import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { DayString, PANTRY_COLUMNS, PantryItem, toPantryItem } from "@/lib/api-schemas/freshtrack";

export const Route = createFileRoute("/api/public/pantry")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPantryItems",
        output: z.object({ items: z.array(PantryItem) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("pantry_items")
            .select(PANTRY_COLUMNS)
            .eq("user_id", userId)
            .order("expiry_date", { ascending: true })
            .order("id", { ascending: true })
            .limit(1000);
          if (error) throw error;
          return { items: data.map(toPantryItem) };
        },
      }),
      apiPost({
        name: "addPantryItem",
        input: z.object({
          name: z.string().trim().min(1).max(80),
          category: z.string().trim().min(1).max(40),
          quantity: z.number().positive().max(100000),
          unit: z.string().trim().min(1).max(12),
          storage: z.string().trim().min(1).max(20),
          expiryDate: DayString,
        }),
        output: PantryItem,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("pantry_items")
            .insert({
              user_id: userId,
              name: input.name,
              category: input.category,
              quantity: input.quantity,
              unit: input.unit,
              storage: input.storage,
              expiry_date: input.expiryDate,
              purchase_date: new Date().toISOString().slice(0, 10),
              source: "manual",
            })
            .select(PANTRY_COLUMNS)
            .single();
          if (error) throw error;
          return toPantryItem(data);
        },
      }),
    ),
  },
});
