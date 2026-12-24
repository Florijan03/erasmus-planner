import { cookies } from "next/headers";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { LANGUAGE_COOKIE } from "@/i18n/cookie";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { isLanguage } from "@/plan";
import { signInWithGoogle } from "../auth/actions";
import styles from "./prijava.module.css";

// Before sign-in the language is the one last chosen on this device
// (a cookie set in Postavke), else Croatian.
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
  const [{ greska }, cookieStore] = await Promise.all([searchParams, cookies()]);
  const chosen = cookieStore.get(LANGUAGE_COOKIE)?.value;
  const lang = isLanguage(chosen) ? chosen : "hr";
  const t = dictionary(lang);
  const error = typeof greska === "string" ? t.signIn.errors[greska] : undefined;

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
          {t.signIn.google}
        </button>
      </form>
      <p className={styles.note}>{t.signIn.note}</p>
    </I18nProvider>
  );
}
