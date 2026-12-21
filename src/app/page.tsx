import Link from "next/link";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { formatDate, formatWholeEuros, monthName, stayMonths } from "@/plan";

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
  const stay = await getMyStay(student.id);

  return (
    <>
      <Topbar student={student} />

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

      {stay ? (
        <section className="stay">
          <h2>{stay.city}</h2>
          <p>
            {formatDate(stay.arrivesOn)} – {formatDate(stay.departsOn)}
          </p>
          <ul className="months">
            {stayMonths(stay.arrivesOn, stay.departsOn).map((month) => (
              <li key={month}>{monthName(month)}</li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="empty">
          <h2>Nema Erasmus boravka</h2>
          <p>
            {student.isAdmin ? (
              <>
                Napravi Erasmus boravak i dodaj studente na <Link href="/admin">admin stranici</Link>.
              </>
            ) : (
              "Administrator te još nije dodao u Erasmus boravak."
            )}
          </p>
        </section>
      )}
    </>
  );
}
