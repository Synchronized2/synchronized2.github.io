const T = window.THREE;
const { lerp, smoothstep, degToRad } = T.MathUtils;
const Y = new T.Vector3(0, 1, 0);
const steel = 0x233449, silver = 0xd3dfe1, amber = 0xffbc48;

// Local coordinates are measured from the station. The fourth column is
// banking in degrees. The loop uses its own lateral axis through the inversion.
const tracks = {
    decepticoaster: {
        title: "霸天虎过山车", rail: 0x458def, spine: 0x1749aa, post: steel,
        shell: 0x3853c6, trim: 0x93eeff, cars: 6, interval: 1.36,
        points: [
            [0,.65,0], [5,.65,0], [9,1,-.4,-12], [13,3.5,-2.5,-30], [16.8,8,-6,-54],
            [16.5,13.3,-11,-45], [14,16,-16,-27], [10,15,-19,-14], [6,9,-20.6,-9],
            [3,3.7,-21.3], [0,2,-21.6],
            ...Array.from({length: 13}, (_, i) => {
                const angle = i * Math.PI / 6;
                return [-6 - 5.2*Math.sin(angle), 7.8 - 6*Math.cos(angle), -21 + 4.4*i/12, "loop"];
            }),
            [-11,2,-16.2,-16], [-15,4,-14.6,-43], [-17,7,-10,-51], [-14,9,-6,-42],
            [-10,9.5,-6,-26], [-4,6.5,-8], [2,4.5,-11,22], [7,3.7,-12,48], [10,3,-11,52],
            [11.2,2.7,-8.5,52], [10,2.1,-6,45], [7,1.57,-5,20], [-6,1.3,-5], [-10,1.1,-5,-16],
            [-12.4,1,-4.22,-25], [-13.3,.92,-2.5,-33], [-12.4,.83,-.78,-25], [-10,.7,0,-13], [-5,.65,0]
        ]
    },
    hippogriff: {
        title: "鹰马飞行", rail: 0xde995b, spine: 0x834330, post: 0x684634,
        shell: 0xb15a29, trim: 0xffcc71, cars: 4, interval: 1.35,
        points: [
            [0,.65,0], [4,.65,0], [7,1,-1,-9], [8.7,2.3,-4,-15], [8,4,-8,-13],
            [4,5.3,-11,-11], [0,6.5,-11.8,-9], [-4,5,-10.5,-24], [-5.4,2.3,-8,-32],
            [-4,1,-5.8,-29], [0,.95,-4.5,-32], [2.7,1.4,-5.0,-36], [3.4,1.9,-6.37,-36], [2,2.5,-8.25,-33],
            [-1,3.6,-8.3,-16], [-5,4.6,-6], [-8.3,2.9,-4,-35], [-8.1,1.5,-1.7,-27],
            [-5,.72,0,-9], [-3,.65,0]
        ]
    },
    loop: {
        title: "萌转过山车", rail: 0xffe056, spine: 0xf5528f, post: 0x42bebe,
        shell: 0xfe6b9c, trim: 0xffea63, cars: 4, interval: 1.44,
        points: [
            [0,.65,0], [3,.65,0], [5.8,.96,-.6,-9], [7.2,1.8,-2,-14],
            [7.55,2.9,-4.4,-11], [6.2,3.8,-7.7,-10], [3.3,4.3,-9.5,-7],
            [1.7,3.85,-8.55,-11], [1.15,2.65,-6.45,2], [.3,1.56,-4.83,17],
            [-1.22,1.34,-4.34,21], [-2.55,1.63,-5.43,16], [-2.98,2.23,-7.87,-5],
            [-4.38,3.06,-9.48,-15], [-6.45,3.17,-9.22,-19], [-7.56,2.19,-7.53,-16],
            [-7.52,1.22,-4.17,-8], [-6.78,.91,-1.7,-15], [-5.3,.73,-.44,-7], [-3.8,.65,0]
        ]
    },
    flyers: {
        title: "飞越侏罗纪", rail: 0xe2ded2, spine: 0x267d76, post: 0x526f66,
        shell: 0xf97728, trim: 0xffde7a, cars: 3, interval: 1.57,
        points: [
            [0,2.8,0], [6,2.8,0], [10,3.1,-.7,-8], [12,4,-3,-13], [12,6,-9,-9],
            [9,8,-14,-11], [4,8.7,-17,-7], [-1,8.6,-17.5,-4], [-8.8,7.6,-16.5,-10],
            [-12,6.5,-13,-16], [-11,5.75,-9.8,-18], [-7,5,-8.6,-10], [-3,5.4,-10,4],
            [2,6.1,-12,16], [6,6,-10,21], [6.5,4.7,-7,18], [3,3.75,-5,12], [-2,3.85,-4.9],
            [-7,3.6,-5,-8], [-11.8,3.1,-3.9,-16], [-12.1,2.9,-1.4,-16], [-9,2.8,0,-5], [-5,2.8,0]
        ]
    }
};

