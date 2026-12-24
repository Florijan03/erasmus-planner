import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getMyStay } from "@/lib/stays";
import { stayMonths } from "@/plan";
import { CostForm } from "../CostForm";

export const metadata = { title: "Novi trošak · Erasmus planer" };

export default function NewCostPage() {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <NewCost />
      </Suspense>
    </main>
  );
}

async function NewCost() {
  const student = await getCurrentStudent();
  const [stay, categories] = await Promise.all([getMyStay(student.id), listCategories(student.id)]);
  if (!stay) redirect("/");

  return (
    <>
      <Topbar student={student} back />
      <h1 className="title page-title">Novi trošak</h1>
      <CostForm
        stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
        categories={categories}
        students={stay.students}
        viewerId={student.id}
      />
    </>
  );
}
