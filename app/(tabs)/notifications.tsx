// Notifications list. Tapping marks read and follows the in-app link when the
// target maps to a screen we have. "Mark all read" clears the badge.
import { useRouter } from "expo-router";

import { Button, Card, Chip, Empty, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { useToast } from "@/components/Toast";
import type { Notification } from "@/lib/api/models";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate } from "@/lib/format";
import { spacing, useTheme } from "@/theme";

export default function NotificationsScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { colors } = useTheme();
  const { api } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.notifications(), [api]);

  async function onPress(n: Notification) {
    try {
      if (!n.is_read) await api.markNotificationRead(n.id);
    } catch {
      /* non-fatal */
    }
    reload();
    // The API's `link` is a web path; route the ones we have native screens for.
    const link = n.link ?? "";
    if (link.startsWith("/matchings/")) router.push(link as never);
    else if (link.startsWith("/jobs/")) router.push(link as never);
    else if (link.includes("application")) router.push("/applications");
  }

  async function markAll() {
    try {
      await api.markAllNotificationsRead();
      toast.show(t("notifications.allRead"), "success");
      reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  }

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      {data && data.length > 0 ? (
        <Button title={t("notifications.markAllRead")} variant="secondary" onPress={markAll} style={{ marginBottom: spacing.md }} />
      ) : null}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <Empty title={t("notifications.empty")} hint={t("notifications.emptyHint")} />
      ) : (
        data.map((n) => (
          <Card key={n.id} onPress={() => onPress(n)} style={!n.is_read ? { borderColor: colors.accent } : undefined}>
            <Row style={{ justifyContent: "space-between", marginBottom: spacing.xs }}>
              <Txt variant="h3" style={{ flex: 1 }} numberOfLines={1}>
                {n.title}
              </Txt>
              {!n.is_read ? <Chip label={t("notifications.unread")} tone="accent" /> : null}
            </Row>
            <Txt variant="muted">{n.body}</Txt>
            <Txt variant="muted" style={{ marginTop: spacing.xs, fontSize: 11 }}>
              {formatDate(n.created_at)}
            </Txt>
          </Card>
        ))
      )}
    </Screen>
  );
}
