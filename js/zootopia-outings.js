import { createFormation } from "./zootopia-party.js?v=3";

const T = window.THREE;
const seats = {
    father: [-1.12, .136, .245], boy: [-.36, .34, .198],
    sister: [.36, .425, .166], mother: [1.12, .182, .298]
};

export function castleClear(x, z) {
    return Math.abs(x) <= 4.94 && Math.abs(z) <= 5.35 &&
        !(x > 3.56 && Math.abs(z - .1) < 2.43) &&
        !(z < -3.98 && x > -.65) && !(z < -4.54 && Math.abs(x + 1.15) < 1.69) &&
        !(x < -4.54 && Math.abs(z - 1.72) < 1.58) &&
        Math.hypot(x + 1.44, z - .65) > 1.18;
}

// Keep the outdoor follower set intact. Only the invited actors change
// scene, and only their temporary slots are in room/deck coordinates.
export function createOutings(scene, world, tower, wings) {
    const player = world.player.root;
    const origin = world.rooms.castle.room.position.x;
    const castle = createFormation((x,z) => castleClear(x-origin,z), () => .045, [],
        [[-1.05,.12],[1.05,.12],[-.54,1.12]]);
    const bounds = world.tower.deckBounds;
    const deck = createFormation((x,z) => x >= tower.x + bounds.minX && x <= tower.x + bounds.maxX &&
        z >= tower.z + bounds.minZ && z <= tower.z + bounds.maxZ && world.tower.clearDeck(x,z),
        () => world.tower.deckY + .255, []);
    const packs = new Map();
    let guests = [], walkers = [], seated = false;
    function begin(group) {
        guests = group;
        walkers = group.map(({actor,id}) => ({actor,id}));
        for (const r of guests) {
            const body = r.actor.root;
            scene.add(body);
            body.visible = true;
            body.rotation.set(0,0,0);
        }
    }
    function end() {
        for (const r of guests) {
            const body = r.actor.root;
            world.outside.add(body);
            body.visible = true;
            body.scale.setScalar(r.baseScale);
            body.rotation.set(0,0,0);
            const p = r.safeGroundPosition;
            body.position.set(p.x,0,p.z);
            r.blockedTime = 0;
            if (packs.has(r)) packs.get(r).visible = false;
        }
        guests = [];
        walkers = [];
        seated = false;
        wings.scale.setScalar(1);
    }
    function sit(body, id) {
        const [z, lift, forward] = seats[id];
        body.position.set(origin + 4.03 - forward, lift + .11, z + .1);
        body.rotation.set(0,-Math.PI/2,0);
    }
    function indoors(inCastle, sitDown, yaw, time, dt, snap = false) {
        const layout = inCastle ? castle : deck;
        const reset = snap || seated !== sitDown;
        seated = sitDown;
        if (seated) sit(player,"boy");
        else layout.arrange(walkers, player.position, yaw, reset);
        for (const w of walkers) {
            const body = w.actor.root;
            let moving = false;
            if (seated) sit(body, w.id);
            else {
                if (!reset) moving = layout.follow(w, walkers, player.position, dt);
                const target = Math.atan2(player.position.x-body.position.x,player.position.z-body.position.z);
                const delta = (reset ? yaw : target) - body.rotation.y;
                body.rotation.y += Math.atan2(Math.sin(delta),Math.cos(delta)) * (reset ? 1 : 1-Math.exp(-7*dt));
            }
            w.actor.animate(time,dt,moving ? .71 : 0,seated,0,null,0,"indoors");
        }
    }
    function lift() {
        const people = [world.player, ...guests.map(r=>r.actor)];
        for (const [i,actor] of people.entries()) {
            const side = [1,0,3,2][i];
            world.tower.elevator.add(actor.root);
            actor.root.position.set((side-1.5)*.76,.104,i===0 || i===3 ? -.63 : -.26);
            actor.root.rotation.set(0,Math.PI,0);
            actor.root.visible = true;
        }
    }
    function fly(time, height) {
        // Wings fold before the group closes ranks. Keep the little sister
        // on a higher, separate flight path until the final approach.
        const spread = T.MathUtils.smoothstep(height,.35,4.4);
        const open = T.MathUtils.smoothstep(height,1,4.4);
        wings.scale.setScalar(.72*open);
        for (const [i,r] of guests.entries()) {
            if (!packs.has(r)) {
                const pack = wings.clone();
                const material = pack.children[0].material.clone();
                material.color.setHex([0x56bbff,0xffcf57,0xc396ff][i]);
                pack.children[0].material = pack.children[1].material = material;
                scene.add(pack);
                packs.set(r,pack);
            }
            const body = r.actor.root, pack = packs.get(r);
            const side = [-1,1,0][i];
            body.position.copy(player.position);
            body.position.x += side ? .35 + .42*spread : 1.24 + .64*spread;
            body.position.z += side ? side*(1.67 + 2.71*spread) : .8*(1-spread);
            body.position.y += spread*((side ? 1.23 : 3.45) + .13*Math.sin(time*2+i*1.9));
            body.rotation.copy(player.rotation);
            pack.visible = true;
            pack.scale.setScalar(open*(r.id==="sister" ? .47 : .69));
            pack.position.copy(body.position);
            pack.position.y += .67*r.targetHeight;
            pack.position.x -= .17*r.targetHeight;
            pack.rotation.copy(wings.rotation);
            pack.rotation.z += .055*Math.sin(time*2+i*1.9);
        }
    }
    return { begin, end, indoors, lift, fly, get guests(){return guests;} };
}
