import {search} from "./zootopia-access.js?v=2";
// Positions here are in outdoor world coordinates. A seat or an apartment
// parent must be released before reserving any ground positions.
const posts = [
    [6.54, 14.34],
    [7.56, 14.34],
    [6.54, 16.46],
    [7.56, 16.46],
    [8.57, 14.83],
    [9.23, 12.5],
    [8.38, 18.9],
    [9.91, 18.97],
    [10.82, 18.97],
    [6.18, 14.18],
    [1.8, 15.85],
    [-1.9, 11.7],
    [1.9, 4.4],
    [-14.1, 6.1],
    [-3.3, -1.4],
    [-7.6, -1.4],
    [-11.2, 4.1],
    [5.2, 4.2],
    [9.3, 4.8],
    [-7.42, 16.97],
];
const offsets = [
    [-0.91, -0.88],
    [0.91, -0.88],
    [0, -1.84],
];
const alternatives = [];
for (const radius of [1.16, 1.91, 2.68, 3.42]) {
    for (let i = 0; i < 16; i++) {
        const angle = ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 8;
        alternatives.push([Math.sin(angle) * radius, -Math.cos(angle) * radius]);
    }
}
// Keep taller actors out of the normal chase camera's sightline. On
// narrow walkways try the sides and the far side of the player first.
const sideSlots = alternatives.filter(([dx, dz]) => dz >= 0 || Math.abs(dx) >= 0.72);
const distance = (p, x, z) => Math.hypot(p.x - x, p.z - z);

