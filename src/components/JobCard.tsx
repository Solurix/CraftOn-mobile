// A job summary card linking to the detail screen, with an optional save star
// (when `saved` is provided). Shared by the jobs list, saved list, and my-jobs.
import { View } from "react-native";

import { Card, Chip, Row, Txt } from "./ui";
import { SaveJobButton } from "./SaveJobButton";
import { StatusBadge } from "./StatusBadge";
import type { Job } from "@/lib/api/models";
import { useT } from "@/i18n";
import { formatDate, formatTime, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export function JobCard({
  job,
  onPress,
  saved,
  onSavedChange,
  showStatus = true,
}: {
  job: Job;
  onPress?: () => void;
  saved?: boolean;
  onSavedChange?: (saved: boolean) => void;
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
        <Row gap={spacing.xs}>
          {showStatus ? <StatusBadge status={job.status} /> : null}
          {saved !== undefined ? (
            <SaveJobButton jobId={job.id} saved={saved} onChange={onSavedChange} />
          ) : null}
        </Row>
      </Row>
      <Txt variant="h3">{formatYen(job.daily_wage)}</Txt>
      <Txt variant="muted" style={{ marginTop: spacing.xs }}>
        📍 {job.prefecture} {job.area} · 🗓️ {formatDate(job.work_date)} ·{" "}
        {formatTime(job.start_time)}–{formatTime(job.end_time)}
      </Txt>
      <Txt variant="muted" style={{ marginTop: spacing.xs }}>
        {t("jobs.headcount")} {job.headcount}
      </Txt>
      {job.contractor_company_name ? (
        <Txt variant="muted" style={{ marginTop: spacing.xs }} numberOfLines={1}>
          {job.contractor_company_name}
        </Txt>
      ) : null}
    </Card>
  );
}
