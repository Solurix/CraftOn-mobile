// A star toggle that bookmarks a job for the current worker. Optimistic: it
// flips immediately and reverts if the request fails.
import { useState } from "react";
import { Pressable } from "react-native";

import { Txt } from "./ui";
import { useAuth } from "@/lib/auth/context";
import { useT } from "@/i18n";
import { spacing, useTheme } from "@/theme";

export function SaveJobButton({
  jobId,
  saved: initialSaved,
  onChange,
}: {
  jobId: string;
  saved: boolean;
  onChange?: (saved: boolean) => void;
}) {
  const t = useT();
  const { colors } = useTheme();
  const { api } = useAuth();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !saved;
    setSaved(next); // optimistic
    setBusy(true);
    try {
      if (next) await api.saveJob(jobId);
      else await api.unsaveJob(jobId);
      onChange?.(next);
    } catch {
      setSaved(!next); // revert on failure
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? t("jobs.unsave") : t("jobs.save")}
      hitSlop={8}
      onPress={toggle}
      style={{ padding: spacing.xs }}
    >
      <Txt style={{ fontSize: 22, color: saved ? colors.accent : colors.textMuted }}>
        {saved ? "★" : "☆"}
      </Txt>
    </Pressable>
  );
}
