// Signed-in devices for the account. Revoke any device to sign it out; the
// current device is marked.
import { useState } from "react";
import { Stack } from "expo-router";

import { Button, Card, Chip, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { getDeviceId } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { spacing } from "@/theme";

export default function DevicesScreen() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.myDevices(), [api]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const current = getDeviceId();

  async function revoke(id: string) {
    setBusyId(id);
    try {
      await api.revokeDevice(id);
      toast.show(t("devices.ended"), "success");
      reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("devices.title") }} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("devices.empty")} />
      ) : (
        data.map((d) => {
          const isCurrent = d.device_id === current;
          return (
            <Card key={d.id}>
              <Row style={{ justifyContent: "space-between", marginBottom: spacing.xs }}>
                <Txt variant="h3" style={{ flex: 1 }} numberOfLines={1}>
                  {d.label || t("devices.unknownDevice")}
                </Txt>
                {isCurrent ? <Chip label={t("devices.thisDevice")} tone="accent" /> : null}
                {d.revoked ? <Chip label={t("devices.revoked")} tone="danger" /> : null}
              </Row>
              <Txt variant="muted">{formatDate(d.last_seen_at)}</Txt>
              {!d.revoked && !isCurrent ? (
                <Button
                  title={t("devices.revoke")}
                  variant="secondary"
                  onPress={() => revoke(d.id)}
                  loading={busyId === d.id}
                  style={{ marginTop: spacing.md }}
                />
              ) : null}
            </Card>
          );
        })
      )}
    </Screen>
  );
}
