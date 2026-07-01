// Progress meter nudging users to finish their profile. Hidden at 100%. The
// missing-field chips deep-link into the profile editor.
import { useRouter } from "expo-router";
import { View } from "react-native";

import { Card, Chip, Row, Txt } from "./ui";
import type { Completeness } from "@/lib/completeness";
import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

export function ProfileCompleteness({ data }: { data: Completeness }) {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  if (data.pct >= 100) return null;

  return (
    <Card>
      <Row style={{ justifyContent: "space-between" }}>
        <Txt variant="h3">{t("completeness.title")}</Txt>
        <Txt style={{ color: colors.accent, fontWeight: "800" }}>{data.pct}%</Txt>
      </Row>
      <View
        style={{
          marginTop: spacing.sm,
          height: 8,
          borderRadius: radius.pill,
          backgroundColor: colors.chipBg,
          overflow: "hidden",
        }}
      >
        <View
          style={{ width: `${data.pct}%`, height: "100%", backgroundColor: colors.accent }}
        />
      </View>
      <Txt variant="muted" style={{ marginTop: spacing.sm }}>
        {t("completeness.hint")}
      </Txt>
      {data.missing.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm }}>
          {data.missing.slice(0, 6).map((key) => (
            <Chip
              key={key}
              label={`+ ${t(`completeness.fields.${key}`)}`}
              onPress={() => router.push("/(tabs)/profile")}
            />
          ))}
        </View>
      ) : null}
    </Card>
  );
}
