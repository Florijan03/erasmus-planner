"use client";

import { useLayoutEffect, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import styles from "./ConfirmButton.module.css";

// A change that does more than it seems (re-splits a Trip's Shared Costs,
// bins a Category with its Costs) asks first and says what it will do. Sits
// inside its form, in place of the submit button.
export function ConfirmButton({
  label,
  note,
  danger = false,
  className,
  children,
}: {
  label: string;
  note: string;
  danger?: boolean;
  className?: string; // the button's own look, when not the plain one
  children?: React.ReactNode; // what the button shows, when not its label (an ✕)
}) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  // Not still asking when the Student comes back to the screen.
  useLayoutEffect(() => () => setAsking(false), []);
  const look = className ?? (danger ? styles.danger : "btn");
  if (!asking) {
    return (
      <button type="button" className={look} aria-label={children ? label : undefined} onClick={() => setAsking(true)}>
        {children ?? label}
      </button>
    );
  }
  return (
    <span className={styles.asking} role="group" aria-label={label}>
      <span>{note}</span>
      <span className={styles.buttons}>
        <button type="submit" className={look}>
          {t.confirmYes(label)}
        </button>
        <button type="button" onClick={() => setAsking(false)}>
          {t.cancel}
        </button>
      </span>
    </span>
  );
}
