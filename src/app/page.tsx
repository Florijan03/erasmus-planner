import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { getCurrentStudent } from "@/lib/auth";
import { formatWholeEuros } from "@/plan";
import { signOut } from "./auth/actions";

export default function OverviewPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam tvoj plan…</p>}>
        <Overview />
      </Suspense>
    </main>
  );
}

async function Overview() {
  const student = await getCurrentStudent();

  return (
    <>
      <div className="topbar">
        <span>Erasmus planer</span>
        <details className="menu">
          <summary aria-label="Izbornik">≡</summary>
          <div className="menu-panel">
            <div className="who">{student.email}</div>
            <form action={signOut}>
              <button type="submit">Odjava</button>
            </form>
          </div>
        </details>
      </div>

      <div className="hero">
        <div className="hero-text">
          <h1 className="title">Tvoj plan</h1>
          <p>Još nema troškova.</p>
        </div>
        <div className="fruit">
          <Orange size={150} leaf />
          <div className="fruit-label">
            <small>trebaš</small>
            <b className="num">{formatWholeEuros(0)}</b>
          </div>
        </div>
      </div>

      <section className="empty">
        <h2>Nema Erasmus boravka</h2>
        <p>
          {student.isAdmin
            ? "Uskoro ćeš ovdje moći napraviti Erasmus boravak i dodati studente."
            : "Administrator te još nije dodao u Erasmus boravak."}
        </p>
      </section>
    </>
  );
}
