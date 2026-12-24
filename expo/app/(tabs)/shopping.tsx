import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { EmptyNote, IconButton, LoadError, ScreenTitle, SkeletonRows } from "@/components/freshtrack";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addShoppingItem,
  deleteShoppingItem,
  listShoppingItems,
  setShoppingItemChecked,
  type ListShoppingItemsOutput,
} from "@/lib/api.gen";
import { formatQuantity } from "@/lib/freshtrack";
import { tick } from "@/lib/haptics";
import { useTabPadding } from "@/lib/tab-padding";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Item = ListShoppingItemsOutput["items"][number];

export default function ShoppingScreen() {
  const padding = useTabPadding();
  const toast = useToast();
  const { data, loading, failed, reload, setData } = useLoad(listShoppingItems);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  const items = [...(data?.items ?? [])].sort((a, b) => Number(a.checked) - Number(b.checked));
  const left = items.filter((item) => !item.checked).length;

  async function add() {
    const value = name.trim();
    if (!value || adding) return;
    setAdding(true);
    try {
      const created = await addShoppingItem({ name: value });
      setData((prev) => ({ items: [created, ...prev.items] }));
      setName("");
    } catch {
      toast.show({ message: `Could not add ${value}` });
    } finally {
      setAdding(false);
    }
  }

  async function toggle(item: Item) {
    tick();
    const checked = !item.checked;
    setData((prev) => ({ items: prev.items.map((other) => (other.id === item.id ? { ...other, checked } : other)) }));
    try {
      await setShoppingItemChecked({ id: item.id, checked });
    } catch {
      toast.show({ message: `Could not update ${item.name}` });
      void reload();
    }
  }

  async function remove(item: Item) {
    setData((prev) => ({ items: prev.items.filter((other) => other.id !== item.id) }));
    try {
      await deleteShoppingItem({ id: item.id });
      toast.show({
        message: `${item.name} removed`,
        action: {
          label: "Undo",
          onPress: () =>
            void addShoppingItem({ name: item.name, quantity: item.quantity, unit: item.unit, category: item.category }).finally(reload),
        },
      });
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
        data={items}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View className="gap-item">
            <ScreenTitle title="Shopping" detail={data ? `${left} left to buy` : undefined} />
            <View className="flex-row gap-stack">
              <Input
                className="flex-1 bg-card"
                placeholder="Add milk, onions, rice"
                value={name}
                onChangeText={setName}
                onSubmitEditing={() => void add()}
                returnKeyType="done"
              />
              <Button onPress={() => void add()} disabled={adding}>
                Add
              </Button>
            </View>
            {loading ? <SkeletonRows /> : undefined}
            {failed && !data ? <LoadError what="your shopping list" onRetry={reload} /> : undefined}
          </View>
        }
        ListEmptyComponent={data ? <EmptyNote text="Your list is empty. Type an item above to start it." /> : undefined}
        renderItem={({ item }) => (
          <View className="min-h-[56px] flex-row items-center rounded-card bg-card pr-1">
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.checked }}
              accessibilityLabel={item.name}
              onPress={() => void toggle(item)}
              className="min-h-[56px] flex-1 flex-row items-center gap-item rounded-card pl-4 active:bg-secondary"
            >
              <View
                className={cn(
                  "h-[24px] w-[24px] items-center justify-center rounded-full border-2",
                  item.checked ? "border-primary bg-primary" : "border-muted-foreground",
                )}
              >
                {item.checked ? <View className="h-[8px] w-[8px] rounded-full bg-primary-foreground" /> : null}
              </View>
              <View className="flex-1">
                <Text className={cn("font-semibold", item.checked && "text-muted-foreground line-through")} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption">{formatQuantity(item.quantity, item.unit)}</Text>
              </View>
            </Pressable>
            <IconButton icon="trash" label={`Remove ${item.name}`} onPress={() => void remove(item)} />
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
