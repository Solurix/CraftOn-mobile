// Work history + earnings summary (worker). Completed matchings with totals,
// monthly earnings breakdown, and a "work again" shortcut to similar open jobs.
import { Stack, useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Divider, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { monthlyEarnings } from "@/lib/earnings";
import { formatDate, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export default function HistoryScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.workHistory(), [api]);

  const months = data ? monthlyEarnings(data.matchings) : [];
  const primaryTrade = me?.worker_profile?.trades?.[0];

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

          {months.length > 0 ? (
            <Card>
              <Txt variant="h3" style={{ marginBottom: spacing.sm }}>
                {t("history.byMonth")}
              </Txt>
              {months.map((row, i) => (
                <View key={row.month}>
                  {i > 0 ? <Divider /> : null}
                  <Row style={{ justifyContent: "space-between" }}>
                    <Txt>{row.month}</Txt>
                    <Row gap={spacing.md}>
                      <Txt variant="muted">{t("history.jobsCount", { count: row.count })}</Txt>
                      <Txt style={{ fontWeight: "700" }}>{formatYen(row.total)}</Txt>
                    </Row>
                  </Row>
                </View>
              ))}
            </Card>
          ) : null}

          {data.matchings.length === 0 ? (
            <Empty title={t("history.empty")} hint={t("history.emptyHint")} />
          ) : (
            data.matchings.map((m) => (
              <Card key={m.id}>
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt
                    variant="h3"
                    numberOfLines={1}
                    style={{ flex: 1 }}
                    onPress={() => router.push(`/matchings/${m.id}`)}
                  >
                    {m.work_date ?? formatDate(m.created_at)}
                    {m.prefecture ? ` · ${m.prefecture}` : ""}
                  </Txt>
                  <Txt style={{ fontWeight: "700" }}>{formatYen(m.daily_wage)}</Txt>
                </Row>
                {m.contractor_company_name ? (
                  <Txt
                    variant="muted"
                    style={{ marginTop: spacing.xs }}
                    onPress={() => router.push(`/matchings/${m.id}`)}
                  >
                    {m.contractor_company_name}
                  </Txt>
                ) : null}
                <Button
                  title={t("history.workAgain")}
                  variant="secondary"
                  style={{ marginTop: spacing.md }}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/jobs",
                      params: {
                        ...(primaryTrade ? { trade: primaryTrade } : {}),
                        ...(m.prefecture ? { prefecture: m.prefecture } : {}),
                      },
                    })
                  }
                />
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
