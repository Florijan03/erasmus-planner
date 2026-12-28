import { I18nProvider } from "@/i18n/I18n";
import { findCurrentStudent } from "@/lib/auth";
import { DeskBarView } from "./DeskBarView";

// The bar across the top on a computer (see DeskBarView), for a signed-in
// Student only.
export async function DeskBar() {
  const student = await findCurrentStudent();
  if (!student || student === "not-invited") return null;
  return (
    <I18nProvider lang={student.language}>
      <DeskBarView name={student.name} email={student.email} isAdmin={student.isAdmin} />
    </I18nProvider>
  );
}
