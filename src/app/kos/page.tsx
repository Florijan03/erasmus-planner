import { redirect } from "next/navigation";
import { Suspense } from "react";
import { displayName } from "@/components/names";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import {
  binContents,
  canPurge,
  formatDate,
  formatMoney,
  restoreCheck,
  type Cost,
} from "@/plan";
import { purge, restore } from "./actions";
import { ConfirmPurge } from "./ConfirmPurge";
import styles from "./bin.module.css";

export const metadata = { title: "Koš · Erasmus planer" };

const ERRORS: Record<string, string> = {
  "putovanje-u-kosu": "Taj trošak je dio putovanja koje je u košu. Vrati cijelo putovanje.",
  "kategorija-u-kosu": "Kategorija tog troška je u košu. Vrati cijelu kategoriju.",
  "nije-uspjelo": "Nije uspjelo. Možda to ne smiješ, ili je već vraćeno. Pokušaj ponovno.",
};

export default function BinPage({ searchParams }: PageProps<"/kos">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam koš…</p>}>
        <Bin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Bin({ searchParams }: Pick<PageProps<"/kos">, "searchParams">) {
  const student = await getCurrentStudent();
  const [mine, tripCategories, { greska }] = await Promise.all([
    loadMyPlan(student),
    listCategories(student.id, "trip"),
    searchParams,
  ]);
  if (!mine) redirect("/");

  const bin = binContents(mine.plan, student);
  const error = typeof greska === "string" ? ERRORS[greska] : undefined;
  const categoryName = (id: string) =>
    tripCategories.find((c) => c.id === id)?.name ?? mine.categoryName(id);
  const nameOf = (id: string | null | undefined) => {
    if (id === student.id) return "ti";
    const email = mine.stay.students.find((s) => s.id === id)?.email;
    return email ? displayName(email) : "drugi student";
  };
  const deleted = (item: { deletedAt?: string | null; deletedBy?: string | null }) =>
    `obrisao/la ${nameOf(item.deletedBy)}, ${formatDate((item.deletedAt ?? "").slice(0, 10))}`;
  const tripName = (cost: Cost) => mine.plan.trips?.find((t) => t.id === cost.tripId)?.name;
  const empty = bin.trips.length === 0 && bin.categories.length === 0 && bin.costs.length === 0;

  return (
    <>
      <Topbar student={student} back />
      <h1 className="title page-title">Koš</h1>
      <p className="page-summary">
        Obrisano čeka ovdje dok ga ne vratiš ili obrišeš zauvijek.
        {student.isAdmin && " Kao administrator vidiš koš svih studenata."}
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {empty && <p className={styles.empty}>Koš je prazan.</p>}

      {bin.trips.length > 0 && (
        <section className={styles.section}>
          <h2>Putovanja</h2>
          <ul className={styles.list}>
            {bin.trips.map(({ trip, costs }) => (
              <li key={trip.id} className={styles.item}>
                <div className={styles.what}>
                  <b>{trip.name}</b>
                  <small>
                    {formatDate(trip.startsOn)} – {formatDate(trip.endsOn)} · {costs.length}{" "}
                    {costs.length === 1 ? "trošak" : "troškova"}
                  </small>
                  <small>{deleted(trip)}</small>
                </div>
                <div className={styles.actions}>
                  <form action={restore}>
                    <input type="hidden" name="kind" value="trip" />
                    <input type="hidden" name="id" value={trip.id} />
                    <button type="submit" className={styles.restore}>
                      Vrati
                    </button>
                  </form>
                  {canPurge({ trip }, student.id) && <ConfirmPurge action={purge} kind="trip" id={trip.id} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bin.categories.length > 0 && (
        <section className={styles.section}>
          <h2>Kategorije</h2>
          <ul className={styles.list}>
            {bin.categories.map(({ category, costs }) => (
              <li key={category.id} className={styles.item}>
                <div className={styles.what}>
                  <b>{category.name}</b>
                  <small>
                    {category.kind === "shared" ? "zajednička" : "osobna"} · {costs.length}{" "}
                    {costs.length === 1 ? "trošak" : "troškova"}
                  </small>
                  <small>{deleted(category)}</small>
                </div>
                <div className={styles.actions}>
                  <form action={restore}>
                    <input type="hidden" name="kind" value="category" />
                    <input type="hidden" name="id" value={category.id} />
                    <button type="submit" className={styles.restore}>
                      Vrati
                    </button>
                  </form>
                  {canPurge({ category }, student.id) && (
                    <ConfirmPurge action={purge} kind="category" id={category.id} />
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className={styles.note}>
            Ako kategoriju obrišeš zauvijek, njezini troškovi ostaju u košu i vraćaju se u „Ostalo”.
          </p>
        </section>
      )}

      {bin.costs.length > 0 && (
        <section className={styles.section}>
          <h2>Troškovi</h2>
          <ul className={styles.list}>
            {bin.costs.map((cost) => {
              const check = restoreCheck(mine.plan, student, { cost });
              return (
                <li key={cost.id} className={styles.item}>
                  <div className={styles.what}>
                    <b>
                      {cost.name} <span className="num">{formatMoney(cost.amount)}</span>
                    </b>
                    <small>
                      {categoryName(cost.categoryId)}
                      {cost.tripId && ` · putovanje ${tripName(cost) ?? ""}`}
                      {cost.sharing === "shared" && " · zajednički"}
                    </small>
                    <small>{deleted(cost)}</small>
                  </div>
                  <div className={styles.actions}>
                    {check.ok ? (
                      <form action={restore}>
                        <input type="hidden" name="kind" value="cost" />
                        <input type="hidden" name="id" value={cost.id} />
                        <button type="submit" className={styles.restore}>
                          Vrati
                        </button>
                      </form>
                    ) : check.reason === "trip-in-bin" ? (
                      <form action={restore} className={styles.tripFirst}>
                        <span>Putovanje je u košu.</span>
                        <input type="hidden" name="kind" value="trip" />
                        <input type="hidden" name="id" value={check.tripId} />
                        <button type="submit" className={styles.restore}>
                          Vrati cijelo putovanje
                        </button>
                      </form>
                    ) : check.reason === "category-in-bin" ? (
                      <form action={restore} className={styles.tripFirst}>
                        <span>Kategorija je u košu.</span>
                        <input type="hidden" name="kind" value="category" />
                        <input type="hidden" name="id" value={check.categoryId} />
                        <button type="submit" className={styles.restore}>
                          Vrati cijelu kategoriju
                        </button>
                      </form>
                    ) : null}
                    {canPurge({ cost }, student.id) && <ConfirmPurge action={purge} kind="cost" id={cost.id} />}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
