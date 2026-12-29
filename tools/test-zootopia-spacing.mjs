import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createFormation} from "../js/zootopia-party.js";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const {canWalk,walkHeight,places}=await import("../js/zootopia-world.js");
const {treeClear}=await import("../js/zootopia-roads.js");
const clear=(x,z)=>canWalk(x,z)&&treeClear(x,z,.26);
const group=["father","mother","sister"].map(id=>({id,actor:{root:new THREE.Group()}}));
const layout=createFormation(clear,walkHeight,undefined,undefined,true);
for(const [id,site] of Object.entries(places)){
    const p=new THREE.Vector3(site.x,walkHeight(site.x,site.z),site.z);
    layout.arrange(group,p,0,true);
    const people=group.map(r=>r.actor.root.position);
    const before=people.map(q=>q.clone());
    for(let n=0;n<72;n++){
        layout.arrange(group,p,n*.23);
        for(const r of group)layout.follow(r,group,p,.05);
        for(const [i,q] of people.entries())assert.ok(before[i].distanceTo(q)<.01,id+" orbit moved a stationary follower");
    }
}
console.log("Stationary family at all facility entrances remained stable through repeated turns");

// Turn back into the group on a cramped carousel apron. Mirror the manual
// controller's short swept steps and check for one-frame reversals at rest.
for(const id of ["carousel","wheel","dock","airfield"]){
    const site=places[id],p=new THREE.Vector3(site.x,walkHeight(site.x,site.z),site.z);
    const bodies=group.map(r=>r.actor.root.position);
    layout.arrange(group,p,0,true);
    const velocity=bodies.map(()=>new THREE.Vector3());
    let distance=0;
    for(let n=0;n<300;n++){
        const yaw=.067*n+(n%60>=30?Math.PI:0);
        if(n<240){
            const x=p.x+.10*Math.sin(yaw),z=p.z+.10*Math.cos(yaw);
            if(clear(x,z)&&bodies.every(q=>Math.hypot(q.x-x,q.z-z)>=.64)){
                p.set(x,walkHeight(x,z),z);
                distance+=.1;
            }
        }
        layout.arrange(group,p,yaw);
        for(const [i,r] of group.entries()){
            const q=bodies[i],prev=q.clone();
            layout.follow(r,group,p,1/40);
            const v=q.clone().sub(prev);
            assert.ok(Math.hypot(v.x,v.z)<.17,id+" jumped");
            if(n>278)assert.ok(v.dot(velocity[i])>-.005,id+" oscillating while stopped");
            velocity[i].copy(v);
            for(const other of [...bodies,p])if(q!==other)
                assert.ok(Math.hypot(q.x-other.x,q.z-other.z)>.619,id+" crowded");
        }
    }
    assert.ok(distance>5,id+" could not walk");
    console.log(id,"walked",distance.toFixed(1));
}
