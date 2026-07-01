// Public worker profile: identity, trades/skills, career, and reviews.
// Contractors can favourite the worker into their device-local talent pool.
import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { Card, Chip, ErrorView, Loading, Row, Screen, Txt } from "@/components/ui";
import { Avatar } from "@/components/Avatar";
import { FavoriteWorkerButton } from "@/components/FavoriteWorkerButton";
import { ProfileRow, ReviewList } from "@/components/profile";
import { useAuth } from "@/lib/auth/context";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/useApiError";
import { useT } from "@/i18n";
import { spacing } from "@/theme";

export default function WorkerProfileScreen() {
  const t = useT();
  const errMsg = useErrorMessage();
  const { api, me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAsync(() => api.worker(id), [api, id]);
  const reviews = useAsync(() => api.workerReviews(id), [api, id]);

  const w = profile.data;
  const isContractor = me?.user.user_type === "contractor";
  const region = [w?.prefecture, w?.area].filter(Boolean).join(" / ");

  return (
    <Screen refreshing={profile.loading} onRefresh={profile.reload}>
      <Stack.Screen options={{ title: t("profile.title") }} />
      {profile.loading && !w ? (
        <Loading />
      ) : profile.error || !w ? (
        <ErrorView message={errMsg(profile.error)} onRetry={profile.reload} />
      ) : (
        <>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <Row style={{ flex: 1 }} gap={spacing.sm}>
                <Avatar name={w.display_name} size="lg" />
                <Txt variant="h2" style={{ flexShrink: 1 }}>
                  {w.display_name}
                </Txt>
                {isContractor ? (
                  <FavoriteWorkerButton workerId={w.user_id} workerName={w.display_name} />
                ) : null}
              </Row>
              <Chip label={t(`onboarding.${w.worker_class}`)} />
            </Row>

            <View style={{ marginTop: spacing.sm }}>
              <ProfileRow label={t("profile.trust")} value={`★ ${Number(w.trust_score).toFixed(1)}`} />
              <ProfileRow
                label={t("profile.experience")}
                value={t("profile.experienceYears", { years: w.years_experience })}
              />
              {region ? <ProfileRow label={t("profile.region")} value={region} /> : null}
              {w.current_employer ? (
                <ProfileRow label={t("profile.employer")} value={w.current_employer} />
              ) : null}
              {w.trades?.length > 0 ? (
                <ProfileRow label={t("profile.trades")} value={w.trades.join(", ")} />
              ) : null}
              {w.qualifications?.length > 0 ? (
                <ProfileRow label={t("profile.qualifications")} value={w.qualifications.join(", ")} />
              ) : null}
              {w.skills?.length > 0 ? (
                <ProfileRow label={t("profile.skills")} value={w.skills.join(", ")} />
              ) : null}
              {w.tools?.length > 0 ? (
                <ProfileRow label={t("profile.tools")} value={w.tools.join(", ")} />
              ) : null}
            </View>

            {w.bio ? (
              <View style={{ marginTop: spacing.sm }}>
                <Txt variant="label">{t("profile.about")}</Txt>
                <Txt variant="body" style={{ marginTop: spacing.xs }}>
                  {w.bio}
                </Txt>
              </View>
            ) : null}
          </Card>

          {w.work_history?.length ? (
            <Card>
              <Txt variant="h3" style={{ marginBottom: spacing.xs }}>
                {t("profile.career")}
              </Txt>
              <View style={{ gap: spacing.xs }}>
                {w.work_history.map((h, i) => (
                  <Txt key={i} variant="body">
                    {t("profile.careerEntry", {
                      company: h.company,
                      trade: h.trade || "—",
                      years: h.years,
                    })}
                  </Txt>
                ))}
              </View>
            </Card>
          ) : null}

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
