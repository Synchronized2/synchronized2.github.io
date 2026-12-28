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

// Transform the production GLB vertices with the actual seated skeleton.
// The cabin floor and the front edge of a bench must not cut into shoes.
const {readFileSync}=await import("node:fs");
const {parseBoy,boyAnimator}=await import("../js/zootopia-boy.js");
const {sit,seat,vehicle}=await import("../js/zootopia-isles.js");
const {buildRiver}=await import("../js/zootopia-trails.js");
const scene=new THREE.Scene();
const car=vehicle(scene,false),raft=buildRiver(scene);
const pos=new THREE.Vector3();
const models=["boy","father","mother","sister"];
for(const [i,id] of models.entries()){
    const bytes=readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url));
    const model=parseBoy(new Uint8Array(bytes).buffer);
    const pose=boyAnimator(model);
    const actor={root:new THREE.Group()};
    actor.root.add(model.root);
    actor.root.scale.setScalar([1.2,1.8,1.6,.8][i]/model.height);
    const [x,z]=seat(i);
    for(const afloat of [true,false]){
        const base=afloat?raft.boat:car.root;
        const height=afloat?.542:.996+(i>=2?.18:0)+(id==="sister"?.29:id==="boy"?.085:0);
        sit(actor,id,base,x,height,z);
        pose(.1,.1,0,true,0,null,"trip");
        scene.updateMatrixWorld(true);
        const local=base.matrixWorld.clone().invert();
        let lowest=Infinity,front=Infinity;
        actor.root.traverse(o=>{
            if(!o.isSkinnedMesh)return;
            o.skeleton.update();
            for(let j=0;j<o.geometry.attributes.position.count;j++){
                pos.fromBufferAttribute(o.geometry.attributes.position,j);
                o.boneTransform(j,pos);
                pos.applyMatrix4(o.matrixWorld).applyMatrix4(local);
                lowest=Math.min(lowest,pos.y);
                if(pos.y<height-.018)front=Math.min(front,pos.z-z);
            }
        });
        assert.ok(Number.isFinite(lowest)&&lowest>(afloat?.122:.585),id+" shoes below floor "+lowest);
        assert.ok(front>.09,id+" shins cut through seat "+front);
    }
}
console.log("All four seated GLBs clear vehicle and raft footwells.");
