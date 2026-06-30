// Masked chat for a matching. The masking notice is informational only —
// contact-info masking is authoritative on the server (docs/08); never rely on
// the client for it.
import { useState } from "react";
import { View } from "react-native";

import { Button, Card, Field, Loading, Row, Txt } from "./ui";
import { useToast } from "./Toast";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

export function Chat({ matchingId }: { matchingId: string }) {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { colors } = useTheme();
  const { api, me } = useAuth();
  const { data, loading, reload } = useAsync(() => api.messages(matchingId), [api, matchingId]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const quickReplies = [t("chat.quickOnMyWay"), t("chat.quickRunningLate"), t("chat.quickArrived")];

  async function send(body: string) {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await api.sendMessage(matchingId, body);
      setText("");
      reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Txt variant="h3" style={{ marginBottom: spacing.sm }}>
        {t("chat.title")}
      </Txt>
      <Txt
        variant="muted"
        style={{
          backgroundColor: colors.cardAlt,
          padding: spacing.md,
          borderRadius: radius.md,
          marginBottom: spacing.md,
        }}
      >
        🔒 {t("chat.maskingInfo")}
      </Txt>

      {loading && !data ? (
        <Loading />
      ) : !data || data.length === 0 ? (
        <Txt variant="muted" style={{ marginBottom: spacing.md }}>
          {t("chat.empty")}
        </Txt>
      ) : (
        <View style={{ gap: spacing.sm, marginBottom: spacing.md }}>
          {data.map((msg) => {
            const mine = msg.sender_id === me?.user.id;
            return (
              <View key={msg.id} style={{ alignItems: mine ? "flex-end" : "flex-start" }}>
                <View
                  style={{
                    backgroundColor: mine ? colors.primary : colors.cardAlt,
                    paddingVertical: spacing.sm,
                    paddingHorizontal: spacing.md,
                    borderRadius: radius.lg,
                    maxWidth: "85%",
                  }}
                >
                  <Txt style={{ color: mine ? colors.primaryText : colors.text }}>{msg.body}</Txt>
                </View>
                {msg.was_filtered ? (
                  <Txt variant="muted" style={{ fontSize: 10, color: colors.warning }}>
                    {t("chat.filteredNotice")}
                  </Txt>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <Row style={{ flexWrap: "wrap", marginBottom: spacing.sm }}>
        {quickReplies.map((q) => (
          <Button key={q} title={q} variant="secondary" onPress={() => setText(q)} />
        ))}
      </Row>

      <Row>
        <View style={{ flex: 1 }}>
          <Field value={text} onChangeText={setText} placeholder={t("chat.placeholder")} style={{ marginBottom: 0 }} />
        </View>
        <Button title={t("chat.send")} variant="accent" onPress={() => send(text)} loading={busy} disabled={!text.trim()} />
      </Row>
    </Card>
  );
}
