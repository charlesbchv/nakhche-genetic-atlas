"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import ru from "@/locales/ru.json";
import de from "@/locales/de.json";
import ja from "@/locales/ja.json";

export type Locale = "en" | "fr" | "ru" | "de" | "ja";

export const LOCALES: { code: Locale; label: string; name: string }[] = [
  { code: "en", label: "EN", name: "EN — English" },
  { code: "fr", label: "FR", name: "FR — Français" },
  { code: "ru", label: "RU", name: "RU — Русский" },
  { code: "de", label: "DE", name: "DE — Deutsch" },
  { code: "ja", label: "JP", name: "JP — 日本語" }
];

const translations: Record<Locale, any> = { en, fr, ru, de, ja };

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatDate: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = "nakh_language";

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && ["en", "fr", "ru", "de", "ja"].includes(saved)) {
        setLocaleState(saved);
      }
    } catch {
      /* localStorage blocked or unavailable */
    }
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem(STORAGE_KEY, newLocale);
      document.cookie = `${STORAGE_KEY}=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const keys = key.split(".");
      
      let val: any = translations[locale];
      for (const k of keys) {
        if (val && typeof val === "object" && k in val) {
          val = val[k];
        } else {
          val = undefined;
          break;
        }
      }

      // Fallback to English if missing in current locale
      if (val === undefined && locale !== "en") {
        let fallbackVal: any = translations["en"];
        for (const k of keys) {
          if (fallbackVal && typeof fallbackVal === "object" && k in fallbackVal) {
            fallbackVal = fallbackVal[k];
          } else {
            fallbackVal = undefined;
            break;
          }
        }
        val = fallbackVal;
      }

      if (typeof val !== "string") {
        return key;
      }

      if (params) {
        Object.entries(params).forEach(([pKey, pValue]) => {
          val = (val as string).replace(new RegExp(`\\{${pKey}\\}`, "g"), String(pValue));
        });
      }

      return val as string;
    },
    [locale]
  );

  const formatDate = useCallback(
    (date: Date | string | number, options?: Intl.DateTimeFormatOptions): string => {
      const d = new Date(date);
      if (Number.isNaN(d.getTime())) return "—";
      const localeCode = locale === "ja" ? "ja-JP" : locale === "ru" ? "ru-RU" : locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : "en-US";
      const defaultOpts: Intl.DateTimeFormatOptions = options ?? { year: "numeric", month: "short", day: "numeric" };
      return new Intl.DateTimeFormat(localeCode, defaultOpts).format(d);
    },
    [locale]
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions): string => {
      if (typeof value !== "number" || Number.isNaN(value)) return "0";
      const localeCode = locale === "ja" ? "ja-JP" : locale === "ru" ? "ru-RU" : locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : "en-US";
      return new Intl.NumberFormat(localeCode, options).format(value);
    },
    [locale]
  );

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t, formatDate, formatNumber }}>
      <div style={!mounted ? { visibility: "visible" } : undefined}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

export const useTranslation = () => {
  const { t, locale, setLocale, formatDate, formatNumber } = useLanguage();
  return { t, locale, setLocale, formatDate, formatNumber };
};
