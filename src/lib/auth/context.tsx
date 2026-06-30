// Auth provider for the mobile app. Same model as the web app
// (crafton-web/src/lib/auth/context.tsx): identifier+password login or fake
// phone-OTP signup → API session token. Token lives in SecureStore; remembered
// accounts (non-secret) in AsyncStorage.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ApiClient, ApiError, onAuthExpired } from "@/lib/api/client";
import type { Me, SessionCreate } from "@/lib/api/models";
import { AUTH_MODE } from "@/lib/config";
import { initDevice } from "@/lib/device";
import { makeFakeToken } from "./fakeToken";
import {
  clearToken,
  forgetAccount as forgetAccountStore,
  loadAccounts,
  loadToken,
  rememberAccount,
  saveToken,
  type RememberedAccount,
} from "./storage";

type AuthContextValue = {
  token: string | null;
  me: Me | null;
  loading: boolean;
  api: ApiClient;
  authMode: string;
  accounts: RememberedAccount[];
  loginWithPhone: (phone: string, code: string) => Promise<{ needsSignup: boolean }>;
  loginWithIdentifier: (identifier: string, password: string) => Promise<void>;
  switchAccount: (phone: string) => Promise<{ needsSignup: boolean }>;
  forgetAccount: (phone: string) => Promise<void>;
  completeSignup: (body: SessionCreate) => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function obtainToken(phone: string, _code: string): Promise<string> {
  if (AUTH_MODE === "firebase") {
    // Integration point: run Firebase phone-OTP here and return the ID token.
    // Phase 1 dev/CI use the fake verifier; wire firebase when going live.
    throw new ApiError(0, "auth_mode", "Firebase auth mode is not bundled in this build.");
  }
  return makeFakeToken(phone);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<RememberedAccount[]>([]);

  const api = useMemo(() => new ApiClient(token), [token]);

  const remember = useCallback(async (m: Me) => {
    const next = await rememberAccount({
      phone: m.user.phone_number,
      displayName: m.user.display_name,
      role: m.user.user_type,
    });
    setAccounts(next);
  }, []);

  const fetchMe = useCallback(
    async (t: string): Promise<Me | null> => {
      try {
        const m = await new ApiClient(t).me();
        setMe(m);
        void remember(m);
        return m;
      } catch {
        setMe(null);
        return null;
      }
    },
    [remember],
  );

  // Hydrate device id + stored token + accounts on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      await initDevice();
      const [stored, accts] = await Promise.all([loadToken(), loadAccounts()]);
      if (!active) return;
      setAccounts(accts);
      if (stored) {
        setToken(stored);
        await fetchMe(stored);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchMe]);

  // The API client fires this when an authenticated request 401s with
  // device_revoked — drop the session so the app falls back to /login.
  useEffect(() => {
    const off = onAuthExpired(() => {
      void clearToken();
      setToken(null);
      setMe(null);
    });
    return off;
  }, []);

  const loginWithPhone = useCallback(
    async (phone: string, code: string) => {
      const prevToken = await loadToken();
      const t = await obtainToken(phone, code);
      await saveToken(t);
      setToken(t);
      let m: Me;
      try {
        m = await new ApiClient(t).me();
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          setMe(null);
          return { needsSignup: true };
        }
        // Roll back on unexpected failure so a failed switch doesn't strand us.
        if (prevToken) {
          await saveToken(prevToken);
          setToken(prevToken);
        } else {
          await clearToken();
          setToken(null);
        }
        throw e;
      }
      setMe(m);
      void remember(m);
      return { needsSignup: false };
    },
    [remember],
  );

  const loginWithIdentifier = useCallback(
    async (identifier: string, password: string) => {
      const prevToken = await loadToken();
      const { token: t } = await new ApiClient(null).login(identifier, password);
      await saveToken(t);
      setToken(t);
      const m = await fetchMe(t);
      if (!m) {
        if (prevToken) {
          await saveToken(prevToken);
          setToken(prevToken);
        } else {
          await clearToken();
          setToken(null);
        }
        throw new ApiError(0, "login_failed", "login_failed");
      }
    },
    [fetchMe],
  );

  const switchAccount = useCallback(
    (phone: string) => loginWithPhone(phone, ""),
    [loginWithPhone],
  );

  const forgetAccount = useCallback(
    async (phone: string) => {
      const next = await forgetAccountStore(phone);
      setAccounts(next);
      if (me?.user.phone_number === phone) {
        await clearToken();
        setToken(null);
        setMe(null);
      }
    },
    [me],
  );

  const completeSignup = useCallback(
    async (body: SessionCreate) => {
      const otp = token ?? (await loadToken());
      if (!otp) throw new Error("no token");
      const res = await new ApiClient(otp).createSession(body);
      const sessionToken = res.token ?? otp;
      await saveToken(sessionToken);
      setToken(sessionToken);
      await fetchMe(sessionToken);
    },
    [token, fetchMe],
  );

  const refresh = useCallback(async () => {
    if (token) await fetchMe(token);
  }, [token, fetchMe]);

  const logout = useCallback(async () => {
    await clearToken();
    setToken(null);
    setMe(null);
  }, []);

  const value: AuthContextValue = {
    token,
    me,
    loading,
    api,
    authMode: AUTH_MODE,
    accounts,
    loginWithPhone,
    loginWithIdentifier,
    switchAccount,
    forgetAccount,
    completeSignup,
    refresh,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