// Generate a single arc-length table for the rails, cars and camera. Store
// travel time separately so that couplers keep the same spacing on a hill.
function route(kind, points) {
    const curve = new T.CatmullRomCurve3(points.map(([x,y,z]) => new T.Vector3(x,y,z)), true);
    curve.arcLengthDivisions = points.length * 48;
    const length = curve.getLength();
    const count = 4 * Math.ceil(length / .88);
    const step = length / count;
    const axes = points.map(([,,,bank], i) => {
        if (bank === "loop") return new T.Vector3(0,0,1);
        const forward = curve.getTangent(i / points.length);
        return Y.clone().cross(forward).normalize().applyAxisAngle(forward, degToRad(bank || 0));
    });
    const sides = new T.CatmullRomCurve3(axes, true, "catmullrom");
    const frames = [];
    const basis = new T.Matrix4();
    for (let i = 0; i <= count; i++) {
        const t = curve.getUtoTmapping(i / count);
        const p = curve.getPoint(t), forward = curve.getTangent(t);
        const up = forward.clone().cross(sides.getPoint(t)).normalize();
        const side = up.clone().cross(forward);
        const q = new T.Quaternion().setFromRotationMatrix(basis.makeBasis(side, up, forward));
        const distance = i * step;
        let speed;
        if (kind === "decepticoaster") {
            speed = Math.sqrt(36 + 11 * (16.5 - p.y));
        } else if (kind === "hippogriff") {
            speed = lerp(2.45, Math.sqrt(13 + 8 * (6.7 - p.y)), smoothstep(t, .30, .37));
        } else if (kind === "loop") {
            speed = lerp(2.35, Math.sqrt(10 + 5 * (4.5 - p.y)), smoothstep(t, .24, .36));
        } else {
            speed = 4.6 - p.y * .18;
        }
        const launch = smoothstep(distance, 0, 10);
        const brake = smoothstep(length - distance, 0, length * .18);
        speed = lerp(1.25, speed, launch * brake);
        frames.push({ p, q, up, side, time: 0, speed });
    }
    // Cap angular velocity in the tight turns. Sweep in both directions to
    // carry braking into the approach and limit acceleration on the exit.
    const rate = kind === "decepticoaster" ? 3.5 : kind === "loop" ? 1.5 : 2.2;
    const accel = kind === "decepticoaster" ? 10 : 4;
    for (let i = 0; i < count; i++) {
        const turn = frames[i].q.angleTo(frames[i+1].q);
        frames[i].speed = Math.min(frames[i].speed, rate * step / turn);
    }
    const limit = speed => Math.sqrt(speed * speed + 2 * accel * step);
    for (let i = count - 1; i >= 0; i--) {
        frames[i].speed = Math.min(frames[i].speed, limit(frames[i+1].speed));
    }
    let duration = 0;
    for (let i = 1; i <= count; i++) {
        const prev = frames[i-1].speed;
        frames[i].speed = Math.min(frames[i].speed, limit(prev));
        duration += 2 * step / (frames[i].speed + prev);
        frames[i].time = duration;
    }
    function distanceAt(progress) {
        let lo = 0, hi = count;
        const time = duration * progress;
        while (hi - lo > 1) {
            const i = (hi + lo) >> 1;
            if (frames[i].time < time) lo = i;
            else hi = i;
        }
        return step * (lo + (time - frames[lo].time) / (frames[hi].time - frames[lo].time));
    }
    function pose(distance, p, q) {
        const f = ((distance + length) % length) / step;
        const i = Math.min(count - 1, Math.floor(f));
        p.lerpVectors(frames[i].p, frames[i+1].p, f - i);
        q.slerpQuaternions(frames[i].q, frames[i+1].q, f - i);
    }
    return { frames, duration, distanceAt, pose };
}

