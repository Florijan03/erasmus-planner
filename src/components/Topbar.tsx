import Link from "next/link";
import type { Student } from "@/lib/auth";
import { Menu } from "./Menu";

// The top line of every screen, with the secondary ≡ menu.
// On inner screens it starts with a link back to the overview instead of the app name.
export function Topbar({ student, back = false }: { student: Student; back?: boolean }) {
  return (
    <div className="topbar">
      {back ? <Link href="/">← Moj plan</Link> : <span>Erasmus planer</span>}
      <Menu email={student.email} isAdmin={student.isAdmin} />
    </div>
  );
}
