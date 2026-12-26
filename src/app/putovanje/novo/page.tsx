import { Fresh } from "@/components/Fresh";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BACK_TRIPS, Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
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
  const [stay, { greska }] = await Promise.all([getMyStay(student.id), searchParams]);
  if (!stay) redirect("/");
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
        <TripForm action={createTrip} stay={stay} viewerId={student.id} lang={student.language} submitLabel={t.trip.create} />
      </Fresh>
    </I18nProvider>
  );
}
