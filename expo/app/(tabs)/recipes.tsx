import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { EmptyNote, LoadError, ScreenTitle, SkeletonRows } from "@/components/freshtrack";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listCookbookRecipes } from "@/lib/api.gen";
import { useTabPadding } from "@/lib/tab-padding";
import { useLoad } from "@/lib/use-load";

export default function RecipesScreen() {
  const router = useRouter();
  const padding = useTabPadding();
  const { data, loading, failed, reload } = useLoad(listCookbookRecipes);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const recipes = (data?.recipes ?? []).filter(
    (recipe) =>
      !q || recipe.title.toLowerCase().includes(q) || recipe.ingredients.some((i) => i.name.toLowerCase().includes(q)),
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentContainerStyle={padding}
        keyboardShouldPersistTaps="handled"
        data={recipes}
        keyExtractor={(recipe) => recipe.title}
        ListHeaderComponent={
          <View className="gap-item">
            <ScreenTitle title="Cookbook" detail="Sorted by how much you already have" />
            <Input
              className="bg-card"
              placeholder="Search a dish or an ingredient"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
            />
            {loading ? <SkeletonRows /> : undefined}
            {failed && !data ? <LoadError what="the cookbook" onRetry={reload} /> : undefined}
          </View>
        }
        ListEmptyComponent={data ? <EmptyNote text="No recipes match that search." /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/recipe/[title]", params: { title: item.title } })}
            className="rounded-card bg-card p-4 active:bg-secondary"
          >
            <View className="flex-row items-start gap-item">
              <View className="flex-1">
                <Text className="text-lg font-semibold">{item.title}</Text>
                <Text variant="caption" className="mt-inline">
                  {item.cuisine}, {item.minutes} min, {item.difficulty}
                </Text>
              </View>
              <View className={item.pantryPercent >= 60 ? "rounded-full bg-primary px-3 py-1" : "rounded-full bg-muted px-3 py-1"}>
                <Text
                  className={
                    item.pantryPercent >= 60
                      ? "text-xs font-semibold text-primary-foreground"
                      : "text-xs font-semibold text-muted-foreground"
                  }
                >
                  {item.pantryPercent}% in pantry
                </Text>
              </View>
            </View>
            <Text variant="caption" className="mt-stack" numberOfLines={2}>
              {item.description}
            </Text>
          </Pressable>
        )}
      />
    </KeyboardAvoidingView>
  );
}