export function createFormation(canWalk, walkHeight, obstacles = posts, slots = offsets, steady = false) {
    // Only sample the leader's trail after actual movement. At a corner a
    // follower can trace the last safe turn instead of cutting the inside.
    const trail=[];
    // Keep one walking assignment through an orbit. Rotate the formation with
    // actual travel, not with every change of facing next to a railing.
    let heading, lastX, lastZ;
    const steps=new WeakMap();
    function connected(a,b){
        const n=Math.ceil(distance(a,b.x,b.z)/.26);
        for(let i=1;i<n;i++){
            const t=i/n;
            if(!canWalk(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;
        }
        return true;
    }
    function clear(x, z) {
        if (!canWalk(x, z)) return false;
        for (const [px, pz] of obstacles) if ((x - px) ** 2 + (z - pz) ** 2 < 0.42 ** 2) return false;
        return canWalk(x - 0.16, z) && canWalk(x + 0.16, z) && canWalk(x, z - 0.16) && canWalk(x, z + 0.16);
    }

    // Reserve distinct destinations before moving anyone. Narrow piers and
    // bridge approaches often cannot accommodate the default triangle.
    function arrange(group, leader, yaw, snap = false) {
        if(snap||trail.length&&distance(trail[0],leader.x,leader.z)>3)trail.length=0;
        if(!trail.length||distance(trail[0],leader.x,leader.z)>.38){
            trail.unshift({x:leader.x,z:leader.z});
            if(trail.length>26)trail.pop();
        }
        let travel=0;
        if(steady){
            if(snap||heading==null||distance(leader,lastX,lastZ)>4){
                heading=yaw;lastX=leader.x;lastZ=leader.z;
            }
            const d=distance(leader,lastX,lastZ);
            if(d>.035){
                travel=d;
                const diff=Math.atan2(Math.sin(yaw-heading),Math.cos(yaw-heading));
                heading+=Math.max(-d*.84,Math.min(d*.84,diff));
                lastX=leader.x;lastZ=leader.z;
            }
            yaw=heading;
        }
        const taken = [leader];
        const c = Math.cos(yaw),
            s = Math.sin(yaw);
        for (let i = 0; i < group.length; i++) {
            const r = group[i];
            const choose = ([dx, dz]) => {
                const x = leader.x + c * dx + s * dz,
                    z = leader.z - s * dx + c * dz;
                if (taken.some((p) => distance(p, x, z) < 0.84) || !clear(x, z)) return false;
                if(!connected(leader,{x,z}))return false;
                r.slot = { x, z };
                return true;
            };
            const old=r.slot;
            if(steady&&!snap&&old){
                const dx=old.x-leader.x,dz=old.z-leader.z;
                const span=Math.hypot(dx,dz);
                // Keep walking continuously down open paths. Prefer the previous
                // safe spot over a large lateral swap when the leader reverses.
                const [sx,sz]=slots[i];
                if(travel&&Math.hypot(dx-c*sx-s*sz,dz+s*sx-c*sz)<travel*1.45+.05&&choose(slots[i])){
                    taken.push(r.slot);
                    continue;
                }
                // Let a relative stay on a clear patch while the child turns.
                if(span>=.96&&span<2.14&&clear(old.x,old.z)&&connected(leader,old)&&
                    taken.every(p=>distance(p,old.x,old.z)>.82)){
                    taken.push(old);
                    continue;
                }
            }
            r.slot = null;
            const preferred = slots[i];
            if (!choose(preferred) && !sideSlots.some(choose)) alternatives.some(choose);
            if(!r.slot){
                // A safe point along the path is preferable to a free slot
                // across a railing, particularly at the far end of a pier.
                for(const q of trail){
                    if(taken.every(p=>distance(p,q.x,q.z)>.86)&&clear(q.x,q.z)){
                        r.slot={x:q.x,z:q.z};break;
                    }
                }
            }
            if (!r.slot) continue;
            taken.push(r.slot);
            if (snap) {
                steps.delete(r);
                r.detour=r.planning=null;
                const { x, z } = r.slot,
                    root = r.actor.root;
                root.position.set(x, walkHeight(x, z), z);
                root.rotation.set(0, Math.atan2(leader.x - x, leader.z - z), 0);
                r.safeGroundPosition = { x, z };
                r.blockedTime = 0;
            }
        }
    }

    function follow(r,group,leader,dt){
        if(!steady)return advance(r,group,leader,dt);
        const p=r.actor.root.position,x=p.x,z=p.z,old=steps.get(r);
        const moved=advance(r,group,leader,dt);
        if(!moved){steps.delete(r);return false;}
        const dx=p.x-x,dz=p.z-z;
        // Braking for a frame is preferable to a 180-degree step back into
        // the same person. Never suppress an escape from a crowded position.
        if(old&&dx*old.x+dz*old.z<-.5*Math.hypot(dx,dz)*Math.hypot(old.x,old.z)&&
           distance(leader,x,z)>.78&&canWalk(x,z)){
            p.set(x,walkHeight(x,z),z);
            steps.delete(r);
            return false;
        }
        const velocity=old||{};velocity.x=dx;velocity.z=dz;steps.set(r,velocity);
        return true;
    }
    function advance(r, group, leader, dt) {
        if (!r.slot || dt <= 0) return false;
        const p = r.actor.root.position,
            target = r.slot;
        const gap = distance(p, target.x, target.z);
        const others = [leader];
        for (const other of group) if (other !== r) others.push(other.actor.root.position);
        const free = (x, z) => others.every((q) => distance(q, x, z) >= 0.69);
        // A map jump or a newly summoned relative can be on the other side
        // of the island. Never interpolate a long straight line through water.
        if ((gap > 13 || (!steady && gap > 3 && r.blockedTime > 2.4)) && free(target.x, target.z)) {
            r.detour=r.planning=null;
            p.set(target.x, walkHeight(target.x, target.z), target.z);
            r.blockedTime = 0;
            return false;
        }
        if (gap < (steady?.19:.09) && free(p.x, p.z)) {
            r.blockedTime = 0;
            return false;
        }
        // A turn can put a child directly in front of the leader. Step
        // aside first, then recover the normal formation behind them.
        const nearLeader=distance(p,leader.x,leader.z);
        if(nearLeader<(steady?.79:.91)&&(steady||gap>.1)){
            const away=Math.atan2(p.x-leader.x,p.z-leader.z);
            let best=null,score=Infinity;
            const step=Math.min(steady?.34:.42,dt*6.2);
            for(const turn of [0,.48,-.48,1,-1,1.44,-1.44]){
                const x=p.x+Math.sin(away+turn)*step,z=p.z+Math.cos(away+turn)*step;
                const gapToLeader=distance(leader,x,z);
                if(gapToLeader<=nearLeader||!canWalk(x,z)||
                    others.slice(1).some(q=>distance(q,x,z)<.69))continue;
                const rating=distance(target,x,z)+Math.max(0,.81-gapToLeader)*6;
                if(rating<score){score=rating;best={x,z,yaw:away+turn};}
            }
            if(best){
                r.motionYaw=best.yaw;r.blockedTime=0;
                p.set(best.x,walkHeight(best.x,best.z),best.z);
                return true;
            }
        }
        let goal=target;
        const obstructed=gap>.8&&!connected(p,target);
        // A hedge can separate the last child from the turn even when
        // the next breadcrumb is near. Plan a short independent bypass.
        if(!obstructed){r.detour=r.planning=null;}
        else if(gap>3.45&&!r.detour&&!r.planning)r.planning=search(p,target,canWalk);
        if(r.planning){
            const result=r.planning.next();
            if(!result.done)return false;
            r.planning=null;r.detour=result.value;
        }
        while(r.detour?.length&&distance(p,r.detour[0].x,r.detour[0].z)<.12)r.detour.shift();
        if(!r.detour?.length)r.detour=null;
        if(r.detour)goal=r.detour[0];
        else if(obstructed){
            for(const q of trail){
                const d=distance(p,q.x,q.z);
                if(d<.31||d>Math.min(4.2,gap+1)||!free(q.x,q.z)||distance(target,q.x,q.z)>gap+.25)continue;
                if(connected(p,q)){goal=q;break;}
            }
        }
        const dir = Math.atan2(goal.x - p.x, goal.z - p.z);
        const remaining=distance(p,goal.x,goal.z);
        const step=Math.min(remaining,dt*Math.min(6.4,steady?gap*4.5:1+gap*5));
        for (const a of [0, 0.57, -0.57, 1.16, -1.16, 1.64, -1.64]) {
            const x = p.x + Math.sin(dir + a) * step,
                z = p.z + Math.cos(dir + a) * step;
            if(steady&&gap<1.35&&distance(goal,x,z)>remaining-.008*step)continue;
            if (!(r.detour||gap>2.1?canWalk(x,z):clear(x,z))||step>.26&&!canWalk((p.x+x)*.5,(p.z+z)*.5)) continue;
            if (others.some((q) => distance(q, x, z) < 0.69 && distance(q, x, z) <= distance(q, p.x, p.z)))
                continue;
            r.motionYaw=dir+a;
            p.set(x, walkHeight(x, z), z);
            r.blockedTime = Math.abs(a) > 1.15 ? (r.blockedTime || 0) + dt : 0;
            return true;
        }
        r.blockedTime = (r.blockedTime || 0) + dt;
        return false;
    }
    return { arrange, follow };
}

// The two side piers reach x=11.42. Allow the hull to turn only beyond
// their ends. Approach the berth stern first along its clear centreline.
const channelEnd = 13.87;
const east = Math.PI / 2;
export function sail(p, yaw, speed, dt, horizontal, forward, returning, dock, inLake) {
    const channel = p.x < channelEnd - 0.001;
    let turn = 0;
    if (returning) {
        const dx = (channel ? dock.x : channelEnd) - p.x,
            dz = dock.z - p.z;
        const gap = Math.hypot(dx, dz);
        const lineUp = channel || gap < 0.08;
        const delta = (lineUp ? east : Math.atan2(dx, dz)) - yaw;
        turn = Math.max(-dt * 2.5, Math.min(dt * 2.5, Math.atan2(Math.sin(delta), Math.cos(delta))));
        if (!lineUp) {
            speed = Math.max(0, Math.cos(delta)) * Math.min(4.2, gap * 3);
            const t = Math.min(1, (speed * dt) / gap);
            p.x += dx * t;
            p.z += dz * t;
        } else if (Math.cos(delta) > 0.999) {
            p.z = dock.z;
            p.x = Math.max(dock.x, p.x - dt * Math.min(2.5, Math.max(0.45, (p.x - dock.x) * 2)));
            speed = -Math.min(2.5, (p.x - dock.x) * 2);
        } else speed = 0;
    } else {
        const desired = forward > 0 ? 4.7 : forward < 0 ? -2 : 0;
        speed += (desired - speed) * (1 - Math.exp(-2.8 * dt));
        turn = channel ? 0 : -horizontal * dt * (Math.abs(speed) > 0.12 ? 1.16 : 0.66);
        const x = p.x + Math.sin(yaw + turn) * speed * dt,
            z = p.z + Math.cos(yaw + turn) * speed * dt;
        if (channel) {
            p.x = Math.max(dock.x, x);
            if (p.x === dock.x && speed < 0) speed = 0;
        } else if (x >= channelEnd && inLake(x, z, 2.45)) {
            p.x = x;
            p.z = z;
        } else speed = 0;
    }
    return { speed, turn, arrived: returning && Math.hypot(p.x - dock.x, p.z - dock.z) < 0.08 };
}
