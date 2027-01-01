import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const [html,main]=await Promise.all([readFile(new URL("../zootopia.html",import.meta.url),"utf8"),readFile(new URL("../js/zootopia.js",import.meta.url),"utf8")]);
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const refs=new Set([...main.matchAll(/get\("([^"]+)"\)/g)].map(m=>"zoo-"+m[1]));
const direct=new Set([...main.matchAll(/getElementById\("([^"]+)"\)/g)].map(m=>m[1]));
const missing=[...new Set([...refs,...direct])].filter(id=>!ids.has(id)).sort();
assert.deepEqual(missing,[],"zootopia.js references missing DOM ids");
const directory=html.match(/<dialog id="zoo-map-panel"[\s\S]*?<\/dialog>/)?.[0];
assert.ok(directory);
const mapIds=[...directory.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
for(const id of mapIds) assert.equal(html.split('id="'+id+'"').length,2,"duplicate map id "+id);
for (const m of directory.matchAll(/aria-controls="([^"]+)"/g)) assert.ok(ids.has(m[1]));
assert.doesNotMatch(directory,/<canvas|<svg|data-stop/);
assert.doesNotMatch(html,/id="(?:trip-panel|zoo-map-art)"/);
for (const id of main.match(/const startupRequiredIds = \[([^\]]+)\]/)[1].matchAll(/"([^"]+)"/g))
    assert.ok(ids.has("zoo-"+id[1]),"missing startup element "+id[1]);
const data=key=>[...directory.matchAll(new RegExp('data-'+key+'="([^"]+)"','g'))].flatMap(m=>m[1].split(' ')).sort();
const all=(list)=>list.split(" ").sort();
assert.deepEqual(data("places"),all("castle treehouse wheel carousel dock airfield fishing dive tower coaster cups rocket pirate balloon jungle"));
assert.deepEqual(data("drive"),all("home tower camp dino cove range frost future"));
const paths=[];
for (const [file,table] of [["trails","activities"],["adventure","gates"]]) {
    const src=await readFile(new URL("../js/zootopia-"+file+".js",import.meta.url),"utf8");
    const body=src.slice(src.indexOf("export const "+table)).split("};")[0];
    for(const [,id,area] of body.matchAll(/(\w+):\s*\["(\w+)"/g)){
        const region=["camp","range","frost"].includes(area)?"valley":"island";
        const section=directory.split('id="zoo-'+region+'"')[1].split("</section>")[0];
        assert.ok(section.includes('data-trip="'+id+'"'),id+" should be in "+region);
        paths.push(id);
    }
}
assert.equal(paths.length,20);
assert.ok(directory.split('id="zoo-valley"')[1].split("</section>")[0].includes('data-trip="giants"'));
assert.deepEqual(data("trip"),paths.sort(),"All trips and the observation shortcut must appear exactly once");
for(const key of ["giants","previous","species","pause"])assert.ok(ids.has("trip-"+key));
console.log("Town startup, regions, 15 landmarks, 20 activities and 8 driving destinations passed.");
