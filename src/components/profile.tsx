// Shared bits for the public worker/contractor profile screens.
import { View } from "react-native";

import { Card, Chip, Row, Txt } from "./ui";
import type { Review } from "@/lib/api/models";
import { useT } from "@/i18n";
import { spacing, useTheme } from "@/theme";

export function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: "space-between", paddingVertical: spacing.xs }}>
      <Txt variant="muted">{label}</Txt>
      <Txt style={{ fontWeight: "600", flexShrink: 1, textAlign: "right" }}>{value}</Txt>
    </Row>
  );
}

export function ReviewList({ reviews }: { reviews: Review[] }) {
  const t = useT();
  const { colors } = useTheme();
  if (reviews.length === 0) return <Txt variant="muted">{t("reviews.empty")}</Txt>;
  return (
    <View style={{ gap: spacing.sm }}>
      {reviews.map((r) => (
        <View
          key={r.id}
          style={{
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 10,
            padding: spacing.md,
          }}
        >
          <Row style={{ flexWrap: "wrap" }}>
            <Txt style={{ color: colors.warning, fontWeight: "700" }}>
              {"★".repeat(r.rating)}
            </Txt>
            {r.tags?.map((tag) => (
              <Chip key={tag} label={tag} />
            ))}
          </Row>
          {r.comment ? <Txt style={{ marginTop: spacing.xs }}>{r.comment}</Txt> : null}
        </View>
      ))}
    </View>
  );
}

// Re-export Card for screens that compose these into a section.
export { Card };
