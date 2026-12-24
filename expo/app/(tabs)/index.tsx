import { useRouter } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { EmptyNote, ExpiryChip, LoadError, ScreenTitle, SkeletonRows } from "@/components/freshtrack";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listCookbookRecipes, listPantryItems } from "@/lib/api.gen";
import { daysLeft, formatQuantity } from "@/lib/freshtrack";
import { useTabPadding } from "@/lib/tab-padding";
import { useLoad } from "@/lib/use-load";

export default function HomeScreen() {
  const router = useRouter();
  const padding = useTabPadding();
  const pantry = useLoad(listPantryItems);
  const cookbook = useLoad(listCookbookRecipes);

  const items = pantry.data?.items ?? [];
  const soon = items.filter((item) => daysLeft(item.expiryDate) <= 7);
  const expired = soon.filter((item) => daysLeft(item.expiryDate) < 0).length;
  const top = cookbook.data?.recipes[0];
  const summary = pantry.data
    ? `${items.length} in pantry, ${soon.length - expired} to use this week, ${expired} expired`
    : "Checking your pantry";

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={padding}
      data={soon}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View className="gap-item">
          <ScreenTitle title="Use soon" detail={summary} />
          {top && top.pantryPercent > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/recipe/[title]", params: { title: top.title } })}
              className="rounded-card bg-primary p-5 active:bg-primary/90"
            >
              <Text className="text-xs font-semibold uppercase text-primary-foreground/80">Cook tonight</Text>
              <Text className="mt-inline text-xl font-bold text-primary-foreground">{top.title}</Text>
              <Text className="mt-inline text-sm text-primary-foreground/80">
                You have {top.have.length} of the main ingredients. {top.minutes} min.
              </Text>
            </Pressable>
          ) : undefined}
          {pantry.loading ? <SkeletonRows count={4} /> : undefined}
          {pantry.failed && !pantry.data ? <LoadError what="your pantry" onRetry={pantry.reload} /> : undefined}
        </View>
      }
      ListEmptyComponent={
        pantry.data ? (
          <EmptyNote
            text={
              items.length === 0
                ? "Your pantry is empty. Add what you have and FreshTrack will remind you what to use first."
                : "Nothing needs using this week."
            }
            action={{ label: "Add an item", onPress: () => router.push("/add-item") }}
          />
        ) : undefined
      }
      ListFooterComponent={
        soon.length > 0 ? (
          <Button variant="tinted" className="mt-stack" onPress={() => router.push("/add-item")}>
            Add an item
          </Button>
        ) : undefined
      }
      renderItem={({ item }) => (
        <View className="min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-4 py-3">
          <View className="flex-1">
            <Text className="font-semibold" numberOfLines={1}>
              {item.name}
            </Text>
            <Text variant="caption">
              {formatQuantity(item.quantity, item.unit)} in {item.storage}
            </Text>
          </View>
          <ExpiryChip expiryDate={item.expiryDate} />
        </View>
      )}
    />
  );
}
