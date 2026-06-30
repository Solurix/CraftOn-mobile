// Profile + account settings. Shows the signed-in identity and role-specific
// summary, a password-set form (for OTP-only accounts), quick links to the
// role's screens, language/theme controls, and logout.
import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Button, Card, Chip, Divider, Field, Row, Screen, Txt } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { LanguageThemeBar } from "@/components/LanguageThemeBar";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export default function ProfileScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { me, api, logout, refresh } = useAuth();

  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (!me) {
    return (
      <Screen>
        <Txt variant="muted">…</Txt>
      </Screen>
    );
  }

  const isWorker = me.user.user_type === "worker";
  const worker = me.worker_profile;
  const contractor = me.contractor_profile;

  async function savePassword() {
    if (password.length < 8) {
      toast.show(t("profile.setPasswordHint"), "error");
      return;
    }
    setBusy(true);
    try {
      await api.setPassword(password);
      setPassword("");
      await refresh();
      toast.show(t("profile.passwordSaved"), "success");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Row style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
          <Txt variant="h2" style={{ flex: 1 }}>
            {me.user.display_name}
          </Txt>
          <StatusBadge status={me.user.status} />
        </Row>
        <Txt variant="muted">{me.user.username ? `@${me.user.username}` : me.user.phone_number}</Txt>
        <Chip label={isWorker ? t("auth.roleWorker") : t("auth.roleContractor")} />

        {worker ? (
          <>
            <Divider />
            <Txt variant="label">{t("profile.trust")}</Txt>
            <Txt variant="h3">{worker.trust_score}</Txt>
            {worker.trades?.length ? (
              <>
                <Txt variant="label" style={{ marginTop: spacing.md }}>
                  {t("profile.trades")}
                </Txt>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs }}>
                  {worker.trades.map((tr) => (
                    <Chip key={tr} label={tr} />
                  ))}
                </View>
              </>
            ) : null}
            {worker.bio ? (
              <>
                <Txt variant="label" style={{ marginTop: spacing.md }}>
                  {t("profile.about")}
                </Txt>
                <Txt style={{ marginTop: spacing.xs }}>{worker.bio}</Txt>
              </>
            ) : null}
          </>
        ) : null}

        {contractor ? (
          <>
            <Divider />
            <Txt variant="label">{t("profile.company")}</Txt>
            <Txt variant="h3">{contractor.company_name}</Txt>
            <Txt variant="muted" style={{ marginTop: spacing.xs }}>
              {contractor.prefecture} · {t("profile.trust")} {contractor.rating}
            </Txt>
          </>
        ) : null}
      </Card>

      {!me.has_password ? (
        <Card>
          <Txt variant="h3" style={{ marginBottom: spacing.xs }}>
            {t("profile.setPassword")}
          </Txt>
          <Txt variant="muted" style={{ marginBottom: spacing.md }}>
            {t("profile.setPasswordHint")}
          </Txt>
          <Field value={password} onChangeText={setPassword} secureTextEntry placeholder={t("auth.passwordLabel")} />
          <Button title={t("common.save")} onPress={savePassword} loading={busy} disabled={password.length < 8} />
        </Card>
      ) : null}

      <Card>
        {isWorker ? (
          <>
            <LinkRow label={t("applications.title")} onPress={() => router.push("/applications")} />
            <Divider />
            <LinkRow label={t("history.title")} onPress={() => router.push("/history")} />
          </>
        ) : (
          <>
            <LinkRow label={t("nav.myJobs")} onPress={() => router.push("/my-jobs")} />
            <Divider />
            <LinkRow label={t("jobs.postTitle")} onPress={() => router.push("/post-job")} />
          </>
        )}
        <Divider />
        <LinkRow label={t("devices.title")} onPress={() => router.push("/devices")} />
      </Card>

      <Card>
        <LanguageThemeBar />
      </Card>

      <Button title={t("common.logout")} variant="danger" onPress={() => { logout().then(() => router.replace("/login")); }} />
    </Screen>
  );
}

function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.sm },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Txt style={{ fontWeight: "600" }}>{label}</Txt>
      <Txt variant="muted">›</Txt>
    </Pressable>
  );
}
