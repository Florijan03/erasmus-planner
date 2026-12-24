import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { MoreScreen } from "./screen";

export const metadata = { title: "Više · Erasmus planer" };

export default function MorePage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <More />
      </Suspense>
    </main>
  );
}

async function More() {
  return <MoreScreen student={await getCurrentStudent()} />;
}
