import { I18nProvider } from "@/i18n/I18n";
import { findCurrentStudent } from "@/lib/auth";
import { getMyStay } from "@/lib/stays";
import { listTrips } from "@/lib/trips";
import { tripsToPick } from "./tripColor";
import { DeskBarView } from "./DeskBarView";

// The bar across the top on a computer (see DeskBarView), for a signed-in
// Student only.
export async function DeskBar() {
  const student = await findCurrentStudent();
  if (!student || student === "not-invited") return null;
  // The Student's Trips, for a Trip Cost under "Dodaj".
  const stay = await getMyStay(student.id);
  const trips = stay ? (await listTrips(stay.id)).filter((trip) => trip.participantIds.includes(student.id)) : [];
  return (
    <I18nProvider lang={student.language}>
      <DeskBarView name={student.name} email={student.email} isAdmin={student.isAdmin} trips={tripsToPick(trips)} />
    </I18nProvider>
  );
}
