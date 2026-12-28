// Run from the repository with Node 22+ using node tools/test-zootopia-party.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createFormation, sail } from "../js/zootopia-party.js?v=3";
const THREE = createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window = { THREE };
const { canWalk, walkHeight, places, dockPoint, inLake } = await import("../js/zootopia-world.js");
const { airfield } = await import("../js/zootopia-flight.js?v=7");
for (const [dx, dz] of [
    [0, 0],
    [0.31, 2],
    [0.31, -2],
    [-1.5, 1],
    [1.66, 0],
]) {
    assert.ok(!canWalk(airfield.parkX + dx, airfield.runwayZ + dz), "inside parked plane");
}
assert.ok(canWalk(places.airfield.x, places.airfield.z), "boarding point blocked");
const { arrange, follow } = createFormation(canWalk, walkHeight);
const group = ["father", "mother", "sister"].map((id) => ({ id, actor: { root: new THREE.Group() } }));
function assertFormation(p, label) {
    const taken = [p];
    for (const r of group) {
        const q = r.actor.root.position;
        assert.ok(r.slot, label + " missing slot " + r.id);
        assert.ok(canWalk(q.x, q.z), label + " stranded " + r.id);
        assert.equal(q.y, walkHeight(q.x, q.z));
        assert.ok(
            taken.every((a) => Math.hypot(a.x - q.x, a.z - q.z) > 0.65),
            label + " shared spot " + r.id,
        );
        taken.push(q);
    }
}
for (const [id, p] of Object.entries(places)) {
    for (let i = 0; i < 24; i++) {
        const yaw = (i * Math.PI) / 12;
        arrange(group, p, yaw, true);
        assertFormation(p, id + " " + i);
    }
}
// A legal spot can still put a parent directly between the camera and the child.
for (const [id, yaw] of [
    ["dock", -0.094],
    ["dock", -0.93],
    ["fishing", -1.18],
    ["dive", -1.16],
]) {
    const p = places[id];
    arrange(group, p, yaw + Math.PI, true);
    for (const { slot } of group.slice(0, 2)) {
        const dx = slot.x - p.x,
            dz = slot.z - p.z;
        const depth = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        assert.ok(depth < 0.01 || Math.abs(lateral) >= 0.7, id + " sightline blocked");
    }
}
const bridge = { x: 0, z: 12 };
arrange(group, bridge, Math.PI, true);
for (let k = 0; k < 210; k++) {
    bridge.z -= 0.04;
    arrange(group, bridge, Math.PI);
    for (const r of group) follow(r, group, bridge, 1 / 60);
    assertFormation(bridge, "bridge " + k);
}
// Compare feet against the actual top faces, independently of canWalk.
assert.equal(walkHeight(places.pirate.x, places.pirate.z), 0.142);
assert.equal(walkHeight(places.tower.x, places.tower.z), 0.26);
assert.equal(walkHeight(places.carousel.x, places.carousel.z), 0.124);
arrange(group, places.pirate, Math.PI, true);
for (const person of group) assert.equal(person.actor.root.position.y, 0.142);
assert.ok(!canWalk(13.36, 2.75), "Ferris wheel rail");
assert.ok(!canWalk(places.carousel.x + 0.25, places.carousel.z + 0.78), "carousel post");
console.log("All 15 destinations, 24 headings and 210 bridge steps passed.");
function navigate(p, yaw, speed, dt, manual, steps) {
    for (let i = 0; i < steps; i++) {
        const result = sail(
            p,
            yaw,
            speed,
            dt,
            manual ? Math.sin(i * 0.019) : 0,
            manual ? 1 : 0,
            !manual,
            dockPoint,
            inLake,
        );
        yaw += result.turn;
        speed = result.speed;
        // Conservative hull bounds in boat coordinates. Check both banks at
        // each frame and the actual outer edge of every wooden deck.
        for (const dx of [-0.98, 0, 0.98])
            for (const dz of [-1.83, 0, 2.08]) {
                const x = p.x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
                    z = p.z + dz * Math.cos(yaw) - dx * Math.sin(yaw);
                assert.ok(inLake(x, z), "hull on shore " + JSON.stringify({ p, x, z }));
                assert.ok(x > 8.83 && (x > 11.44 || (z > 13.96 && z < 17.22)), "hull intersects jetty");
            }
        if (result.arrived) return;
    }
    assert.ok(manual, "return failed " + JSON.stringify(p));
    navigate(p, yaw, speed, dt, false, 1000);
}
for (const dt of [1 / 60, 0.048, 0.08]) {
    navigate({ ...dockPoint }, Math.PI / 2, 0, dt, true, 500);
    for (let i = 0; i < 32; i++) {
        const a = (Math.PI * i) / 16;
        navigate(
            { x: Math.max(13.88, 22 + 11.5 * Math.cos(a)), z: 16 + 10.0 * Math.sin(a) },
            a,
            0,
            dt,
            false,
            1000,
        );
    }
}
console.log("Dock clearance, navigation and 99 returns passed.");

