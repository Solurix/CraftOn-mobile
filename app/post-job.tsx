// Post a job (contractor). Mirrors the web post-job form: trades, date, times,
// location, wage, headcount, notes. Validated client-side; server enforces
// area/visa/config rules.
import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Chip, Field, Row, Screen, Txt } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { COMMON_TRADES, PREFECTURES } from "@/lib/trades";
import { spacing } from "@/theme";

export default function PostJobScreen() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api } = useAuth();

  const [trades, setTrades] = useState<string[]>([]);
  const [workDate, setWorkDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [prefecture, setPrefecture] = useState<string>(PREFECTURES[0]);
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [wage, setWage] = useState("");
  const [headcount, setHeadcount] = useState("1");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  function toggleTrade(tr: string) {
    setTrades((cur) => (cur.includes(tr) ? cur.filter((x) => x !== tr) : [...cur, tr]));
  }

  function validate(): string | null {
    if (trades.length === 0) return t("validation.tradesRequired");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(workDate)) return t("validation.dateRequired");
    if (Number(wage) <= 0) return t("validation.wagePositive");
    if (Number(headcount) < 1) return t("validation.headcountMin");
    return null;
  }

  async function submit() {
    const problem = validate();
    if (problem) {
      toast.show(problem, "error");
      return;
    }
    setBusy(true);
    try {
      await api.createJob({
        trades,
        work_date: workDate,
        start_time: startTime,
        end_time: endTime,
        prefecture,
        area: area.trim() || null,
        address: address.trim() || null,
        daily_wage: Math.round(Number(wage)),
        headcount: Math.max(1, Math.round(Number(headcount))),
        notes: notes.trim() || null,
      });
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
        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("jobs.trade")}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg }}>
          {Array.from(new Set([...COMMON_TRADES, ...trades])).map((tr) => (
            <Chip key={tr} label={tr} selected={trades.includes(tr)} onPress={() => toggleTrade(tr)} />
          ))}
        </View>

        <Field
          label={t("jobs.date")}
          value={workDate}
          onChangeText={setWorkDate}
          placeholder="2026-07-01"
        />
        <Row>
          <View style={{ flex: 1 }}>
            <Field label={t("jobs.startTime")} value={startTime} onChangeText={setStartTime} placeholder="08:00" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label={t("jobs.endTime")} value={endTime} onChangeText={setEndTime} placeholder="17:00" />
          </View>
        </Row>

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("onboarding.prefecture")}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
          {PREFECTURES.map((p) => (
            <Chip key={p} label={p} selected={prefecture === p} onPress={() => setPrefecture(p)} />
          ))}
        </View>

        <Field label={t("onboarding.area")} value={area} onChangeText={setArea} />
        <Field label={t("onboarding.address")} value={address} onChangeText={setAddress} autoCapitalize="sentences" />

        <Row>
          <View style={{ flex: 1 }}>
            <Field label={t("jobs.wage")} value={wage} onChangeText={setWage} keyboardType="numeric" placeholder="18000" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label={t("jobs.headcount")} value={headcount} onChangeText={setHeadcount} keyboardType="numeric" />
          </View>
        </Row>

        <Field label={t("jobs.notes")} value={notes} onChangeText={setNotes} multiline autoCapitalize="sentences" />

        <Button title={t("jobs.create")} variant="accent" onPress={submit} loading={busy} />
      </Card>
    </Screen>
  );
}
