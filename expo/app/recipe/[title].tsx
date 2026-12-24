import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton, LoadError, SkeletonRows } from "@/components/freshtrack";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addShoppingItem, listCookbookRecipes } from "@/lib/api.gen";
import { space } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-card bg-card px-2 py-3">
      <Text className="text-lg font-bold">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

export default function RecipeScreen() {
  const { title } = useLocalSearchParams<{ title: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, loading, failed, reload } = useLoad(listCookbookRecipes);
  const [adding, setAdding] = useState(false);
  const recipe = data?.recipes.find((r) => r.title === title);

  async function addMissing(missing: string[]) {
    setAdding(true);
    try {
      await Promise.all(missing.map((name) => addShoppingItem({ name })));
      toast.show({ message: `${missing.length} items added to your shopping list` });
    } catch {
      toast.show({ message: "Could not add the missing items" });
    } finally {
      setAdding(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + space.stack,
        paddingBottom: insets.bottom + space.group,
        paddingHorizontal: space.margin,
        gap: space.inset,
      }}
    >
      <View className="-ml-3 flex-row">
        <IconButton icon="chevron.left" label="Back" tone="primary" onPress={() => router.back()} />
      </View>
      {loading ? <SkeletonRows /> : null}
      {failed && !data ? <LoadError what="this recipe" onRetry={reload} /> : null}
      {data && !recipe ? <Text className="text-muted-foreground">This recipe is no longer in the cookbook.</Text> : null}
      {recipe ? (
        <>
          <View>
            <Text variant="caption">{recipe.cuisine}</Text>
            <Text accessibilityRole="header" className="text-3xl font-bold">
              {recipe.title}
            </Text>
            <Text className="mt-stack text-muted-foreground">{recipe.description}</Text>
          </View>
          <View className="flex-row gap-stack">
            <Stat label="Minutes" value={String(recipe.minutes)} />
            <Stat label="Serves" value={String(recipe.servings)} />
            <Stat label="In pantry" value={`${recipe.pantryPercent}%`} />
          </View>
          <View className="rounded-card bg-card p-4">
            <Text variant="subtitle" className="mb-stack">
              Ingredients
            </Text>
            {recipe.ingredients.map((ingredient) => {
              const missing = recipe.missing.includes(ingredient.name);
              return (
                <View key={ingredient.name} className="min-h-[40px] flex-row items-center gap-item">
                  <View className={cn("h-[10px] w-[10px] rounded-full", missing ? "bg-border" : "bg-primary")} />
                  <Text className="flex-1">{ingredient.name}</Text>
                  <Text variant="caption">{ingredient.amount}</Text>
                </View>
              );
            })}
            {recipe.missing.length > 0 ? (
              <Button variant="tinted" className="mt-item" disabled={adding} onPress={() => void addMissing(recipe.missing)}>
                {adding ? "Adding" : `Add ${recipe.missing.length} missing to shopping list`}
              </Button>
            ) : null}
          </View>
          <View className="gap-item">
            <Text variant="subtitle">Method</Text>
            {recipe.steps.map((step, index) => (
              <View key={index} className="flex-row gap-item rounded-card bg-card p-4">
                <Text className="font-bold text-primary">{index + 1}</Text>
                <Text className="flex-1">{step}</Text>
              </View>
            ))}
          </View>
          {recipe.tips.length > 0 ? (
            <View className="gap-stack rounded-card bg-muted p-4">
              <Text variant="subtitle">Tips</Text>
              {recipe.tips.map((tip, index) => (
                <Text key={index} className="text-muted-foreground">
                  {tip}
                </Text>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}
