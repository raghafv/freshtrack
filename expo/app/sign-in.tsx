import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { SIGN_IN_READY, signIn, signUp } from "@/lib/session";
import { space } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function submit() {
    if (!email.trim() || password.length < 6) return setNote("Enter your email and a password of at least 6 characters.");
    setNote("");
    setBusy(true);
    try {
      if (mode === "in") await signIn(email.trim(), password);
      else {
        await signUp(email.trim(), password);
        setNote("Check your email to confirm your account, then sign in.");
        setMode("in");
      }
    } catch {
      setNote(
        !SIGN_IN_READY
          ? "Sign-in is still being connected for the phone app."
          : mode === "in"
            ? "That email and password did not match. Try again."
            : "Could not create the account. The email may already be in use.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingTop: insets.top + space.group,
          paddingBottom: insets.bottom + space.group,
          paddingHorizontal: space.margin,
          gap: space.inset,
        }}
      >
        <View className="mb-stack">
          <Text className="text-sm font-semibold uppercase text-primary">FreshTrack</Text>
          <Text accessibilityRole="header" className="mt-stack text-4xl font-bold">
            {mode === "in" ? "Welcome back" : "Create your account"}
          </Text>
          <Text className="mt-stack text-muted-foreground">
            {mode === "in"
              ? "Sign in with your FreshTrack account to see your pantry and what to use first."
              : "One account for the phone app and the website."}
          </Text>
        </View>
        <Input
          className="bg-card"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Input
          className="bg-card"
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType={mode === "in" ? "password" : "newPassword"}
          onSubmitEditing={() => void submit()}
        />
        {note ? <Text className="text-primary">{note}</Text> : null}
        <Button onPress={() => void submit()} disabled={busy}>
          {busy ? "One moment" : mode === "in" ? "Sign in" : "Create account"}
        </Button>
        <Button variant="ghost" onPress={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "New here? Create an account" : "I already have an account"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
