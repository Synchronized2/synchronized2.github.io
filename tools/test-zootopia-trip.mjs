// Node 22+ · real Three scene graph and game controls without a WebGL context.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const ui=new Map();
function element(id){
    if(!ui.has(id))ui.set(id,{id,children:[],dataset:{},style:{},textContent:"",
        classList:{toggle(){}},append(child){this.children.push(child);},setAttribute(){},
        addEventListener(type,fn){this[type]=fn;}});
    return ui.get(id);
}
globalThis.document={createElement:()=>element(Symbol()),getElementById:element};
const store=new Map();
globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
const {createTrip}=await import("../js/zootopia-trip.js");
const {road,ground,buildIsles,tau}=await import("../js/zootopia-isles.js");
const {buildCamp,buildDino,activities,taskInfo,loadPack}=await import("../js/zootopia-trails.js");
const outside=new THREE.Group();
const map=buildIsles(new THREE.Scene());
buildCamp(map.pads.camp);buildDino(map.pads.dino);
for(let i=0;i<2048;i++)for(const lane of [-4.18,0,4.18]){
    const {x,z}=road(i*tau/2048,lane);
    assert.ok(ground(x,z)&&map.clear(x,z,.05),"road blocked "+i);
}
function person(id){
    const root=new THREE.Group();outside.add(root);
    root.scale.setScalar(id==="sister"?.43:.83);
    return {id,actor:{root,animate(){}}};
}
const camera=new THREE.PerspectiveCamera(55,1.55,.08,900);
const boy=person("boy"),family=["father","mother","sister"].map(person);
const trip=createTrip({camera,world:{player:boy.actor},notice(){},stamp(){},reset(){}});
const click=(id,dataset={})=>element("trip-ui").click({target:{closest:()=>({id:"trip-"+id,dataset})}});
const go=()=>click("go"), visit=trail=>click("",{trail});
const dt=.1;
let team;
function tick(n=1,x=0,y=0) {
    for(let i=0;i<n;i++){
        trip.tick(dt,x,y,i*.23,.33,1,0);
        assert.ok(Number.isFinite(camera.position.length()));
        const taken=[];
        for(const {actor:{root}} of team){
            const p=root.getWorldPosition(new THREE.Vector3());
            assert.ok(taken.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>.6),"overlap "+p.toArray());
            if(root.parent===trip.scene)assert.ok(map.clear(p.x,p.z,.29),"invalid foot "+p.toArray());
            taken.push(p);
        }
    }
}
for(let mask=0;mask<8;mask++){
    const guests=family.filter((r,i)=>mask&(1<<i));
    team=[boy,...guests];
    trip.enter("garage",guests);tick(12,.5,1);
    assert.ok(!element("trip-dest").hidden);
    click("",{to:"camp"});tick(88);
    assert.ok(element("trip-dest").hidden);
    if(!mask){
        visit("cook");go();tick();
        assert.equal(loadPack().meals,0);
    }
    for(const id of Object.keys(activities)){
        if(id==="feed"){
            click("swap");click("awning");tick();go();
            click("",{to:"dino"});tick(164);
            assert.ok(element("trip-dest").hidden);
        }
        visit(id);tick();
        const info=taskInfo(id,loadPack());
        assert.ok(!info.need);
        assert.equal(element("trip-go").textContent,info.name);
        for(let i=0;i<info.hits;i++){go();tick(15);}
        if(id==="raft")tick(250,1);
        else {
            assert.equal(element("trip-go").textContent,"回到步道");
            go();tick(16,.3,1);
        }
    }
    trip.leave();
    for(const r of team){
        assert.equal(r.actor.root.parent,outside);
        assert.equal(r.actor.root.scale.x,r.id==="sister"?.43:.83);
    }
}
const bag=loadPack();
assert.equal(bag.meals,8);assert.equal(bag.babies,8);assert.equal(bag.wood,35);
console.log("Twin islands: 6144 road samples, 8 family combinations, 10 activities, backpack and return passed.");
