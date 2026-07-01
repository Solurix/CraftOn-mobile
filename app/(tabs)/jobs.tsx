// Browse open jobs. Both roles browse here: workers get recommendations,
// saved-search shortcuts, profile/visa nudges and a full filter set; contractors
// get shortcuts to post a job and manage their own jobs/applicants. Filters by
// trade, prefecture, wage range, work-date range and sort order are applied
// server-side. Mirrors crafton-web's src/app/jobs/page.tsx.
import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, View } from "react-native";

import {
  Button,
  Card,
  Chip,
  Empty,
  ErrorView,
  Field,
  Loading,
  Row,
  Screen,
  Txt,
} from "@/components/ui";
import { JobCard } from "@/components/JobCard";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ProfileCompleteness } from "@/components/ProfileCompleteness";
import { SavedSearches, type SavedSearch } from "@/components/SavedSearches";
import { VisaStatusBanner } from "@/components/VisaStatusBanner";
import { useAuth } from "@/lib/auth/context";
import { workerCompleteness } from "@/lib/completeness";
import { recommendJobs } from "@/lib/recommend";
import { useAsync } from "@/lib/useAsync";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

type Sort = "date" | "wage_high" | "wage_low" | "new";

const PAGE_SIZE = 10;

// Only send a wage filter when it's a valid non-negative integer; otherwise omit
// it so a stray "-" or partial entry never 422s and blanks the whole list.
function wageParam(v: string): string | undefined {
  const n = Number(v);
  return v !== "" && Number.isInteger(n) && n >= 0 ? String(n) : undefined;
}

