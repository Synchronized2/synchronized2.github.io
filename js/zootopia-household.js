// Indoor positions are in apartment metres. Never store a room transform on an outdoor actor.
const T = window.THREE;
const halfPi = Math.PI / 2;
const assignments = {
    // Each sofa slot has its own walk-in point, foot anchor and seat-height correction.
    father: { z: 8.82, x: 1.245, lift: 0.136, bed: [6.51, 9.3, -halfPi, 1.8, 0.955, 5.2, 9.2] },
    boy: { z: 9.52, x: 1.198, lift: 0.34, bed: [4.94, 1.11, 0, 1.2, 0.91, 4.95, 2.56] },
    sister: { z: 10.18, x: 1.166, lift: 0.425, bed: [2.51, 1.53, halfPi, 0.8, 0.885, 2.66, 2.64] },
    mother: { z: 10.86, x: 1.298, lift: 0.182, bed: [6.6, 10.2, -halfPi, 1.6, 0.94, 5.2, 10.35] },
};
const doorSpots = [
    [1.7, 4.98],
    [2.58, 4.08],
    [3.54, 5.6],
    [2.18, 5.61],
    [3.48, 6.37],
];
const stops = [
    [3.27, 8.35],
    [3.13, 11.23],
    [6.06, 5.46],
    [3.57, 2.57],
    [5.05, 10.62],
    [2.92, 12.45],
    [5.32, 3.23],
    [3.62, 6.36],
    [1.72, 5.31],
];
const names = { roam: "自由活动", follow: "跟着六一", sit: "坐沙发", sleep: "睡觉", idle: "原地等候" };

export function restSpot(id, activity) {
    const slot = assignments[id];
    if (activity === "sit")
        return { kind: activity, walk: [1.56, slot.z], pos: [slot.x, slot.lift, slot.z], yaw: halfPi };
    const [x, z, a, height, lift, wx, wz] = slot.bed;
    // The model origin is between the feet. Rotate the back onto the mattress,
    // keeping the head on the pillow even for the shorter children.
    const offset = height - 0.91;
    return {
        kind: "sleep",
        walk: [wx, wz],
        pos: [x + Math.sin(a) * offset, lift, z + Math.cos(a) * offset],
        yaw: a,
    };
}
export function applyRest(node, spot) {
    node.position.set(...spot.pos);
    node.rotation.set(spot.kind === "sleep" ? -halfPi : 0, spot.yaw, 0, "YXZ");
}

