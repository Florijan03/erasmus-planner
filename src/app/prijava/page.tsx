import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { signInWithGoogle } from "../auth/actions";
import styles from "./prijava.module.css";

const ERRORS: Record<string, string> = {
  "nije-pozvan":
    "Ova aplikacija je privatna, a tvoj e-mail nije na popisu pozvanih. Javi se administratoru.",
  prijava: "Prijava nije uspjela. Pokušaj ponovno.",
};

export default function SignInPage({ searchParams }: PageProps<"/prijava">) {
  return (
    <main className={`page ${styles.signIn}`}>
      <Orange size={140} leaf />
      <h1 className="title">Erasmus planer</h1>
      <p className={styles.lead}>Planiraj troškove svog Erasmus boravka.</p>

      <Suspense>
        <ErrorMessage searchParams={searchParams} />
      </Suspense>

      <form action={signInWithGoogle}>
        <button type="submit" className={styles.google}>
          Prijavi se Google računom
        </button>
      </form>
      <p className={styles.note}>Samo za pozvane studente.</p>
    </main>
  );
}

async function ErrorMessage({
  searchParams,
}: {
  searchParams: PageProps<"/prijava">["searchParams"];
}) {
  const { greska } = await searchParams;
  const message = typeof greska === "string" ? ERRORS[greska] : undefined;
  if (!message) return null;
  return (
    <p role="alert" className={styles.error}>
      {message}
    </p>
  );
}
