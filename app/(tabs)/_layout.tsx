// Bottom-tab navigator for the authenticated area. Four tabs for both roles;
// role-specific actions (post a job, applicants) hang off the Jobs and Profile
// screens. The Alerts tab carries an unread-notifications badge.
import { useCallback, useState } from "react";
import { Tabs, useFocusEffect } from "expo-router";
import { Text } from "react-native";

import { useAuth } from "@/lib/auth/context";
import { useT } from "@/i18n";
import { useTheme } from "@/theme";

function TabIcon({ glyph, color }: { glyph: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{glyph}</Text>;
}

export default function TabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  const { api, token } = useAuth();
  const [unread, setUnread] = useState(0);

  // Refresh the unread badge whenever the tab bar regains focus.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (token) {
        api
          .unreadCount()
          .then((r) => {
            if (active) setUnread(r.count);
          })
          .catch(() => {});
      }
      return () => {
        active = false;
      };
    }, [api, token]),
  );

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="jobs"
        options={{
          title: t("nav.jobs"),
          tabBarIcon: ({ color }) => <TabIcon glyph="🛠" color={color} />,
        }}
      />
      <Tabs.Screen
        name="matchings"
        options={{
          title: t("nav.matchings"),
          tabBarIcon: ({ color }) => <TabIcon glyph="📋" color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t("notifications.title"),
          tabBarIcon: ({ color }) => <TabIcon glyph="🔔" color={color} />,
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("profile.title"),
          tabBarIcon: ({ color }) => <TabIcon glyph="👤" color={color} />,
        }}
      />
    </Tabs>
  );
}
