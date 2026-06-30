// Theme tokens + provider. Two palettes (light/dark); choice persists and can
// follow the OS. Construction-site palette: slate/navy base, safety-orange
// accent. Consumed by the shared UI kit in src/components/ui.tsx.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "react-native";

export type ThemeMode = "light" | "dark" | "system";

export type Palette = {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  accent: string;
  accentText: string;
  danger: string;
  success: string;
  warning: string;
  chipBg: string;
  chipText: string;
  overlay: string;
};

const light: Palette = {
  bg: "#f1f5f9",
  card: "#ffffff",
  cardAlt: "#f8fafc",
  border: "#e2e8f0",
  text: "#0f172a",
  textMuted: "#64748b",
  primary: "#0f172a",
  primaryText: "#ffffff",
  accent: "#ea580c",
  accentText: "#ffffff",
  danger: "#dc2626",
  success: "#16a34a",
  warning: "#d97706",
  chipBg: "#e2e8f0",
  chipText: "#334155",
  overlay: "rgba(15,23,42,0.5)",
};

const dark: Palette = {
  bg: "#0b1120",
  card: "#111827",
  cardAlt: "#1e293b",
  border: "#1f2937",
  text: "#f1f5f9",
  textMuted: "#94a3b8",
  primary: "#f8fafc",
  primaryText: "#0f172a",
  accent: "#fb923c",
  accentText: "#1f2937",
  danger: "#f87171",
  success: "#4ade80",
  warning: "#fbbf24",
  chipBg: "#1e293b",
  chipText: "#cbd5e1",
  overlay: "rgba(0,0,0,0.6)",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

const MODE_KEY = "crafton.theme";

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  scheme: "light" | "dark";
  colors: Palette;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");

  useEffect(() => {
    let active = true;
    (async () => {
      const stored = (await AsyncStorage.getItem(MODE_KEY)) as ThemeMode | null;
      if (active && (stored === "light" || stored === "dark" || stored === "system")) {
        setModeState(stored);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void AsyncStorage.setItem(MODE_KEY, next);
  }, []);

  const scheme: "light" | "dark" =
    mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
  const colors = scheme === "dark" ? dark : light;

  const value = useMemo(
    () => ({ mode, setMode, scheme, colors }),
    [mode, setMode, scheme, colors],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
