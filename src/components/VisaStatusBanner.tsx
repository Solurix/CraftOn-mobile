// Heads-up about residence-status / work-permission expiry. The hard gate is
// authoritative on the server (docs/08) — this is an early, friendly warning so
// a worker can renew before applications start getting blocked.
import { View } from "react-native";

import { Row, Txt } from "./ui";
import type { WorkerProfile } from "@/lib/api/models";
import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

const WARN_WITHIN_DAYS = 60;

function daysUntil(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const today = new Date();
  const target = new Date(`${isoDate}T00:00:00+09:00`); // Asia/Tokyo business day
  const ms = target.getTime() - today.getTime();
  return Math.ceil(ms / 86_400_000);
}

export function VisaStatusBanner({ profile }: { profile?: WorkerProfile | null }) {
  const t = useT();
  const { colors } = useTheme();
  const expiry = profile?.visa_expiry_date;
  if (!expiry) return null;
  const days = daysUntil(expiry);
  if (days === null || days > WARN_WITHIN_DAYS) return null;

  const expired = days < 0;
  const tone = expired ? colors.danger : colors.warning;

  return (
    <View
      style={{
        borderColor: tone,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
      }}
    >
      <Row style={{ alignItems: "flex-start" }}>
        <Txt>{expired ? "⛔" : "⚠️"}</Txt>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: "700", color: tone }}>
            {expired ? t("visa.expiredTitle") : t("visa.expiringTitle")}
          </Txt>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {expired
              ? t("visa.expiredBody", { date: expiry })
              : t("visa.expiringBody", { days, date: expiry })}
          </Txt>
        </View>
      </Row>
    </View>
  );
}
