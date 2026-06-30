// Lightweight i18n for the mobile app. Reuses the SAME message catalogs as the
// web app (messages/ja.json + en.json, English keys, ja default, en full —
// parity enforced by scripts/check-i18n-parity.mjs and a unit test).
//
// Supports dotted keys (`jobs.detailTitle`) and simple ICU-style `{param}`
// interpolation, which is all the catalogs use. Locale choice persists in
// AsyncStorage; first run defaults to ja (per ADR 0008) unless the device is
// clearly English.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";

import ja from "../../messages/ja.json";
import en from "../../messages/en.json";

export type Locale = "ja" | "en";
type Catalog = Record<string, unknown>;
const CATALOGS: Record<Locale, Catalog> = { ja, en };
const LOCALE_KEY = "crafton.locale";

function lookup(catalog: Catalog, key: string): string | undefined {
  const value = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[part];
    return undefined;
  }, catalog);
  return typeof value === "string" ? value : undefined;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export type TFunction = (key: string, params?: Record<string, string | number>) => string;

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TFunction;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectDefault(): Locale {
  try {
    const first = getLocales()[0]?.languageCode;
    return first === "en" ? "en" : "ja";
  } catch {
    return "ja";
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ja");

  useEffect(() => {
    let active = true;
    (async () => {
      const stored = (await AsyncStorage.getItem(LOCALE_KEY)) as Locale | null;
      if (!active) return;
      setLocaleState(stored === "en" || stored === "ja" ? stored : detectDefault());
    })();
    return () => {
      active = false;
    };
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    void AsyncStorage.setItem(LOCALE_KEY, next);
  }, []);

  const t = useCallback<TFunction>(
    (key, params) => {
      const template =
        lookup(CATALOGS[locale], key) ?? lookup(CATALOGS.en, key) ?? key;
      return interpolate(template, params);
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

// Convenience: just the translate function.
export function useT(): TFunction {
  return useI18n().t;
}
