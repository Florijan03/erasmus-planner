"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const FORMS = new Set(["novi", "novo", "uredi"]);

type Props = {
  kind: "costs" | "trips" | "more";
  list: ReactNode;
  shown?: "index" | "detail" | "form"; // for the previews, which have no layout
  children: ReactNode;
};

// Troškovi, Putovanja and Više on a computer: the list stays on the left
// while the chosen Cost, Trip or page opens on the right, and a form opens
// as a dialog over both. On a phone only one of the two shows at a time:
// the list on its own screen, anything else on its own.
// Which side shows depends on the address, known only at request time.
export function Panes(props: Props) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="skeleton">…</p>
        </main>
      }
    >
      <ChosenPanes {...props} />
    </Suspense>
  );
}

function ChosenPanes({ kind, list, shown, children }: Props) {
  const segments = useSelectedLayoutSegments();
  const at = shown ?? (segments.length <= 1 ? "index" : FORMS.has(segments[segments.length - 1]) ? "form" : "detail");
  return (
    <div className="panes" data-kind={kind} data-at={at}>
      <div className="pane-list">{list}</div>
      <div className="pane-main">{children}</div>
    </div>
  );
}