// Sweep the two running rails and the tubular spine into one indexed mesh.
function rails(parent, frames, style, hanging) {
    const positions = [], normals = [], colors = [], index = [];
    const divisions = 6;
    const n = new T.Vector3();
    for (const [x, y, radius, tint] of [[-.43,0,.061,style.rail], [.43,0,.061,style.rail],
        [0,hanging ? .24 : -.24,.145,style.spine]]) {
        const color = new T.Color(tint);
        for (let i = 0; i < frames.length; i += 2) {
            const { p, side, up } = frames[i];
            const center = p.clone().addScaledVector(side, x).addScaledVector(up, y);
            const base = positions.length / 3;
            for (let j = 0; j < divisions; j++) {
                const a = j * Math.PI * 2 / divisions;
                n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
                normals.push(n.x, n.y, n.z);
                n.multiplyScalar(radius).add(center);
                positions.push(n.x, n.y, n.z);
                colors.push(color.r,color.g,color.b);
                if (!i) continue;
                const u = base + j, v = base + (j+1) % divisions;
                index.push(u-divisions, v-divisions, u, u, v-divisions, v);
            }
        }
    }
    const geometry = new T.BufferGeometry();
    for (const [key, data] of [["position",positions], ["normal",normals], ["color",colors]]) {
        geometry.setAttribute(key, new T.Float32BufferAttribute(data,3));
    }
    geometry.setIndex(index);
    const track = new T.Mesh(geometry, new T.MeshLambertMaterial({vertexColors:true}));
    track.castShadow = track.receiveShadow = true;
    parent.add(track);
}

function trestles(parent, kit, frames, style, hanging, wood) {
    const { box, beam, cyl } = kit;
    const { post, spine } = style;
    const offset = hanging ? .14 : -.14;
    const spacing = wood ? 12 : hanging ? 24 : 16;
    for (let i = 0; i < frames.length-1; i += 4) {
        const { p, q, up, side } = frames[i];
        const tie = p.clone().addScaledVector(up, offset);
        box(parent, spine, tie.x, tie.y, tie.z, 1.08, .18, .115).quaternion.copy(q);
        if (i % spacing || up.y < .28 || (Math.abs(p.x) < 5 && p.z > -1)) continue;
        const joint = p.clone().addScaledVector(up, offset * 2);
        const across = side.clone().setY(0).normalize();
        // Inverted trains need an open space underneath. Position the column
        // outside the seats and carry the track on a cantilever.
        const foot = joint.clone();
        if (hanging) foot.addScaledVector(across, 1.68);
        // Do not drive an upper support through a lower return run.
        if (frames.some(({p:other}) => other.y < joint.y - 1 &&
            (other.x - foot.x)**2 + (other.z - foot.z)**2 < 1.8)) continue;
        const height = joint.y;
        const cross = joint.clone().addScaledVector(across,.87);
        const far = joint.clone().addScaledVector(across,-.87);
        if (wood) {
            beam(parent, post, cross.toArray(), far.toArray(), .10);
            for (const end of [cross, far]) {
                box(parent, post, end.x, height/2, end.z, .17,height,.17);
                box(parent, 0xbdb1a1, end.x,.11,end.z,.36,.22,.36);
            }
            if (height > 1.5) {
                beam(parent, spine, cross.toArray(), far.clone().setY(.17).toArray(), .065, 4);
                beam(parent, spine, far.toArray(), cross.clone().setY(.17).toArray(), .065, 4);
            }
        } else {
            if (hanging) beam(parent, post, joint.toArray(), foot.toArray(), .13);
            cyl(parent, post, foot.x,height/2,foot.z,.132,.185,height,8);
            cyl(parent, silver, foot.x,.145,foot.z,.33,.37,.29,8);
            cyl(parent, hanging ? amber : style.rail, foot.x,.35,foot.z,.195,.195,.11,8);
        }
    }
}

