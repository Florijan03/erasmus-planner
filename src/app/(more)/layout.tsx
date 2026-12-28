import { Suspense } from "react";
import { Panes } from "@/components/Panes";
import { getCurrentStudent } from "@/lib/auth";
import { MoreScreen } from "./vise/screen";

// Više as a menu on the left of its pages on a computer (see Panes).
export default function MoreLayout({ children }: LayoutProps<"/">) {
  return (
    <Panes
      kind="more"
      list={
        <main className="page">
          <Suspense fallback={<p className="skeleton">…</p>}>
            <More />
          </Suspense>
        </main>
      }
    >
      {children}
    </Panes>
  );
}

async function More() {
  return <MoreScreen student={await getCurrentStudent()} />;
}
