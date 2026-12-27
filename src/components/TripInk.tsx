import type { CSSProperties, ReactNode } from "react";

// A Trip's screens take its colour: everything blue (--tile: headings,
// links, buttons, the tab bar) turns the Trip's colour.
export function TripInk({ colour, children }: { colour?: string; children: ReactNode }) {
  if (!colour) return children;
  return (
    <div className="trip-ink" style={{ "--trip": colour } as CSSProperties}>
      {children}
    </div>
  );
}
