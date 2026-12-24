"use client";

import { useSyncExternalStore } from "react";
import styles from "./ThemeChoice.module.css";
import { useI18n } from "@/i18n/I18n";
import { THEME_KEY as KEY } from "./theme";

// Light, dark, or following the phone; see ./theme.
type Theme = "system" | "light" | "dark";

function read(): Theme {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
}


export function ThemeChoice() {
  const { t } = useI18n();
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  const choices: [Theme, string, string][] = [
    ["system", ...t.theme.system] as [Theme, string, string],
    ["light", ...t.theme.light] as [Theme, string, string],
    ["dark", ...t.theme.dark] as [Theme, string, string],
  ];

  function choose(next: Theme) {
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      // Storage blocked (private mode): the choice lasts for this visit only.
    }
    apply(next);
    listeners.forEach((listener) => listener());
  }

  return (
    <div className={styles.choices} role="radiogroup" aria-label={t.theme.label}>
      {choices.map(([value, label, hint]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          className={styles.choice}
          onClick={() => choose(value)}
        >
          <span className={`${styles.swatch} ${styles[value]}`} aria-hidden />
          <b>{label}</b>
          <small>{hint}</small>
        </button>
      ))}
    </div>
  );
}

// The name of the theme in use, for a settings row.
export function ThemeName() {
  const { t } = useI18n();
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  return <>{t.theme[theme][0]}</>;
}
