"use client";

import { useState } from "react";
import styles from "./bin.module.css";

// Deleting for good can't be undone, so it asks once more.
export function ConfirmPurge({ action, kind, id }: { action: (form: FormData) => Promise<void>; kind: "cost" | "trip" | "category"; id: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={styles.purge} onClick={() => setAsking(true)}>
        Obriši zauvijek
      </button>
    );
  }
  return (
    <form action={action} className={styles.confirm}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <span>Ovo se ne može vratiti.</span>
      <button type="submit" className={styles.purge}>
        Da, obriši
      </button>
      <button type="button" onClick={() => setAsking(false)}>
        Odustani
      </button>
    </form>
  );
}
