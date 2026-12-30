"use client";

import { useEffect, useState } from "react";
import styles from "./Toast.module.css";

// A short note at the bottom of the screen after something is done ("Spremljeno
// · Najam sobe", "U Košu · Vrati"), kept while the app moves to the next
// screen: the Toaster sits in the root layout, which stays.
export type Toast = { text: string; action?: { label: string; run: () => void } };

const listeners = new Set<(toast: Toast | null) => void>();

export function showToast(toast: Toast) {
  for (const listener of listeners) listener(toast);
}

export function Toaster() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    listeners.add(setToast);
    return () => {
      listeners.delete(setToast);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    // Longer when there is something to undo.
    const id = setTimeout(() => setToast(null), toast.action ? 6000 : 2600);
    return () => clearTimeout(id);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className={styles.toast} role="status">
      <span>{toast.text}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action!.run();
            setToast(null);
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
