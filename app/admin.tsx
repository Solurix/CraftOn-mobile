// Admin dashboard. Ports crafton-web/src/app/admin/page.tsx to React Native.
// One screen with a Chip tab switcher; each tab mirrors the web sub-component.
import { useState } from "react";
import { View } from "react-native";
import { Stack, useRouter } from "expo-router";

import {
  Button,
  Card,
  Chip,
  Divider,
  Empty,
  ErrorView,
  Field,
  Loading,
  Row,
  Screen,
  Txt,
} from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import type { VettingItem } from "@/lib/api/models";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { formatDate, formatTime, formatYen } from "@/lib/format";
import { spacing } from "@/theme";

type Tab = "users" | "jobs" | "matchings" | "devices" | "admins" | "debug" | "config";

function UsersTab() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const router = useRouter();
  const { api } = useAuth();
  const [userType, setUserType] = useState("");
  const [status, setStatus] = useState("");
  const users = useAsync(
    () => api.adminUsers({ user_type: userType || undefined, status: status || undefined }),
    [api, userType, status],
  );

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      users.reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  };

  const typeFilters: { value: string; label: string }[] = [
    { value: "", label: t("admin.filterAll") },
    { value: "worker", label: "worker" },
    { value: "contractor", label: "contractor" },
    { value: "admin", label: "admin" },
  ];
  const statusFilters: { value: string; label: string }[] = [
    { value: "", label: t("admin.filterAll") },
    { value: "pending", label: "pending" },
    { value: "approved", label: "approved" },
    { value: "suspended", label: "suspended" },
  ];

  // Only link to a profile page that actually exists. A user who never completed
  // onboarding has no worker/contractor profile, so render plain text instead.
  const profilePress = (item: VettingItem): (() => void) | undefined => {
    if (item.user.user_type === "worker" && item.worker_profile)
      return () => router.push(`/workers/${item.user.id}` as never);
    if (item.user.user_type === "contractor" && item.contractor_profile)
      return () => router.push(`/contractors/${item.user.id}` as never);
    return undefined;
  };

  return (
    <>
      <Row style={{ flexWrap: "wrap", marginBottom: spacing.sm }}>
        {typeFilters.map((f) => (
          <Chip
            key={`type-${f.value}`}
            label={f.label}
            selected={userType === f.value}
            onPress={() => setUserType(f.value)}
          />
        ))}
      </Row>
      <Row style={{ flexWrap: "wrap", marginBottom: spacing.md }}>
        {statusFilters.map((f) => (
          <Chip
            key={`status-${f.value}`}
            label={f.label}
            selected={status === f.value}
            onPress={() => setStatus(f.value)}
          />
        ))}
      </Row>
      {users.loading && !users.data ? (
        <Loading />
      ) : users.error ? (
        <ErrorView message={errMsg(users.error)} onRetry={users.reload} />
      ) : !users.data || users.data.items.length === 0 ? (
        <Empty title={t("admin.noUsers")} />
      ) : (
        users.data.items.map((item) => {
          const onName = profilePress(item);
          // A non-admin with neither profile signed up but never finished onboarding —
          // the backend approve gate would reject, so surface it here.
          const awaitingOnboarding =
            item.user.user_type !== "admin" &&
            !item.worker_profile &&
            !item.contractor_profile;
          return (
            <Card key={item.user.id}>
              <Row style={{ justifyContent: "space-between" }}>
                <View style={{ flex: 1, marginRight: spacing.sm }}>
                  {onName ? (
                    <Txt variant="h3" onPress={onName}>
                      {item.user.display_name}
                    </Txt>
                  ) : (
                    <Txt variant="h3">{item.user.display_name}</Txt>
                  )}
                  <Txt variant="muted">
                    {item.user.user_type} · {item.user.phone_number}
                  </Txt>
                </View>
                <StatusBadge status={item.user.status} />
              </Row>
              {item.worker_profile ? (
                <Txt variant="muted" style={{ marginTop: spacing.xs }}>
                  {item.worker_profile.nationality} ·{" "}
                  {t(`onboarding.${item.worker_profile.worker_class}`)} ·{" "}
                  {item.worker_profile.years_experience}y ·{" "}
                  {item.worker_profile.trades.join(", ")}
                </Txt>
              ) : null}
              {item.contractor_profile ? (
                <Txt variant="muted" style={{ marginTop: spacing.xs }}>
                  {item.contractor_profile.company_name} · {item.contractor_profile.prefecture}
                </Txt>
              ) : null}
              <Txt variant="muted" style={{ marginTop: spacing.xs }}>
                {t("admin.documents")}: {item.documents.length}
              </Txt>
              {awaitingOnboarding ? (
                <Txt variant="muted" style={{ marginTop: spacing.xs }}>
                  {t("admin.awaitingOnboarding")}
                </Txt>
              ) : null}
              {item.user.user_type !== "admin" ? (
                <Row style={{ marginTop: spacing.md, flexWrap: "wrap" }}>
                  <Button
                    title={t("admin.approve")}
                    variant="primary"
                    disabled={awaitingOnboarding}
                    onPress={() => run(() => api.approveUser(item.user.id))}
                  />
                  <Button
                    title={t("admin.reject")}
                    variant="danger"
                    onPress={() => run(() => api.rejectUser(item.user.id, "rejected"))}
                  />
                  <Button
                    title={t("admin.suspend")}
                    variant="secondary"
                    onPress={() =>
                      run(() => api.suspendUser(item.user.id, item.user.status !== "suspended"))
                    }
                  />
                </Row>
              ) : null}
            </Card>
          );
        })
      )}
    </>
  );
}

