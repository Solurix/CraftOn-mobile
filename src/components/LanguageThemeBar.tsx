// A compact row of language (ja/en) and theme (light/dark/system) toggles.
// Reused on the login screen and in profile settings.
import { View } from "react-native";

import { Chip, Row, Txt } from "./ui";
import { useI18n, useT } from "@/i18n";
import { spacing, useTheme, type ThemeMode } from "@/theme";

export function LanguageThemeBar() {
  const t = useT();
  const { locale, setLocale } = useI18n();
  const { mode, setMode } = useTheme();

  const modes: ThemeMode[] = ["light", "dark", "system"];
  const modeLabel: Record<ThemeMode, string> = {
    light: t("theme.light"),
    dark: t("theme.dark"),
    system: t("theme.system"),
  };

  return (
    <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
      <View>
        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("common.language")}
        </Txt>
        <Row>
          <Chip label={t("common.japanese")} selected={locale === "ja"} onPress={() => setLocale("ja")} />
          <Chip label={t("common.english")} selected={locale === "en"} onPress={() => setLocale("en")} />
        </Row>
      </View>
      <View>
        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("theme.light")} / {t("theme.dark")}
        </Txt>
        <Row>
          {modes.map((m) => (
            <Chip key={m} label={modeLabel[m]} selected={mode === m} onPress={() => setMode(m)} />
          ))}
        </Row>
      </View>
    </View>
  );
}
