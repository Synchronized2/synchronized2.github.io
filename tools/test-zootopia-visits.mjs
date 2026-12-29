// Run with Node 22+. Exercise the same scenes, actions and family formation as the game.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const {openVisit}=await import("../js/zootopia-workshops.js");
const {placesToVisit,fields,atDoor}=await import("../js/zootopia-avenue.js");
const {canWalk}=await import("../js/zootopia-world.js");
const {surrey,signals,sightseeing}=await import("../js/zootopia-transit.js");
const original=new THREE.Group();
const family=["boy","father","mother","sister"].map((id,i)=>{
    const root=new THREE.Group();
    original.add(root);root.position.set(i,0,i+3);
    root.scale.setScalar(.75+i*.124);
    return {id,actor:{root,animate(){}}};
});
const bag=new Map();
globalThis.localStorage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
for(const shop of placesToVisit){
    assert.equal(atDoor(shop).id,shop.id);
    assert.ok(canWalk(shop.x,shop.z));
    assert.ok(!canWalk(shop.x,-8));
}
const keys=[...placesToVisit.map(o=>o.id),...fields.map(([id])=>id)];
for(let mask=0;mask<8;mask++){
    const players=family.filter((v,i)=>!i||mask&(1<<(i-1)));
    for(const id of keys){
        let message="",actions,labels;
        const ui={say(t){message=t;},buttons(names,fn){labels=names;actions=fn;}};
        const {activity,lens,scene,leave}=await openVisit(id,players,ui);
        const step=(x=0,y=0)=>{
            activity.tick(.075,x,y,0,.1,1,lens);
            assert.ok(lens.position.toArray().every(Number.isFinite));
        };
        for(let j=0;j<labels.length;j++){
            actions(j);step();
            for(let k=0;k<150&&message.startsWith("走去");k++)step();
            assert.ok(!message.startsWith("走去"),id+" "+message+" "+mask);
            for(let n=0;n<10;n++)step();
            scene.updateMatrixWorld();
            for(const {actor} of players){
                const base=actor.root.scale.x,scale=actor.root.getWorldScale(new THREE.Vector3());
                assert.ok(scale.toArray().every(s=>Math.abs(s-base)<1e-6));
            }
        }
        if(id==="toys")assert.equal(bag.get("zoo-home-present"),"2");
        for(let n=0;n<20;n++)step(n%2,1);
        leave();
        family.forEach(({actor},i)=>{
            assert.equal(actor.root.parent,original);
            assert.deepEqual(actor.root.position.toArray(),[i,0,i+3]);
        });
    }
}
const car=surrey(original);
assert.equal(car.pedals.length,8);
const lights=signals(car,1.6,-1.5);
lights(true,-1,1,-1);
const bus={g:new THREE.Group()};bus.g.add(new THREE.Group());
const coach=sightseeing();
coach.attach(bus,family);
assert.equal(bus.g.children[0].visible,false);
assert.equal(new Set(family.map(({actor})=>actor.root.position.toArray().join())).size,4);
coach.release();
assert.ok(bus.g.children[0].visible);
console.log("Eight party configurations, 12 visits, shop doors, home toy, bus and quadricycle passed.");
