// Profile + account settings (TAB). Ports the crafton-web profile/page.tsx
// Settings: visa banner, completeness meter, identity summary, role-specific
// editor (full worker form / contractor fields), set-password (OTP-only
// accounts), quick links, remembered-account switcher, language/theme, logout.
import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { LanguageThemeBar } from "@/components/LanguageThemeBar";
import { ProfileCompleteness } from "@/components/ProfileCompleteness";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { VisaStatusBanner } from "@/components/VisaStatusBanner";
import {
  isWorkerFormValid,
  WorkerProfileFields,
  workerFormFromProfile,
  workerFormToPayload,
  type WorkerFormValue,
} from "@/components/WorkerProfileFields";
import { Button, Card, Chip, Divider, Field, Row, Screen, Txt } from "@/components/ui";
import { useT } from "@/i18n";
import type { Me } from "@/lib/api/models";
import { contractorCompleteness, workerCompleteness } from "@/lib/completeness";
import { useAuth } from "@/lib/auth/context";
import { PREFECTURES } from "@/lib/trades";
import { useErrorMessage } from "@/lib/useApiError";
import { spacing, useTheme } from "@/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const { me } = useAuth();

  if (!me) {
    return (
      <Screen>
        <Txt variant="muted">…</Txt>
      </Screen>
    );
  }

  const isWorker = me.user.user_type === "worker" && !!me.worker_profile;
  const isContractor = me.user.user_type === "contractor" && !!me.contractor_profile;

  return (
    <Screen>
      {isWorker && me.worker_profile ? <VisaStatusBanner profile={me.worker_profile} /> : null}

      {isWorker && me.worker_profile ? (
        <ProfileCompleteness data={workerCompleteness(me.worker_profile)} />
      ) : isContractor && me.contractor_profile ? (
        <ProfileCompleteness data={contractorCompleteness(me.contractor_profile)} />
      ) : null}

      <IdentitySummary me={me} />

      {isWorker && me.worker_profile ? <WorkerEditor me={me} /> : null}
      {isContractor && me.contractor_profile ? <ContractorEditor me={me} /> : null}

      {!me.has_password ? <SetPasswordCard /> : null}

      <QuickLinks
        userType={me.user.user_type}
        onApplications={() => router.push("/applications")}
        onHistory={() => router.push("/history")}
        onMyJobs={() => router.push("/my-jobs")}
        onPostJob={() => router.push("/post-job")}
        onDevices={() => router.push("/devices")}
        onAdmin={() => router.push("/admin")}
      />

      <AccountsCard />

      <Card>
        <LanguageThemeBar />
      </Card>

      <LogoutButton />
    </Screen>
  );
}

function IdentitySummary({ me }: { me: Me }) {
  const t = useT();
  const isWorker = me.user.user_type === "worker";
  return (
    <Card>
      <Row style={{ alignItems: "center" }}>
        <Avatar name={me.user.display_name} size="lg" />
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt variant="h2" style={{ flex: 1 }}>
              {me.user.display_name}
            </Txt>
            <StatusBadge status={me.user.status} />
          </Row>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {me.user.username ? `@${me.user.username}` : me.user.phone_number}
          </Txt>
        </View>
      </Row>
      <Row style={{ marginTop: spacing.sm }}>
        <Chip label={isWorker ? t("auth.roleWorker") : t("auth.roleContractor")} />
      </Row>
    </Card>
  );
}

function WorkerEditor({ me }: { me: Me }) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, refresh } = useAuth();

  const [form, setForm] = useState<WorkerFormValue>(() =>
    workerFormFromProfile(me.user.display_name, me.worker_profile!),
  );
  const [busy, setBusy] = useState(false);
  const patch = (pp: Partial<WorkerFormValue>) => setForm((f) => ({ ...f, ...pp }));

  async function save() {
    setBusy(true);
    try {
      await api.updateWorker(workerFormToPayload(form));
      await refresh();
      toast.show(t("profile.saved"), "success");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Row style={{ justifyContent: "space-between", marginBottom: spacing.md }}>
        <Txt variant="h2" style={{ flex: 1 }}>
          {t("profile.edit")}
        </Txt>
        <Txt
          style={{ fontWeight: "600" }}
          onPress={() => router.push(`/workers/${me.user.id}` as never)}
        >
          {t("profile.view")}
        </Txt>
      </Row>
      <Field
        label={t("auth.displayName")}
        value={form.display_name}
        onChangeText={(x) => patch({ display_name: x })}
        autoCapitalize="words"
      />
      <WorkerProfileFields value={form} onChange={patch} />
      <Button
        title={t("common.save")}
        onPress={save}
        loading={busy}
        disabled={!isWorkerFormValid(form)}
      />
    </Card>
  );
}

