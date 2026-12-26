"use client";

import { useRef } from "react";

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
