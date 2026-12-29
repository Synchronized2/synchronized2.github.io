// All four approaches use the real blockers, including rotated mainland pads.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const {places,canWalk,stumpAt}=await import("../js/zootopia-world.js");
const {airfield}=await import("../js/zootopia-flight.js");
const {activities,buildCamp,buildDino}=await import("../js/zootopia-trails.js");
const {gates,decorate}=await import("../js/zootopia-adventure.js");
const {buildIsles}=await import("../js/zootopia-isles.js");
const {townSites,trailSites,selection,guide,edge}=await import("../js/zootopia-access.js");
const {createFormation}=await import("../js/zootopia-party.js?v=5");
const {treeClear}=await import("../js/zootopia-roads.js?v=2");
const {buildIsland}=await import("../js/zootopia-island.js");
buildIsland(new THREE.Group(),{seasons:{surface(){}},batch(){},mesh(){},group(){return new THREE.Group()}});
const {pads,clear}=buildIsles(new THREE.Scene());
buildCamp(pads.camp);buildDino(pads.dino);
for(const k of new Set(Object.values(gates).map(g=>g[0])))decorate(k,pads[k]);
const trails={...activities,...gates};
const shift={sub:3.1,fish:1.99,tent:3.78,cabin:3.78,raft:2.65,feed:1.36};
const spots=Object.fromEntries(Object.entries(trails).map(([id,[area,,x,z]])=>[id,pads[area].pos(x,z+(shift[id]||1.97))]));
let checks=0,bad=0;
for(const [sites,pass] of [[townSites(places,airfield),(x,z)=>canWalk(x,z)&&!stumpAt(x,z)&&treeClear(x,z,.26)],[trailSites(trails,pads,spots),clear]]){
    for(const s of sites){
        const choose=selection(sites);
        assert.ok(pass(s.gate.x,s.gate.z),s.id+" gate blocked");
        assert.equal(choose.update(s.gate,0),s.id);
        const family=createFormation(pass,()=>0,pass===clear?[]:undefined);
        const party=["father","mother","sister"].map(id=>({id,actor:{root:new THREE.Group()}}));
        for(let side=0;side<4;side++){
            let p;
            for(const offset of [0,.18,-.18,.33,-.33,.52,-.52,.68,-.68]){
                const a=side*Math.PI/2+offset;
                for(let r=.85;r<s.r+s.w+s.d+s.reach;r+=.22){
                    const q={x:s.x+Math.cos(a)*r,z:s.z+Math.sin(a)*r};
                    if(edge(q,s)>.64&&edge(q,s)<s.reach&&pass(q.x,q.z)){p=q;break;}
                }
                if(p)break;
            }
            // The lake side of the boat is water. Use the outer end of its north pier.
            if(s.id==="dock"&&side===0)p={x:11,z:13};
            if(!p){console.error(s.id,"missing side",side);bad++;continue;}
            choose.update(p,1);
            for(let i=0;i<sites.length&&choose.current?.id!==s.id;i++)choose.cycle();
            assert.equal(choose.current?.id,s.id);
            family.arrange(party,p,side*Math.PI/2,true);
            const nav=guide(pass,pass,()=>{});
            nav.start(p,s.gate,s.id);
            let arrived;
            for(let n=0;n<1500&&nav.goal;n++){
                const result=nav.advance(p,.05,party);
                arrived=result?.arrived;
                family.arrange(party,p,result?.yaw||0);
                for(const r of party)family.follow(r,party,p,.05);
                assert.ok(pass(p.x,p.z),s.id+" crossed blocker");
            }
            if(!arrived){console.error("no path",s.id,side,p);bad++;}
            else{
                family.arrange(party,p,side*Math.PI/2,true);
                const taken=[p];
                for(const r of party){
                    const v=r.actor.root.position;
                    assert.ok(r.slot&&pass(v.x,v.z),s.id+" unsafe "+r.id);
                    assert.ok(taken.every(q=>Math.hypot(v.x-q.x,v.z-q.z)>.8),s.id+" overlapping family");
                    taken.push(v);
                }
                checks++;
            }
        }
    }
}
console.log(checks,"approaches passed,",bad,"failures");
assert.equal(bad,0);
