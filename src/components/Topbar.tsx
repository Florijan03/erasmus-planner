import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import type { Student } from "@/lib/auth";

// The top line of every screen, with the secondary ≡ menu.
// On inner screens it starts with a link back to the overview instead of the app name.
export function Topbar({ student, back = false }: { student: Student; back?: boolean }) {
  return (
    <div className="topbar">
      {back ? <Link href="/">← Moj plan</Link> : <span>Erasmus planer</span>}
      <details className="menu">
        <summary aria-label="Izbornik">≡</summary>
        <div className="menu-panel">
          <div className="who">{student.email}</div>
          <Link href="/">Moj plan</Link>
          {student.isAdmin && <Link href="/admin">Admin</Link>}
          <form action={signOut}>
            <button type="submit">Odjava</button>
          </form>
        </div>
      </details>
    </div>
  );
}
