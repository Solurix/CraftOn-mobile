// Worker's saved jobs. Each card keeps a save star; unsaving drops it from the
// visible list (useAsync has no setData, so we track removals locally).
import { useState } from "react";
import { Stack, useRouter } from "expo-router";

import { Empty, ErrorView, Loading, Screen } from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";

export default function SavedJobsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.savedJobs(), [api]);
  const [removed, setRemoved] = useState<Set<string>>(new Set());

  const jobs = (data ?? []).filter((job) => !removed.has(job.id));

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("jobs.savedTitle") }} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : jobs.length === 0 ? (
        <Empty title={t("jobs.savedEmpty")} hint={t("jobs.savedEmptyHint")} />
      ) : (
        jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            saved
            onPress={() => router.push(`/jobs/${job.id}`)}
            onSavedChange={(s) => {
              if (!s) {
                setRemoved((prev) => {
                  const next = new Set(prev);
                  next.add(job.id);
                  return next;
                });
              }
            }}
          />
        ))
      )}
    </Screen>
  );
}
