// Shared, themed UI primitives. Keeps every screen visually consistent and
// mobile-first. All colors come from the theme so light/dark just work.
import { type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

export function Screen({
  children,
  scroll = true,
  padded = true,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const { colors } = useTheme();
  const pad = padded ? { padding: spacing.lg } : undefined;
  if (!scroll) {
    return (
      <SafeAreaView edges={["bottom"]} style={[styles.flex, { backgroundColor: colors.bg }]}>
        <View style={[styles.flex, pad]}>{children}</View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={["bottom"]} style={[styles.flex, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[{ paddingBottom: spacing.xxl }, pad]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  };
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [base, pressed && { opacity: 0.7 }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}

type TextVariant = "h1" | "h2" | "h3" | "body" | "muted" | "label";
export function Txt({
  children,
  variant = "body",
  style,
  numberOfLines,
  onPress,
}: {
  children: ReactNode;
  variant?: TextVariant;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const map: Record<TextVariant, TextStyle> = {
    h1: { fontSize: 26, fontWeight: "800", color: colors.text },
    h2: { fontSize: 20, fontWeight: "700", color: colors.text },
    h3: { fontSize: 16, fontWeight: "700", color: colors.text },
    body: { fontSize: 15, color: colors.text },
    muted: { fontSize: 13, color: colors.textMuted },
    label: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  };
  return (
    <Text numberOfLines={numberOfLines} onPress={onPress} style={[map[variant], style]}>
      {children}
    </Text>
  );
}

type ButtonVariant = "primary" | "accent" | "secondary" | "danger" | "ghost";
export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const bg: Record<ButtonVariant, string> = {
    primary: colors.primary,
    accent: colors.accent,
    secondary: colors.cardAlt,
    danger: colors.danger,
    ghost: "transparent",
  };
  const fg: Record<ButtonVariant, string> = {
    primary: colors.primaryText,
    accent: colors.accentText,
    secondary: colors.text,
    danger: "#ffffff",
    ghost: colors.accent,
  };
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg[variant],
          borderRadius: radius.md,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: variant === "secondary" ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg[variant]} />
      ) : (
        <Text style={{ color: fg[variant], fontWeight: "700", fontSize: 15 }}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = "none",
  multiline,
  style,
}: {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      {label ? (
        <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: spacing.xs, fontWeight: "600" }}>
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        style={{
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md,
          color: colors.text,
          fontSize: 15,
          minHeight: multiline ? 88 : undefined,
          textAlignVertical: multiline ? "top" : "center",
        }}
      />
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  tone,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: "default" | "accent" | "success" | "danger" | "warning";
}) {
  const { colors } = useTheme();
  const toneBg =
    tone === "accent"
      ? colors.accent
      : tone === "success"
        ? colors.success
        : tone === "danger"
          ? colors.danger
          : tone === "warning"
            ? colors.warning
            : selected
              ? colors.primary
              : colors.chipBg;
  const toneFg =
    tone && tone !== "default"
      ? "#ffffff"
      : selected
        ? colors.primaryText
        : colors.chipText;
  const Inner = (
    <View
      style={{
        backgroundColor: toneBg,
        borderRadius: radius.pill,
        paddingVertical: spacing.xs + 1,
        paddingHorizontal: spacing.md,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color: toneFg, fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </View>
  );
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress}>
        {Inner}
      </Pressable>
    );
  }
  return Inner;
}

export function Row({
  children,
  style,
  gap = spacing.sm,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
}) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginVertical: spacing.md,
      }}
    />
  );
}

export function Loading() {
  const { colors } = useTheme();
  const t = useT();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.accent} />
      <Text style={{ color: colors.textMuted, marginTop: spacing.sm }}>{t("common.loading")}</Text>
    </View>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, { paddingVertical: spacing.xxl }]}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" }}>
        {title}
      </Text>
      {hint ? (
        <Text style={{ color: colors.textMuted, marginTop: spacing.sm, textAlign: "center" }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, { paddingVertical: spacing.xl }]}>
      <Text style={{ color: colors.danger, textAlign: "center", marginBottom: spacing.md }}>
        {message}
      </Text>
      {onRetry ? <Button title="↻" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
});
