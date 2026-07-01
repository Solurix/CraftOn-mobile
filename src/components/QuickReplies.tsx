// Masking-safe canned chat messages — tap to fill the composer. A handful of
// sensible defaults plus the user's own saved replies (device-local). Server-side
// masking still applies on send.
import { Row } from "./ui";
import { Chip } from "./ui";
import { KEY, useStoredState } from "@/lib/storage";
import { useT } from "@/i18n";

export function QuickReplies({
  currentText,
  onPick,
}: {
  currentText: string;
  onPick: (text: string) => void;
}) {
  const t = useT();
  const [saved, setSaved] = useStoredState<string[]>(KEY.chatTemplates, []);

  const defaults = [t("chat.quickOnMyWay"), t("chat.quickRunningLate"), t("chat.quickArrived")];
  const replies = [...defaults, ...saved];
  const canSave = currentText.trim().length > 0 && !replies.includes(currentText.trim());

  return (
    <Row style={{ flexWrap: "wrap" }}>
      {replies.map((r, i) => {
        const isCustom = i >= defaults.length;
        return (
          <Row key={`${r}-${i}`} gap={0}>
            <Chip label={r} onPress={() => onPick(r)} />
            {isCustom ? (
              <Chip
                label="×"
                tone="danger"
                onPress={() =>
                  setSaved((prev) => prev.filter((_, idx) => idx !== i - defaults.length))
                }
              />
            ) : null}
          </Row>
        );
      })}
      {canSave ? (
        <Chip
          label={`+ ${t("chat.saveQuickReply")}`}
          tone="accent"
          onPress={() => setSaved((prev) => [...prev, currentText.trim()])}
        />
      ) : null}
    </Row>
  );
}
