import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addPantryItem } from "@/lib/api.gen";
import { CATEGORIES, STORAGE_TYPES, toDay, UNITS } from "@/lib/freshtrack";
import { success } from "@/lib/haptics";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Storage = (typeof STORAGE_TYPES)[number];
const STORAGE_OPTIONS = STORAGE_TYPES.map((value) => ({ label: value, value }));

function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <View className="flex-row flex-wrap gap-stack">
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)}
          className={cn(
            "min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-4",
            option === value ? "bg-primary active:bg-primary/90" : "bg-card active:bg-secondary",
          )}
        >
          <Text className={cn("text-sm font-semibold", option === value ? "text-primary-foreground" : "text-foreground")}>{option}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function AddItemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("pcs");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>(CATEGORIES[0]);
  const [storage, setStorage] = useState<Storage>("Fridge");
  const [expiry, setExpiry] = useState(() => new Date(Date.now() + 7 * 86400000));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function save() {
    const amount = Number(quantity.replace(",", "."));
    if (!name.trim()) return setProblem("Give the item a name.");
    if (!Number.isFinite(amount) || amount <= 0) return setProblem("Enter a quantity above zero.");
    setProblem("");
    setSaving(true);
    try {
      await addPantryItem({ name: name.trim(), category, quantity: amount, unit, storage, expiryDate: toDay(expiry) });
      success();
      toast.show({ message: `${name.trim()} added to your pantry` });
      router.back();
    } catch {
      setProblem("Could not save the item. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + space.inset,
          paddingBottom: insets.bottom + space.group,
          paddingHorizontal: space.margin,
          gap: space.inset,
        }}
      >
        <View className="flex-row items-center">
          <Text accessibilityRole="header" className="flex-1 text-2xl font-bold">
            Add to pantry
          </Text>
          <Button variant="ghost" onPress={() => router.back()}>
            Cancel
          </Button>
        </View>
        <Input className="bg-card" placeholder="Item name, like Paneer" value={name} onChangeText={setName} autoFocus />
        <View className="gap-stack">
          <Text variant="caption">Quantity</Text>
          <Input className="bg-card" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
          <Chips options={UNITS} value={unit} onChange={setUnit} />
        </View>
        <View className="gap-stack">
          <Text variant="caption">Stored in</Text>
          <SegmentedControl options={STORAGE_OPTIONS} value={storage} onChange={setStorage} />
        </View>
        <DateField label="Expiry date" value={expiry} onChange={setExpiry} />
        <View className="gap-stack">
          <Text variant="caption">Category</Text>
          <Chips options={CATEGORIES} value={category} onChange={setCategory} />
        </View>
        {problem ? <Text className="text-destructive">{problem}</Text> : null}
        <Button onPress={() => void save()} disabled={saving}>
          {saving ? "Saving" : "Add item"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
