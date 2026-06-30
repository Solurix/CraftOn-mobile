// Persistence for the session token (SecureStore — encrypted at rest) and the
// non-secret remembered-accounts list (AsyncStorage). All async; the auth
// provider hydrates these once on mount.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "crafton.token";
const ACCOUNTS_KEY = "crafton.accounts";

export type RememberedAccount = {
  phone: string;
  displayName: string;
  role: string;
};

export async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function saveToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    /* best-effort */
  }
}

export async function clearToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* best-effort */
  }
}

export async function loadAccounts(): Promise<RememberedAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RememberedAccount[]) : [];
  } catch {
    return [];
  }
}

export async function rememberAccount(
  account: RememberedAccount,
): Promise<RememberedAccount[]> {
  const current = await loadAccounts();
  const next = [account, ...current.filter((a) => a.phone !== account.phone)].slice(
    0,
    5,
  );
  try {
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    /* best-effort */
  }
  return next;
}

export async function forgetAccount(
  phone: string,
): Promise<RememberedAccount[]> {
  const current = await loadAccounts();
  const next = current.filter((a) => a.phone !== phone);
  try {
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    /* best-effort */
  }
  return next;
}