function station(parent, kit, style, hanging, wood, candy) {
    const { box, sign, cyl, beam, ball, glow } = kit;
    const trim = wood ? 0xeab978 : style.trim;
    const frame = wood || candy ? style.post : steel;
    const deck = wood ? 0xad724a : candy ? 0xf992a8 : 0x748292;
    const lamp = glow(candy ? 0xffe8a4 : trim);
    const height = hanging ? 3.6 : 3.42;
    for (const side of [-1,1]) {
        box(parent, deck,-.8,.17,side*1.39,9.4,.34,1.02);
        box(parent, amber,-.8,.351,side*.97,9.4,.024,.12);
        const x = side*3.22;
        box(parent, frame,x,1.78,1.67,.21,3.56,.21);
        box(parent, lamp,x,1.91,1.79,.078,2.55,.04);
        cyl(parent, frame,x,.44,1.67,.20,.30,.62,8);
        for (let i = 0; i < 3; i++) {
            box(parent, deck,x, .15 + i*.05,1.65, .42,.045,.42);
        }
        if (candy) {
            for (let i = 0; i < 4; i++) {
                cyl(parent, i%2 ? style.shell : trim,x,.92+i*.56,1.67,.19,.19,.225,8);
            }
            ball(parent,style.shell,x,height+.42,1.67,.56);
            ball(parent,lamp,x,height+.53,2.16,.19);
        } else if (wood) {
            const roof = box(parent, 0x7a372b,x*.57,height+.91,1.65,4.08,.16,1.39);
            roof.rotation.z = -side*.21;
            beam(parent,frame,[x,2.1,1.67],[side*2.36,3.1,1.67],.094);
        } else {
            box(parent,trim,x,height,1.85,.49,.47,.1).rotation.z = Math.PI/4;
            box(parent,style.shell,x,height,1.91,.3,.3,.1).rotation.z = Math.PI/4;
        }
    }
    box(parent, candy ? style.spine : frame,0,height,1.66,7.15,.91,.3);
    box(parent, trim,0,height+.48,1.66,7.39,.09,.48);
    sign(parent,style.title,0,height,1.824,5.3,.8,candy ? "#a5295c" : wood ? "#67412b" : "#15364b","#fff4d4");
    for (let i = -9; i <= 9; i++) {
        ball(parent,lamp,i*.33,height+.48,1.91,.058);
    }
    for (let i = -5; i <= 3; i++) cyl(parent, frame,i,.78,-1.72,.046,.046,.92,6);
    beam(parent,trim,[-5,1.23,-1.72],[3,1.23,-1.72],.061);
    for (let i = 0; i < 3; i++) {
        box(parent, deck,0,.056*(3-i),2.05+i*.27,4.6,.112*(3-i),.28);
    }
}

