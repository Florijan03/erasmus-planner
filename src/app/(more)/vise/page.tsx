import { Suspense } from "react";
import { PanePick } from "@/components/PanePick";

export const metadata = { title: "Više · Erasmus planer" };

// The menu itself is the layout's (see Panes); on a computer this side asks
// to pick from it.
export default function MorePage() {
  return (
    <main className="page">
      <Suspense fallback={null}>
        <PanePick what="more" />
      </Suspense>
    </main>
  );
}
