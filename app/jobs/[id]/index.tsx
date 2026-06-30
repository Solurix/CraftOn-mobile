// Job detail. Workers can apply and save; contractors viewing their own job get
// a link to the applicants. Apply errors (e.g. visa gate, out-of-area) surface
// from the server as toasts.
import { useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Chip, Divider, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate, formatTime, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

export default function JobDetailScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isWorker = me?.user.user_type === "worker";

  const { data: job, error, loading, reload } = useAsync(() => api.job(id), [api, id]);
  const { data: myApps, reload: reloadApps } = useAsync(
    () => (isWorker ? api.myApplications() : Promise.resolve([])),
    [api, isWorker],
  );
  const { data: savedIds, reload: reloadSaved } = useAsync(
    () => (isWorker ? api.savedJobIds() : Promise.resolve([] as string[])),
    [api, isWorker],
  );

  const [busy, setBusy] = useState(false);
  const applied = !!myApps?.some((a) => a.job_id === id && a.status !== "withdrawn");
  const saved = !!savedIds?.includes(id);
  const isContractor = me?.user.user_type === "contractor";

  async function onApply() {
    setBusy(true);
    try {
      await api.apply(id);
      toast.show(t("jobs.applied"), "success");
      reloadApps();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  async function onToggleSave() {
    try {
      if (saved) await api.unsaveJob(id);
      else await api.saveJob(id);
      reloadSaved();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  }

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("jobs.detailTitle") }} />
      {loading && !job ? (
        <Loading />
      ) : error || !job ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : (
        <>
          <Card>
            <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap", flex: 1 }}>
                {job.trades.map((tr) => (
                  <Chip key={tr} label={tr} />
                ))}
              </View>
              <StatusBadge status={job.status} />
            </Row>
            <Txt variant="h1">{formatYen(job.daily_wage)}</Txt>
            <Txt variant="muted" style={{ marginTop: spacing.xs }}>
              {t("jobs.wage")}
            </Txt>

            <Divider />

            <DetailRow label={t("jobs.date")} value={formatDate(job.work_date)} />
            <DetailRow label={t("jobs.time")} value={`${formatTime(job.start_time)} – ${formatTime(job.end_time)}`} />
            <DetailRow label={t("onboarding.prefecture")} value={`${job.prefecture} ${job.area}`} />
            <DetailRow label={t("onboarding.address")} value={job.address ?? "—"} />
            <DetailRow label={t("jobs.headcount")} value={String(job.headcount)} />
            {job.contractor_company_name ? (
              <DetailRow label={t("profile.company")} value={job.contractor_company_name} />
            ) : null}
            {job.notes ? (
              <>
                <Divider />
                <Txt variant="label">{t("jobs.notes")}</Txt>
                <Txt style={{ marginTop: spacing.xs }}>{job.notes}</Txt>
              </>
            ) : null}
          </Card>

          {isWorker ? (
            <>
              <Button
                title={applied ? t("jobs.applied") : t("jobs.apply")}
                variant="accent"
                onPress={onApply}
                loading={busy}
                disabled={applied || job.status !== "open"}
              />
              <View style={{ height: spacing.sm }} />
              <Button
                title={saved ? t("jobs.unsave") : t("jobs.save")}
                variant="secondary"
                onPress={onToggleSave}
              />
            </>
          ) : isContractor ? (
            <Button
              title={t("applications.applicantsTitle")}
              variant="accent"
              onPress={() => router.push(`/jobs/${id}/applicants`)}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: "space-between", paddingVertical: spacing.xs }}>
      <Txt variant="muted">{label}</Txt>
      <Txt style={{ fontWeight: "600", flexShrink: 1, textAlign: "right" }}>{value}</Txt>
    </Row>
  );
}
