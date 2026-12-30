import assert from "node:assert/strict";
import {createRequire} from "node:module";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const store=new Map();
globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
const {createFriends}=await import("../js/zootopia-pets.js");
const {canWalk,walkHeight}=await import("../js/zootopia-world.js");
const {createFormation}=await import("../js/zootopia-party.js");
const group=["father","mother","sister"].map(id=>({id,actor:{root:new THREE.Group()}}));
const team=createFormation(canWalk,walkHeight);
let friends=createFriends(canWalk,walkHeight);
let ctx={p:new THREE.Vector3(0,0,16.7),yaw:Math.PI,others:group.map(m=>m.actor.root.position)};
team.arrange(group,ctx.p,ctx.yaw,true);
for(const pet of friends.pets){
    assert.ok(friends.spot(pet,ctx,true),pet.kind+" should be reachable at the start");
    assert.ok(!friends.feed(pet,true));
    for(let i=1;i<=3;i++){
        assert.ok(friends.feed(pet));
        assert.ok(!friends.feed(pet),"one bite cannot be counted twice");
        assert.equal(pet.hearts,i);friends.advance(1.25);
        assert.equal(createFriends(canWalk,walkHeight).pets[pet.i].hearts,i);
    }
    assert.ok(!("stay" in pet));
    assert.ok(friends.feed(pet,true));
}
friends=createFriends(canWalk,walkHeight);
assert.ok(friends.pets.every(f=>!("stay" in f)&&f.meals===4));
assert.equal(typeof friends.follow,"undefined");
for(const pet of friends.pets){
    pet.pos=null;
    friends.advance(.5);
    assert.equal(pet.pos,null,pet.kind+" must remain in its own outdoor area");
}
const key=[...store.keys()][0];
store.set(key,'{"兔子":{"hearts":10,"stay":true},"麻雀":{"hearts":1,"stay":true}}');
assert.ok(createFriends(canWalk,walkHeight).pets.every(f=>!("stay" in f)));
store.set(key,"invalid");
assert.ok(createFriends(canWalk,walkHeight).pets.every(f=>!f.hearts));
globalThis.localStorage.setItem=()=>{throw Error("quota");};
assert.ok(friends.feed(friends.pets[0]));
assert.equal(friends.writable,false);
console.log("Food, trust, cooldown, outdoor-only companions and reload passed.");