function JobsTab() {
  const t = useT();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const jobs = useAsync(() => api.adminJobs(), [api]);

  if (jobs.loading && !jobs.data) return <Loading />;
  if (jobs.error) return <ErrorView message={errMsg(jobs.error)} onRetry={jobs.reload} />;
  if (!jobs.data || jobs.data.length === 0) return <Empty title={t("admin.noJobs")} />;

  return (
    <>
      {jobs.data.map((job) => (
        <Card key={job.id}>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt variant="h3" style={{ flex: 1, marginRight: spacing.sm }}>
              {job.trades.join(", ")}
            </Txt>
            <StatusBadge status={job.status} />
          </Row>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {job.contractor_company_name} · {job.prefecture} · {job.work_date} ·{" "}
            {formatTime(job.start_time)}–{formatTime(job.end_time)} · {formatYen(job.daily_wage)} ·{" "}
            {t("jobs.headcount")} {job.headcount}
          </Txt>
        </Card>
      ))}
    </>
  );
}

function MatchingsTab() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const matchings = useAsync(() => api.adminMatchings(), [api]);

  const markPaid = async (id: string) => {
    try {
      await api.markFeePaid(id);
      matchings.reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  };

  if (matchings.loading && !matchings.data) return <Loading />;
  if (matchings.error)
    return <ErrorView message={errMsg(matchings.error)} onRetry={matchings.reload} />;
  if (!matchings.data || matchings.data.length === 0)
    return <Empty title={t("admin.noMatchings")} />;

  return (
    <>
      {matchings.data.map((mt) => (
        <Card key={mt.id}>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt variant="h3" style={{ flex: 1, marginRight: spacing.sm }}>
              {mt.worker_display_name} → {mt.contractor_company_name}
            </Txt>
            <StatusBadge status={mt.status} />
          </Row>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {mt.work_date} · {formatYen(mt.daily_wage)} · {t("matchings.fee")}{" "}
            {formatYen(mt.platform_fee)} (
            {mt.fee_status === "paid" ? t("matchings.feePaid") : t("matchings.feeUnpaid")})
          </Txt>
          {mt.fee_status === "unpaid" && mt.status === "completed" ? (
            <Button
              title={t("admin.markFeePaid")}
              variant="secondary"
              onPress={() => markPaid(mt.id)}
              style={{ marginTop: spacing.sm }}
            />
          ) : null}
        </Card>
      ))}
    </>
  );
}

