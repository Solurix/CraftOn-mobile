// Post a job (contractor). Mirrors the web post-job form: trades, date, times,
// location, wage, headcount, notes. Validated client-side; server enforces
// area/visa/config rules. Adds the web parity features: duplicate-from an
// existing job, draft autosave/restore, and reusable job templates.
import { useEffect, useRef, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Chip, Field, Row, Screen, Txt } from "@/components/ui";
import { JobTemplates, type JobTemplate } from "@/components/JobTemplates";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { COMMON_TRADES, PREFECTURES } from "@/lib/trades";
import { KEY, readJSON, writeJSON } from "@/lib/storage";
import { spacing, useTheme } from "@/theme";
import type { Job } from "@/lib/api/models";

type JobForm = {
  trades: string[];
  work_date: string;
  start_time: string;
  end_time: string;
  prefecture: string;
  area: string;
  address: string;
  wage: string;
  headcount: string;
  notes: string;
};

const DEFAULTS: JobForm = {
  trades: [],
  work_date: "",
  start_time: "08:00",
  end_time: "17:00",
  prefecture: PREFECTURES[0],
  area: "",
  address: "",
  wage: "",
  headcount: "1",
  notes: "",
};

// Split/join the comma-separated trade string that JobTemplates speaks.
function splitTrades(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function jobToForm(job: Job): JobForm {
  return {
    trades: job.trades,
    work_date: "", // a reposted job gets a fresh date
    start_time: job.start_time.slice(0, 5),
    end_time: job.end_time.slice(0, 5),
    prefecture: job.prefecture,
    area: job.area ?? "",
    address: job.address ?? "",
    wage: String(job.daily_wage),
    headcount: String(job.headcount),
    notes: job.notes ?? "",
  };
}

export default function PostJobScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { colors } = useTheme();
  const { from } = useLocalSearchParams<{ from?: string }>();

  const [form, setForm] = useState<JobForm>(DEFAULTS);
  const [restored, setRestored] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const hydrated = useRef(false);

  const set = <K extends keyof JobForm>(key: K, value: JobForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function toggleTrade(tr: string) {
    setForm((f) => ({
      ...f,
      trades: f.trades.includes(tr) ? f.trades.filter((x) => x !== tr) : [...f.trades, tr],
    }));
  }

  // On mount: prefill from a job being duplicated, or restore an autosaved draft.
  useEffect(() => {
    let active = true;
    (async () => {
      if (from) {
        try {
          const job = await api.job(from);
          if (active) setForm(jobToForm(job));
        } catch {
          /* fall back to defaults */
        }
      } else {
        const draft = await readJSON<JobForm | null>(KEY.jobDraft, null);
        if (draft && active) {
          setForm(draft);
          setRestored(true);
        }
      }
      if (active) hydrated.current = true;
    })();
    return () => {
      active = false;
    };
  }, [from, api]);

  // Autosave the in-progress form so a dropped session isn't lost.
  useEffect(() => {
    if (!hydrated.current) return;
    void writeJSON(KEY.jobDraft, form);
  }, [form]);

  function discardDraft() {
    void writeJSON(KEY.jobDraft, null);
    setForm(DEFAULTS);
    setRestored(false);
  }

  function applyTemplate(tpl: JobTemplate) {
    setForm((f) => ({
      ...f,
      trades: splitTrades(tpl.trades),
      start_time: tpl.start_time,
      end_time: tpl.end_time,
      prefecture: tpl.prefecture,
      area: tpl.area,
      address: tpl.address,
      wage: String(tpl.daily_wage),
      headcount: String(tpl.headcount),
      notes: tpl.notes,
      // work_date intentionally left unchanged
    }));
  }

  const currentTemplate = {
    trades: form.trades.join(", "),
    start_time: form.start_time,
    end_time: form.end_time,
    prefecture: form.prefecture,
    area: form.area,
    address: form.address,
    daily_wage: Number(form.wage) || 0,
    headcount: Number(form.headcount) || 1,
    notes: form.notes,
  };

  const issues: string[] = [];
  if (form.trades.length === 0) issues.push(t("validation.tradesRequired"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.work_date)) issues.push(t("validation.dateRequired"));
  if (!(Number(form.wage) > 0)) issues.push(t("validation.wagePositive"));
  if (!(Number(form.headcount) >= 1)) issues.push(t("validation.headcountMin"));

  async function submit() {
    if (issues.length > 0) {
      setAttempted(true);
      return;
    }
    setBusy(true);
    try {
      await api.createJob({
        trades: form.trades,
        work_date: form.work_date,
        start_time: form.start_time,
        end_time: form.end_time,
        prefecture: form.prefecture,
        area: form.area.trim() || null,
        address: form.address.trim() || null,
        daily_wage: Math.round(Number(form.wage)),
        headcount: Math.max(1, Math.round(Number(form.headcount))),
        notes: form.notes.trim() || null,
      });
      await writeJSON(KEY.jobDraft, null); // posted → clear the draft
      toast.show(t("jobs.posted"), "success");
      router.replace("/my-jobs");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t("jobs.postTitle") }} />
      <Card>
        {restored ? (
          <Row style={{ justifyContent: "space-between", marginBottom: spacing.md }}>
            <Txt variant="muted" style={{ flex: 1 }}>
              {t("templates.draftRestored")}
            </Txt>
            <Button title={t("templates.discard")} variant="secondary" onPress={discardDraft} />
          </Row>
        ) : null}

        <JobTemplates current={currentTemplate} onApply={applyTemplate} />

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("jobs.trade")}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg }}>
          {Array.from(new Set([...COMMON_TRADES, ...form.trades])).map((tr) => (
            <Chip key={tr} label={tr} selected={form.trades.includes(tr)} onPress={() => toggleTrade(tr)} />
          ))}
        </View>

        <Field
          label={t("jobs.date")}
          value={form.work_date}
          onChangeText={(v) => set("work_date", v)}
          placeholder="2026-07-01"
        />
        <Row>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.startTime")}
              value={form.start_time}
              onChangeText={(v) => set("start_time", v)}
              placeholder="08:00"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.endTime")}
              value={form.end_time}
              onChangeText={(v) => set("end_time", v)}
              placeholder="17:00"
            />
          </View>
        </Row>

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("onboarding.prefecture")}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
          {PREFECTURES.map((p) => (
            <Chip key={p} label={p} selected={form.prefecture === p} onPress={() => set("prefecture", p)} />
          ))}
        </View>

        <Field label={t("onboarding.area")} value={form.area} onChangeText={(v) => set("area", v)} />
        <Field
          label={t("onboarding.address")}
          value={form.address}
          onChangeText={(v) => set("address", v)}
          autoCapitalize="sentences"
        />

        <Row>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.wage")}
              value={form.wage}
              onChangeText={(v) => set("wage", v)}
              keyboardType="numeric"
              placeholder="18000"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={t("jobs.headcount")}
              value={form.headcount}
              onChangeText={(v) => set("headcount", v)}
              keyboardType="numeric"
            />
          </View>
        </Row>

        <Field
          label={t("jobs.notes")}
          value={form.notes}
          onChangeText={(v) => set("notes", v)}
          multiline
          autoCapitalize="sentences"
        />

        {attempted && issues.length > 0 ? (
          <View style={{ marginBottom: spacing.md }}>
            {issues.map((msg) => (
              <Txt key={msg} variant="muted" style={{ color: colors.danger }}>
                • {msg}
              </Txt>
            ))}
          </View>
        ) : null}

        <Button title={t("jobs.create")} variant="accent" onPress={submit} loading={busy} />
      </Card>
    </Screen>
  );
}
