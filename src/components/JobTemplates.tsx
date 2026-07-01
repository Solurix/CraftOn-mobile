// Reusable posting presets so contractors don't re-enter the same job each time.
// A template captures everything except the work date (set fresh per posting).
// Device-local for now.
import { View } from "react-native";

import { Chip, Row, Txt } from "./ui";
import { KEY, useStoredState } from "@/lib/storage";
import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

export type JobTemplate = {
  name: string;
  trades: string;
  start_time: string;
  end_time: string;
  prefecture: string;
  area: string;
  address: string;
  daily_wage: number;
  headcount: number;
  notes: string;
};

export function JobTemplates({
  current,
  onApply,
}: {
  current: Omit<JobTemplate, "name">;
  onApply: (tpl: JobTemplate) => void;
}) {
  const t = useT();
  const { colors } = useTheme();
  const [templates, setTemplates] = useStoredState<JobTemplate[]>(KEY.jobTemplates, []);

  const canSave = current.trades.trim().length > 0;
  const derivedName =
    [current.trades, current.prefecture].filter(Boolean).join(" · ") || t("templates.untitled");

  const save = () => setTemplates((prev) => [...prev, { ...current, name: derivedName }]);
  const remove = (i: number) => setTemplates((prev) => prev.filter((_, idx) => idx !== i));

  if (templates.length === 0 && !canSave) return null;

  return (
    <View
      style={{
        borderColor: colors.border,
        borderWidth: 1,
        borderStyle: "dashed",
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
      }}
    >
      <Txt variant="label" style={{ marginBottom: spacing.sm }}>
        {t("templates.title")}
      </Txt>
      <Row style={{ flexWrap: "wrap" }}>
        {templates.map((tpl, i) => (
          <Row key={i} gap={0}>
            <Chip label={tpl.name} onPress={() => onApply(tpl)} />
            <Chip label="×" tone="danger" onPress={() => remove(i)} />
          </Row>
        ))}
        {canSave ? <Chip label={`+ ${t("templates.save")}`} tone="accent" onPress={save} /> : null}
      </Row>
    </View>
  );
}
