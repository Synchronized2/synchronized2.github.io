// Run from the repository with Node 22+ using node tools/test-zootopia-party.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createFormation, sail } from "../js/zootopia-party.js?v=2";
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
