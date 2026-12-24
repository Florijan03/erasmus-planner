import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { displayName } from "@/components/names";
import { Orange } from "@/components/Orange";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import {
  canDeleteTrip,
  canEditCost,
  formatDate,
  formatMoney,
  formatWholeEuros,
  liveTrips,
  monthName,
  stayMonths,
  tripView,
  type CostLine,
} from "@/plan";
import { changeParticipants, deleteTrip, updateTrip } from "../actions";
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
  const [{ id }, { greska, obavijest }] = await Promise.all([params, searchParams]);
  const student = await getCurrentStudent();
  const [mine, tripCategories] = await Promise.all([
    loadMyPlan(student),
    listCategories(student.id, "trip"),
  ]);
  if (!mine) redirect("/");
  if (!liveTrips(mine.plan).some((t) => t.id === id)) notFound();

  const view = tripView(mine.plan, student.id, id);
  const { trip } = view;
  const names = new Map(tripCategories.map((c) => [c.id, c.name]));
  const error = typeof greska === "string" ? TRIP_ERRORS[greska] : undefined;
  const shared = trip.participantIds.length > 1;
  const isCreator = trip.createdBy === student.id;
  const notOnTrip = mine.stay.students.filter((s) => !trip.participantIds.includes(s.id));
  const resetCount = Number(obavijest) || 0;
  const nameOf = (id: string) => {
    if (id === student.id) return "ti";
    const email = mine.stay.students.find((s) => s.id === id)?.email;
    return email ? displayName(email) : "drugi student";
  };

  // How a Cost on this Trip is paid, in a few words.
  const label = ({ cost }: CostLine) => {
    if (cost.sharing === "shared") return "zajednički · tvoj udio";
    if (cost.sharing === "per-person") return `po osobi · ${formatMoney(cost.amount)} svatko`;
    if (cost.createdBy !== student.id) return `osobni · ${nameOf(cost.createdBy)}`;
    return cost.isPrivate ? "privatni · vidiš samo ti" : shared ? "osobni · tvoj" : null;
  };

  return (
    <>
      <Topbar student={student} back />

      <div className="hero">
        <div className="hero-text">
          <h1 className="title">{trip.name}</h1>
          <p>
            {formatDate(trip.startsOn)} – {formatDate(trip.endsOn)}
            <br />
            {stayMonths(mine.stay.arrivesOn, mine.stay.departsOn).includes(view.month) ? (
              `ulazi u ${monthName(view.month)}`
            ) : (
              <span className="outside-tag">izvan boravka: promijeni datume ili ga obriši</span>
            )}
          </p>
          {shared && (
            <p className={styles.people}>
              Idu: {trip.participantIds.map(nameOf).join(", ")}
              <br />
              Cijelo putovanje: <b className="num">{formatMoney(view.total)}</b>
            </p>
          )}
        </div>
        <div className="fruit">
          <Orange size={120} leaf />
          <div className="fruit-label">
            <small>{shared ? "tvoj dio" : "putovanje"}</small>
            <b className="num">{formatWholeEuros(view.myTotal)}</b>
          </div>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {resetCount > 0 && (
        <p className={styles.notice} role="status">
          {resetCount === 1
            ? "Jedan zajednički trošak imao je posebnu podjelu i sada je opet podijeljen jednako."
            : `${resetCount} zajednička troška imala su posebnu podjelu i sada su opet podijeljena jednako.`}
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
                {category.costs.map((line) => {
                  const body = (
                    <>
                      <span>
                        {line.cost.name}
                        {label(line) && <small className={styles.label}>{label(line)}</small>}
                      </span>
                      <span className="num">{formatMoney(line.myAmount)}</span>
                    </>
                  );
                  return (
                    <li key={line.cost.id}>
                      {canEditCost(line.cost, student.id, [trip]) ? (
                        <Link href={`/trosak/${line.cost.id}`}>{body}</Link>
                      ) : (
                        <div className={styles.static}>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      <section className={styles.who}>
        <h2>Tko ide</h2>
        <ul className={styles.whoList}>
          {trip.participantIds.map((id) => (
            <li key={id}>
              <span>
                {nameOf(id)}
                {id === trip.createdBy && <small> · napravio/la putovanje</small>}
              </span>
              {isCreator && id !== trip.createdBy && (
                <form action={changeParticipants}>
                  <input type="hidden" name="tripId" value={trip.id} />
                  <input type="hidden" name="change" value="remove" />
                  <input type="hidden" name="studentId" value={id} />
                  <button type="submit" className={styles.danger}>
                    Makni
                  </button>
                </form>
              )}
              {!isCreator && id === student.id && (
                <form action={changeParticipants}>
                  <input type="hidden" name="tripId" value={trip.id} />
                  <input type="hidden" name="change" value="leave" />
                  <button type="submit" className={styles.danger}>
                    Napusti putovanje
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {isCreator && notOnTrip.length > 0 && (
          <form action={changeParticipants} className={styles.addPeople}>
            <input type="hidden" name="tripId" value={trip.id} />
            <input type="hidden" name="change" value="add" />
            {notOnTrip.map((s) => (
              <label key={s.id}>
                <input type="checkbox" name="studentId" value={s.id} />
                <span>{displayName(s.email)}</span>
              </label>
            ))}
            <button type="submit" className="btn">
              Dodaj na putovanje
            </button>
          </form>
        )}
        {(isCreator ? trip.participantIds.length > 1 || notOnTrip.length > 0 : true) && (
          <p className={styles.hint}>
            Kad se sudionici promijene, zajednički troškovi dijele se jednako na sve, troškovi po osobi
            vrijede za svakoga, a osobni troškovi onoga tko ode idu u njegov Koš.
          </p>
        )}
      </section>

      <details className={styles.edit}>
        <summary>Uredi putovanje</summary>
        <TripForm action={updateTrip} stay={mine.stay} trip={trip} viewerId={student.id} submitLabel="Spremi" />
        {canDeleteTrip(trip, student.id) ? (
          <form action={deleteTrip} className={styles.delete}>
            <input type="hidden" name="tripId" value={trip.id} />
            <span className={styles.hint}>
              Putovanje i svi njegovi troškovi idu u Koš, odakle ih možeš vratiti.
            </span>
            <button type="submit" className={styles.danger}>
              Premjesti u koš
            </button>
          </form>
        ) : (
          <p className={styles.hint}>Obrisati ga može samo {nameOf(trip.createdBy)}, jer ga je napravio/la.</p>
        )}
      </details>

      <Link href={`/trosak/novi?putovanje=${trip.id}`} className="add-cost" aria-label="Dodaj trošak putovanja">
        +
      </Link>
    </>
  );
}
