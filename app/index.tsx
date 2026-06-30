// Entry redirect. AuthGate ultimately moves the user, but giving `/` an explicit
// destination avoids a blank first frame.
import { Redirect } from "expo-router";

import { useAuth } from "@/lib/auth/context";
import { Loading } from "@/components/ui";

export default function Index() {
  const { loading, token, me } = useAuth();
  if (loading) return <Loading />;
  if (!token) return <Redirect href="/login" />;
  if (!me) return <Redirect href="/onboarding" />;
  return <Redirect href="/(tabs)/jobs" />;
}
