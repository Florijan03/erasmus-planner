"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { dictionary } from "@/i18n/dictionary";
import { isLanguage } from "@/plan";

// When a screen or a save fails (no connection, the server, a sign-in that
// has run out): what happened, in the Student's language, and the ways on.
export default function Failed({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  // The screens set <html lang> to the Student's language.
  const lang = typeof document === "undefined" ? "hr" : document.documentElement.lang;
  const t = dictionary(isLanguage(lang) ? lang : "hr").failed;
  return (
    <main className="page" role="alert">
      <h1 className="title">{t.title}</h1>
      <p className="hint">{t.text}</p>
      <p>
        <button
          type="button"
          className="btn"
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          {t.retry}
        </button>
      </p>
      <p>
        <Link href="/prijava" className="text-action">
          {t.signIn}
        </Link>
      </p>
    </main>
  );
}
