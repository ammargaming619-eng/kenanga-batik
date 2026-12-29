"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getDictionary,
  getRouteTitle,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";

const STORAGE_KEY = "kenanga-lang";

interface LanguageContextValue {
  lang: Locale;
  isEn: boolean;
  dict: Dictionary;
  setLang: (next: Locale) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}

export default function LanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const [lang, setLangState] = useState<Locale>("id");

  // Hydration-safe read from localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "id") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, []);

  // Keep <html lang> and document.title synchronized on language or route change,
  // and guard against Next.js streaming metadata overwriting document.title after reload.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const expectedTitle = getRouteTitle(pathname, lang);
    const syncHead = () => {
      if (document.documentElement.lang !== lang) {
        document.documentElement.lang = lang;
      }
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };
    syncHead();
    const timer = window.setTimeout(syncHead, 120);
    const observer = new MutationObserver(() => {
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [lang, pathname]);

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Locale = prev === "id" ? "en" : "id";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isEn: lang === "en",
      dict: getDictionary(lang),
      setLang,
      toggleLang,
    }),
    [lang, setLang, toggleLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
