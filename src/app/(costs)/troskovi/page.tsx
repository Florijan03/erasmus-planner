import { Suspense } from "react";
import { PanePick } from "@/components/PanePick";

// The list itself is the layout's (see Panes); on a computer this side asks
// to pick a Cost from it.
export default function CostsPage() {
  return (
    <main className="page">
      <Suspense fallback={null}>
        <PanePick what="cost" />
      </Suspense>
    </main>
  );
}
