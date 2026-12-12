import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getCuratedRecipes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { CURATED_RECIPES } = await import("@/lib/curated-recipes.server");
    return CURATED_RECIPES;
  });