export default function JobsScreen() {
  const t = useT();
  const router = useRouter();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const isContractor = me?.user.user_type === "contractor";

  // Deep-linkable facets ("work again" from history, saved searches) seed the
  // initial trade/prefecture filters.
  const params = useLocalSearchParams<{ trade?: string; prefecture?: string }>();
  const [trade, setTrade] = useState(params.trade ?? "");
  const [prefecture, setPrefecture] = useState(params.prefecture ?? "");
  const [wageMin, setWageMin] = useState("");
  const [wageMax, setWageMax] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<Sort>("date");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const hasFilters =
    !!(trade || prefecture || wageMin || wageMax || dateFrom || dateTo) ||
    sort !== "date";

  const clearFilters = () => {
    setTrade("");
    setPrefecture("");
    setWageMin("");
    setWageMax("");
    setDateFrom("");
    setDateTo("");
    setSort("date");
  };

  const applySaved = (s: SavedSearch) => {
    setTrade(s.trade ?? "");
    setPrefecture(s.prefecture ?? "");
    setWageMin(s.wageMin ?? "");
    setWageMax(s.wageMax ?? "");
  };

  // Debounce free-text/number filters so each keystroke doesn't fire a request;
  // the date fields and sort chips commit discretely and stay immediate.
  const qTrade = useDebouncedValue(trade);
  const qPrefecture = useDebouncedValue(prefecture);
  const qWageMin = useDebouncedValue(wageMin);
  const qWageMax = useDebouncedValue(wageMax);

  // Load jobs, then the worker's saved-job ids. Saved state is non-essential
  // decoration, so a failure there (e.g. a contractor 403) must not block
  // browsing — fall back to empty stars rather than failing the whole list.
  const { data, error, loading, reload } = useAsync(async () => {
    const jobs = await api.jobs({
      trade: qTrade || undefined,
      prefecture: qPrefecture || undefined,
      wage_min: wageParam(qWageMin),
      wage_max: wageParam(qWageMax),
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      sort,
    });
    let saved = new Set<string>();
    try {
      saved = new Set(await api.savedJobIds());
    } catch {
      /* leave stars unfilled */
    }
    return { jobs, saved };
  }, [api, qTrade, qPrefecture, qWageMin, qWageMax, dateFrom, dateTo, sort]);

  // Reset the visible window whenever the result set changes.
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [qTrade, qPrefecture, qWageMin, qWageMax, dateFrom, dateTo, sort]);

  const worker = me?.worker_profile ?? null;
  // Only suggest when the worker isn't actively filtering (the strip would be
  // redundant with an explicit search).
  const recommended = useMemo(
    () => (data && !hasFilters ? recommendJobs(data.jobs, worker, 3) : []),
    [data, hasFilters, worker],
  );

  const sorts: { key: Sort; label: string }[] = [
    { key: "date", label: t("jobs.sortDate") },
    { key: "wage_high", label: t("jobs.sortWageHigh") },
    { key: "wage_low", label: t("jobs.sortWageLow") },
    { key: "new", label: t("jobs.sortNew") },
  ];

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <OfflineBanner />

      {isContractor ? (
        <Row style={{ marginBottom: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              title={t("jobs.postTitle")}
              variant="accent"
              onPress={() => router.push("/post-job")}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={t("nav.myJobs")}
              variant="secondary"
              onPress={() => router.push("/my-jobs")}
            />
          </View>
        </Row>
      ) : null}

      {!isContractor ? (
        <>
          <VisaStatusBanner profile={me?.worker_profile} />
          {me?.worker_profile ? (
            <ProfileCompleteness data={workerCompleteness(me.worker_profile)} />
          ) : null}
        </>
      ) : null}

      <Card>
        {!isContractor ? (
          <SavedSearches
            current={{ trade, prefecture, wageMin, wageMax }}
            onApply={applySaved}
          />
        ) : null}

        <Field label={t("jobs.filterTrade")} value={trade} onChangeText={setTrade} />
        <Field
          label={t("jobs.filterPrefecture")}
          value={prefecture}
          onChangeText={setPrefecture}
        />
        <Row>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.filterWageMin")}
              value={wageMin}
              onChangeText={setWageMin}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.filterWageMax")}
              value={wageMax}
              onChangeText={setWageMax}
              keyboardType="numeric"
            />
          </View>
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.filterDateFrom")}
              value={dateFrom}
              onChangeText={setDateFrom}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.filterDateTo")}
              value={dateTo}
              onChangeText={setDateTo}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </Row>

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("jobs.sortLabel")}
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Row>
            {sorts.map((s) => (
              <Chip
                key={s.key}
                label={s.label}
                selected={sort === s.key}
                onPress={() => setSort(s.key)}
              />
            ))}
          </Row>
        </ScrollView>

        {hasFilters ? (
          <View style={{ marginTop: spacing.md }}>
            <Button
              title={t("jobs.clearFilters")}
              variant="ghost"
              onPress={clearFilters}
            />
          </View>
        ) : null}
      </Card>

      {recommended.length > 0 && data ? (
        <View style={{ marginBottom: spacing.md }}>
          <Txt variant="h3" style={{ marginBottom: spacing.sm }}>
            {`✨ ${t("jobs.recommendedTitle")}`}
          </Txt>
          {recommended.map((job) => (
            <JobCard
              key={`rec-${job.id}`}
              job={job}
              saved={isContractor ? undefined : data.saved.has(job.id)}
              onPress={() => router.push(`/jobs/${job.id}`)}
            />
          ))}
          <Txt variant="h3" style={{ marginTop: spacing.sm }}>
            {t("jobs.allJobsTitle")}
          </Txt>
        </View>
      ) : null}

      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.jobs.length === 0 ? (
        <Empty title={t("jobs.empty")} hint={t("jobs.emptyHint")} />
      ) : (
        <>
          {data.jobs.slice(0, visible).map((job) => (
            <JobCard
              key={job.id}
              job={job}
              saved={isContractor ? undefined : data.saved.has(job.id)}
              onPress={() => router.push(`/jobs/${job.id}`)}
            />
          ))}
          {data.jobs.length > visible ? (
            <Button
              title={t("jobs.loadMore", { count: data.jobs.length - visible })}
              variant="secondary"
              onPress={() => setVisible((v) => v + PAGE_SIZE)}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}
