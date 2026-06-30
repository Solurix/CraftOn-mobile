// Browse open jobs. Workers apply from the detail screen; contractors get
// shortcuts to post a job and manage their own jobs/applicants. Filters by
// trade, prefecture, and sort order are applied server-side.
import { useState } from "react";
import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";

import { Button, Chip, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { COMMON_TRADES, PREFECTURES } from "@/lib/trades";
import { spacing } from "@/theme";

type Sort = "date" | "wage_high" | "wage_low" | "new";

export default function JobsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const isContractor = me?.user.user_type === "contractor";

  const [trade, setTrade] = useState<string | undefined>();
  const [prefecture, setPrefecture] = useState<string | undefined>();
  const [sort, setSort] = useState<Sort>("date");

  const { data, error, loading, reload } = useAsync(
    () => api.jobs({ trade, prefecture, sort }),
    [api, trade, prefecture, sort],
  );

  const sorts: { key: Sort; label: string }[] = [
    { key: "date", label: t("jobs.sortDate") },
    { key: "wage_high", label: t("jobs.sortWageHigh") },
    { key: "new", label: t("jobs.sortNew") },
  ];

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      {isContractor ? (
        <Row style={{ marginBottom: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button title={t("jobs.postTitle")} variant="accent" onPress={() => router.push("/post-job")} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={t("nav.myJobs")} variant="secondary" onPress={() => router.push("/my-jobs")} />
          </View>
        </Row>
      ) : null}

      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("jobs.filterTrade")}
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        <Row>
          <Chip label={t("savedSearch.all")} selected={!trade} onPress={() => setTrade(undefined)} />
          {COMMON_TRADES.map((tr) => (
            <Chip key={tr} label={tr} selected={trade === tr} onPress={() => setTrade(trade === tr ? undefined : tr)} />
          ))}
        </Row>
      </ScrollView>

      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("jobs.filterPrefecture")}
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        <Row>
          <Chip label={t("savedSearch.all")} selected={!prefecture} onPress={() => setPrefecture(undefined)} />
          {PREFECTURES.map((p) => (
            <Chip
              key={p}
              label={p}
              selected={prefecture === p}
              onPress={() => setPrefecture(prefecture === p ? undefined : p)}
            />
          ))}
        </Row>
      </ScrollView>

      <Row style={{ marginBottom: spacing.lg, flexWrap: "wrap" }}>
        {sorts.map((s) => (
          <Chip key={s.key} label={s.label} selected={sort === s.key} onPress={() => setSort(s.key)} />
        ))}
      </Row>

      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("jobs.empty")} hint={t("jobs.emptyHint")} />
      ) : (
        data.map((job) => (
          <JobCard key={job.id} job={job} onPress={() => router.push(`/jobs/${job.id}`)} />
        ))
      )}
    </Screen>
  );
}
