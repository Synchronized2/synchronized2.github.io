import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const trip = readFileSync(new URL("../js/zootopia-trip.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../zootopia.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/zootopia.css", import.meta.url), "utf8");

assert.match(html, /css\/zootopia\.css\?v=22/);
const worker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../js/zootopia.js", import.meta.url), "utf8");
const version = html.match(/js\/zootopia\.js\?v=\d+/)?.[0];
assert.ok(version && worker.includes(version), "page and offline shell must agree");
for(const name of ["drive","sports","streets"]) {
    const ref = trip.match(new RegExp("zootopia-"+name+"\\.js\\?v=\\d+"))?.[0];
    assert.ok(ref, name+" needs a versioned reference");
    assert.ok(worker.includes(ref));
    if(name==="streets")assert.ok(main.includes(ref));
}
assert.doesNotMatch(html, /data-to="garage"/);
assert.match(css, /#trip-wheelhouse[^}]*display:none!important/);
assert.doesNotMatch(css, /#trip-swap[^}]*display:none!important/);
assert.match(trip, /get\("wheelhouse"\)\.hidden=true/);
assert.match(trip, /点击目的地自动行驶　·　到达后全家下车/);
assert.match(trip, /nitro/);
assert.match(trip, /hitDynamic/);
assert.match(trip, /knockout/);
assert.match(trip, /teleportTo/);
assert.doesNotMatch(trip, /notice\("前方有障碍/);
assert.match(trip, /get\("go"\)\.hidden=true/);
assert.match(trip, /get\("look"\)\.hidden=true/);
assert.doesNotMatch(trip, /这里没有通往目的地的宽路/);
assert.doesNotMatch(trip, /路线调整中/);
assert.doesNotMatch(trip,/换房车|家庭房车/);
assert.match(html,/id="trip-boost"/);
assert.match(html,/id="trip-race"/);
assert.match(trip,/cmd===\"race\"&&ride\?\.kind===\"kart\"/);
assert.match(trip,/raceDifficulty/);
assert.match(trip,/setDifficulty/);
assert.match(readFileSync(new URL("../js/zootopia-adventure.js", import.meta.url), "utf8"),/轻松.*挑战/s);
assert.doesNotMatch(html,/开车去露营谷|开车去恐龙岛/);
assert.match(trip,/get\("look"\)\.hidden=!rafting/);
console.log("Automatic driving UI and cache versions passed.");
