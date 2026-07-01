// Controlled worker-profile form shared by onboarding and the profile editor.
// The pure helpers (form<->payload) match crafton-web exactly; the rendered
// fields use the mobile UI kit. Array-ish text fields (tools/qualifications/
// skills) stay comma-separated for editing and split on submit.
import { View } from "react-native";

import { Chip, Field, Row, Txt } from "./ui";
import { Button } from "./ui";
import type { WorkerOnboarding, WorkerProfile } from "@/lib/api/models";
import { useT } from "@/i18n";
import { COMMON_TRADES } from "@/lib/trades";
import { spacing, useTheme } from "@/theme";

export type WorkHistoryRow = { company: string; trade: string; years: number };

export type WorkerFormValue = {
  display_name: string;
  full_name: string;
  name_kana: string;
  email: string;
  nationality: string; // "JP" or another 2-letter code
  worker_class: "employee" | "freelance";
  trades: string[]; // selected common-trade chips only
  trades_other: string; // raw free-text for custom trades (merged on submit)
  tools: string;
  current_employer: string;
  current_employer_public: boolean;
  prefecture: string;
  area: string;
  work_history: WorkHistoryRow[];
  qualifications: string;
  skills: string;
  bio: string;
  years_experience: number;
  has_insurance: boolean;
  visa_expiry_date: string;
};

export function emptyWorkerForm(displayName = ""): WorkerFormValue {
  return {
    display_name: displayName,
    full_name: "",
    name_kana: "",
    email: "",
    nationality: "JP",
    worker_class: "employee",
    trades: [],
    trades_other: "",
    tools: "",
    current_employer: "",
    current_employer_public: false,
    prefecture: "",
    area: "",
    work_history: [],
    qualifications: "",
    skills: "",
    bio: "",
    years_experience: 0,
    has_insurance: false,
    visa_expiry_date: "",
  };
}

export function workerFormFromProfile(displayName: string, wp: WorkerProfile): WorkerFormValue {
  const csv = (a: string[] | null | undefined) => (a ?? []).join(", ");
  return {
    display_name: displayName,
    full_name: wp.full_name ?? "",
    name_kana: wp.name_kana ?? "",
    email: wp.email ?? "",
    nationality: wp.nationality ?? "JP",
    worker_class: wp.worker_class as "employee" | "freelance",
    trades: (wp.trades ?? []).filter((t) => (COMMON_TRADES as readonly string[]).includes(t)),
    trades_other: (wp.trades ?? [])
      .filter((t) => !(COMMON_TRADES as readonly string[]).includes(t))
      .join(", "),
    tools: csv(wp.tools),
    current_employer: wp.current_employer ?? "",
    current_employer_public: wp.current_employer_public ?? false,
    prefecture: wp.prefecture ?? "",
    area: wp.area ?? "",
    work_history: (wp.work_history ?? []).map((w) => ({
      company: w.company ?? "",
      trade: w.trade ?? "",
      years: w.years ?? 0,
    })),
    qualifications: csv(wp.qualifications),
    skills: csv(wp.skills),
    bio: wp.bio ?? "",
    years_experience: wp.years_experience ?? 0,
    has_insurance: wp.has_insurance,
    visa_expiry_date: wp.visa_expiry_date ?? "",
  };
}

// True when the nationality choice is complete: Japan, or a non-JP 2-letter code.
export function isWorkerFormValid(v: WorkerFormValue): boolean {
  return v.nationality.toUpperCase() === "JP" || v.nationality.trim().length === 2;
}

export function workerFormToPayload(v: WorkerFormValue): WorkerOnboarding {
  const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
  const isJp = v.nationality.toUpperCase() === "JP";
  const trades = [...new Set([...v.trades, ...csv(v.trades_other)])];
  return {
    display_name: v.display_name,
    // Never coerce a blank "Other" nationality to JP — the form blocks submit
    // until a 2-letter code is entered, so the visa gate can't be bypassed.
    nationality: isJp ? "JP" : v.nationality.toUpperCase().slice(0, 2),
    worker_class: v.worker_class,
    trades,
    tools: csv(v.tools),
    full_name: v.full_name || null,
    name_kana: v.name_kana || null,
    email: v.email || null,
    current_employer: v.current_employer || null,
    current_employer_public: v.current_employer_public,
    prefecture: v.prefecture || null,
    area: v.area || null,
    work_history: v.work_history
      .filter((w) => w.company.trim())
      .map((w) => ({
        company: w.company.trim(),
        trade: w.trade.trim(),
        years: Number(w.years) || 0,
      })),
    qualifications: csv(v.qualifications),
    skills: csv(v.skills),
    bio: v.bio || null,
    years_experience: Number(v.years_experience) || 0,
    has_insurance: v.has_insurance,
    visa_expiry_date: !isJp && v.visa_expiry_date ? v.visa_expiry_date : null,
  };
}

// A simple checkbox-style toggle row.
function CheckRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Row style={{ marginBottom: spacing.md }}>
      <Chip label={value ? "✓" : "　"} selected={value} onPress={onToggle} />
      <Txt style={{ flex: 1, color: colors.text }} onPress={onToggle}>
        {label}
      </Txt>
    </Row>
  );
}

