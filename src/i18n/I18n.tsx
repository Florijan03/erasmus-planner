"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { Language } from "@/plan";
import { dictionary, type Dictionary } from "./dictionary";

const I18nContext = createContext<{ lang: Language; t: Dictionary }>({ lang: "hr", t: dictionary("hr") });

// Gives the client components on a screen the Student's language.
export function I18nProvider({ lang, children }: { lang: Language; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <I18nContext.Provider value={{ lang, t: dictionary(lang) }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
