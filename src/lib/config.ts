// Runtime config for the mobile app. Precedence: EXPO_PUBLIC_* env (baked at
// build time by EAS / `expo start`) → app.json `extra` → built-in default.
// Mirrors the web app's NEXT_PUBLIC_* settings.
import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as {
  apiBaseUrl?: string;
  authMode?: string;
};

export const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? extra.apiBaseUrl ?? "http://localhost:8000";

export const AUTH_MODE =
  process.env.EXPO_PUBLIC_AUTH_MODE ?? extra.authMode ?? "fake";
