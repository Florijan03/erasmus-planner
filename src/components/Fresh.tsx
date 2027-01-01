"use client";

import { Fragment, useLayoutEffect, useState } from "react";

// Next.js keeps a screen's state when the Student leaves it, so a form would
// come back with what was typed (or saved) last time. Wrapped in this, the
// form starts afresh every time its screen is shown again.
// `from` is what the form starts from (its address's values): when it
// changes while the screen stays, as a new Trip from the map for another
// city, the form starts afresh too, not with the last city's name.
export function Fresh({ children, from = "" }: { children: React.ReactNode; from?: string }) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  return <Fragment key={`${visit}:${from}`}>{children}</Fragment>;
}
