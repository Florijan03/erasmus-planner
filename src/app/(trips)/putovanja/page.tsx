import { Suspense } from "react";
import { PanePick } from "@/components/PanePick";

// The Trips themselves are the layout's (see Panes); on a computer this side
// asks to pick a Trip.
export default function TripsPage() {
  return (
    <main className="page">
      <Suspense fallback={null}>
        <PanePick what="trip" />
      </Suspense>
    </main>
  );
}
