// A stable per-device id (persisted in SecureStore) plus a human label derived
// from the platform. Sent as X-Device-Id / X-Device-Name so the API can list
// and revoke devices — same contract as the web client.
//
// SecureStore is async, but the API request path needs the id synchronously, so
// we hydrate once at startup (`initDevice`) into a module cache that the sync
// getters read. Until hydration completes the getters return null (the very
// first request after a cold start is auth bootstrap, which tolerates this).
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "crafton.device";
const NAME_KEY = "crafton.device.name";

let cachedId: string | null = null;
let cachedName: string | null = null;

function randomId(): string {
  // SecureStore keys are device-local; a v4-ish random string is plenty.
  const rnd = () => Math.random().toString(16).slice(2);
  return `dev-${rnd()}${rnd()}`;
}

function computeName(): string {
  const os =
    Platform.OS === "ios" ? "iOS" : Platform.OS === "android" ? "Android" : "Device";
  const version = Platform.Version ? ` ${Platform.Version}` : "";
  return `CRAFT-ON · ${os}${version}`;
}

// Load (or create) the persisted device identity. Call once before the first
// authenticated request; safe to call repeatedly.
export async function initDevice(): Promise<void> {
  if (cachedId) return;
  try {
    let id = await SecureStore.getItemAsync(KEY);
    if (!id) {
      id = randomId();
      await SecureStore.setItemAsync(KEY, id);
    }
    cachedId = id;

    let name = await SecureStore.getItemAsync(NAME_KEY);
    if (!name) {
      name = computeName();
      await SecureStore.setItemAsync(NAME_KEY, name);
    }
    cachedName = name;
  } catch {
    // SecureStore can be unavailable in some environments (e.g. tests) — fall
    // back to an in-memory id so requests still carry a stable header per run.
    cachedId = cachedId ?? randomId();
    cachedName = cachedName ?? computeName();
  }
}

export function getDeviceId(): string | null {
  return cachedId;
}

export function getDeviceName(): string | null {
  return cachedName;
}

// Forget the current device id so the next request enrolls a fresh device.
// Used after a device_revoked response.
export async function rotateDeviceId(): Promise<void> {
  cachedId = null;
  cachedName = null;
  try {
    await SecureStore.deleteItemAsync(KEY);
    await SecureStore.deleteItemAsync(NAME_KEY);
  } catch {
    /* best-effort */
  }
}
