// Applicants for one of the contractor's jobs. Confirm one (creates a matching)
// or reject. Sorted by trust score.
import { useMemo, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import { Button, Card, Chip, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import type { Applicant } from "@/lib/api/models";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export default function ApplicantsScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, error, loading, reload } = useAsync(() => api.applicants(id), [api, id]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const list = [...(data ?? [])];
    list.sort((a, b) => (Number(b.worker_trust_score) || 0) - (Number(a.worker_trust_score) || 0));
    return list;
  }, [data]);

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
        sorted.map((app) => (
          <Card key={app.id}>
            <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
              <Txt variant="h3">{app.worker_display_name}</Txt>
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
        ))
      )}
    </Screen>
  );
}