function ContractorEditor({ me }: { me: Me }) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, refresh } = useAuth();
  const cp = me.contractor_profile!;

  const [displayName, setDisplayName] = useState(me.user.display_name);
  const [companyName, setCompanyName] = useState(cp.company_name);
  const [contactPerson, setContactPerson] = useState(cp.contact_person);
  const [prefecture, setPrefecture] = useState(cp.prefecture);
  const [address, setAddress] = useState(cp.address ?? "");
  const [bio, setBio] = useState(cp.bio ?? "");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await api.updateContractor({
        display_name: displayName,
        company_name: companyName,
        contact_person: contactPerson,
        prefecture,
        address: address || null,
        bio: bio || null,
      });
      await refresh();
      toast.show(t("profile.saved"), "success");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Row style={{ justifyContent: "space-between", marginBottom: spacing.md }}>
        <Txt variant="h2" style={{ flex: 1 }}>
          {t("profile.edit")}
        </Txt>
        <Txt
          style={{ fontWeight: "600" }}
          onPress={() => router.push(`/contractors/${me.user.id}` as never)}
        >
          {t("profile.view")}
        </Txt>
      </Row>
      <Field label={t("auth.displayName")} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />
      <Field label={t("onboarding.companyName")} value={companyName} onChangeText={setCompanyName} autoCapitalize="words" />
      <Field label={t("onboarding.contactPerson")} value={contactPerson} onChangeText={setContactPerson} autoCapitalize="words" />

      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("onboarding.prefecture")}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
        {PREFECTURES.map((p) => (
          <Chip key={p} label={p} selected={prefecture === p} onPress={() => setPrefecture(p)} />
        ))}
      </View>

      <Field label={t("onboarding.address")} value={address} onChangeText={setAddress} autoCapitalize="sentences" />
      <Field label={t("onboarding.bio")} value={bio} onChangeText={setBio} multiline autoCapitalize="sentences" />

      <Button title={t("common.save")} onPress={save} loading={busy} />
    </Card>
  );
}

function SetPasswordCard() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, refresh } = useAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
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
    <Card>
      <Txt variant="h3" style={{ marginBottom: spacing.xs }}>
        {t("profile.setPassword")}
      </Txt>
      <Txt variant="muted" style={{ marginBottom: spacing.md }}>
        {t("profile.setPasswordHint")}
      </Txt>
      <Field value={password} onChangeText={setPassword} secureTextEntry placeholder={t("auth.passwordLabel")} />
      <Button title={t("common.save")} onPress={save} loading={busy} disabled={password.length < 8} />
    </Card>
  );
}

function QuickLinks({
  userType,
  onApplications,
  onHistory,
  onMyJobs,
  onPostJob,
  onDevices,
  onAdmin,
}: {
  userType: string;
  onApplications: () => void;
  onHistory: () => void;
  onMyJobs: () => void;
  onPostJob: () => void;
  onDevices: () => void;
  onAdmin: () => void;
}) {
  const t = useT();
  const isWorker = userType === "worker";
  const isAdmin = userType === "admin";
  return (
    <Card>
      {isWorker ? (
        <>
          <LinkRow label={t("applications.title")} onPress={onApplications} />
          <Divider />
          <LinkRow label={t("history.title")} onPress={onHistory} />
          <Divider />
        </>
      ) : (
        <>
          <LinkRow label={t("nav.myJobs")} onPress={onMyJobs} />
          <Divider />
          <LinkRow label={t("jobs.postTitle")} onPress={onPostJob} />
          <Divider />
        </>
      )}
      <LinkRow label={t("devices.title")} onPress={onDevices} />
      {isAdmin ? (
        <>
          <Divider />
          <LinkRow label={t("nav.vetting")} onPress={onAdmin} />
        </>
      ) : null}
    </Card>
  );
}

function AccountsCard() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { me, accounts, switchAccount, forgetAccount } = useAuth();
  const { colors } = useTheme();

  const activePhone = me?.user.phone_number;

  async function onSwitch(phone: string) {
    try {
      const { needsSignup } = await switchAccount(phone);
      router.replace(needsSignup ? "/onboarding" : "/(tabs)/jobs");
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  }

  return (
    <Card>
      <Txt variant="h3" style={{ marginBottom: spacing.md }}>
        {t("auth.recentAccounts")}
      </Txt>
      {accounts.map((acct) => {
        const active = acct.phone === activePhone;
        return (
          <Row key={acct.phone} style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              disabled={active}
              onPress={() => onSwitch(acct.phone)}
              style={({ pressed }) => [{ flex: 1 }, pressed && !active && { opacity: 0.6 }]}
            >
              <Txt style={{ fontWeight: active ? "700" : "600" }}>{acct.displayName}</Txt>
              <Txt variant="muted">{acct.phone}</Txt>
            </Pressable>
            <Txt
              style={{ color: colors.danger, fontWeight: "700", paddingHorizontal: spacing.sm }}
              onPress={() => {
                forgetAccount(acct.phone).catch((e) => toast.show(errMsg(e), "error"));
              }}
            >
              ×
            </Txt>
          </Row>
        );
      })}
      <View style={{ height: spacing.sm }} />
      <Button title={t("auth.addAccount")} variant="secondary" onPress={() => router.push("/login")} />
    </Card>
  );
}

function LogoutButton() {
  const t = useT();
  const router = useRouter();
  const { logout } = useAuth();
  return (
    <Button
      title={t("common.logout")}
      variant="danger"
      onPress={() => {
        logout().then(() => router.replace("/login"));
      }}
    />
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