// The return runs sit lower than the launch. Keep taller scenery on the
// inside of the turns, clear of the vehicle and passenger envelopes.
function infield(root, kit, kind) {
    const {box, cyl, group, ball, beam, glow} = kit;
    if (kind === "decepticoaster") {
        const blue = glow(0x70dfff);
        for (const [x,z,h] of [[-8,-11.5,2.9],[7,-16.7,3.3]]) {
            cyl(root,0x4f6477,x,.09,z,4.4,4.7,.18,8);
            cyl(root,steel,x,.22,z,3.3,3.64,.24,8);
            cyl(root,0x405572,x,.4+h/2,z,1.42,2,h,8);
            for (let i=0; i<8; i++) {
                const ray = group(root,x,0,z);
                ray.rotation.y = (i+.5)*Math.PI/4;
                box(ray,blue,0,h*.5+.45,1.617,.146,h*.75,.094).rotation.x = -.54/h;
                box(ray,amber,0,.337,3.25,.75,.12,.23);
            }
            cyl(root,blue,x,h+.42,z,1.437,1.437,.167,8);
            cyl(root,steel,x,h+.69,z,1.682,1.696,.374,8);
            cyl(root,silver,x,h+1.212,z,.631,1.134,.675,8);
        }
    } else if (kind === "hippogriff") {
        for (const [x,z,h] of [[-8.65,-10.9,4.7],[-7.45,-11.7,3.8],[-8.9,-8.4,2.7],
            [8.6,-11.4,3.5],[7.4,-12.1,3.1],[-4,-3.1,2.6],[5,-5.7,3.3]]) {
            cyl(root,0x78503c,x,h*.175,z,.11,.175,h*.35,6);
            cyl(root,0x225c50,x,h*.486,z,.14,h*.258,h*.537,8);
            cyl(root,0x337763,x,h*.69,z,.109,h*.22,h*.48,8);
            cyl(root,0xfafdfb,x,h*.839,z,.025,h*.154,h*.329,8);
            ball(root,0x949189,x+.52,.29,z,.664,.57,.61);
        }
    } else if (kind === "loop") {
        for (const [x,z,h,tint] of [[-5,-5.1,3.3,0xffc932],[4,-5.5,3.6,0xee5881],[2.94,-3.4,2.1,0x63dcdc]]) {
            cyl(root,0xffefdb,x,h/2,z,.09,.09,h,8);
            for (let i=0; i<4; i++) {
                const ring = cyl(root,i%2 ? 0xfff5dc : tint,x,h,z+i*.06,.807-i*.193,.801-i*.193,.189,16);
                ring.rotation.x = Math.PI/2;
            }
            ball(root,0x53ba79,x,.32,z,1.25,.55,.683);
        }
    } else {
        for (const [r,y,tint] of [[7.15,.076,0xdeb977],[6.65,.095,0x63cabc],[5.85,.111,0x3599b0]]) {
            cyl(root,tint,-4,y/2,-11.4,r,r,y,28).scale.z *= .6;
        }
        for (const [x,z,h] of [[-11,-16,2.9],[-7,-16.7,3.7],[-2,-15.1,4.56],[-7.6,-7.1,1.53],
            [2.37,-8.13,2.14],[8.78,-5.77,3.4],[10.58,-12.12,2.91],[12.3,-15.83,4.36]]) {
            ball(root,0x627a6a,x,.46,z,1,.773,.937);
            beam(root,0x805845,[x,0,z],[x+.32,h,z],.135);
            for (let i=0; i<7; i++) {
                const ray = group(root,x+.32,h,z);
                ray.rotation.y = i*Math.PI*2/7;
                const frond = cyl(ray,i%2 ? 0x349154 : 0x74b755,0,-.126,.54,.04,.38,1.53,5);
                frond.rotation.x = 1.79;
                frond.scale.z *= .28;
            }
        }
    }
}

function visitor(kit, car, x, y, coat, hair, hat) {
    const { box, ball, beam, cyl } = kit;
    const skin = 0xf5bb89;
    box(car,coat,x,y+.687,-.033,.36,.48,.33);
    ball(car,skin,x,y+1.078,0,.207,.227,.211);
    ball(car,hair,x,y+1.156,-.049,.224,.205,.196);
    if (hat) {
        cyl(car,hat,x,y+1.251,0,.174,.233,.155,10);
        box(car,hat,x,y+1.187,.186,.331,.038,.206);
    }
    for (const s of [-1,1]) {
        const a = x + s*.21;
        box(car,steel,x+s*.079,y+1.077,.198,.035,.047,.024);
        box(car,steel,x+s*.114,y+.742,.133,.051,.415,.044).rotation.z = s*-.119;
        beam(car,coat,[a,y+.85,0],[a,y+.675,.32],.076);
        beam(car,skin,[a,y+.675,.32],[a,y+.675,.482],.061);
        box(car,0x48627d,x+s*.094,y+.486,.211,.157,.173,.42);
    }
}

