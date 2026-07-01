// JSON-typed AsyncStorage helpers with cross-component sync — the mobile analog
// of the web app's localStorage store.
//
// Several Phase-1 conveniences (saved searches, job templates, favourite
// workers, drafts) are kept on the device until the backend grows server-backed
// equivalents. All such keys live under the `crafton:` prefix. AsyncStorage is
// async, so `useStoredState` starts from `fallback`, hydrates in an effect, and
// re-reads when any instance writes (a module-level emitter, since there are no
// cross-tab `storage` events on a phone). Persistence is best-effort.
import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const KEY = {
  savedSearches: "crafton:saved-searches",
  jobTemplates: "crafton:job-templates",
  jobDraft: "crafton:job-draft",
  favoriteWorkers: "crafton:favorite-workers",
  chatTemplates: "crafton:chat-templates",
} as const;

// In-process pub/sub so sibling hook instances re-read after any write.
type Sub = (key: string) => void;
const subs = new Set<Sub>();
function emit(key: string) {
  for (const fn of subs) fn(key);
}

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export async function writeJSON<T>(key: string, value: T): Promise<void> {
  try {
    if (value == null) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* best-effort */
  }
  emit(key);
}

// useState mirror backed by AsyncStorage. Hydrates once on mount and stays in
// sync across instances. `set` accepts a value or updater, like useState.
export function useStoredState<T>(
  key: string,
  fallback: T,
): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(fallback);
  const valueRef = useRef<T>(fallback);
  valueRef.current = value;
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    let active = true;
    void readJSON<T>(key, fallback).then((v) => {
      if (active) setValue(v);
    });
    const onChange = (changed: string) => {
      if (changed === keyRef.current) {
        void readJSON<T>(keyRef.current, fallback).then((v) => {
          if (active) setValue(v);
        });
      }
    };
    subs.add(onChange);
    return () => {
      active = false;
      subs.delete(onChange);
    };
    // fallback is intentionally not a dep — callers pass a stable literal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback((next: T | ((prev: T) => T)) => {
    const resolved =
      typeof next === "function" ? (next as (p: T) => T)(valueRef.current) : next;
    valueRef.current = resolved;
    setValue(resolved);
    void writeJSON(keyRef.current, resolved);
  }, []);

  return [value, set];
}
