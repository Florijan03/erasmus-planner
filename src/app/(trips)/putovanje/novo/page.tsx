import { Fresh } from "@/components/Fresh";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { listTrips } from "@/lib/trips";
import { otherTrips } from "@/components/tripColor";
import { createTrip } from "../actions";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { TripForm } from "../TripForm";
import styles from "../trip.module.css";


export default function NewTripPage({ searchParams }: PageProps<"/putovanje/novo">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <NewTrip searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewTrip({ searchParams }: Pick<PageProps<"/putovanje/novo">, "searchParams">) {
  const student = await getCurrentStudent();
  const [stay, { greska, mjesto, lat, lng, stavka, stavkaLat, stavkaLng }] = await Promise.all([getMyStay(student.id), searchParams]);
  // ?mjesto=&lat=&lng=: a place tapped on the map; the Trip goes there.
  const place =
    typeof mjesto === "string" && mjesto.trim() && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? { name: mjesto.trim().slice(0, 200), lat: Number(lat), lng: Number(lng) }
      : undefined;
  // ?stavka=&stavkaLat=&stavkaLng=: a place tapped on the map, for the new Trip's plan.
  const item =
    typeof stavka === "string" && stavka.trim() && Number.isFinite(Number(stavkaLat)) && Number.isFinite(Number(stavkaLng))
      ? { name: stavka.trim().slice(0, 200), lat: Number(stavkaLat), lng: Number(stavkaLng) }
      : undefined;
  if (!stay) redirect("/");
  const trips = await listTrips(stay.id);
  const t = dictionary(student.language);
  const error = typeof greska === "string" ? t.trip.errors[greska] : undefined;

  return (
    <I18nProvider lang={student.language}>
      <Topbar student={student} back={BACK_TRIPS} />
      <h1 className="title page-title">{t.trip.newTitle}</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <Fresh>
        <TripForm
          action={createTrip}
          stay={stay}
          viewerId={student.id}
          lang={student.language}
          submitLabel={t.trip.create}
          place={place}
          item={item}
          otherTrips={otherTrips(trips)}
        />
      </Fresh>
    </I18nProvider>
  );
}
