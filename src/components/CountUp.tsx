"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney, type Language } from "@/plan";

// An amount that counts to its new value when it changes (a Cost added or
// taken away), instead of jumping; as it is the first time it shows.
export function CountUp({ cents, lang }: { cents: number; lang: Language }) {
  const [shown, setShown] = useState(cents);
  const from = useRef(cents);
  useEffect(() => {
    const start = from.current;
    from.current = cents;
    if (start === cents || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(cents);
      return;
    }
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - began) / 650);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (cents - start) * eased));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [cents]);
  return <>{formatMoney(shown, lang)}</>;
}
