// Deterministic initials avatar — a visual identity without uploaded images.
// Colour is derived from the name so the same person is always the same hue.
import { View } from "react-native";

import { Txt } from "./ui";

const PALETTE = [
  { bg: "#ffe4e6", fg: "#be123c" },
  { bg: "#fef3c7", fg: "#b45309" },
  { bg: "#d1fae5", fg: "#047857" },
  { bg: "#e0f2fe", fg: "#0369a1" },
  { bg: "#ede9fe", fg: "#6d28d9" },
  { bg: "#ccfbf1", fg: "#0f766e" },
  { bg: "#fae8ff", fg: "#a21caf" },
  { bg: "#e0e7ff", fg: "#4338ca" },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function hue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h % PALETTE.length;
}

const SIZE: Record<"sm" | "md" | "lg", number> = { sm: 32, md: 40, lg: 56 };

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const label = name?.trim() || "?";
  const dim = SIZE[size];
  const color = PALETTE[hue(label)];
  return (
    <View
      style={{
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        backgroundColor: color.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Txt style={{ color: color.fg, fontWeight: "700", fontSize: dim / 2.6 }}>
        {initials(label)}
      </Txt>
    </View>
  );
}
