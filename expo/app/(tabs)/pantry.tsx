import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";

import { EmptyNote, ExpiryChip, IconButton, LoadError, ScreenTitle, SkeletonRows } from "@/components/freshtrack";
import { SegmentedControl } from "@/components/native";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addPantryItem, deletePantryItem, listPantryItems, type ListPantryItemsOutput } from "@/lib/api.gen";
import { formatQuantity } from "@/lib/freshtrack";
import { useTabPadding } from "@/lib/tab-padding";
import { useLoad } from "@/lib/use-load";

type Item = ListPantryItemsOutput["items"][number];
type Filter = "All" | "Fridge" | "Freezer" | "Pantry";
const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "All" },
  { label: "Fridge", value: "Fridge" },
  { label: "Freezer", value: "Freezer" },
  { label: "Pantry", value: "Pantry" },
];

export default function PantryScreen() {
  const router = useRouter();
  const padding = useTabPadding();
  const toast = useToast();
  const { data, loading, failed, reload, setData } = useLoad(listPantryItems);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const all = data?.items ?? [];
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (item) => (filter === "All" || item.storage === filter) && (!q || item.name.toLowerCase().includes(q)),
  );

  async function restore(item: Item) {
    try {
      await addPantryItem({
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        storage: item.storage,
        expiryDate: item.expiryDate,
      });
    } finally {
      void reload();
    }
  }

  async function remove(item: Item) {
    setData((prev) => ({ items: prev.items.filter((other) => other.id !== item.id) }));
    try {
      await deletePantryItem({ id: item.id });
      toast.show({ message: `${item.name} removed`, action: { label: "Undo", onPress: () => void restore(item) } });
    } catch {
      toast.show({ message: `Could not remove ${item.name}` });
      void reload();
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        contentContainerStyle={padding}
        keyboardShouldPersistTaps="handled"
        data={shown}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View className="gap-item">
            <View className="flex-row items-start">
              <View className="flex-1">
                <ScreenTitle title="Pantry" detail={data ? `${all.length} items, soonest expiry first` : undefined} />
              </View>
              <IconButton icon="plus" label="Add an item" tone="primary" onPress={() => router.push("/add-item")} />
            </View>
            <Input placeholder="Search your pantry" value={query} onChangeText={setQuery} autoCorrect={false} className="bg-card" />
            <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />
            {loading ? <SkeletonRows /> : undefined}
            {failed && !data ? <LoadError what="your pantry" onRetry={reload} /> : undefined}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <EmptyNote
              text={all.length === 0 ? "Items you add will show here with their expiry dates." : "No items match."}
              action={all.length === 0 ? { label: "Add your first item", onPress: () => router.push("/add-item") } : undefined}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <View className="min-h-[64px] flex-row items-center gap-stack rounded-card bg-card py-2 pl-4 pr-1">
            <View className="flex-1">
              <Text className="font-semibold" numberOfLines={1}>
                {item.name}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {formatQuantity(item.quantity, item.unit)} in {item.storage}
              </Text>
            </View>
            <ExpiryChip expiryDate={item.expiryDate} />
            <IconButton icon="trash" label={`Remove ${item.name}`} onPress={() => void remove(item)} />
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
