// A contractor's own posted jobs. Tapping a job opens its applicants.
import { Stack, useRouter } from "expo-router";

import { Button, Empty, ErrorView, Loading, Screen } from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export default function MyJobsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.myJobs(), [api]);

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("nav.myJobs") }} />
      <Button
        title={t("jobs.postTitle")}
        variant="accent"
        onPress={() => router.push("/post-job")}
        style={{ marginBottom: spacing.lg }}
      />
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