function carriage(kit, style, hanging, wood, candy, row) {
    const { box, cyl, beam, ball, batch } = kit;
    const car = new T.Group();
    const { trim } = style;
    const shell = candy && row ? style.post : style.shell;
    const y = hanging ? -1.87 : .22;
    box(car, steel,0,hanging ? -.135 : .135,0,1.06,.16,.87);
    box(car, shell,0,y+.13,0,1.42,.25,1.07);
    box(car, trim,0,y+.21,.54,1.40,.08,.025);
    for (const s of [-1,1]) {
        const x = s*.34;
        for (const z of [-.32,.32]) {
            const wheel = cyl(car, silver,s*.43,hanging ? -.156 : .156,z,.105,.105,.18,8);
            wheel.rotation.z = Math.PI/2;
        }
        if (hanging) {
            beam(car,shell,[x,-.12,0],[x,y+.36,-.37],.086);
            box(car,trim,x,-.36,-.05,.26,.11,.29);
        }
        box(car, steel,x,y+.74,-.355,.59,.99,.18).rotation.x = -.12;
        box(car, 0x445166,x,y+.33,-.035,.57,.15,.57);
        box(car, shell,x,y+1.17,-.425,.49,.19,.22);
        box(car, shell,s*.673,y+.42,0,.09,.41,1.03);
        if (wood) {
            for (let j = 0; j < 3; j++) box(car, trim,s*.724,y+.30+.12*j,0,.025,.046,1.03);
        } else if (candy) {
            ball(car,trim,s*.68,y+.46,0,.108,.245,.488);
            ball(car,shell,s*.765,y+.46,0,.042,.146,.213);
        }
        beam(car,steel,[s*.585,y+.26,.20],[s*.585,y+.664,.48],.044);
    }
    beam(car,trim,[-.61,y+.67,.48],[.61,y+.67,.48],.067,8);
    if (row === 1) {
        visitor(kit,car,-.34,y,0x3387d9,0x452e29,0xff892a);
        visitor(kit,car,.34,y,0xffbd37,0x513131);
    } else if (row === 2) {
        visitor(kit,car,.34,y,0xf66061,0x372732,0xf4ecbf);
    }
    batch(car);
    return car;
}

export function buildTrack(parent, kind, kit) {
    const style = tracks[kind];
    const hanging = kind === "flyers", wood = kind === "hippogriff", candy = kind === "loop";
    const { frames, duration, distanceAt, pose } = route(kind, style.points);
    const structure = kit.group(parent);
    trestles(structure, kit, frames, style, hanging, wood);
    station(structure, kit, style, hanging, wood, candy);
    infield(structure, kit, kind);
    kit.batch(structure);
    rails(parent, frames, style, hanging);

    const templates = [0,1,2].map(row => carriage(kit, style, hanging, wood, candy, row));
    const train = Array.from({length: style.cars}, (_,i) => templates[i%3].clone());
    parent.add(...train);
    const guest = kit.group(train[0]);
    visitor(kit,guest,-.34,hanging ? -1.87 : .22,0x3387d9,0x452e29,0xff892a);
    kit.batch(guest);
    function update(t, aboard) {
        if (!aboard) guest.visible = false;
        const distance = distanceAt(t);
        train.forEach((car,i) => pose(distance - i*style.interval, car.position, car.quaternion));
    }
    const center = new T.Vector3(), rotation = new T.Quaternion();
    function camera(t, first, eye, target, up) {
        guest.visible = !first;
        pose(distanceAt(t), center, rotation);
        if (first) {
            eye.set(-.34,hanging ? -.8 : 1.30,.045).applyQuaternion(rotation).add(center);
            target.set(0,-.53,3.9).applyQuaternion(rotation).add(eye);
            up.copy(Y).applyQuaternion(rotation);
        } else {
            // Keep a level horizon for the spectator shot, even during the loop.
            target.set(0,hanging ? -1.14 : .68,-.65).applyQuaternion(rotation).add(center);
            if (hanging) {
                // Watch from the open side, away from the monorail supports.
                eye.set(-2.86,.25,2.5).applyQuaternion(rotation).add(center);
            } else {
                eye.set(center.x*.86 + 4.5, center.y*.78 + (wood || candy ? 4.8 : 6.9), center.z*.34 + .75);
            }
            up.copy(Y);
        }
        parent.localToWorld(eye);
        parent.localToWorld(target);
        up.transformDirection(parent.matrixWorld);
    }
    update(0);
    return { duration, update, camera };
}
