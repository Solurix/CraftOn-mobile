// Compact job summary used in the jobs list, saved list, and my-jobs.
import { View } from "react-native";

import { Card, Chip, Row, Txt } from "./ui";
import { StatusBadge } from "./StatusBadge";
import type { Job } from "@/lib/api/models";
import { useT } from "@/i18n";
import { formatDate, formatTime, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export function JobCard({
  job,
  onPress,
  showStatus,
}: {
  job: Job;
  onPress?: () => void;
  showStatus?: boolean;
}) {
  const t = useT();
  return (
    <Card onPress={onPress}>
      <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
        <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap", flex: 1 }}>
          {job.trades.map((trade) => (
            <Chip key={trade} label={trade} tone="default" />
          ))}
        </View>
        {showStatus ? <StatusBadge status={job.status} /> : null}
      </Row>
      <Txt variant="h3">{formatYen(job.daily_wage)}</Txt>
      <Txt variant="muted" style={{ marginTop: spacing.xs }}>
        {formatDate(job.work_date)} · {formatTime(job.start_time)}–{formatTime(job.end_time)}
      </Txt>
      <Txt variant="muted" style={{ marginTop: spacing.xs }}>
        {job.prefecture} {job.area} · {t("jobs.headcount")} {job.headcount}
      </Txt>
      {job.contractor_company_name ? (
        <Txt variant="muted" style={{ marginTop: spacing.xs }} numberOfLines={1}>
          {job.contractor_company_name}
        </Txt>
      ) : null}
    </Card>
  );
}
