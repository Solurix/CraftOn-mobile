// Public contractor profile: company identity, region, rating, and reviews.
import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { Card, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { Avatar } from "@/components/Avatar";
import { ProfileRow, ReviewList } from "@/components/profile";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export default function ContractorProfileScreen() {
  const t = useT();
  const errMsg = useErrorMessage();
  const { api } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAsync(() => api.contractor(id), [api, id]);
  const reviews = useAsync(() => api.contractorReviews(id), [api, id]);

  const c = profile.data;

  return (
    <Screen refreshing={profile.loading} onRefresh={profile.reload}>
      <Stack.Screen options={{ title: t("profile.title") }} />
      {profile.loading && !c ? (
        <Loading />
      ) : profile.error || !c ? (
        <ErrorView message={errMsg(profile.error)} onRetry={profile.reload} />
      ) : (
        <>
          <Card>
            <Row gap={spacing.sm}>
              <Avatar name={c.company_name || c.display_name} size="lg" />
              <Txt variant="h2" style={{ flexShrink: 1 }}>
                {c.display_name}
              </Txt>
            </Row>

            <View style={{ marginTop: spacing.sm }}>
              <ProfileRow label={t("profile.company")} value={c.company_name} />
              <ProfileRow label={t("onboarding.prefecture")} value={c.prefecture} />
              <ProfileRow label={t("profile.trust")} value={`★ ${Number(c.rating).toFixed(1)}`} />
            </View>

            {c.bio ? (
              <View style={{ marginTop: spacing.sm }}>
                <Txt variant="label">{t("profile.about")}</Txt>
                <Txt variant="body" style={{ marginTop: spacing.xs }}>
                  {c.bio}
                </Txt>
              </View>
            ) : null}
          </Card>

          <Card>
            <Txt variant="h3" style={{ marginBottom: spacing.sm }}>
              {t("reviews.title")}
            </Txt>
            {reviews.loading ? <Loading /> : <ReviewList reviews={reviews.data ?? []} />}
          </Card>
        </>
      )}
    </Screen>
  );
}
