import Link from "next/link";
import type { Student } from "@/lib/auth";
import { Menu } from "./Menu";

// The top line of every screen, with the secondary ≡ menu.
// On inner screens it starts with a link back to the overview instead of the app name.
export function Topbar({
  student,
  back = false,
  label = "Erasmus planer",
}: {
  student: Student;
  back?: boolean;
  label?: string;
}) {
  return (
    <div className="topbar">
      {back ? <Link href="/">← Moj plan</Link> : <span>{label}</span>}
      <Menu email={student.email} isAdmin={student.isAdmin} />
    </div>
  );
}