export function WorkerProfileFields({
  value,
  onChange,
}: {
  value: WorkerFormValue;
  onChange: (patch: Partial<WorkerFormValue>) => void;
}) {
  const t = useT();
  const v = value;
  const isJp = v.nationality.toUpperCase() === "JP";

  const toggleTrade = (trade: string) => {
    const has = v.trades.includes(trade);
    onChange({ trades: has ? v.trades.filter((x) => x !== trade) : [...v.trades, trade] });
  };
  const setWorkRow = (i: number, patch: Partial<WorkHistoryRow>) =>
    onChange({ work_history: v.work_history.map((w, j) => (j === i ? { ...w, ...patch } : w)) });

  return (
    <View>
      <Field label={t("onboarding.fullName")} value={v.full_name} onChangeText={(x) => onChange({ full_name: x })} autoCapitalize="words" />
      <Field label={t("onboarding.nameKana")} value={v.name_kana} onChangeText={(x) => onChange({ name_kana: x })} />
      <Field label={t("onboarding.email")} value={v.email} onChangeText={(x) => onChange({ email: x })} keyboardType="email-address" />

      {/* Nationality */}
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("onboarding.nationality")}
      </Txt>
      <Row style={{ marginBottom: spacing.md }}>
        <Chip label={t("onboarding.nationalityJp")} selected={isJp} onPress={() => onChange({ nationality: "JP" })} />
        <Chip label={t("onboarding.nationalityOther")} selected={!isJp} onPress={() => onChange({ nationality: "" })} />
      </Row>
      {!isJp ? (
        <>
          <Field
            label={t("onboarding.nationalityCode")}
            value={v.nationality}
            onChangeText={(x) => onChange({ nationality: x.toUpperCase() })}
            autoCapitalize="characters"
            placeholder="VN"
          />
          {v.nationality.trim().length !== 2 ? (
            <Txt variant="muted" style={{ marginTop: -spacing.sm, marginBottom: spacing.md, color: "#dc2626" }}>
              {t("onboarding.nationalityInvalid")}
            </Txt>
          ) : null}
          <Field
            label={t("onboarding.visaExpiry")}
            value={v.visa_expiry_date}
            onChangeText={(x) => onChange({ visa_expiry_date: x })}
            placeholder="2027-03-31"
          />
        </>
      ) : null}

      {/* Worker class */}
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("onboarding.workerClass")}
      </Txt>
      <Row style={{ marginBottom: spacing.md }}>
        <Chip label={t("onboarding.employee")} selected={v.worker_class === "employee"} onPress={() => onChange({ worker_class: "employee" })} />
        <Chip label={t("onboarding.freelance")} selected={v.worker_class === "freelance"} onPress={() => onChange({ worker_class: "freelance" })} />
      </Row>

      {/* Trades */}
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("onboarding.selectTrades")}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
        {COMMON_TRADES.map((tr) => (
          <Chip key={tr} label={tr} selected={v.trades.includes(tr)} onPress={() => toggleTrade(tr)} />
        ))}
      </View>
      <Field label={t("onboarding.otherTrade")} value={v.trades_other} onChangeText={(x) => onChange({ trades_other: x })} />

      <Field label={t("onboarding.currentEmployer")} value={v.current_employer} onChangeText={(x) => onChange({ current_employer: x })} />
      <CheckRow
        label={t("onboarding.currentEmployerPublic")}
        value={v.current_employer_public}
        onToggle={() => onChange({ current_employer_public: !v.current_employer_public })}
      />

      <Row>
        <View style={{ flex: 1 }}>
          <Field label={t("onboarding.prefecture")} value={v.prefecture} onChangeText={(x) => onChange({ prefecture: x })} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t("onboarding.area")} value={v.area} onChangeText={(x) => onChange({ area: x })} />
        </View>
      </Row>

      {/* Work history */}
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("onboarding.workHistory")}
      </Txt>
      {v.work_history.map((w, i) => (
        <View key={i} style={{ marginBottom: spacing.md }}>
          <Field placeholder={t("onboarding.whCompany")} value={w.company} onChangeText={(x) => setWorkRow(i, { company: x })} />
          <Row>
            <View style={{ flex: 2 }}>
              <Field placeholder={t("onboarding.whTrade")} value={w.trade} onChangeText={(x) => setWorkRow(i, { trade: x })} style={{ marginBottom: 0 }} />
            </View>
            <View style={{ flex: 1 }}>
              <Field placeholder={t("onboarding.whYears")} value={String(w.years || "")} onChangeText={(x) => setWorkRow(i, { years: Number(x) || 0 })} keyboardType="numeric" style={{ marginBottom: 0 }} />
            </View>
          </Row>
          <Button
            title={t("common.remove")}
            variant="ghost"
            onPress={() => onChange({ work_history: v.work_history.filter((_, j) => j !== i) })}
          />
        </View>
      ))}
      <Button
        title={`+ ${t("onboarding.addWorkHistory")}`}
        variant="secondary"
        onPress={() => onChange({ work_history: [...v.work_history, { company: "", trade: "", years: 0 }] })}
        style={{ marginBottom: spacing.md }}
      />

      <Field label={t("onboarding.qualifications")} value={v.qualifications} onChangeText={(x) => onChange({ qualifications: x })} />
      <Field label={t("onboarding.skills")} value={v.skills} onChangeText={(x) => onChange({ skills: x })} />
      <Field label={t("onboarding.tools")} value={v.tools} onChangeText={(x) => onChange({ tools: x })} />
      <Field label={t("onboarding.yearsExperience")} value={String(v.years_experience || "")} onChangeText={(x) => onChange({ years_experience: Number(x) || 0 })} keyboardType="numeric" />
      <Field label={t("onboarding.bio")} value={v.bio} onChangeText={(x) => onChange({ bio: x })} multiline autoCapitalize="sentences" />
      <CheckRow
        label={t("onboarding.hasInsurance")}
        value={v.has_insurance}
        onToggle={() => onChange({ has_insurance: !v.has_insurance })}
      />
    </View>
  );
}
