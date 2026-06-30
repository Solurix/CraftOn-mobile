// Work history + earnings summary (worker). Completed matchings with totals.
import { Stack, useRouter } from "expo-router";
import { View } from "react-native";

import { Card, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export default function HistoryScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.workHistory(), [api]);

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("history.title") }} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data ? (
        <Empty title={t("history.empty")} hint={t("history.emptyHint")} />
      ) : (
        <>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <View>
                <Txt variant="label">{t("history.completedJobs")}</Txt>
                <Txt variant="h2">{data.completed_count}</Txt>
              </View>
              <View>
                <Txt variant="label">{t("history.totalEarned")}</Txt>
                <Txt variant="h2">{formatYen(data.total_earned)}</Txt>
              </View>
            </Row>
          </Card>

          {data.matchings.length === 0 ? (
            <Empty title={t("history.empty")} hint={t("history.emptyHint")} />
          ) : (
            data.matchings.map((m) => (
              <Card key={m.id} onPress={() => router.push(`/matchings/${m.id}`)}>
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                    {m.contractor_company_name ?? t("matchings.title")}
                  </Txt>
                  <Txt style={{ fontWeight: "700" }}>{formatYen(m.daily_wage)}</Txt>
                </Row>
                <Txt variant="muted" style={{ marginTop: spacing.xs }}>
                  {m.work_date ? formatDate(m.work_date) : formatDate(m.created_at)}
                </Txt>
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
