import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { formatDate, formatMoney, formatWholeEuros, monthName, tripView } from "@/plan";
import { deleteTrip, updateTrip } from "../actions";
import { TRIP_ERRORS, TripForm } from "../TripForm";
import styles from "../trip.module.css";

export const metadata = { title: "Putovanje · Erasmus planer" };

export default function TripPage({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam putovanje…</p>}>
        <TripScreen params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function TripScreen({ params, searchParams }: PageProps<"/putovanje/[id]">) {
  const [{ id }, { greska }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const [mine, tripCategories] = await Promise.all([
    loadMyPlan(student),
    listCategories(student.id, "trip"),
  ]);
  if (!mine) redirect("/");
  if (!mine.plan.trips?.some((t) => t.id === id)) notFound();

  const view = tripView(mine.plan, student.id, id);
  const { trip } = view;
  const names = new Map(tripCategories.map((c) => [c.id, c.name]));
  const error = typeof greska === "string" ? TRIP_ERRORS[greska] : undefined;

  return (
    <>
      <Topbar student={student} back />

      <div className="hero">
        <div className="hero-text">
          <h1 className="title">{trip.name}</h1>
          <p>
            {formatDate(trip.startsOn)} – {formatDate(trip.endsOn)}
            <br />
            ulazi u {monthName(view.month)}
          </p>
        </div>
        <div className="fruit">
          <Orange size={120} leaf />
          <div className="fruit-label">
            <small>putovanje</small>
            <b className="num">{formatWholeEuros(view.myTotal)}</b>
          </div>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <section className={styles.section}>
        {view.categories.length === 0 ? (
          <p className={styles.hint}>Još nema troškova. Dodaj prijevoz, smještaj, hranu… zelenim gumbom +.</p>
        ) : (
          view.categories.map((category) => (
            <div key={category.categoryId} className={styles.category}>
              <div className={styles.row}>
                <span>{names.get(category.categoryId) ?? "Ostalo"}</span>
                <b className="num">{formatMoney(category.total)}</b>
              </div>
              <span className={styles.bar}>
                <i style={{ width: `${(category.total / Math.max(1, view.myTotal)) * 100}%` }} />
              </span>
              <ul className={styles.costs}>
                {category.costs.map((line) => (
                  <li key={line.cost.id}>
                    <Link href={`/trosak/${line.cost.id}`}>
                      <span>{line.cost.name}</span>
                      <span className="num">{formatMoney(line.myAmount)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <details className={styles.edit}>
        <summary>Uredi putovanje</summary>
        <TripForm action={updateTrip} stay={mine.stay} trip={trip} submitLabel="Spremi" />
        <form action={deleteTrip} className={styles.delete}>
          <input type="hidden" name="tripId" value={trip.id} />
          <label>
            <input type="checkbox" name="confirm" required />
            <span>Obriši putovanje zajedno sa svim njegovim troškovima.</span>
          </label>
          <button type="submit" className={styles.danger}>
            Obriši putovanje
          </button>
        </form>
      </details>

      <Link href={`/trosak/novi?putovanje=${trip.id}`} className="add-cost" aria-label="Dodaj trošak putovanja">
        +
      </Link>
    </>
  );
}
