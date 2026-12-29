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
    node.rotation.set(spot.kind === "sleep" ? -halfPi+(spot.incline||0) : 0, spot.yaw, 0, "YXZ");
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
            choices: daily ? activitySpots(id,daily.deck) : [],
            recent: [],
            task: null,
            remaining: 0,
            stalled: 0,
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
        const clearance=Math.min(.62,distance(player,g.body.position.x,g.body.position.z)-.002);
        const avoidLeader = (x,z) => !resting() && distance(player,x,z)<clearance;
        g.path = route(...point, g.body.position, avoid || (g.state==="daily" ? avoidLeader:null));
        g.blocked = 0;
    }
    // A task owns its station from dispatch until the actor stands up.
    // Releasing it only at the end also protects the approach to a chair.
    function release(g) {
        g.task = null;
        g.steppingAside = false;
        g.stalled = 0;
        g.remaining = 0;
        if (g.rest) {
            const [x, z] = g.stand;
            g.body.position.set(x, 0, z);
            g.body.rotation.set(0, g.rest.yaw, 0);
            g.rest = null;
        }
        g.path = [];
        g.goal = null;
    }
    function command(g, state) {
        if (!g || (g.rest && g.state===state)) return;
        release(g);
        g.state = state;
        g.wait = 0;
        g.goal = null;
        g.blocked = 0;
        g.yieldTime = 0;
        if (state==="daily") chooseDaily(g);
        else if (state === "sleep" || state === "sit") navigate(g, restSpot(g.id, state).walk);
    }
    function occupied(x, z, ignore, radius = 0.51) {
        for (const other of guests.values()) {
            if (other === ignore || other.rest) continue;
            if (distance(other.body.position, x, z) < radius) return true;
        }
        return false;
    }
    function freeApproach(g,x,z) {
        if (!resting() && distance(player,x,z)<.56) return false;
        for (const other of guests.values()) {
            if (other!==g && distance(other.body.position,x,z)<.56) return false;
        }
        return true;
    }
    function chooseDaily(g) {
        const reserved = new Set([...guests.values()].map(o=>o.task?.activity));
        // Shuffle unused activities first, then prefer the least recently
        // completed ones. A blocked station never makes the whole group wait.
        const pool = g.choices.filter(s=>s.activity!==g.recent.at(-1) && s.activity!==g.skip &&
            !reserved.has(s.activity) && freeApproach(g,...s.walk));
        g.skip=null;
        const rank = s => g.recent.indexOf(s.activity);
        while (pool.length) {
            const oldest = Math.min(...pool.map(rank));
            const choices = pool.filter(s=>rank(s)<=(oldest<0 ? -1 : oldest+1));
            const task = choices[Math.floor(daily.random()*choices.length)];
            pool.splice(pool.indexOf(task),1);
            navigate(g,task.walk);
            if (!g.path.length || Math.hypot(g.path.at(-1)[0]-task.walk[0],g.path.at(-1)[1]-task.walk[1])>.26) {
                g.path=[];
                continue;
            }
            g.task = task;
            g.travelLeft = daily.deck ? 26:16;
            g.stalled = 0;
            return;
        }
        g.wait = .65+daily.random()*.5;
    }
    function choose(g) {
        if (g.state==="daily") {
            if (g.task) {
                navigate(g,g.task.walk);
                if (!g.path.length) {
                    g.skip=g.task.activity;
                    release(g);
                }
            } else chooseDaily(g);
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
    // In a one-person doorway both routes can be valid yet point directly
    // at one another. Give the other walker room to pass, then replan the errand.
    function stepAside(g) {
        const p=g.body.position;
        const others=[...guests.values()].filter(o=>o!==g).map(o=>o.body.position);
        if (!resting()) others.push(player);
        const blocker=others.sort((a,b)=>distance(p,a.x,a.z)-distance(p,b.x,b.z))[0];
        if (!blocker || distance(p,blocker.x,blocker.z)>.81) return false;
        const angle=Math.atan2(p.x-blocker.x,p.z-blocker.z);
        for (const turn of [1.15,-1.15,.65,-.65,0]) {
            const x=p.x+Math.sin(angle+turn)*1.05, z=p.z+Math.cos(angle+turn)*1.05;
            if (!valid(x,z) || !freeApproach(g,x,z) || doors.some(d=>inDoor(d,x,z))) continue;
            // Start at the actual feet. Snapping to the nearest grid cell
            // can make the first step go towards the person we're avoiding.
            let clear=true;
            for (let i=1;i<16;i++) {
                const a=p.x+(x-p.x)*i/16,b=p.z+(z-p.z)*i/16;
                if (!valid(a,b) || others.some(o=>distance(o,a,b)<.54)) {
                    clear=false;
                    break;
                }
            }
            if (!clear) continue;
            g.path=[[x,z]];
            g.goal=[x,z];
            g.steppingAside=true;
            g.blocked=g.stalled=0;
            return true;
        }
        return false;
    }
    function arrive(g) {
        if (g.steppingAside) {
            g.steppingAside=false;
            g.goal=null;
            g.wait=1.4;
            return;
        }
        if (g.state==="daily" || g.state === "sleep" || g.state === "sit") {
            const spot = g.state==="daily" ? g.task : restSpot(g.id, g.state);
            if (g.task && !freeApproach(g,...spot.walk)) {
                release(g);
                g.wait=.35;
                return;
            }
            if (distance(g.body.position, ...spot.walk) > (g.state==="daily" ? .32:.18)) {
                navigate(g, spot.walk);
                return;
            }
            g.stand = spot.kind==="stand" ? spot.walk : [g.body.position.x, g.body.position.z];
            g.rest = spot;
            applyRest(g.body, spot);
            if (g.task) {
                g.recent = g.recent.filter(key=>key!==spot.activity);
                g.recent.push(spot.activity);
                g.remaining = (spot.kind==="sleep" ? 17 : 9) + daily.random()*8;
            }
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
        const radius = g.task ? .56 : g.yieldTime > 0 ? 0.414 : 0.51;
        const crowded = (px, pz) => {
            const close = (p, r) =>
                distance(p, px, pz) < r && distance(p, px, pz) < distance(p, pos.x, pos.z) - 0.00001;
            for (const other of guests.values())
                if (other !== g && (g.task || !other.rest || other.state==="daily") && close(other.body.position, radius)) return true;
            return !resting() && close(player, g.task ? .54:.48);
        };
        if (!valid(nx, nz) || crowded(nx, nz)) {
            g.blocked += dt;
            const priority = g.id === "father" ? 0 : g.id === "mother" ? 1 : 2;
            if (g.blocked < 0.34 + priority * 0.19) return false;
            if (g.task && !g.steppingAside && stepAside(g)) return false;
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
    function tick(dt,time) {
        while (dt>.10) {
            advance(.10,time-dt+.1);
            dt-=.10;
        }
        advance(dt,time);
        daily?.update(guests,time);
    }
    function advance(dt, time) {
        for (const g of guests.values()) {
            let moving = false;
            if (g.rest && g.task) {
                g.remaining -= dt;
                // Never stand up inside someone passing the bed or sofa.
                if (g.remaining<=0 && (g.rest.kind==="stand" || (freeApproach(g,...g.stand) && valid(...g.stand)))) {
                    release(g);
                    g.wait = .35 + daily.random()*.5;
                }
            }
            if (!g.rest) {
                g.wait -= dt;
                g.yieldTime -= dt;
                if (g.wait <= 0 && (!g.path.length || g.state === "follow")) choose(g);
                const steps = Math.ceil(dt / 0.024);
                for (let i = 0; i < steps && g.path.length; i++) moving = step(g, dt / steps) || moving;
                if (g.task && !g.rest) {
                    g.stalled = moving ? 0 : g.stalled+dt;
                    g.travelLeft-=dt;
                    if (g.stalled>2.6 || g.travelLeft<=0) {
                        g.skip=g.task.activity;
                        release(g);
                        g.wait=.25+daily.random();
                    }
                }
            }
            g.actor.animate(
                time,
                dt,
                moving ? 0.84 : 0,
                g.rest?.kind === "sit",
                0,
                null,
                0,
                g.rest && g.task ? g.task.pose :
                    g.rest?.kind === "sleep" ? "sleep" : "home",
            );
        }
    }
    function unobstruct(camera, focus, inside, dt=1/60) {
        const eye = camera.position;
        const dx = focus.x - eye.x, dz = focus.z - eye.z;
        const lengthSq = Math.max(0.0001, dx * dx + dz * dz);
        for (const g of guests.values()) {
            const {body,resident,rest}=g;
            if (!inside || rest?.kind === "sleep") {
                g.clearTime=0;body.visible=true;continue;
            }
            // Closest point on the camera boom to the vertical body axis.
            // Projecting the feet in 3D alone misses an adult's head.
            const x = body.position.x - eye.x, z = body.position.z - eye.z;
            const t = Math.max(0, Math.min(1, (x * dx + z * dz) / lengthSq));
            const height = eye.y + (focus.y - eye.y) * t - body.position.y;
            const radius = 0.32 + 0.12 * (1 - t);
            // A swaying head on the edge of the sightline shouldn't toggle every frame.
            const margin=body.visible?0:.085;
            const blocked=Math.hypot(x-t*dx,z-t*dz)<radius+margin&&
                height>-.08-margin&&height<resident.targetHeight+.08+margin;
            if(blocked){g.clearTime=0;body.visible=false;}
            else if(!body.visible){
                g.clearTime=(g.clearTime||0)+dt;
                if(g.clearTime>=.14)body.visible=true;
            }
        }
    }
    function clearOfFamily(x,z) {
        for (const g of guests.values()) {
            if (g.state!=="daily") continue;
            if (g.rest && Math.hypot(x-g.stand[0],z-g.stand[1])<.56 &&
                Math.hypot(x-g.stand[0],z-g.stand[1])<distance(player,...g.stand)) return false;
            const p=g.body.position;
            const gap=distance(p,x,z);
            if (gap<.54 && gap<distance(p,player.x,player.z)) return false;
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
        get watching() { return [...guests.values()].some(g=>g.rest?.activity==="tv"); },
        get summary() {
            return [...guests.values()].filter(g=>g.state==="daily")
                .map(g=>g.resident.name+activityLabel(g)).join(" · ");
        },
        unobstruct,
        status(id) {
            const g = guests.get(id);
            if (g?.state==="daily") return activityLabel(g);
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


function activityLabel(g) {
    return g.rest ? g.rest.label : g.task ? "去"+g.task.label : "休息";
}

// The actor origin is between the feet. Use the measured offset from the
// front of each seat, including a booster so the little one's chin clears the table.
export function activitySpots(id,deck) {
    const {lift,x:foot,bed}=assignments[id];
    const child=id==="sister";
    const sofa=(x,z)=>deck
        ? {kind:"sit",walk:[x,z-1.18],pos:[x,lift+.06,z-.64-(foot-1.166)],yaw:Math.PI}
        : restSpot(id,"sit");
    const mealZ=deck ? 1.44:7.68;
    const mealX=deck ? 4.06:2.40;
    const booster=child ? (deck ? .23 : .17) : 0;
    const seatY=(deck ? .655 : .475)+booster;
    const bedX=child ? 16.14 : id==="father" ? -17.55:-15.75;
    const bedZ=child ? 1.81 : -6.61;
    const nap=deck ? {
        kind:"sleep", walk:[bedX,bedZ+2.77], yaw:0,
        incline:child ? .24:.128,
        pos:[bedX,child ? 1.066:1.074,bedZ-(child ? 1.24:1.46)+bed[3]]
    } : restSpot(id,"sleep");
    const play=deck ? [15.28,11.78] : [2.94,12.29];
    const cook=deck ? [4.95,-6.82] : [6.8,5.33];
    const tasks=[
        {...sofa(-5.55,-.45), activity:"tv",label:"看电视",pose:"home"},
        {...sofa(5.62,12.28), activity:"read",label:"看书",pose:"read"},
        {...nap,activity:"sleep",label:"睡觉",pose:"sleep"},
        {activity:"eat",label:"吃饭",pose:"eat",kind:"sit",yaw:Math.PI,
            walk:deck ? [3.04,mealZ] : [3.13,mealZ],
            pos:[mealX,seatY+lift-.54,mealZ-(deck ? (child ? .41:.515) : .294+(foot-1.166))],
            booster,mealX,mealZ,seatY},
        {activity:"play",label:"玩玩具",pose:"play",kind:"stand",yaw:deck ? .68 : Math.PI,
            walk:play,pos:[play[0],0,play[1]]}
    ];
    // A second play space keeps the bedrooms usable when the player
    // stops in the only passage to the balcony.
    if (!deck) tasks.push({...tasks.find(s=>s.activity==="play"),
        walk:[5.06,3.31],pos:[5.06,0,3.31],yaw:halfPi});
    if (!child) tasks.push({activity:"cook",label:"做饭",pose:"cook",kind:"stand",
        walk:cook,pos:[cook[0],0,cook[1]],yaw:Math.PI});
    return tasks;
}

export function createDailyLife(scene,deck,random=Math.random) {
    const book=new T.Group(), stove=new T.Group(), toy=new T.Group(), meal=new T.Group();
    scene.add(book,stove,toy,meal);
    book.visible=stove.visible=toy.visible=meal.visible=false;
    stove.position.set(deck?4.95:6.8,deck ? 1.11:1.005,deck ? -7.61:4.73);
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
    const spoon=part(stove,new T.CylinderGeometry(.018,.019,1,9),0x8b5533,0,.32,.17);
    const up=new T.Vector3(0,1,0),tip=new T.Vector3(),shaft=new T.Vector3();
    const steam=[0,1,2].map(()=>part(stove,new T.SphereGeometry(.041,8,6),0xfffaec,0,0,0));

    // A handheld biplane, fruit plate and a detachable child's cushion.
    const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
    part(toy,new T.SphereGeometry(1,12,8),0xf35d35,0,0,0).scale.set(.066,.069,.235);
    for(const y of [-.038,.071]) part(toy,box(.53,.022,.117),0xffce52,0,y,.04);
    part(toy,box(.18,.02,.072),0x4eb6c6,0,.015,-.165);
    part(toy,box(.025,.115,.087),0x3683ab,0,.045,-.15);
    const blade=part(toy,box(.22,.028,.02),0x4c5049,0,0,.239);
    const cushion=part(meal,box(.38,1,.35),0xf7b743,0,0,0);
    for(let i=0;i<5;i++) {
        const a=i*2.4;
        part(meal,new T.SphereGeometry(.045,8,6),[0xeb7837,0x82ba48,0xffca57][i%3],
            .068*Math.cos(a),.04+i*.007,.068*Math.sin(a));
    }
    const hand=new T.Vector3(), forward=new T.Vector3();
    const bite=part(meal,new T.SphereGeometry(.046,10,8),0xff9b3c,0,0,0);
    function update(guests,t) {
        book.visible=stove.visible=toy.visible=meal.visible=false;
        for(const g of guests.values()) {
            const s=g.rest;
            if (!s?.activity || !g.body.visible) continue;
            const h=g.resident.targetHeight, small=g.id==="sister";
            const bone=g.actor.root.getObjectByName("Hand.R");
            if (bone) scene.worldToLocal(bone.getWorldPosition(hand));
            else hand.copy(g.body.position).addScalar(.15);
            if (s.activity==="read") {
                book.visible=true;
                book.position.copy(g.body.position);
                book.rotation.set(.052*Math.sin(t*2.4),s.yaw,0,"YXZ");
                book.scale.setScalar(small ? .92:1.23);
                book.position.y+=small ? .035 : h*.41-.33;
            } else if (s.activity==="play") {
                toy.visible=true;
                forward.set(Math.sin(s.yaw),0,Math.cos(s.yaw));
                toy.position.copy(hand).addScaledVector(forward,small ? .076:.108);
                toy.position.y+=small ? .025:.043;
                toy.scale.setScalar(small ? .59:.86);
                toy.rotation.set(.17*Math.cos(4*t),s.yaw+.34*Math.sin(2*t),.33*Math.cos(3*t),"YXZ");
                blade.rotation.z=t*21;
            } else if (s.activity==="eat") {
                meal.visible=true;
                meal.position.set(s.mealX,deck?1.095:.838,deck ? .38:7);
                cushion.visible=!!s.booster;
                cushion.scale.y=s.booster||1;
                cushion.position.set(0,s.seatY-s.booster/2-meal.position.y,s.mealZ-meal.position.z-(deck ? .205:.102));
                bite.position.copy(hand).sub(meal.position);
                bite.position.y+=.03;
                bite.position.z-=.034;
                bite.visible=Math.cos(t*2.85)<.89;
            } else if (s.activity==="cook") {
                stove.visible=true;
                tip.set(.084*Math.sin(4*t),.19,.023*Math.cos(4*t));
                shaft.copy(hand).sub(stove.position).sub(tip);
                spoon.position.copy(tip).addScaledVector(shaft,.53);
                spoon.scale.y=shaft.length()*1.06;
                spoon.quaternion.setFromUnitVectors(up,shaft.normalize());
            }
        }
        if (!stove.visible) return;
        steam.forEach((m,i)=>{
            const u=(t*.67+i/3)%1;
            m.position.set(.085*Math.sin(i*3+u*6),.22+.42*u,-.04);
            m.scale.setScalar(Math.sin(u*Math.PI));
        });
    }
    return {deck,random,update,speed:deck ? 1.95:1};
}
