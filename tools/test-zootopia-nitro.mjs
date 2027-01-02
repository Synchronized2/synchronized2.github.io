import assert from "node:assert/strict";
import {createRequire} from "node:module";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const ui=new Map();
function element(id){
    if(!ui.has(id))ui.set(id,{id,children:[],dataset:{},hidden:false,textContent:"",
        classList:{toggle(){}},append(c){this.children.push(c);},setAttribute(){},
        addEventListener(type,fn){this[type]=fn;}});
    return ui.get(id);
}
globalThis.document={createElement:()=>element(Symbol()),getElementById:element};
globalThis.localStorage={setItem(){},getItem(){return null}};
const {createTrip}=await import("../js/zootopia-trip.js");
const {streets}=await import("../js/zootopia-streets.js");
const {buildIsles}=await import("../js/zootopia-isles.js");
const {buildCamp,buildDino}=await import("../js/zootopia-trails.js");
const {canWalk,walkHeight}=await import("../js/zootopia-world.js");
const outside=new THREE.Group();
function person(id){const root=new THREE.Group();outside.add(root);return {id,actor:{root,animate(){}}};}
const boy=person("boy"),family=["father","mother","sister"].map(person);
const scene=new THREE.Scene();scene.add(outside);buildIsles(scene);
const camera=new THREE.PerspectiveCamera(55,1.5,.08,900);
const trip=createTrip({scene,camera,townWalk:canWalk,height:walkHeight,world:{player:boy.actor},notice(){},stamp(){},reset(){}});
boy.actor.root.position.set(-16,0,5.2);
const click=id=>element("trip-ui").click({target:{closest:()=>({id:"trip-"+id,dataset:{}})}});
trip.enter("garage",family);
assert.equal(trip.phase,"drive");
assert.equal(element("trip-boost").hidden,false);
const before=trip.car.position.clone();
click("boost");
assert.equal(element("trip-boost").textContent,"氮气喷射中");
trip.tick(.22,0,1,0,.33,1,0);
assert.ok(trip.car.position.distanceTo(before)>.2,"nitro did not accelerate");
for(let i=0;i<8;i++)trip.tick(.2,0,0,0,.33,1,0);
assert.equal(element("trip-boost").textContent,"氮气加速 ∞");
click("boost");assert.equal(element("trip-boost").textContent,"氮气喷射中");
trip.leave();
assert.equal(element("trip-boost").hidden,true);
// Ambient vehicle knockback has a finite airborne phase and returns to its lane.
const parade={zebra:{x:6.7,p:{z:-3},active:false,tick(){}}};
const traffic=streets(new THREE.Scene(),parade,()=>.41);
const v=traffic.cars[0];
assert.ok(traffic.knockout(v,1,0,12));
assert.ok(v.knocked);
traffic.tick(.1,[],null);assert.ok(v.knocked&&v.knocked.lift>0);
for(let i=0;i<20;i++)traffic.tick(.1,[],null);
assert.equal(v.knocked,null);
assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.z));
console.log("Infinite nitro, repeated activation, UI visibility and vehicle knockback passed.");
