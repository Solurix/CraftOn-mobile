// Auth entry. Two top-level modes:
//  - login: identifier (username/email/phone) + password → session token, OR
//    phone + SMS code (fake verifier in dev) for a number that already exists.
//  - signup: choose role → account details → phone + code → register credentials,
//    then continue to /onboarding to complete the profile.
// Recent accounts give one-tap re-login in fake mode.
import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Button, Card, Field, Row, Screen, Txt } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { LanguageThemeBar } from "@/components/LanguageThemeBar";
import { useAuth } from "@/lib/auth/context";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing, useTheme } from "@/theme";

type Mode = "login" | "signup";
type Role = "worker" | "contractor";

export default function LoginScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const errMsg = useErrorMessage();
  const {
    loginWithIdentifier,
    loginWithPhone,
    completeSignup,
    switchAccount,
    accounts,
    authMode,
  } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [loginKind, setLoginKind] = useState<"password" | "sms">("password");
  const [role, setRole] = useState<Role | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  function fail(e: unknown) {
    toast.show(errMsg(e), "error");
  }

  async function onPasswordLogin() {
    setBusy(true);
    try {
      await loginWithIdentifier(identifier.trim(), password);
      router.replace("/(tabs)/jobs");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function onSmsLogin() {
    setBusy(true);
    try {
      const { needsSignup } = await loginWithPhone(phone.trim(), code.trim());
      router.replace(needsSignup ? "/onboarding" : "/(tabs)/jobs");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function onSignup() {
    if (!role) return;
    setBusy(true);
    try {
      const { needsSignup } = await loginWithPhone(phone.trim(), code.trim());
      if (needsSignup) {
        await completeSignup({
          user_type: role,
          display_name: name.trim(),
          username: username.trim() || undefined,
          email: email.trim() || undefined,
          password: password || undefined,
        });
        router.replace("/onboarding");
      } else {
        // Phone already registered → just sign in.
        router.replace("/(tabs)/jobs");
      }
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function onSwitch(p: string) {
    setBusy(true);
    try {
      const { needsSignup } = await switchAccount(p);
      router.replace(needsSignup ? "/onboarding" : "/(tabs)/jobs");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={{ marginTop: spacing.xl, marginBottom: spacing.lg }}>
        <Txt variant="h1">{t("app.name")}</Txt>
        <Txt variant="muted" style={{ marginTop: spacing.xs }}>
          {t("app.tagline")}
        </Txt>
      </View>

      <Row style={{ marginBottom: spacing.lg }}>
        <ModeTab label={t("auth.loginTitle")} active={mode === "login"} onPress={() => setMode("login")} />
        <ModeTab label={t("auth.signupTab")} active={mode === "signup"} onPress={() => setMode("signup")} />
      </Row>

      {mode === "login" ? (
        <>
          {accounts.length > 0 ? (
            <Card>
              <Txt variant="label" style={{ marginBottom: spacing.sm }}>
                {t("auth.recentAccounts")}
              </Txt>
              {accounts.map((a) => (
                <Pressable
                  key={a.phone}
                  accessibilityRole="button"
                  onPress={() => onSwitch(a.phone)}
                  style={{ paddingVertical: spacing.sm }}
                >
                  <Txt variant="h3">{a.displayName || a.phone}</Txt>
                  <Txt variant="muted">{a.phone}</Txt>
                </Pressable>
              ))}
            </Card>
          ) : null}

          <Card>
            <Row style={{ marginBottom: spacing.md }}>
              <ModeTab
                label={t("auth.usePassword")}
                active={loginKind === "password"}
                onPress={() => setLoginKind("password")}
              />
              <ModeTab
                label={t("auth.useSmsCode")}
                active={loginKind === "sms"}
                onPress={() => setLoginKind("sms")}
              />
            </Row>

            {loginKind === "password" ? (
              <>
                <Field
                  label={t("auth.identifierLabel")}
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder={t("auth.identifierPlaceholder")}
                />
                <Field
                  label={t("auth.passwordLabel")}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                <Button
                  title={t("auth.loginTitle")}
                  onPress={onPasswordLogin}
                  loading={busy}
                  disabled={!identifier.trim() || !password}
                />
              </>
            ) : (
              <>
                <Field
                  label={t("auth.phoneLabel")}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder={t("auth.phonePlaceholder")}
                  keyboardType="phone-pad"
                />
                <Field
                  label={t("auth.codeLabel")}
                  value={code}
                  onChangeText={setCode}
                  placeholder={t("auth.codePlaceholder")}
                  keyboardType="numeric"
                />
                <Button title={t("auth.verify")} onPress={onSmsLogin} loading={busy} disabled={!phone.trim()} />
                {authMode === "fake" ? (
                  <Txt variant="muted" style={{ marginTop: spacing.sm, color: colors.warning }}>
                    {t("auth.devHint")}
                  </Txt>
                ) : null}
              </>
            )}
          </Card>
        </>
      ) : (
        <Card>
          <Txt variant="h3" style={{ marginBottom: spacing.md }}>
            {t("auth.chooseRole")}
          </Txt>
          <Row style={{ marginBottom: spacing.lg }}>
            <RolePick label={t("auth.roleWorker")} active={role === "worker"} onPress={() => setRole("worker")} />
            <RolePick label={t("auth.roleContractor")} active={role === "contractor"} onPress={() => setRole("contractor")} />
          </Row>

          <Field label={t("auth.displayName")} value={name} onChangeText={setName} autoCapitalize="words" />
          <Field
            label={t("auth.usernameLabel")}
            value={username}
            onChangeText={setUsername}
            placeholder={t("auth.usernamePlaceholder")}
          />
          <Field
            label={t("auth.emailLabel")}
            value={email}
            onChangeText={setEmail}
            placeholder={t("auth.emailPlaceholder")}
            keyboardType="email-address"
          />
          <Field
            label={t("auth.phoneLabel")}
            value={phone}
            onChangeText={setPhone}
            placeholder={t("auth.phonePlaceholder")}
            keyboardType="phone-pad"
          />
          <Field label={t("auth.passwordLabel")} value={password} onChangeText={setPassword} secureTextEntry />
          <Field
            label={t("auth.codeLabel")}
            value={code}
            onChangeText={setCode}
            placeholder={t("auth.codePlaceholder")}
            keyboardType="numeric"
          />
          <Button
            title={t("auth.createAccount")}
            variant="accent"
            onPress={onSignup}
            loading={busy}
            disabled={!role || !name.trim() || !phone.trim()}
          />
          {authMode === "fake" ? (
            <Txt variant="muted" style={{ marginTop: spacing.sm, color: colors.warning }}>
              {t("auth.devHint")}
            </Txt>
          ) : null}
        </Card>
      )}

      <LanguageThemeBar />
    </Screen>
  );
}

function ModeTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flex: 1,
        paddingVertical: spacing.sm,
        borderBottomWidth: 2,
        borderBottomColor: active ? colors.accent : "transparent",
        alignItems: "center",
      }}
    >
      <Txt style={{ color: active ? colors.text : colors.textMuted, fontWeight: "600" }}>{label}</Txt>
    </Pressable>
  );
}

function RolePick({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flex: 1,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.sm,
        borderRadius: spacing.md,
        borderWidth: 1.5,
        borderColor: active ? colors.accent : colors.border,
        backgroundColor: active ? colors.cardAlt : "transparent",
        alignItems: "center",
      }}
    >
      <Txt style={{ color: active ? colors.text : colors.textMuted, fontWeight: "600", textAlign: "center" }}>
        {label}
      </Txt>
    </Pressable>
  );
}
