// Matching detail: the confirmed-job hub. Shows terms, the role-aware
// state-machine actions (check-in → report completion → approve), masked chat,
// and a review form once completed. Action gating mirrors the web app.
import { useState } from "react";
import { Alert, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";

import {
  Button,
  Card,
  Divider,
  ErrorView,
  Field,
  Loading,
  Row,
  Screen,
  Txt,
} from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { Chat } from "@/components/Chat";
import { useToast } from "@/components/Toast";
import type { Matching } from "@/lib/api/models";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatYen } from "@/lib/format";
import { spacing, useTheme } from "@/theme";

export default function MatchingDetailScreen() {
  const t = useT();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: m, error, loading, reload } = useAsync(() => api.matching(id), [api, id]);

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Stack.Screen options={{ title: t("matchings.detailTitle") }} />
      {loading && !m ? (
        <Loading />
      ) : error || !m ? (
        <ErrorView message={errMsg(error)} onRetry={reload} />
      ) : (
        <>
          <Summary matching={m} role={me?.user.user_type ?? ""} />
          <Lifecycle matching={m} role={me?.user.user_type ?? ""} onChanged={reload} />
          <Chat matchingId={id} />
          {m.status === "completed" ? <ReviewPanel matchingId={id} onDone={reload} /> : null}
        </>
      )}
    </Screen>
  );
}

function Summary({ matching: m, role }: { matching: Matching; role: string }) {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const [showTerms, setShowTerms] = useState(false);
  const counterparty =
    role === "contractor" ? m.worker_display_name : m.contractor_company_name;
  const counterpartyHref =
    role === "contractor" && m.worker_id
      ? `/workers/${m.worker_id}`
      : role === "worker" && m.contractor_id
        ? `/contractors/${m.contractor_id}`
        : null;
  return (
    <Card>
      <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
        <Txt variant="h2">{t("matchings.detailTitle")}</Txt>
        <StatusBadge status={m.status} />
      </Row>
      {counterparty ? (
        <Txt
          variant="muted"
          style={{ marginBottom: spacing.sm, color: counterpartyHref ? colors.accent : undefined }}
          onPress={counterpartyHref ? () => router.push(counterpartyHref) : undefined}
        >
          {counterparty}
        </Txt>
      ) : null}
      <Divider />
      <SummaryRow label={t("matchings.contractType")} value={m.contract_type} />
      <SummaryRow label={t("matchings.wage")} value={formatYen(m.daily_wage)} />
      <SummaryRow
        label={t("matchings.fee")}
        value={`${formatYen(m.platform_fee)} (${m.fee_status === "paid" ? t("matchings.feePaid") : t("matchings.feeUnpaid")})`}
      />
      {m.terms ? (
        <>
          <Button
            title={t("matchings.viewTerms")}
            variant="ghost"
            onPress={() => setShowTerms((v) => !v)}
          />
          {showTerms ? (
            <Txt
              variant="muted"
              style={{
                marginTop: spacing.sm,
                backgroundColor: colors.cardAlt,
                padding: spacing.md,
                borderRadius: 8,
              }}
            >
              {m.terms}
            </Txt>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: "space-between", paddingVertical: spacing.xs }}>
      <Txt variant="muted">{label}</Txt>
      <Txt style={{ fontWeight: "600" }}>{value}</Txt>
    </Row>
  );
}

function Lifecycle({
  matching: m,
  role,
  onChanged,
}: {
  matching: Matching;
  role: string;
  onChanged: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const { colors } = useTheme();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const [busy, setBusy] = useState(false);

  const isWorker = role === "worker";
  const isContractor = role === "contractor";
  const active = m.status === "confirmed" || m.status === "checked_in";

  async function act(fn: () => Promise<unknown>, successMsg?: string) {
    setBusy(true);
    try {
      await fn();
      if (successMsg) toast.show(successMsg, "success");
      onChanged();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    Alert.alert(t("matchings.cancel"), t("matchings.cancelConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("matchings.cancel"),
        style: "destructive",
        onPress: () => act(() => api.cancelMatching(m.id), t("matchings.canceled")),
      },
    ]);
  }

  const buttons: React.ReactNode[] = [];
  if (isWorker && m.status === "confirmed") {
    buttons.push(
      <Button key="checkin" title={t("matchings.checkIn")} variant="accent" loading={busy} onPress={() => act(() => api.checkIn(m.id), t("matchings.checkedIn"))} />,
    );
  }
  if (isWorker && m.status === "checked_in" && !m.completion_requested_at) {
    buttons.push(
      <Button key="complete" title={t("matchings.completeRequest")} variant="accent" loading={busy} onPress={() => act(() => api.completeRequest(m.id), t("matchings.completionRequested"))} />,
    );
  }
  if (isContractor && m.status === "checked_in" && m.completion_requested_at) {
    buttons.push(
      <Button key="approve" title={t("matchings.approveCompletion")} variant="accent" loading={busy} onPress={() => act(() => api.approveCompletion(m.id), t("matchings.completionApproved"))} />,
    );
  }
  if (active) {
    buttons.push(<Button key="cancel" title={t("matchings.cancel")} variant="danger" disabled={busy} onPress={cancel} />);
  }

  if (buttons.length === 0) return null;

  return (
    <View style={{ marginBottom: spacing.md, gap: spacing.sm }}>
      {buttons}
      {active ? (
        <Txt variant="muted" style={{ color: colors.warning, marginTop: spacing.xs }}>
          ⏰ {t("matchings.cancelPolicy")}
        </Txt>
      ) : null}
    </View>
  );
}

function ReviewPanel({ matchingId, onDone }: { matchingId: string; onDone: () => void }) {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const { colors } = useTheme();

  async function submit() {
    setBusy(true);
    try {
      await api.leaveReview(matchingId, { rating, comment: comment.trim() || null, tags: [] });
      setDone(true);
      toast.show(t("reviews.submitted"), "success");
      onDone();
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Card>
        <Txt style={{ color: colors.success }}>{t("reviews.submitted")}</Txt>
      </Card>
    );
  }

  return (
    <Card>
      <Txt variant="h3" style={{ marginBottom: spacing.md }}>
        {t("reviews.leave")}
      </Txt>
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("reviews.rating")}
      </Txt>
      <Row style={{ marginBottom: spacing.md }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Button
            key={n}
            title={n <= rating ? "★" : "☆"}
            variant="ghost"
            onPress={() => setRating(n)}
            style={{ paddingHorizontal: spacing.xs }}
          />
        ))}
      </Row>
      <Field label={t("reviews.comment")} value={comment} onChangeText={setComment} multiline autoCapitalize="sentences" />
      <Button title={t("reviews.leave")} variant="accent" onPress={submit} loading={busy} />
    </Card>
  );
}
