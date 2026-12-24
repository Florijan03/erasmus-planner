import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { createTrip } from "../actions";
import { TRIP_ERRORS, TripForm } from "../TripForm";
import styles from "../trip.module.css";

export const metadata = { title: "Novo putovanje · Erasmus planer" };

export default function NewTripPage({ searchParams }: PageProps<"/putovanje/novo">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <NewTrip searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewTrip({ searchParams }: Pick<PageProps<"/putovanje/novo">, "searchParams">) {
  const student = await getCurrentStudent();
  const [stay, { greska }] = await Promise.all([getMyStay(student.id), searchParams]);
  if (!stay) redirect("/");
  const error = typeof greska === "string" ? TRIP_ERRORS[greska] : undefined;

  return (
    <>
      <Topbar student={student} back={BACK_TRIPS} />
      <h1 className="title page-title">Novo putovanje</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <TripForm action={createTrip} stay={stay} viewerId={student.id} submitLabel="Napravi putovanje" />
    </>
  );
}
