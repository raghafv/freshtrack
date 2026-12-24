import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPatch } from "@/lib/api-route";
import { SHOPPING_COLUMNS, ShoppingItem, toShoppingItem } from "@/lib/api-schemas/freshtrack";

export const Route = createFileRoute("/api/public/shopping/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "setShoppingItemChecked",
        input: z.object({ id: z.uuid(), checked: z.boolean() }),
        output: ShoppingItem,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("shopping_items")
            .update({ checked: input.checked })
            .eq("id", input.id)
            .eq("user_id", userId)
            .select(SHOPPING_COLUMNS)
            .single();
          if (error) throw error;
          return toShoppingItem(data);
        },
      }),
      apiDelete({
        name: "deleteShoppingItem",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("shopping_items").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
