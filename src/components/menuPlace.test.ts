import { describe, expect, it } from "vitest";
import { menuTop } from "./menuPlace";

describe("a menu by its button", () => {
  const button = { top: 400, bottom: 440 };

  it("opens under it when there is room", () => {
    expect(menuTop(button, 200, 780)).toBe(442);
  });

  it("opens over it when there is no room under it", () => {
    expect(menuTop(button, 360, 780)).toBe(38);
  });

  it("near the top, over the bar of days, it still opens whole on screen", () => {
    expect(menuTop({ top: 120, bottom: 160 }, 300, 780)).toBe(162);
    expect(menuTop({ top: 700, bottom: 740 }, 300, 780)).toBe(398);
  });

  it("taller than either side, sits as low as it fits, never off the top", () => {
    expect(menuTop(button, 600, 780)).toBe(180);
    expect(menuTop(button, 900, 780)).toBe(8);
  });
});