export function createHousehold({ scene, residents, player, resting, route, valid, doors, inDoor, toast, daily=null }) {
    const guests = new Map();
    const distance = (a, x, z) => Math.hypot(a.x - x, a.z - z);
    function add(resident, start=null) {
        if (!resident || guests.has(resident.id) || resident.attached) return;
        const { actor, id } = resident,
            root = actor.root;
        const entrance = start || doorSpots.find(
            ([x, z]) =>
                valid(x, z) &&
                distance(player, x, z) > 0.62 &&
                ![...guests.values()].some((g) => distance(g.body.position, x, z) < 0.6),
        );
        if (!entrance) {
            toast("请让出玄关，再邀请家人");
            return;
        }
        const body = new T.Group();
        const backup = {
            parent: root.parent,
            p: root.position.clone(),
            q: root.quaternion.clone(),
            scale: root.scale.clone(),
            visible: root.visible,
        };
        scene.add(body);
        body.position.set(entrance[0], 0, entrance[1]);
        body.add(root);
        root.position.set(0, 0, 0);
        root.quaternion.identity();
        root.visible = true;
        const g = {
            resident,
            id,
            actor,
            body,
            backup,
            state: "roam",
            wait: guests.size * 0.75 + 0.3,
            index: guests.size * 3,
            path: [],
            rest: null,
            goal: null,
            blocked: 0,
            yieldTime: 0,
        };
        guests.set(id, g);
    }
    function restore() {
        for (const g of guests.values()) {
            const root = g.actor.root,
                { parent, p, q, scale, visible } = g.backup;
            parent.add(root);
            root.position.copy(p);
            root.quaternion.copy(q);
            root.scale.copy(scale);
            root.visible = visible;
            scene.remove(g.body);
            g.actor.animate(0, 0.4, 0, false, 0, null, 0, "walk");
        }
        guests.clear();
        daily?.update(guests,0);
    }
    function invite(id) {
        for (const r of residents) if (!id || id === r.id) add(r);
    }
    function navigate(g, point, avoid = null) {
        g.goal = point;
        // Reserve clearance around the stationary leader before setting off.
        const avoidLeader = (x,z) => !resting() && distance(player,x,z)<.68;
        g.path = route(...point, g.body.position, avoid || (g.state==="daily" ? avoidLeader:null));
        if (!g.path.length && !avoid && g.state==="daily") g.path=route(...point,g.body.position);
        g.blocked = 0;
    }
    function command(g, state) {
        if (!g || (g.rest && g.state===state)) return;
        if (g.rest) {
            const [x, z] = g.stand;
            g.body.position.set(x, 0, z);
            g.body.rotation.set(0, g.rest.yaw, 0);
            g.rest = null;
        }
        g.path = [];
        g.state = state;
        g.wait = 0;
        g.goal = null;
        g.blocked = 0;
        g.yieldTime = 0;
        if (state==="daily") navigate(g,daily.spots[g.id].walk);
        else if (state === "sleep" || state === "sit") navigate(g, restSpot(g.id, state).walk);
    }
    function occupied(x, z, ignore, radius = 0.51) {
        for (const other of guests.values()) {
            if (other === ignore || other.rest) continue;
            if (distance(other.body.position, x, z) < radius) return true;
        }
        return false;
    }
    function choose(g) {
        if (g.state==="daily") {
            navigate(g,daily.spots[g.id].walk);
            if (!g.path.length) g.wait=.65;
        } else if (g.state === "roam") {
            for (let i = 0; i < stops.length; i++) {
                const goal = stops[g.index++ % stops.length];
                if (
                    distance(player, ...goal) < 0.73 ||
                    occupied(...goal, g, 0.75) ||
                    [...guests.values()].some((o) => o.goal === goal)
                )
                    continue;
                navigate(g, goal);
                return;
            }
            g.wait = 1;
        } else if (g.state === "follow") {
            const p = g.body.position;
            g.wait = 0.58;
            if (distance(p, player.x, player.z) < 1.15 && !doors.some((d) => inDoor(d, p.x, p.z))) {
                g.path = [];
                return;
            }
            const angle = Math.atan2(p.x - player.x, p.z - player.z);
            for (let i of [0, 1, -1, 2, -2, 3, -3, 4]) {
                const a = angle + i * 0.79;
                const x = player.x + Math.sin(a) * 0.92,
                    z = player.z + Math.cos(a) * 0.92;
                if (valid(x, z, true) && !occupied(x, z, g, 0.65) && !doors.some((d) => inDoor(d, x, z))) {
                    navigate(g, [x, z]);
                    return;
                }
            }
            // A narrow doorway has no safe place to stand. Wait for the leader to clear it.
        }
    }
    function arrive(g) {
        if (g.state==="daily" || g.state === "sleep" || g.state === "sit") {
            const spot = g.state==="daily" ? daily.spots[g.id] : restSpot(g.id, g.state);
            if (distance(g.body.position, ...spot.walk) > (g.state==="daily" ? .32:.18)) {
                navigate(g, spot.walk);
                return;
            }
            g.stand = [g.body.position.x, g.body.position.z];
            g.rest = spot;
            applyRest(g.body, spot);
        } else if (g.state === "roam") {
            g.wait = 2.6 + (g.index % 4) * 0.65;
            g.goal = null;
        }
    }
    function step(g, dt) {
        const pos = g.body.position;
        const [x, z] = g.path[0];
        const door = doors.find((d) => inDoor(d, x, z) && d.f < 0.96);
        if (door) {
            door.open = true;
            return false;
        }
        const dx = x - pos.x,
            dz = z - pos.z,
            gap = Math.hypot(dx, dz);
        const travel = Math.min(gap, dt * (g.id === "sister" ? 1.26 : 1.56) * (daily?.speed || 1));
        let nx = pos.x + (dx * travel) / (gap || 1),
            nz = pos.z + (dz * travel) / (gap || 1);
        // Shorten the personal space of the leading walker at a tight turn.
        // Different retry intervals prevent two people repeatedly choosing the same bypass.
        const radius = g.yieldTime > 0 ? 0.414 : 0.51;
        const crowded = (px, pz) => {
            const close = (p, r) =>
                distance(p, px, pz) < r && distance(p, px, pz) < distance(p, pos.x, pos.z) - 0.00001;
            for (const other of guests.values())
                if (other !== g && (!other.rest || other.state==="daily") && close(other.body.position, radius)) return true;
            return !resting() && close(player, 0.48);
        };
        if (!valid(nx, nz) || crowded(nx, nz)) {
            g.blocked += dt;
            const priority = g.id === "father" ? 0 : g.id === "mother" ? 1 : 2;
            if (g.blocked < 0.34 + priority * 0.19) return false;
            if (priority === 0 || g.blocked > 0.84) g.yieldTime = 1.15;
            if (g.blocked < 1.4) {
                const detour = route(...g.goal, pos, crowded);
                if (detour.length > 1) {
                    g.path = detour.slice(1);
                    g.blocked = 0;
                    return false;
                }
                g.blocked = 1.4;
            }
            // Yield to a player in the one-person passages rather than pushing them
            // or stepping through a wall. Rejoin the path once the passage clears.
            if (g.state === "roam" && g.blocked > 1.85) {
                g.path = [];
                g.wait = 0.5;
            }
            if (g.blocked > 1.92) {
                g.blocked = 0;
            }
            return false;
        }
        g.blocked = 0;
        pos.set(nx, 0, nz);
        if (gap > 0.001) {
            const delta = Math.atan2(dx, dz) - g.body.rotation.y;
            g.body.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 14));
        }
        if (gap <= travel) {
            g.path.shift();
            if (!g.path.length) arrive(g);
        }
        return gap > 0.001;
    }
    function tick(dt, time) {
        for (const g of guests.values()) {
            let moving = false;
            if (!g.rest) {
                g.wait -= dt;
                g.yieldTime -= dt;
                if (g.wait <= 0 && (!g.path.length || g.state === "follow")) choose(g);
                const steps = Math.ceil(dt / 0.024);
                for (let i = 0; i < steps && g.path.length; i++) moving = step(g, dt / steps) || moving;
            }
            g.actor.animate(
                time,
                dt,
                moving ? 0.84 : 0,
                g.rest?.kind === "sit",
                0,
                null,
                0,
                g.rest && g.state==="daily" ? daily.spots[g.id].pose :
                    g.rest?.kind === "sleep" ? "sleep" : "home",
            );
        }
        daily?.update(guests,time);
    }
    function unobstruct(camera, focus, inside) {
        const eye = camera.position;
        const dx = focus.x - eye.x, dz = focus.z - eye.z;
        const lengthSq = Math.max(0.0001, dx * dx + dz * dz);
        for (const { body, resident, rest } of guests.values()) {
            body.visible = true;
            if (!inside || rest?.kind === "sleep") continue;
            // Closest point on the camera boom to the vertical body axis.
            // Projecting the feet in 3D alone misses an adult's head.
            const x = body.position.x - eye.x, z = body.position.z - eye.z;
            const t = Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSq));
            const height = eye.y + (focus.y - eye.y) * t - body.position.y;
            const radius = 0.32 + 0.12 * (1 - t);
            if (Math.hypot(x - t * dx, z - t * dz) < radius && height > -0.08 && height < resident.targetHeight + 0.08)
                body.visible = false;
        }
    }
    function clearOfFamily(x,z) {
        for (const g of guests.values()) {
            if (g.state!=="daily" || !g.rest) continue;
            const p=g.body.position;
            const gap=distance(p,x,z);
            if (gap<.51 && gap<distance(p,player.x,player.z)) return false;
        }
        return true;
    }
    function atDoor(door) {
        return [...guests.values()].some((g) => !g.rest && inDoor(door, g.body.position.x, g.body.position.z));
    }
    return {
        guests,
        add,
        invite,
        command,
        tick,
        restore,
        atDoor,
        clearOfFamily,
        unobstruct,
        status(id) {
            const g = guests.get(id);
            if (g?.state==="daily") return g.rest ? daily.spots[id].label : "走动中";
            return !g
                ? "园内"
                : g.rest
                  ? g.state === "sleep"
                      ? "睡梦中"
                      : "沙发上"
                  : g.path.length
                    ? "走动中"
                    : names[g.state];
        },
    };
}

