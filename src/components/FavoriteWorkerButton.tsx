// A contractor's personal "talent pool" — favourited workers kept on the device.
import { Pressable } from "react-native";

import { Txt } from "./ui";
import { KEY, useStoredState } from "@/lib/storage";
import { useT } from "@/i18n";
import { spacing, useTheme } from "@/theme";

export type FavoriteWorker = { id: string; name: string };

export function useFavoriteWorkers() {
  return useStoredState<FavoriteWorker[]>(KEY.favoriteWorkers, []);
}

export function FavoriteWorkerButton({
  workerId,
  workerName,
}: {
  workerId: string;
  workerName: string;
}) {
  const t = useT();
  const { colors } = useTheme();
  const [list, setList] = useFavoriteWorkers();
  const isFav = list.some((f) => f.id === workerId);

  function toggle() {
    setList((prev) =>
      prev.some((f) => f.id === workerId)
        ? prev.filter((f) => f.id !== workerId)
        : [...prev, { id: workerId, name: workerName }],
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isFav ? t("favorites.remove") : t("favorites.add")}
      hitSlop={8}
      onPress={toggle}
      style={{ padding: spacing.xs }}
    >
      <Txt style={{ fontSize: 20, color: isFav ? colors.warning : colors.textMuted }}>
        {isFav ? "★" : "☆"}
      </Txt>
    </Pressable>
  );
}
