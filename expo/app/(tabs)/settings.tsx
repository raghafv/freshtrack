import { ScrollView, View } from "react-native";

import { LoadError, ScreenTitle, SkeletonRows } from "@/components/freshtrack";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getAccount } from "@/lib/api.gen";
import { appVersion } from "@/lib/lovable-api";
import { signOut } from "@/lib/session";
import { useTabPadding } from "@/lib/tab-padding";
import { useLoad } from "@/lib/use-load";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-[52px] flex-row items-center gap-item px-4 py-3">
      <Text className="text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right font-semibold" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function SettingsScreen() {
  const padding = useTabPadding();
  const { data, loading, failed, reload } = useLoad(getAccount);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={padding}>
      <ScreenTitle title="Settings" />
      {loading ? <SkeletonRows count={2} /> : null}
      {failed && !data ? <LoadError what="your account" onRetry={reload} /> : null}
      {data ? (
        <View className="rounded-card bg-card">
          <Row label="Name" value={data.fullName ?? "Not set"} />
          <View className="ml-4 h-hairline bg-border" />
          <Row label="Email" value={data.email ?? "Not set"} />
          <View className="ml-4 h-hairline bg-border" />
          <Row label="Currency" value={data.currency} />
        </View>
      ) : null}
      <Text variant="caption">Your pantry, shopping list and settings are the same ones you see on the FreshTrack website.</Text>
      <Button variant="tinted" onPress={() => void signOut()}>
        Sign out
      </Button>
      <Text variant="caption" className="text-center">
        FreshTrack {appVersion()}
      </Text>
    </ScrollView>
  );
}
