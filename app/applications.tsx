// A worker's applications. Each links back to its job; pending ones can be
// withdrawn.
import { useState } from "react";
import { Stack, useRouter } from "expo-router";

import { Button, Card, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate } from "@/lib/format";
import { spacing } from "@/theme";

export default function ApplicationsScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.myApplications(), [api]);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function withdraw(applicationId: string) {
    setBusyId(applicationId);
    try {
      await api.withdraw(applicationId);
      toast.show(t("applications.withdrawn"), "success");
      reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("applications.title") }} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("applications.empty")} hint={t("applications.emptyHint")} />
      ) : (
        data.map((app) => (
          <Card key={app.id} onPress={() => router.push(`/jobs/${app.job_id}`)}>
            <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
              <Txt variant="h3">{t("jobs.detailTitle")}</Txt>
              <StatusBadge status={app.status} />
            </Row>
            <Txt variant="muted">{formatDate(app.created_at)}</Txt>
            {app.status === "applied" ? (
              <Button
                title={t("applications.withdraw")}
                variant="secondary"
                onPress={() => withdraw(app.id)}
                loading={busyId === app.id}
                style={{ marginTop: spacing.md }}
              />
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}
