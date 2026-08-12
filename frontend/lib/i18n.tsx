"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Lang, translations } from "./translations";

interface I18nContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  toggle: () => void;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

function getNested(obj: any, path: string): string | undefined {
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("ticketwise-lang") as Lang | null;
    if (saved === "en" || saved === "es") {
      setLangState(saved);
    } else {
      const browser = navigator.language.slice(0, 2);
      if (browser === "es") setLangState("es");
    }
  }, []);

  const setLang = useCallback((newLang: Lang) => {
    setLangState(newLang);
    if (typeof window !== "undefined") {
      localStorage.setItem("ticketwise-lang", newLang);
    }
  }, []);

  const t = useCallback(
    (key: string) => {
      const value = getNested(translations[lang], key);
      return value ?? getNested(translations.en, key) ?? key;
    },
    [lang]
  );

  const toggle = useCallback(() => {
    setLang(lang === "en" ? "es" : "en");
  }, [lang, setLang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t, toggle }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
