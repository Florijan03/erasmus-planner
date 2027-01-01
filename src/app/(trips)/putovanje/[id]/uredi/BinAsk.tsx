"use client";

import { useLayoutEffect, useState } from "react";
import styles from "../../trip.module.css";

// "Premjesti u Koš" under the form: a quiet red link that, pressed, asks in
// its own line what goes with the Trip, with the button that sends the form.
export function BinAsk({ label, note, yes, no }: { label: string; note: string; yes: string; no: string }) {
  const [asking, setAsking] = useState(false);
  // Not still asking when the Student comes back to the screen.
  useLayoutEffect(() => () => setAsking(false), []);
  if (!asking)
    return (
      <button type="button" className={styles.binLink} onClick={() => setAsking(true)}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />
        </svg>
        {label}
      </button>
    );
  return (
    <span className={styles.binAsk} role="group" aria-label={label}>
      <span>{note}</span>
      <button type="submit" className={styles.binYes} autoFocus>
        {yes}
      </button>
      <button type="button" className={styles.binNo} onClick={() => setAsking(false)}>
        {no}
      </button>
    </span>
  );
}
