import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { SettingsScreen } from "./screen";

export const metadata = { title: "Postavke · Erasmus planer" };

export default function SettingsPage({ searchParams }: PageProps<"/postavke">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Settings({ searchParams }: Pick<PageProps<"/postavke">, "searchParams">) {
  const [student, { greska, spremljeno }] = await Promise.all([getCurrentStudent(), searchParams]);
  return (
    <SettingsScreen
      student={student}
      greska={typeof greska === "string" ? greska : undefined}
      spremljeno={typeof spremljeno === "string" ? spremljeno : undefined}
    />
  );
}
