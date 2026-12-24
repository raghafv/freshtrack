import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { space } from "./theme";

/** Padding for a tab screen's scroll content: the native iOS tab bar insets it itself. */
export function useTabPadding() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const base = { paddingHorizontal: space.margin, gap: space.item };
  if (Platform.OS === "ios") return { ...base, paddingTop: space.stack, paddingBottom: space.group };
  if (Platform.OS === "android") return { ...base, paddingTop: insets.top + space.inset, paddingBottom: space.group };
  return { ...base, paddingTop: insets.top + space.inset, paddingBottom: clearance + space.group };
}
