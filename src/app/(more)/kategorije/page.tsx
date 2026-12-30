import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { loadMyPlan } from "@/lib/my-plan";
import { getMyStay } from "@/lib/stays";
import { categoryUsage } from "@/plan";
import { CategoriesScreen } from "./screen";


export default function CategoriesPage({ searchParams }: PageProps<"/kategorije">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Categories searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Categories({ searchParams }: Pick<PageProps<"/kategorije">, "searchParams">) {
  const student = await getCurrentStudent();
  const [{ greska, obavijest, id }, categories, stay, mine] = await Promise.all([
    searchParams,
    listCategories(student),
    getMyStay(student.id),
    loadMyPlan(student),
  ]);
  const usage = mine ? categoryUsage(mine.plan, student.id) : {};
  return (
    <CategoriesScreen
      student={student}
      categories={categories}
      stay={stay}
      usage={usage}
      greska={typeof greska === "string" ? greska : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
      binnedId={typeof id === "string" ? id : undefined}
    />
  );
}
