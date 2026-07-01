// A persisted set of job-search facets (trade / prefecture / wage range). Stored
// on the device for now; a server-backed version with new-match alerts is later.
import { View } from "react-native";

import { Chip, Row, Txt } from "./ui";
import { KEY, useStoredState } from "@/lib/storage";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export type SavedSearch = {
  trade?: string;
  prefecture?: string;
  wageMin?: string;
  wageMax?: string;
};

function label(s: SavedSearch, allLabel: string): string {
  const parts = [
    s.trade,
    s.prefecture,
    s.wageMin ? `≥¥${s.wageMin}` : undefined,
    s.wageMax ? `≤¥${s.wageMax}` : undefined,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : allLabel;
}

function isEmpty(s: SavedSearch): boolean {
  return !s.trade && !s.prefecture && !s.wageMin && !s.wageMax;
}

function sameSearch(a: SavedSearch, b: SavedSearch): boolean {
  return (
    (a.trade ?? "") === (b.trade ?? "") &&
    (a.prefecture ?? "") === (b.prefecture ?? "") &&
    (a.wageMin ?? "") === (b.wageMin ?? "") &&
    (a.wageMax ?? "") === (b.wageMax ?? "")
  );
}

export function SavedSearches({
  current,
  onApply,
}: {
  current: SavedSearch;
  onApply: (s: SavedSearch) => void;
}) {
  const t = useT();
  const [searches, setSearches] = useStoredState<SavedSearch[]>(KEY.savedSearches, []);

  const alreadySaved = searches.some((s) => sameSearch(s, current));
  const canSave = !isEmpty(current) && !alreadySaved;

  const save = () => setSearches((prev) => [...prev, current]);
  const remove = (i: number) => setSearches((prev) => prev.filter((_, idx) => idx !== i));

  if (searches.length === 0 && !canSave) return null;

  return (
    <View style={{ marginBottom: spacing.md }}>
      {searches.length > 0 ? (
        <Txt variant="label" style={{ marginBottom: spacing.sm }}>
          {t("savedSearch.title")}
        </Txt>
      ) : null}
      <Row style={{ flexWrap: "wrap" }}>
        {searches.map((s, i) => (
          <Row key={i} gap={0}>
            <Chip label={label(s, t("savedSearch.all"))} onPress={() => onApply(s)} />
            <Chip label="×" tone="danger" onPress={() => remove(i)} />
          </Row>
        ))}
        {canSave ? <Chip label={`☆ ${t("savedSearch.save")}`} tone="accent" onPress={save} /> : null}
      </Row>
    </View>
  );
}
