"use client";

import { useLayoutEffect, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import styles from "./bin.module.css";

// Deleting for good can't be undone, so it asks once more.
export function ConfirmPurge({ action, kind, id }: { action: (form: FormData) => Promise<void>; kind: "cost" | "trip" | "category"; id: string }) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  // Not still asking when the Student comes back to the Bin.
  useLayoutEffect(() => () => setAsking(false), []);
  if (!asking) {
    return (
      <button type="button" className={styles.purge} onClick={() => setAsking(true)}>
        {t.bin.purge}
      </button>
    );
  }
  return (
    <form action={action} className={styles.confirm}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <span>{t.bin.cannotUndo}</span>
      <button type="submit" className={styles.purge}>
        {t.bin.purgeYes}
      </button>
      <button type="button" onClick={() => setAsking(false)}>
        {t.cancel}
      </button>
    </form>
  );
}
