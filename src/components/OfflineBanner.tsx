// Subtle banner shown when the device goes offline, so failed loads read as
// "you're offline" rather than "the app is broken".
import { useEffect, useState } from "react";
import { View } from "react-native";
import NetInfo from "@react-native-community/netinfo";

import { Row, Txt } from "./ui";
import { useT } from "@/i18n";
import { radius, spacing, useTheme } from "@/theme";

export function OfflineBanner() {
  const t = useT();
  const { colors } = useTheme();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      // `isConnected === false` is a definite offline; null/undefined = unknown.
      setOffline(state.isConnected === false);
    });
    return () => unsub();
  }, []);

  if (!offline) return null;
  return (
    <View
      style={{
        borderColor: colors.warning,
        borderWidth: 1,
        borderRadius: radius.md,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        marginBottom: spacing.md,
      }}
    >
      <Row>
        <Txt>⚠️</Txt>
        <Txt variant="muted" style={{ color: colors.warning, flex: 1 }}>
          {t("common.offline")}
        </Txt>
      </Row>
    </View>
  );
}
