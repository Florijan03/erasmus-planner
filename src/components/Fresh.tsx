"use client";

import { Fragment, useLayoutEffect, useState } from "react";

// Next.js keeps a screen's state when the Student leaves it, so a form would
// come back with what was typed (or saved) last time. Wrapped in this, the
// form starts afresh every time its screen is shown again.
export function Fresh({ children }: { children: React.ReactNode }) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