function DevicesTab() {
  const t = useT();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const devices = useAsync(() => api.adminDevices(), [api]);

  if (devices.loading && !devices.data) return <Loading />;
  if (devices.error) return <ErrorView message={errMsg(devices.error)} onRetry={devices.reload} />;
  if (!devices.data || devices.data.length === 0) return <Empty title={t("admin.noDevices")} />;

  return (
    <>
      {devices.data.map((d) => (
        <Card key={d.id}>
          <Txt variant="h3">{d.user_display_name ?? "—"}</Txt>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {d.label || t("devices.unknownDevice")}
          </Txt>
          <Txt variant="muted" style={{ marginTop: spacing.xs }}>
            {formatDate(d.last_seen_at)}
            {d.revoked ? ` · ${t("devices.revoked")}` : ""}
          </Txt>
        </Card>
      ))}
    </>
  );
}

function AdminsTab() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const admins = useAsync(() => api.adminAdmins(), [api]);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const canSubmit = !!(name && username && email && phone && password);

  const create = async () => {
    try {
      await api.createAdmin({
        phone_number: phone,
        username,
        email,
        password,
        display_name: name,
      });
      setName("");
      setUsername("");
      setEmail("");
      setPhone("");
      setPassword("");
      admins.reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  };

  return (
    <>
      <Card>
        <Txt variant="h3" style={{ marginBottom: spacing.md }}>
          {t("admin.addAdmin")}
        </Txt>
        <Field label={t("auth.displayName")} value={name} onChangeText={setName} autoCapitalize="words" />
        <Field label={t("auth.usernameLabel")} value={username} onChangeText={setUsername} />
        <Field
          label={t("auth.emailLabel")}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />
        <Field
          label={t("auth.phoneLabel")}
          value={phone}
          onChangeText={setPhone}
          placeholder={t("auth.phonePlaceholder")}
          keyboardType="phone-pad"
        />
        <Field
          label={t("auth.passwordLabel")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <Button title={t("admin.createAdmin")} disabled={!canSubmit} onPress={create} />
      </Card>
      {admins.loading && !admins.data ? (
        <Loading />
      ) : admins.error ? (
        <ErrorView message={errMsg(admins.error)} onRetry={admins.reload} />
      ) : !admins.data || admins.data.length === 0 ? (
        <Empty title={t("admin.noAdmins")} />
      ) : (
        admins.data.map((a) => (
          <Card key={a.id}>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt variant="h3" style={{ flex: 1, marginRight: spacing.sm }}>
                {a.display_name}
              </Txt>
              <Txt variant="muted">{a.phone_number}</Txt>
            </Row>
          </Card>
        ))
      )}
    </>
  );
}

function DebugTab() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const [workers, setWorkers] = useState("5");
  const [contractors, setContractors] = useState("3");
  const [jobs, setJobs] = useState("10");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    workers: number;
    contractors: number;
    jobs: number;
  } | null>(null);

  const seed = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await api.debugSeed({
        workers: Number(workers),
        contractors: Number(contractors),
        jobs: Number(jobs),
      });
      setResult(res);
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <Txt variant="h3" style={{ marginBottom: spacing.xs }}>
        {t("admin.seedTitle")}
      </Txt>
      <Txt variant="muted" style={{ marginBottom: spacing.md }}>
        {t("admin.seedWarning")}
      </Txt>
      <Field
        label={t("admin.seedWorkers")}
        value={workers}
        onChangeText={setWorkers}
        keyboardType="numeric"
      />
      <Field
        label={t("admin.seedContractors")}
        value={contractors}
        onChangeText={setContractors}
        keyboardType="numeric"
      />
      <Field label={t("admin.seedJobs")} value={jobs} onChangeText={setJobs} keyboardType="numeric" />
      <Button title={t("admin.seedRun")} loading={busy} onPress={seed} />
      {result ? (
        <Txt variant="muted" style={{ marginTop: spacing.md }}>
          {t("admin.seedDone", {
            workers: result.workers,
            contractors: result.contractors,
            jobs: result.jobs,
          })}
        </Txt>
      ) : null}
    </Card>
  );
}

