// Where a menu opened from a button goes on screen, top to bottom: under the
// button when it fits above `floor` (the bottom of the screen less the tab
// bar), else over it when it fits under the top, else as low as it fits.
export function menuTop(button: { top: number; bottom: number }, height: number, floor: number, gap = 2, ceiling = 8): number {
  if (button.bottom + gap + height <= floor) return button.bottom + gap;
  if (button.top - gap - height >= ceiling) return button.top - gap - height;
  return Math.max(ceiling, floor - height);
}
