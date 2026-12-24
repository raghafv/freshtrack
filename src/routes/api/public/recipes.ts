import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { matchRecipe } from "@/lib/curated-recipes";
import { CURATED_RECIPES } from "@/lib/curated-recipes.server";

const Recipe = z.object({
  title: z.string(),
  cuisine: z.string(),
  difficulty: z.string(),
  servings: z.number(),
  prepMinutes: z.number(),
  cookMinutes: z.number(),
  minutes: z.number(),
  description: z.string(),
  ingredients: z.array(z.object({ name: z.string(), amount: z.string() })),
  steps: z.array(z.string()),
  tips: z.array(z.string()),
  pantryPercent: z.number(),
  have: z.array(z.string()),
  missing: z.array(z.string()),
});

export const Route = createFileRoute("/api/public/recipes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCookbookRecipes",
        output: z.object({ recipes: z.array(Recipe) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.from("pantry_items").select("name").eq("user_id", userId).limit(1000);
          if (error) throw error;
          const pantry = data.map((row) => row.name);
          const recipes = CURATED_RECIPES.map((recipe) => {
            const match = matchRecipe(recipe, pantry);
            return {
              title: recipe.title,
              cuisine: recipe.cuisine,
              difficulty: recipe.difficulty,
              servings: recipe.servings,
              prepMinutes: recipe.prepMinutes,
              cookMinutes: recipe.cookMinutes,
              minutes: recipe.minutes,
              description: recipe.description,
              ingredients: recipe.ingredients,
              steps: recipe.steps,
              tips: recipe.tips ?? [],
              pantryPercent: match.percent,
              have: match.have,
              missing: match.missing,
            };
          }).sort((a, b) => b.pantryPercent - a.pantryPercent);
          return { recipes };
        },
      }),
    ),
  },
});
