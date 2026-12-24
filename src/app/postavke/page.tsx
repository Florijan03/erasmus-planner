import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { SettingsScreen } from "./screen";

export const metadata = { title: "Postavke · Erasmus planer" };

export default function SettingsPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  return <SettingsScreen student={await getCurrentStudent()} />;
}
