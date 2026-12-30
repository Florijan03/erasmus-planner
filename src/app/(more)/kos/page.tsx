import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { BinScreen } from "./screen";


export default function BinPage({ searchParams }: PageProps<"/kos">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Bin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Bin({ searchParams }: Pick<PageProps<"/kos">, "searchParams">) {
  const student = await getCurrentStudent();
  const [mine, tripCategories, { greska, obavijest }] = await Promise.all([
    loadMyPlan(student),
    listCategories(student, "trip"),
    searchParams,
  ]);
  if (!mine) redirect("/");
  return (
    <BinScreen
      student={student}
      mine={mine}
      tripCategories={tripCategories}
      greska={typeof greska === "string" ? greska : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
