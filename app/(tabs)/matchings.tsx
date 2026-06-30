// Active jobs (confirmed matchings) for both roles. Each opens a detail screen
// with the state-machine actions and chat.
import { useRouter } from "expo-router";

import { Card, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export default function MatchingsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const isWorker = me?.user.user_type === "worker";
  const { data, error, loading, reload } = useAsync(() => api.myMatchings(), [api]);

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("matchings.empty")} hint={t("matchings.emptyHint")} />
      ) : (
        data.map((m) => (
          <Card key={m.id} onPress={() => router.push(`/matchings/${m.id}`)}>
            <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
              <Txt variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                {isWorker ? m.contractor_company_name ?? t("matchings.title") : m.worker_display_name ?? t("matchings.title")}
              </Txt>
              <StatusBadge status={m.status} />
            </Row>
            <Txt variant="muted">
              {m.work_date ? formatDate(m.work_date) : ""} · {m.prefecture ?? ""}
            </Txt>
            <Txt style={{ marginTop: spacing.xs, fontWeight: "600" }}>{formatYen(m.daily_wage)}</Txt>
          </Card>
        ))
      )}
    </Screen>
  );
}
