"use client";

import { useEffect, useRef } from "react";

// A sheet from the bottom (the dialog around the handle) follows the finger
// from its handle: pulled far enough down it closes. Pulled up it grows, and
// far enough opens the full screen (`onExpand`); without one, pulling up does
// nothing.
export function useDragToClose(onClose: () => void, onExpand?: () => void) {
  const drag = useRef<{ sheet: HTMLElement; startY: number; height: number; dy: number } | null>(null);
  const reset = () => {
    drag.current?.sheet.style.removeProperty("transform");
    drag.current?.sheet.style.removeProperty("min-height");
    drag.current = null;
  };
  return {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      const sheet = e.currentTarget.closest<HTMLElement>('[role="dialog"]');
      if (!sheet) return;
      drag.current = { sheet, startY: e.clientY, height: sheet.offsetHeight, dy: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d) return;
      d.dy = e.clientY - d.startY;
      if (d.dy >= 0) {
        d.sheet.style.removeProperty("min-height");
        d.sheet.style.transform = `translate(-50%, ${d.dy}px)`;
      } else if (onExpand) {
        d.sheet.style.removeProperty("transform");
        d.sheet.style.minHeight = `${d.height - d.dy}px`;
      } else {
        d.dy = 0;
      }
    },
    onPointerUp() {
      const d = drag.current;
      if (d && d.dy > 80) {
        onClose();
      } else if (d && onExpand && d.dy < -100) {
        // Grows to the whole screen while the full screen loads.
        d.sheet.style.minHeight = "100dvh";
        drag.current = null;
        onExpand();
        return;
      }
      reset();
    },
    onPointerCancel: reset,
  };
}

// The same pull by touch anywhere on the sheet, not only its handle: down
// closes once the sheet is scrolled to its top, up opens the full screen
// where there is one. Fields, buttons, links and maps keep their own touch.
export function useSheetTouch(
  sheet: React.RefObject<HTMLElement | null>,
  onClose: () => void,
  onExpand?: () => void,
  shown = true, // a sheet that comes and goes
) {
  const actions = useRef({ onClose, onExpand });
  useEffect(() => {
    actions.current = { onClose, onExpand };
  });
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let start: { y: number; height: number; atTop: boolean } | null = null;
    let dy = 0;
    const reset = () => {
      el.style.removeProperty("transform");
      el.style.removeProperty("min-height");
      start = null;
      dy = 0;
    };
    const down = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (e.touches.length !== 1 || target.closest("input, textarea, select, button, a, [contenteditable], .maplibregl-map")) {
        start = null;
        return;
      }
      start = { y: e.touches[0].clientY, height: el.offsetHeight, atTop: el.scrollTop <= 0 };
      dy = 0;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      dy = e.touches[0].clientY - start.y;
      if (dy > 0 && start.atTop) {
        e.preventDefault();
        el.style.removeProperty("min-height");
        el.style.transform = `translate(-50%, ${dy}px)`;
      } else if (dy < 0 && actions.current.onExpand && start.atTop) {
        e.preventDefault();
        el.style.removeProperty("transform");
        el.style.minHeight = `${start.height - dy}px`;
      } else {
        start = null; // an ordinary scroll
      }
    };
    const up = () => {
      if (!start) return;
      if (dy > 80) actions.current.onClose();
      else if (dy < -100 && actions.current.onExpand) {
        el.style.minHeight = "100dvh";
        start = null;
        actions.current.onExpand();
        return;
      }
      reset();
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", reset);
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", reset);
    };
  }, [sheet, shown]);
}
