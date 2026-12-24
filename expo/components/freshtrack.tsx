import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { daysLeft, expiryLabel } from "@/lib/freshtrack";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ScreenTitle({ title, detail }: { title: string; detail?: string }) {
  return (
    <View className="mb-stack">
      <Text accessibilityRole="header" className="text-3xl font-bold text-foreground">
        {title}
      </Text>
      {detail ? <Text variant="caption" className="mt-inline">{detail}</Text> : null}
    </View>
  );
}

export function ExpiryChip({ expiryDate }: { expiryDate: string }) {
  const days = daysLeft(expiryDate);
  const tone = days < 0 ? "bg-destructive/10" : days <= 3 ? "bg-primary/10" : "bg-muted";
  const text = days < 0 ? "text-destructive" : days <= 3 ? "text-primary" : "text-muted-foreground";
  return (
    <View className={cn("rounded-full px-3 py-1", tone)}>
      <Text className={cn("text-xs font-semibold", text)}>{expiryLabel(days)}</Text>
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  tone = "muted",
}: {
  icon: SFSymbol;
  label: string;
  onPress: () => void;
  tone?: "muted" | "primary";
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
    >
      <SymbolView {...symbolProps(icon)} size={20} tintColor={tone === "primary" ? c.primary : c.mutedForeground} />
    </Pressable>
  );
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <View className="gap-item">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="min-h-[64px] rounded-card bg-muted" />
      ))}
    </View>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item rounded-card bg-card p-6">
      <Text className="text-center font-semibold">Could not load {what}</Text>
      <Text variant="caption" className="text-center">
        Check your connection and try again.
      </Text>
      <Button variant="tinted" onPress={onRetry}>
        Retry
      </Button>
    </View>
  );
}

export function EmptyNote({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="items-center gap-item rounded-card bg-card p-6">
      <Text className="text-center text-muted-foreground">{text}</Text>
      {action ? <Button onPress={action.onPress}>{action.label}</Button> : null}
    </View>
  );
}
