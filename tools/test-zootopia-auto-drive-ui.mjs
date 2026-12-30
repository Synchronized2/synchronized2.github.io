import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const trip = readFileSync(new URL("../js/zootopia-trip.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../zootopia.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/zootopia.css", import.meta.url), "utf8");

assert.match(html, /css\/zootopia\.css\?v=21/);
assert.match(html, /js\/zootopia\.js\?v=94/);
assert.doesNotMatch(html, /data-to="garage"/);
assert.match(css, /#trip-wheelhouse[^}]*display:none!important/);
assert.match(css, /#trip-swap[^}]*display:none!important/);
assert.match(trip, /get\("wheelhouse"\)\.hidden=true/);
assert.match(trip, /点击目的地自动行驶　·　到达后全家下车/);
assert.match(trip, /const fresh=automaticFallback\(p,bays\[target\]\)/);
assert.doesNotMatch(trip, /notice\("前方有障碍/);
assert.match(trip, /function routeClear\(x,z,r=rv\?3\.04:2\.74\)/);
assert.match(trip, /function automaticFallback\(start,end\)/);
assert.match(trip, /get\("go"\)\.hidden=true/);
assert.match(trip, /get\("look"\)\.hidden=true/);
assert.doesNotMatch(trip, /这里没有通往目的地的宽路/);
assert.doesNotMatch(trip, /路线调整中/);
console.log("Automatic family driving UI and obstacle recovery passed.");
