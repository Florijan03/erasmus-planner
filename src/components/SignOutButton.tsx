"use client";

import { signOut } from "@/app/auth/actions";
import { useI18n } from "@/i18n/I18n";
import { forgetOfflineCopies } from "./OfflineSupport";

// Signs out, first deleting the screens kept for offline use.
export function SignOutButton({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <form action={signOut} onSubmit={forgetOfflineCopies}>
      <button type="submit" className={className}>
        {t.menu.signOut}
      </button>
    </form>
  );
}