// Both homes share the same three activities. Each room supplies its own
// approach points, stove height and cushion positions in local coordinates.
export function createDailyLife(scene,deck) {
    const cook = deck ? [4.95,-6.66] : [6.8,5.36];
    const spots = {
        father:{...(deck ? {walk:[-5.55,-1.77],pos:[-5.55,.19,-1.08],yaw:Math.PI} :
            restSpot("father","sit")),kind:"sit",label:"看电视",pose:"home"},
        mother:{kind:"cook",walk:cook,pos:[cook[0],0,cook[1]],yaw:Math.PI,label:"做饭",pose:"cook"},
        sister:{...(deck ? {walk:[6.13,10.96],pos:[6.13,.48,11.73],yaw:Math.PI} :
            restSpot("sister","sit")),kind:"sit",label:"看书",pose:"read"}
    };
    const book=new T.Group(), stove=new T.Group();
    scene.add(book,stove);
    book.visible=stove.visible=false;
    book.position.set(...spots.sister.pos);
    book.rotation.y=spots.sister.yaw;
    stove.position.set(cook[0],deck ? 1.11:1.005,deck ? -7.78:4.65);
    function part(parent,geo,col,x,y,z) {
        const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col}));
        m.position.set(x,y,z);
        parent.add(m);
        return m;
    }
    for(const side of [-1,1]) {
        const page=new T.Group();
        book.add(page);
        page.position.set(side*.091,.272,.035);
        page.rotation.set(.62,0,side*.24);
        part(page,new T.BoxGeometry(.186,.016,.22),0x3b857d,0,0,0);
        part(page,new T.BoxGeometry(.17,.018,.21),0xffefc4,0,.014,0);
        for(let i=0;i<3;i++) part(page,new T.BoxGeometry(.1,.005,.013),i ? 0x6e9998:0xf38650,0,.028,i*.042-.04);
        part(stove,new T.BoxGeometry(.13,.048,.06),0x59392d,side*.23,.12,0);
    }
    part(stove,new T.CylinderGeometry(.2,.16,.17,20),0xe4764d,0,.09,0);
    part(stove,new T.CylinderGeometry(.18,.18,.012,20),0xf3b844,0,.18,0);
    const spoon=part(stove,new T.CylinderGeometry(.018,.019,.55,9),0x8b5533,0,.32,.17);
    spoon.rotation.x=.83;
    const steam=[0,1,2].map(()=>part(stove,new T.SphereGeometry(.041,8,6),0xfffaec,0,0,0));
    function update(guests,t) {
        const busy=id=>guests.get(id)?.state==="daily" && !!guests.get(id).rest;
        book.visible=busy("sister");
        stove.visible=busy("mother");
        if (book.visible) book.rotation.x=.058*Math.sin(t*2.4);
        if (!stove.visible) return;
        spoon.position.x=Math.sin(t*4)*.085;
        spoon.rotation.z=.29*Math.sin(t*4);
        steam.forEach((m,i)=>{
            const u=(t*.67+i/3)%1;
            m.position.set(.085*Math.sin(i*3+u*6),.22+.42*u,-.04);
            m.scale.setScalar(Math.sin(u*Math.PI));
        });
    }
    return {spots,update,speed:deck ? 1.95:1};
}
