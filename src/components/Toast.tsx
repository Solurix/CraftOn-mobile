// Lightweight toast for action feedback ("Job posted", "Checked in", …).
// A single message at a time, auto-dismissed.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { radius, spacing, useTheme } from "@/theme";

type Tone = "info" | "success" | "error";
type ToastContextValue = { show: (message: string, tone?: Tone) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<Tone>("info");
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (msg: string, t: Tone = "info") => {
      setMessage(msg);
      setTone(t);
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(
          () => setMessage(null),
        );
      }, 2600);
    },
    [opacity],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const bg =
    tone === "success" ? colors.success : tone === "error" ? colors.danger : colors.primary;
  const fg = tone === "info" ? colors.primaryText : "#ffffff";

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {message ? (
        <SafeAreaView pointerEvents="none" style={styles.wrap} edges={["bottom"]}>
          <Animated.View style={[styles.toast, { backgroundColor: bg, opacity }]}>
            <View>
              <Animated.Text style={{ color: fg, fontWeight: "600", textAlign: "center" }}>
                {message}
              </Animated.Text>
            </View>
          </Animated.View>
        </SafeAreaView>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
  toast: {
    marginBottom: spacing.xl,
    marginHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    maxWidth: 420,
  },
});
