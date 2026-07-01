// Applicants for one of the contractor's jobs. Confirm one (creates a matching)
// or reject. Sortable by trust score, recency, or favourited workers — mirrors
// the web my-jobs/[id] page.
import { useMemo, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { Button, Card, Chip, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { FavoriteWorkerButton, useFavoriteWorkers } from "@/components/FavoriteWorkerButton";
import { useToast } from "@/components/Toast";
import type { Applicant } from "@/lib/api/models";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

type Sort = "trust" | "recent" | "favorites";

export default function ApplicantsScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, error, loading, reload } = useAsync(() => api.applicants(id), [api, id]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("trust");
  const [favorites] = useFavoriteWorkers();

  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const sorted = useMemo(() => {
    const list = [...(data ?? [])];
    const trust = (a: Applicant) => Number(a.worker_trust_score) || 0;
    if (sort === "recent") {
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    } else if (sort === "favorites") {
      list.sort(
        (a, b) =>
          Number(favIds.has(b.worker_id)) - Number(favIds.has(a.worker_id)) ||
          trust(b) - trust(a),
      );
    } else {
      list.sort((a, b) => trust(b) - trust(a));
    }
    return list;
  }, [data, sort, favIds]);

  async function confirm(app: Applicant) {
    setBusyId(app.id);
    try {
      const m = await api.confirm(app.id);
      toast.show(t("applications.confirmed"), "success");
      router.replace(`/matchings/${m.id}`);
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(app: Applicant) {
    setBusyId(app.id);
    try {
      await api.rejectApplication(app.id);
      reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusyId(null);
    }
  }

  const sortOptions: { value: Sort; label: string }[] = [
    { value: "trust", label: t("applications.sortTrust") },
    { value: "recent", label: t("applications.sortRecent") },
    { value: "favorites", label: t("applications.sortFavorites") },
  ];

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("applications.applicantsTitle") }} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : sorted.length === 0 ? (
        <Empty title={t("applications.noApplicants")} />
      ) : (
        <>
          <Txt variant="label" style={{ marginBottom: spacing.xs }}>
            {t("applications.sortApplicants")}
          </Txt>
          <Row style={{ flexWrap: "wrap", marginBottom: spacing.md }}>
            {sortOptions.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                selected={sort === opt.value}
                onPress={() => setSort(opt.value)}
              />
            ))}
          </Row>
          {sorted.map((app) => (
            <Card key={app.id}>
              <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
                <Row gap={spacing.xs} style={{ flex: 1 }}>
                  <Txt
                    variant="h3"
                    onPress={() => router.push(`/workers/${app.worker_id}`)}
                  >
                    {app.worker_display_name}
                  </Txt>
                  <FavoriteWorkerButton
                    workerId={app.worker_id}
                    workerName={app.worker_display_name}
                  />
                </Row>
                <StatusBadge status={app.status} />
              </Row>
              <Row style={{ marginBottom: spacing.md }}>
                <Chip label={t(`onboarding.${app.worker_class === "freelance" ? "freelance" : "employee"}`)} />
                <Chip label={`${t("applications.trust")}: ${app.worker_trust_score}`} tone="accent" />
              </Row>
              {app.status === "applied" ? (
                <Row>
                  <Button
                    title={t("applications.confirm")}
                    variant="accent"
                    onPress={() => confirm(app)}
                    loading={busyId === app.id}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title={t("applications.reject")}
                    variant="secondary"
                    onPress={() => reject(app)}
                    disabled={busyId === app.id}
                    style={{ flex: 1 }}
                  />
                </Row>
              ) : null}
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