// Exercise the same four bodies across scene transfers, including partial parties.
const {createOutings, castleClear} = await import("../js/zootopia-outings.js");
const {createFishing} = await import("../js/zootopia-lake.js");
const {createDive} = await import("../js/zootopia-dive.js");
const {skyTower, fishingSpot} = await import("../js/zootopia-world.js");
const scene = new THREE.Scene(), outside = new THREE.Group(), elevator = new THREE.Group();
const {createGlide} = await import("../js/zootopia-glide.js");
const {buildPenthouse,deckRoutes,destinations,createDeckFamily} = await import("../js/zootopia-penthouse.js");
const player = new THREE.Group(), room = new THREE.Group();
scene.add(outside, player, elevator);
room.position.x = 140;
// The renderer isn't needed to exercise the floor's actual furniture footprints.
function node(parent,x=0,y=0,z=0) {
    const o=new THREE.Group();
    parent.add(o);
    o.position.set(x,y,z);
    return o;
}
const suite=buildPenthouse(scene,{group:node,mesh:(parent,shape,color,x,y,z)=>node(parent,x,y,z)},skyTower);
suite.build();
const clear=(x,z)=>suite.clearDeck(x+skyTower.x,z+skyTower.z);
const path=deckRoutes(clear);
const rooms=[["中央长廊",0,0,0,6.5,0],...destinations];
for(const [label,,,x,z] of rooms) {
    assert.ok(clear(x,z),label+" blocked");
    assert.ok(path(x,z,{x:0,z:6.5}).length,label+" unreachable");
}
assert.ok(!clear(-16.65,-6.61) && !clear(5.58,-4.95) && !clear(22,0));
const glide=createGlide(scene,skyTower,walkHeight);
let watching=false, seed=735;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const {activitySpots,createHousehold,createDailyLife}=await import("../js/zootopia-household.js");
for(const {id} of group) {
    for(const {walk} of activitySpots(id,true)) {
        assert.ok(clear(...walk),id+" blocked approach "+walk);
        assert.ok(path(...walk,{x:0,z:6.5}).length,id+" no route "+walk);
    }
}
const family=createDeckFamily(suite,skyTower,player,{video:{readyState:4},videoTexture:null,
    startVideo(){watching=true;},stopVideo(){watching=false;},ensureVideoPlaying(){}},random);

