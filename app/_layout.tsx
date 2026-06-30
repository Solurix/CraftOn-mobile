// Root layout: providers + a Stack navigator. The auth gate redirects between
// the authenticated area and /login based on session + onboarding state.
import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "@/lib/auth/context";
import { I18nProvider } from "@/i18n";
import { ThemeProvider, useTheme } from "@/theme";
import { ToastProvider } from "@/components/Toast";
import { Loading } from "@/components/ui";

// Decides where the user belongs and redirects there. Kept tiny: the heavy
// lifting (token hydration) is in AuthProvider.
function AuthGate() {
  const { loading, token, me } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const top = segments[0];
    const inAuthFlow = top === "login" || top === "onboarding";
    const signedIn = !!token && !!me;
    // A valid token but no app user yet → must finish onboarding.
    const needsOnboarding = !!token && !me;

    if (!token && !inAuthFlow) {
      router.replace("/login");
    } else if (needsOnboarding && top !== "onboarding") {
      router.replace("/onboarding");
    } else if (signedIn && inAuthFlow) {
      router.replace("/(tabs)/jobs");
    }
  }, [loading, token, me, segments, router]);

  return null;
}

function RootNavigator() {
  const { colors, scheme } = useTheme();
  const { loading } = useAuth();
  if (loading) return <Loading />;
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <AuthGate />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <ToastProvider>
                <RootNavigator />
              </ToastProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
