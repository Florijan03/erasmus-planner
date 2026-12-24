"use client";

import { useSyncExternalStore } from "react";
import styles from "./Menu.module.css";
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

const CHOICES: [Theme, string][] = [
  ["system", "Kao mobitel"],
  ["light", "Svijetla"],
  ["dark", "Tamna"],
];

export function ThemeChoice() {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);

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
    <div className={styles.theme} role="radiogroup" aria-label="Tema">
      <span>Tema</span>
      <div className={styles.themeChoices}>
        {CHOICES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => choose(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
