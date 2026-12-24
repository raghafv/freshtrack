import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { DayString, PANTRY_COLUMNS, PantryItem, toPantryItem } from "@/lib/api-schemas/freshtrack";

export const Route = createFileRoute("/api/public/pantry/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updatePantryItem",
        input: z.object({
          id: z.uuid(),
          quantity: z.number().positive().max(100000).optional(),
          expiryDate: DayString.optional(),
        }),
        output: PantryItem,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("pantry_items")
            .update(withoutUndefined({ quantity: input.quantity, expiry_date: input.expiryDate }))
            .eq("id", input.id)
            .eq("user_id", userId)
            .select(PANTRY_COLUMNS)
            .single();
          if (error) throw error;
          return toPantryItem(data);
        },
      }),
      apiDelete({
        name: "deletePantryItem",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("pantry_items").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
