import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getMyStay } from "@/lib/stays";
import { CategoriesScreen } from "./screen";

export const metadata = { title: "Kategorije · Erasmus planer" };

export default function CategoriesPage({ searchParams }: PageProps<"/kategorije">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam kategorije…</p>}>
        <Categories searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Categories({ searchParams }: Pick<PageProps<"/kategorije">, "searchParams">) {
  const student = await getCurrentStudent();
  const [{ greska, obavijest }, categories, stay] = await Promise.all([
    searchParams,
    listCategories(student.id),
    getMyStay(student.id),
  ]);
  return (
    <CategoriesScreen
      student={student}
      categories={categories}
      stay={stay}
      greska={typeof greska === "string" ? greska : undefined}
      obavijest={typeof obavijest === "string" ? obavijest : undefined}
    />
  );
}
