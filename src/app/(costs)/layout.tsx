import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Panes } from "@/components/Panes";
import { getCurrentStudent } from "@/lib/auth";
import { loadMyPlan } from "@/lib/my-plan";
import { CostsScreen } from "./troskovi/screen";

// Moji troškovi, kept beside a Cost and its forms on a computer (see Panes).
export default function CostsLayout({ children }: LayoutProps<"/">) {
  return (
    <Panes
      kind="costs"
      list={
        <main className="page">
          <Suspense fallback={<p className="skeleton">…</p>}>
            <Costs />
          </Suspense>
        </main>
      }
    >
      {children}
    </Panes>
  );
}

async function Costs() {
  const student = await getCurrentStudent();
  const mine = await loadMyPlan(student);
  if (!mine) redirect("/");
  return <CostsScreen student={student} mine={mine} />;
}
