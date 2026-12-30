import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../js/zootopia.js", import.meta.url), "utf8");
const trip = readFileSync(new URL("../js/zootopia-trip.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../zootopia.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/zootopia.css", import.meta.url), "utf8");

assert.match(app, /camp:\s*\{ name: "森林露营谷"[\s\S]*?x:\s*268\.57[\s\S]*?z:\s*-61\.81/);
assert.match(app, /dino:\s*\{ name: "远古恐龙岛"[\s\S]*?x:\s*465\.75[\s\S]*?z:\s*-26\.23/);
assert.match(app, /const overviewX = 218, overviewZ = 0/);
assert.match(app, /mode==="intro"&&wideOverview[\s\S]*?enterTrip\(nearest\)/);
assert.match(app, /const introOverview = mode === "intro" && wideOverview/);
assert.match(app, /const planOverview = mode === "towerDeck" && overview/);
assert.doesNotMatch(app, /overview && !introOverview/);
assert.match(app, /canvas\.addEventListener\("pointermove"[\s\S]*?event\.preventDefault\(\)/);
assert.match(css, /\.zoo-intro \{[^}]*pointer-events: none/);
assert.match(css, /\.zoo-intro button \{ pointer-events: auto; \}/);
assert.match(app, /outside\([^)]*mode==="intro"&&wideOverview/);
assert.match(trip, /function outside\(visible,p,night=false,overview=false\)/);
assert.match(trip, /land\.visible=visible&&\(overview\|\|p\.x>34\)/);
for (const id of ["camp", "dino", "cove", "range", "frost", "future"])
    assert.match(html, new RegExp(`data-place="${id}"`));

// The default full-island projection must keep every remote destination on
// the canvas before any user drag or zoom.
const projection = { cx: 218, cz: 0, sx: 1.05, sz: 1.67 };
for (const [id, x, z] of [["camp", 268.57, -61.81], ["dino", 465.75, -26.23]]) {
    const px = 420 + (x - projection.cx) * projection.sx;
    const py = 300 + (z - projection.cz) * projection.sz;
    assert.ok(px > 0 && px < 840 && py > 0 && py < 600, `${id} outside overview canvas`);
}
console.log("Full-island overview camera, remote hit targets and labels passed.");
