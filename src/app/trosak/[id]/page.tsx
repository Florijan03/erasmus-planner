import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent } from "@/lib/auth";
import { getCost, listStayCategories } from "@/lib/costs";
import { getMyStay } from "@/lib/stays";
import { stayMonths } from "@/plan";
import { CostForm } from "../CostForm";

export const metadata = { title: "Trošak · Erasmus planer" };

export default function EditCostPage({ params }: PageProps<"/trosak/[id]">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <EditCost params={params} />
      </Suspense>
    </main>
  );
}

async function EditCost({ params }: Pick<PageProps<"/trosak/[id]">, "params">) {
  const { id } = await params;
  const student = await getCurrentStudent();
  const [stay, categories, cost] = await Promise.all([
    getMyStay(student.id),
    listStayCategories(),
    getCost(id),
  ]);
  if (!stay) redirect("/");
  if (!cost || cost.createdBy !== student.id) notFound();

  return (
    <>
      <Topbar student={student} back />
      <h1 className="title page-title">Uredi trošak</h1>
      <CostForm
        stay={{ ...stay, months: stayMonths(stay.arrivesOn, stay.departsOn) }}
        categories={categories}
        cost={cost}
      />
    </>
  );
}
