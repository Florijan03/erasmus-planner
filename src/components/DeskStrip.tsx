"use client";

import { useLayoutEffect } from "react";

// A Trip's colour for the band of tiles in the bar across the top on a
// computer, while its screen is open (the screen's own band is hidden there).
export function DeskStrip({ colour }: { colour: string }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--desk-strip", colour);
    return () => {
      root.style.removeProperty("--desk-strip");
    };
  }, [colour]);
  return null;
}
