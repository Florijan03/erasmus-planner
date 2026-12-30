import { cookies } from "next/headers";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { LANGUAGE_COOKIE } from "@/i18n/cookie";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { isLanguage } from "@/plan";
import { chooseSignInLanguage, signInWithGoogle } from "../auth/actions";
import styles from "./prijava.module.css";

// Before sign-in the language is the one last chosen on this device (a
// cookie set here or in Postavke), else Croatian.
const LANGUAGES = [
  ["hr", "Hrvatski"],
  ["en", "English"],
] as const;

export default function SignInPage({ searchParams }: PageProps<"/prijava">) {
  return (
    <main className={`page ${styles.signIn}`}>
      <Orange size={140} leaf />
      <Suspense>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignIn({ searchParams }: Pick<PageProps<"/prijava">, "searchParams">) {
  const [{ greska, email }, cookieStore] = await Promise.all([searchParams, cookies()]);
  const chosen = cookieStore.get(LANGUAGE_COOKIE)?.value;
  const lang = isLanguage(chosen) ? chosen : "hr";
  const t = dictionary(lang);
  const refused = greska === "nije-pozvan";
  const error =
    refused && typeof email === "string" && email
      ? t.signIn.notInvitedAs(email.slice(0, 200))
      : typeof greska === "string"
        ? t.signIn.errors[greska]
        : undefined;
  // The note stays when the language changes.
  const back = typeof greska === "string" ? `?${new URLSearchParams({ greska, ...(typeof email === "string" && { email }) })}` : "";

  return (
    <I18nProvider lang={lang}>
      <h1 className="title">{t.appName}</h1>
      <p className={styles.lead}>{t.signIn.lead}</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <form action={signInWithGoogle}>
        <button type="submit" className={styles.google}>
          {refused ? t.signIn.otherAccount : t.signIn.google}
        </button>
      </form>
      <p className={styles.note}>{t.signIn.note}</p>
      <form action={chooseSignInLanguage} className={styles.languages} aria-label={t.signIn.language}>
        <input type="hidden" name="back" value={back} />
        {LANGUAGES.map(([code, label]) => (
          <button key={code} type="submit" name="language" value={code} lang={code} aria-pressed={code === lang}>
            {label}
          </button>
        ))}
      </form>
    </I18nProvider>
  );
}
