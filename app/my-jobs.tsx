// A contractor's own posted jobs. Tapping a job opens its applicants. A compact
// insights row (open / filled / total) summarises the postings on screen.
import { Stack, useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { jobInsights } from "@/lib/insights";
import { spacing } from "@/theme";

export default function MyJobsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.myJobs(), [api]);
  const stats = data ? jobInsights(data) : null;

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("nav.myJobs") }} />
      <Button
        title={t("jobs.postTitle")}
        variant="accent"
        onPress={() => router.push("/post-job")}
        style={{ marginBottom: spacing.lg }}
      />

      {stats && stats.total > 0 ? (
        <Row style={{ marginBottom: spacing.md }}>
          {(
            [
              ["insights.open", stats.open],
              ["insights.filled", stats.filled],
              ["insights.total", stats.total],
            ] as const
          ).map(([key, value]) => (
            <View key={key} style={{ flex: 1 }}>
              <Card style={{ alignItems: "center", marginBottom: 0 }}>
                <Txt variant="h2">{value}</Txt>
                <Txt variant="muted">{t(key)}</Txt>
              </Card>
            </View>
          ))}
        </Row>
      ) : null}

      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("jobs.myEmpty")} hint={t("jobs.myEmptyHint")} />
      ) : (
        data.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            showStatus
            onPress={() => router.push(`/jobs/${job.id}/applicants`)}
          />
        ))
      )}
    </Screen>
  );
}
