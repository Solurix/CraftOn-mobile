// Profile onboarding. The account already exists (created at signup); here the
// worker/contractor fills in their profile, which goes into the vetting queue.
import { useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";

import { Button, Card, Chip, Field, Row, Screen, Txt } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/lib/auth/context";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { COMMON_TRADES, PREFECTURES } from "@/lib/trades";
import { spacing } from "@/theme";

export default function OnboardingScreen() {
  const { me, loading } = useAuth();
  if (loading || !me) {
    return (
      <Screen>
        <Txt variant="muted">…</Txt>
      </Screen>
    );
  }
  return me.user.user_type === "contractor" ? <ContractorForm /> : <WorkerForm />;
}

function WorkerForm() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, me, refresh } = useAuth();

  const [displayName, setDisplayName] = useState(me?.user.display_name ?? "");
  const [japanese, setJapanese] = useState(true);
  const [nationalityCode, setNationalityCode] = useState("");
  const [workerClass, setWorkerClass] = useState<"employee" | "freelance">("employee");
  const [trades, setTrades] = useState<string[]>([]);
  const [customTrade, setCustomTrade] = useState("");
  const [years, setYears] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);

  const nationality = japanese ? "JP" : nationalityCode.trim().toUpperCase();
  const valid = displayName.trim() && trades.length > 0 && (japanese || /^[A-Z]{2}$/.test(nationality));

  function toggleTrade(trade: string) {
    setTrades((cur) => (cur.includes(trade) ? cur.filter((x) => x !== trade) : [...cur, trade]));
  }
  function addCustomTrade() {
    const v = customTrade.trim();
    if (v && !trades.includes(v)) setTrades((cur) => [...cur, v]);
    setCustomTrade("");
  }

  async function submit() {
    if (!valid) {
      toast.show(t("validation.tradesRequired"), "error");
      return;
    }
    setBusy(true);
    try {
      await api.onboardWorker({
        nationality,
        worker_class: workerClass,
        display_name: displayName.trim(),
        trades,
        years_experience: years ? Number(years) : 0,
        has_insurance: false,
        current_employer_public: false,
        bio: bio.trim() || null,
      });
      await refresh();
      toast.show(t("onboarding.submitted"), "success");
      router.replace("/(tabs)/jobs");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Txt variant="h1" style={{ marginVertical: spacing.lg }}>
        {t("onboarding.workerTitle")}
      </Txt>
      <Card>
        <Field label={t("auth.displayName")} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("onboarding.nationality")}
        </Txt>
        <Row style={{ marginBottom: spacing.md }}>
          <Chip label={t("onboarding.nationalityJp")} selected={japanese} onPress={() => setJapanese(true)} />
          <Chip label={t("onboarding.nationalityOther")} selected={!japanese} onPress={() => setJapanese(false)} />
        </Row>
        {!japanese ? (
          <Field
            label={t("onboarding.nationalityCode")}
            value={nationalityCode}
            onChangeText={setNationalityCode}
            autoCapitalize="characters"
            placeholder="VN"
          />
        ) : null}

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("onboarding.workerClass")}
        </Txt>
        <Row style={{ marginBottom: spacing.md }}>
          <Chip label={t("onboarding.employee")} selected={workerClass === "employee"} onPress={() => setWorkerClass("employee")} />
          <Chip label={t("onboarding.freelance")} selected={workerClass === "freelance"} onPress={() => setWorkerClass("freelance")} />
        </Row>

        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("onboarding.trades")}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
          {Array.from(new Set([...COMMON_TRADES, ...trades])).map((trade) => (
            <Chip key={trade} label={trade} selected={trades.includes(trade)} onPress={() => toggleTrade(trade)} />
          ))}
        </View>
        <Row>
          <View style={{ flex: 1 }}>
            <Field
              value={customTrade}
              onChangeText={setCustomTrade}
              placeholder={t("onboarding.otherTrade")}
              style={{ marginBottom: 0 }}
            />
          </View>
          <Button title={t("common.add")} variant="secondary" onPress={addCustomTrade} />
        </Row>

        <View style={{ height: spacing.md }} />
        <Field label={t("onboarding.yearsExperience")} value={years} onChangeText={setYears} keyboardType="numeric" />
        <Field label={t("onboarding.bio")} value={bio} onChangeText={setBio} multiline autoCapitalize="sentences" />

        <Button title={t("common.submit")} onPress={submit} loading={busy} disabled={!valid} />
      </Card>
    </Screen>
  );
}

function ContractorForm() {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const errMsg = useErrorMessage();
  const { api, refresh } = useAuth();

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [prefecture, setPrefecture] = useState<string>(PREFECTURES[0]);
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);

  const valid = companyName.trim() && contactPerson.trim() && prefecture.trim();

  async function submit() {
    setBusy(true);
    try {
      await api.onboardContractor({
        company_name: companyName.trim(),
        contact_person: contactPerson.trim(),
        prefecture,
        address: address.trim() || null,
        bio: bio.trim() || null,
      });
      await refresh();
      toast.show(t("onboarding.submitted"), "success");
      router.replace("/(tabs)/jobs");
    } catch (e) {
      toast.show(errMsg(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Txt variant="h1" style={{ marginVertical: spacing.lg }}>
        {t("onboarding.contractorTitle")}
      </Txt>
      <Card>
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

        <Button title={t("common.submit")} onPress={submit} loading={busy} disabled={!valid} />
      </Card>
    </Screen>
  );
}