function ConfigTab() {
  const t = useT();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const config = useAsync(() => api.readConfig(), [api]);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");

  const toggleFlag = async (flag: string, next: boolean) => {
    try {
      await api.updateConfig({ [flag]: next });
      config.reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  };

  const save = async () => {
    try {
      const parsed: unknown = JSON.parse(value);
      await api.updateConfig({ [key]: parsed });
      setKey("");
      setValue("");
      config.reload();
    } catch (e) {
      toast.show(errMsg(e), "error");
    }
  };

  // Every boolean config value is exposed as a quick on/off toggle.
  const flags = Object.entries(config.data?.config ?? {}).filter(
    (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
  );

  return (
    <>
      {flags.length > 0 ? (
        <Card>
          <Txt variant="h3" style={{ marginBottom: spacing.md }}>
            {t("admin.flags")}
          </Txt>
          {flags.map(([flag, on]) => (
            <Row key={flag} style={{ justifyContent: "space-between", marginBottom: spacing.sm }}>
              <Txt variant="body" style={{ flex: 1, marginRight: spacing.sm }}>
                {flag === "auto_approve_users" ? t("admin.autoApproveUsers") : flag}
              </Txt>
              <Chip
                label={on ? "ON" : "OFF"}
                selected={on}
                onPress={() => toggleFlag(flag, !on)}
              />
            </Row>
          ))}
        </Card>
      ) : null}
      <Card>
        <Field
          label={t("admin.configKey")}
          value={key}
          onChangeText={setKey}
          placeholder="platform_fee_per_match"
        />
        <Field
          label={`${t("admin.configValue")} (JSON)`}
          value={value}
          onChangeText={setValue}
          placeholder="5000"
        />
        <Button title={t("admin.saveConfig")} disabled={!key || !value} onPress={save} />
      </Card>
      <Divider />
      {config.loading && !config.data ? (
        <Loading />
      ) : (
        <Txt variant="muted">{JSON.stringify(config.data?.config ?? {}, null, 2)}</Txt>
      )}
    </>
  );
}

const TABS: { id: Tab; key: string }[] = [
  { id: "users", key: "admin.tabUsers" },
  { id: "jobs", key: "admin.tabJobs" },
  { id: "matchings", key: "admin.tabMatchings" },
  { id: "devices", key: "admin.tabDevices" },
  { id: "admins", key: "admin.tabAdmins" },
  { id: "debug", key: "admin.tabDebug" },
  { id: "config", key: "admin.tabConfig" },
];

export default function AdminScreen() {
  const t = useT();
  const [tab, setTab] = useState<Tab>("users");

  return (
    <Screen>
      <Stack.Screen options={{ title: t("nav.vetting") }} />
      <Row style={{ flexWrap: "wrap", marginBottom: spacing.md }}>
        {TABS.map((x) => (
          <Chip
            key={x.id}
            label={t(x.key)}
            selected={tab === x.id}
            onPress={() => setTab(x.id)}
          />
        ))}
      </Row>
      {tab === "users" ? <UsersTab /> : null}
      {tab === "jobs" ? <JobsTab /> : null}
      {tab === "matchings" ? <MatchingsTab /> : null}
      {tab === "devices" ? <DevicesTab /> : null}
      {tab === "admins" ? <AdminsTab /> : null}
      {tab === "debug" ? <DebugTab /> : null}
      {tab === "config" ? <ConfigTab /> : null}
    </Screen>
  );
}