const world = {
    player:{root:player}, outside, rooms:{castle:{room}},
    tower:{elevator,deckY:skyTower.deckY,...suite}
};
for (const [i,r] of group.entries()) {
    r.targetHeight = [1.8,1.6,.8][i];
    r.baseScale = 1;
    r.safeGroundPosition = {x:i,z:0};
    r.name=r.id;
    r.actor.animate = ()=>{};
    outside.add(r.actor.root);
}
const trips = createOutings(scene,world,skyTower);
const fishing = createFishing(scene,player,()=>{},{low:true});
const dive = createDive(player,()=>{},{low:true});
function separated(people, min) {
    const taken = [];
    for (const root of people) {
        const p = root.getWorldPosition(new THREE.Vector3());
        assert.ok(Number.isFinite(p.length()) && taken.every(q=>p.distanceTo(q)>min));
        taken.push(p);
    }
}
for (let mask=7;mask>=0;mask--) {
    const guests=group.filter((_,i)=>mask & (1<<i));
    const bodies=[player,...guests.map(r=>r.actor.root)];
    function finish() {
        trips.end();
        scene.add(player);
        for (const r of group) {
            assert.equal(r.actor.root.parent,outside);
            assert.ok(r.actor.root.visible);
            assert.equal(r.actor.root.scale.x,1);
        }
    }
    trips.begin(guests);
    player.position.set(140,.045,3.32);
    trips.indoors(true,false,Math.PI,0,.02,true);
    for (const body of bodies) assert.ok(castleClear(body.position.x-140,body.position.z));
    trips.indoors(true,true,0,1,.02);
    separated(bodies,.68);
    finish();
    trips.begin(guests);
    trips.lift();
    assert.ok(bodies.every(o=>o.parent===elevator));
    separated(bodies,.68);
    scene.add(...bodies);
    for(const [label,,,x,z,yaw] of mask===7 ? rooms : rooms.slice(0,1)) {
        player.position.set(x,skyTower.deckY+.255,z+skyTower.z);
        trips.indoors(false,false,Math.PI+yaw,0,.02,true);
        separated(bodies,.68);
        if(!guests.length) continue;
        family.start(guests);
        assert.ok(!watching);
        const visited=new Map(guests.map(r=>[r.id, new Set()]));
        for(let i=0;i<420;i++) {
            family.tick(.2,i*.2);
            separated(bodies,.47);
            const status=family.summary;
            for(const r of guests) {
                const p=r.actor.root.parent.position;
                if (p.y===0) assert.ok(clear(p.x,p.z),label+" invalid floor "+r.id);
                for(const spot of activitySpots(r.id,true)) {
                    if (status.includes(r.name+spot.label)) {
                        visited.get(r.id).add(spot.activity);
                        assert.ok(p.distanceTo(new THREE.Vector3(...spot.pos))<.001);
                    }
                }
            }
            assert.equal(watching,guests.some(r=>status.includes(r.name+"看电视")));
        }
        for(const [id,stations] of visited) assert.ok(stations.size>=2,label+" stuck "+id);
        family.stop();
        assert.ok(!watching && !family.active && bodies.every(body=>body.parent===scene));
    }
    glide.begin(player,guests);
    const eye=new THREE.Vector3(), look=new THREE.Vector3();
    for(let i=0;i<=520;i++) {
        glide.update(i/520,.05,mask===7 ? 0 : Math.sin(i*.03),mask===7 ? 0 : -.6);
        glide.camera(eye,look,.49,0,.42,1,false);
        assert.ok(Number.isFinite(eye.length()) && eye.y>0);
        separated(bodies,.74);
    }
    assert.ok(glide.score<=glide.total);
    if(mask===7) assert.equal(glide.score,glide.total);
    glide.end();
    for(const {position:p} of bodies) {
        assert.ok(canWalk(p.x,p.z) && !inLake(p.x,p.z));
        assert.equal(p.y,walkHeight(p.x,p.z));
    }
    finish();
    trips.begin(guests);
    fishing.cast(fishingSpot(10.8,13),guests);
    for(let t=0;t<50;t++) fishing.update(.08,t*.08);
    assert.ok(fishing.ready);
    assert.ok(bodies.every(o=>canWalk(o.position.x,o.position.z)));
    separated(bodies,.78);
    fishing.action();
    for(let t=0;t<13;t++) fishing.update(.08,t*.08);
    assert.equal(fishing.button,"放生再钓");
    if (guests.length) assert.ok(fishing.status.includes(String(bodies.length)));
    fishing.action();
    fishing.hide();
    finish();
    trips.begin(guests);
    dive.enter(guests);
    for (let step=0; step<140; step++) {
        dive.update(.08,Math.sin(step*.04),1,Math.cos(step*.05),step*.025);
        assert.ok(bodies.every(o=>o.parent.parent.parent===dive.scene));
        separated(bodies.map(o=>o.parent.parent),1.2);
    }
    dive.leave();
    finish();
}
console.log("Castle, elevator, penthouse, daily activities, glide, family catch and dive passed with all 8 follower combinations.");

// Exercise the treehouse scheduler on an open grid and check simultaneous
// reservations, individual recall and restoration of outdoor transforms.
const home=node(scene);
const daily=createDailyLife(home,false,random);
const leader=new THREE.Vector3(2.89,0,5.02);
const residents=createHousehold({scene:home,player:leader,daily,doors:[],resting:()=>false,
    valid:()=>true,route:deckRoutes((x,z)=>x>=0 && x<=8 && z>=0 && z<=13)});
for(const r of group) {
    residents.add(r);
    residents.command(residents.guests.get(r.id),"daily");
}
const histories=group.map(()=>[]);
const active=new Map();
for(let i=0;i<2600;i++) {
    residents.tick(.2,i*.2);
    const reserved=new Set();
    for(const [j,r] of group.entries()) {
        const g=residents.guests.get(r.id);
        if(g.task) {
            assert.ok(!reserved.has(g.task.activity));
            reserved.add(g.task.activity);
        }
        if(g.rest && !active.get(r)) {
            assert.notEqual(histories[j].at(-1),g.rest.activity);
            histories[j].push(g.rest.activity);
        }
        active.set(r,!!g.rest);
    }
}
for(const [i,r] of group.entries()) {
    assert.equal(new Set(histories[i]).size, r.id==="sister" ? 5:6);
    residents.command(residents.guests.get(r.id),"follow");
}
assert.ok(!residents.watching && !residents.summary);
residents.restore();
assert.ok(group.every(r=>r.actor.root.parent===outside));
console.log("Random activities, reservations and recall passed in both homes.");
