import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// MapLibre places a marker by its own position: absolute plus a transform. A
// pin that sets its own position slides across the map as it is zoomed.
describe("a pin on a plan's map", () => {
  it("leaves its position to the map", () => {
    const css = readFileSync(new URL("./PlaceMaps.module.css", import.meta.url), "utf8");
    const rules = [...css.matchAll(/(^|\n)\.(item|drop|booked|toBook|done|faint|loose)\s*\{([^}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, , name, body] of rules) expect(body, `.${name}`).not.toMatch(/(^|[\s;])(position|transform|translate)\s*:/);
  });
});
