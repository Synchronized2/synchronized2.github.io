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
    friends.stay(pet,true);
    assert.ok(!friends.feed(pet));
    assert.ok(friends.feed(pet,true));
}
friends=createFriends(canWalk,walkHeight);
assert.ok(friends.pets.every(f=>f.stay&&f.meals===4));
friends.pets.forEach(f=>friends.stay(f,false));
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
let count=0;
for(const [x,z] of [[0,16.7],[-16,5.2],[-30,3],[0,8],[95,-19.5]]){
    ctx.p.set(x,0,z);
    for(let i=0;i<50;i++){
        ctx.yaw+=.14;
        team.arrange(group,ctx.p,ctx.yaw,true);
        const taken=[];
        for(const f of friends.pets){
            friends.follow(f,ctx,.065);
            const q=f.pos;
            if(!q)continue;
            count++;
            assert.ok(canWalk(q.x,q.z)&&gap(q,ctx.p)>=f.reach+.38);
            assert.ok(ctx.others.every(o=>gap(o,q)>=f.reach+.42));
            assert.ok(taken.every(o=>gap(o.pos,q)>=f.reach+o.reach+.1));
            taken.push(f);
        }
    }
}
assert.ok(count>640);
const vehicle={x:124,z:-19.5};
ctx={p:{x:124,z:-17.15},yaw:1.2,away:true,others:[],
    trip:{pass(x,z){return Math.abs(z+19.5)<4.02&&gap({x,z},vehicle)>2.15;}}};
for(const f of friends.pets){
    friends.follow(f,ctx,.12);
    assert.ok(f.pos&&ctx.trip.pass(f.pos.x,f.pos.z));
}
const key=[...store.keys()][0];
store.set(key,'{"兔子":{"hearts":10,"stay":true},"麻雀":{"hearts":1,"stay":true}}');
assert.ok(!createFriends(canWalk,walkHeight).pets.some(f=>f.stay));
store.set(key,"invalid");
assert.ok(createFriends(canWalk,walkHeight).pets.every(f=>!f.hearts));
globalThis.localStorage.setItem=()=>{throw Error("quota");};
assert.ok(friends.feed(friends.pets[0]));
assert.equal(friends.writable,false);
console.log("Food, trust, cooldown, adoption, reload, bridge parking and "+count+" safe companion positions passed.");
