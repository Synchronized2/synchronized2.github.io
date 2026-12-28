import { group, box, ball, cone, drum, rod, sit, seat, tau, row, support, clearSteps } from "./zootopia-isles.js?v=5";
import { instanceParts } from "./zootopia-art.js?v=3";
const T = window.THREE;
const { sin, cos, PI } = Math;
const paint = [0xff5777, 0x49e5ff, 0xffcd58, 0xbe8bff, 0x7bf4af];
const cream = 0xffedae,
    blue = 0x205294;
// Fixed pool: rockets, spherical shells, hearts and the falling tails all
// share a single draw. The material handles soft glow without a bloom pass.
function skyFlowers(scene) {
    const geo = new T.BufferGeometry(),
        limit = 7200;
    const positions = new T.BufferAttribute(new Float32Array(limit * 3), 3);
    const colors = new T.BufferAttribute(new Float32Array(limit * 3), 3);
    const sizes = new T.BufferAttribute(new Float32Array(limit), 1);
    geo.setAttribute("position", positions);
    geo.setAttribute("tint", colors);
    geo.setAttribute("size", sizes);
    const mat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec3 tint; attribute float size; varying vec3 glow;
        void main(){glow=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=size;}`,
        fragmentShader: `varying vec3 glow;void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float k=max(0.,1.-r);
        gl_FragColor=vec4(glow*k*k*1.65+vec3(pow(k,10.)*.55)*glow,1.);
        }`,
    });
    const sparks = new T.Points(geo, mat);
    sparks.frustumCulled = false;
    scene.add(sparks);
    const tones = [0xff406b, 0x53caff, 0xffb624, 0xba77ff, 0x5cffbe, 0xff8acc].map((c) => new T.Color(c));
    const events = [];
    for (let i = 0; i < 24; i++) {
        const a = 0.42 + 1.31 * i;
        events.push([a, [-11, 9, 0, -6, 11, 0][i % 6], 21 + ((i * 7) % 8), i % 6]);
        if (i % 3 === 0 || i > 17)
            for (const b of [-1, 1]) events.push([a + 0.36, b * 15, 18 + (i % 3) * 2, (i + 2) % 5]);
    }
    let n;
    function dot(x, y, z, c, p, w) {
        if (n >= limit) return;
        positions.setXYZ(n, x, y, z);
        colors.setXYZ(n, c.r * p, c.g * p, c.b * p);
        sizes.setX(n++, w);
    }
    let extra = [];
    return {
        reset() {
            extra = [];
        },
        burst(t, x) {
            extra.push([t + 0.65, x, 23 + (extra.length % 3) * 2, extra.length % 6]);
            if (extra.length > 5) extra.shift();
        },
        tick(t, portrait) {
            n = 0;
            for (const [start, cx, cy, k] of events.concat(extra)) {
                const age = t - start;
                if (age < -1.07 || age > 2.57) continue;
                const x = cx * (portrait ? 0.74 : 1),
                    c = tones[k],
                    count = 128;
                if (age < 0) {
                    for (let j = 0; j < 23; j++) {
                        const f = Math.max(0, 1 + age * 0.93 - j * 0.009);
                        dot(x * (0.4 + 0.6 * f), cy * f * (1.45 - 0.45 * f), -10, c, 1.3 - j * 0.05, 10 - j * 0.23);
                    }
                    continue;
                }
                for (let i = 0; i < count; i++) {
                    const a = i * 2.39996,
                        b = (i * tau) / count,
                        v = (2 * i) / count - 1,
                        r = Math.sqrt(1 - v * v);
                    let dx = r * sin(a),
                        dy = v,
                        dz = r * cos(a);
                    if (k === 5) {
                        dx = sin(b) ** 3;
                        dy = (13 * cos(b) - 5 * cos(b * 2) - 2 * cos(b * 3) - cos(b * 4)) / 16;
                        dz = 0;
                    } else if (k === 2) {
                        dx = sin(b);
                        dy = cos(b);
                        dz = sin(3 * b) * 0.29;
                    }
                    for (let j = 0; j < 5; j++) {
                        const u = age - 0.032 * j;
                        if (u < 0) break;
                        const d = (1 - Math.exp(-2 * u)) * (k === 5 ? 7.5 : 6.3);
                        const p = 1.3 * (1 - u / 2.58) ** 1.15 * (1 - 0.17 * j) * (1 + 0.23 * sin(17 * u + i));
                        dot(x + dx * d, cy + dy * d - 1.5 * u * u, -10 + dz * d, c, p, j ? 4.75 : 8.47);
                    }
                }
            }
            geo.setDrawRange(0, n);
            positions.needsUpdate = colors.needsUpdate = sizes.needsUpdate = true;
        },
    };
}
function partStar(g, x, y, z, r) {
    for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5;
        cone(g, cream, x + r * 0.6 * sin(a), y + r * 0.6 * cos(a), z, r * 0.58, r * 1.57).rotation.z = -a;
    }
}
function flower(g, x, y, z, c, s) {
    for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7;
        ball(g, c, x + s * sin(a), y + s * cos(a), z, s * 0.57, s * 0.73, s * 0.34).rotation.z = -a;
    }
    ball(g, cream, x, y, z + 0.13, s * 0.78);
}
function float(parent, i) {
    const f = group(parent),
        c = paint[i];
    box(f, c, 0, 0.56, 0, 4.9, 0.65, 3.26);
    box(f, cream, 0, 0.84, 0, 5.02, 0.1, 3.37);
    box(f, blue, 0, 0.21, 0, 4.97, 0.16, 3.29);
    for (const b of [-1, 1]) {
        for (let j = -2; j <= 2; j++) flower(f, b * 2.39, 0.73, j * 0.68, paint[j + 2], 0.26);
        ball(f, paint[(i + 2) % 5], b * 2.25, 1.01, 0.51, 0.48, 0.61, 0.73);
        rod(f, cream, [b * 2.22, 1.2, -1.51], [b * 2.22, 1.2, 1.56], 0.081);
        partStar(f, b * 2.25, 1.21, 1.28, 0.29);
    }
    for (const side of [-1, 1])
        for (let j = -3; j <= 3; j++) {
            if (Math.abs(j) === 2) drum(f, blue, j * 0.79, 0.34, side * 1.29, 0.35, 0.31).rotation.x = PI / 2;
            flower(f, j * 0.71, 0.62, side * 1.68, paint[(i + 4 + j) % 5], 0.23);
        }
    // Brass scallops, lamps and wheel hubs on the moving floats.
    for(const b of [-1,1]){
        for(let k=-7;k<=7;k++){
            const x=k*.293;
            ball(f,cream,x,.937,b*1.664,.077);
            if(k%2===0)ball(f,paint[(k+9+i)%5],x,.248,b*1.691,.145,.121,.061);
        }
        for(const x of [-1.58,1.58]){
            drum(f,cream,x,.35,b*1.461,.223,.062).rotation.x=PI/2;
            drum(f,blue,x,.35,b*1.502,.092,.039).rotation.x=PI/2;
        }
    }
    if (i === 0) {
        for (let j = 0; j < 4; j++) {
            const [x, z] = seat(j);
            box(f, blue, x, 1.145 + (j > 1 ? 0.195 : 0), z - 0.142, 0.82, j > 1 ? 0.9 : 0.51, 0.423);
            box(f, blue, x, 1.41 + (j > 1 ? 0.39 : 0), z - 0.4, 0.84, 0.96, 0.14);
        }
        for (const side of [-1, 1])
            for (let j = 0; j < 3; j++) {
                const x = side * (1.6 + 0.41 * j),
                    y = 3.6 + 0.42 * cos(4 * j);
                rod(f, cream, [side * 1.68, 0.88, -1], [x, y, -1], 0.022);
                ball(f, paint[(j + 2) % 5], x, y, -1, 0.384, 0.53, 0.384);
            }
    } else if (i === 1) {
        for(let j=-1;j<=1;j++){
            rod(f,0x338756,[0,.82,0],[j*1.57,j?2:3.7,0],.106);
            ball(f,0x59bb52,j*.714,1.621,0,.298,.64,.149).rotation.z=-j*.72;
        }
        for (let j = -1; j <= 1; j++) flower(f, j * 1.57, j ? 2 : 3.7, 0, paint[j + 2], j ? 0.68 : 1.05);
    } else if (i === 2) {
        drum(f, cream, 0, 2.44, 0, 0.92, 3.1);
        cone(f, paint[0], 0, 4.94, 0, 0.96, 2);
        ball(f, blue, 0, 3, 0.9, 0.45, 0.45, 0.12);
        for (const b of [-1, 1]) cone(f, paint[0], b * 1.07, 1.79, 0, 0.6, 1.87);
    } else {
        ball(f, cream, 0, 2.22, 0, 1.25, 1.46, 1.03);
        ball(f, cream, 0, 3.6, 0.21, 1.2, 1.12, 1.03);
        for (const b of [-1, 1]) {
            ball(f, cream, b * 0.56, 5, 0, 0.35, 1.12, 0.291).rotation.z = -b * 0.22;
            ball(f, paint[0], b * 0.56, 5, 0.18, 0.2, 0.84, 0.155).rotation.z = -b * 0.22;
            ball(f, 0x272336, b * 0.45, 3.6, 1.16, 0.135);
        }
        ball(f, paint[0], 0, 3.26, 1.21, 0.153);
        for(const b of [-1,1]){
            ball(f,0xff948c,b*.667,3.347,1.034,.196,.115,.094);
            ball(f,0xffffff,b*.473,3.651,1.29,.039);
            ball(f,paint[0],b*.253,2.634,1.046,.304,.202,.12);
            ball(f,cream,b*.882,2.18,.568,.346,.59,.394).rotation.z=-b*.521;
        }
        ball(f,blue,0,2.621,1.145,.144);
    }
    instanceParts(f);
    return f;
}
export function festival(world, parade) {
    const scene = new T.Scene(),
        land = group(scene),
        rig = group(scene);
    scene.background = new T.Color(parade ? 0xffc99b : 0x060e2b);
    scene.fog = new T.FogExp2(scene.background, 0.006);
    const light = new T.DirectionalLight(parade ? 0xffdfc0 : 0xa3b8ff, parade ? 1.75 : 0.94);
    light.position.set(8, 17, 13);
    const lamp = new T.PointLight(0xff9664, 2.8, 26);
    lamp.position.set(0, 5, 7);
    scene.add(light, lamp, new T.HemisphereLight(parade ? 0xffedd3 : 0x818bee, 0xae556c, 1.13));
    const castle = world.castle.clone();
    castle.position.set(0, 0, 0);
    scene.add(castle);
    box(land, parade ? 0x82b969 : 0x163759, 0, -0.33, 0, 210, 0.6, 190);
    box(land, parade ? 0xf9c795 : 0x454263, 0, 0, 13, 94, 0.05, 11.24);
    box(land, parade ? 0xf9c795 : 0x454263, 0, 0.01, 7, 6, 0.05, 6);
    for (const b of [-1, 1]) {
        for (let j = 0; j < 17; j++) {
            const x = b * (5 + j * 2.4);
            for (const z of [6, 20]) {
                ball(land, 0x147465, x, 0.66, z, 1.27, 0.98, 0.98);
                for (let h = -2; h <= 2; h++) ball(land, paint[(j + h + 2) % 5], x + h * 0.37, 1.31, z + 0.58, 0.229);
            }
            cone(land, 0x185e62, x, 2.5, -4 + sin(j * 2) * 3, 2, 5 + 5 * sin(j * 5) ** 2);
            if (j % 2 === 1) {
                drum(land, blue, x, 2, 8, 0.088, 4);
                ball(land, cream, x, 4, 8, 0.473);
            }
        }
        box(land, cream, 0, 0.045, 13 + 5.39 * b, 94, 0.041, 0.15);
    }
    const skypoints = [];
    for (let j = 0; j < 460; j++) skypoints.push(138 * sin(j * 2.44), 16 + 60 * (1 + cos(j * 15)), -98 + 18 * sin(j));
    const sky = new T.BufferGeometry();
    sky.setAttribute("position", new T.Float32BufferAttribute(skypoints, 3));
    if (!parade) scene.add(new T.Points(sky, new T.PointsMaterial({ size: 0.354, fog: false, color: 0xb7cffa })));
    for (let side of [-1, 1]) {
        // Scalloped ribbons, frosted lanterns and pennants along the avenue.
        for (let j = 0; j < 7; j++) {
            const x = side * (7.4 + j * 4.8);
            if (j > 0) {
                for (let k = 0; k < 9; k++) {
                    const u = k / 9,
                        dx = x - side * 4.8 * u,
                        h = 4.04 - 0.68 * sin(PI * u);
                    rod(land, 0xb47943, [dx, h, 8], [dx - side * 0.534, 4.04 - 0.68 * sin((PI * (k + 1)) / 9), 8], 0.029);
                    ball(land, k % 2 ? 0xffb537 : cream, dx, h - 0.12, 8, 0.128);
                }
            }
            for (const y of [0.16, 1.43, 3.58, 4.49]) drum(land, cream, x, y, 8, 0.177, 0.14);
            cone(land, blue, x, 4.64, 8, 0.46, 0.38);
            ball(land, cream, x, 4.86, 8, 0.108);
            box(land, blue, x + 0.62, 2.49, 8, 0.86, 1.69, 0.07);
            partStar(land, x + 0.62, 2.64, 8.06, 0.22);
        }
        for (let j = 0; j < 36; j++) {
            const a = (tau * j) / 36;
            ball(land, 0xffc752, side * 16 + 6 * sin(a), 10 + 3 * cos(a), -12, 0.104);
        }
        for (let j = 0; j < 26; j++) {
            const x = side * (5.71 + j * 0.89);
            box(land, j % 2 ? 0xce8f70 : cream, x, 0.17, 7.09, 0.87, 0.31, 0.43);
            box(land, j % 2 ? 0xce8f70 : cream, x, 0.17, 18.97, 0.87, 0.31, 0.43);
        }
        for (let j = 0; j < 9; j++) {
            const x = side * (7 + j * 2.84),
                z = -6 - Math.abs(sin(j)) * 6;
            for (let k = 0; k < 3; k++)
                cone(land, [0x15505b, 0x236b62, 0x368668][k], x, 3 + k * 1.73, z, 2.28 - 0.41 * k, 5.05);
        }
    }
    if (parade)
        for (let j = 0; j < 60; j++) {
            const z = 10 + (j % 5) * 1.52;
            box(land, paint[j % 5], ((j * 11) % 47) - 23, 0.059, z, 0.19, 0.014, 0.108).rotation.y = j * 3;
        }
    const floats = parade ? Array.from({ length: 4 }, (_, i) => float(scene, i)) : [];
    const shells = parade ? null : skyFlowers(scene);
    if (!parade) {
        box(land, 0x403660, 0, 1.67, 28, 18, 3.34, 5.4);
        box(land, 0x942f5b, 0, 3.343, 28, 5.6, 0.012, 5.4);
        for (const b of [-1, 1]) {
            box(land, cream, b * 2.69, 3.355, 28, 0.074, 0.017, 5.4);
            for (let j = 0; j < 7; j++) {
                const x = b * (3 + j * 1.4);
                drum(land, blue, x, 4.1, 29.8, 0.092, 1.52);
                ball(land, cream, x, 4.9, 29.8, 0.221);
                flower(land, x, 3.83, 29.61, paint[j % 5], 0.32);
            }
        }
        for (let j = -8; j <= 8; j++) {
            const x = j * 0.84;
            box(land, 0xd79054, x, 3.23, 30.74, 0.84, 0.21, 0.11);
            box(land, 0x804976, x, 2.36, 30.74, 0.72, 1.43, 0.109);
            flower(land, x, 3 + 0.146 * cos(j), 30.96, paint[(j + 10) % 5], 0.247);
            partStar(land, x, 2.36, 30.84, 0.148);
        }
        const warm = new T.PointLight(0xffdfb5, 1.79, 11);
        warm.position.set(0, 6, 23);
        scene.add(warm);
        for (const b of [-1, 1]) {
            box(land, cream, b * 4.8, 3.78, 25.52, 6.21, 0.13, 0.14);
            for (let j = 2; j <= 8; j++) drum(land, blue, b * j, 3.56, 25.52, 0.052, 0.36);
        }
    }
    for(let i=0;i<54;i++){
        const a=i*tau/54;
        // Rosette paving and small lamps at the foot of the castle.
        box(land,i%2?cream:paint[2],3.53*sin(a),.052,12.9+3.53*cos(a),.254,.023,.57).rotation.y=a;
        if(i%3===0)ball(land,paint[i%5],4.144*sin(a),.064,12.9+4.144*cos(a),.12,.025,.12);
    }
    for(const b of [-1,1]){
        for(let i=0;i<11;i++){
            const x=b*(5.3+2.4*i);
            for(let j=0;j<3;j++){
                const y=1.36+.38*cos(i*1.3+j);
                drum(land,blue,x+j*.339,y*.5,5.112,.061,y);
                ball(land,cream,x+j*.339,y,5.112,.141);
            }
        }
    }
    instanceParts(land);
    let t = 0,
        extra = 0;
    return {
        scene,
        land,
        rig,
        kind:parade?"parade":"fireworks",
        standing: !parade,
        burst() {
            if (shells) {
                shells.burst(t, [0, -8, 8][extra++ % 3]);
            }
        },
        start(team) {
            t = extra = 0;
            shells?.reset();
            if(parade)clearSteps(floats[0]);
            team.forEach(({ actor, id }, i) => {
                if (parade) {
                    const slot=row(team,i),[x,z]=seat(slot),y=slot>1?1.79:1.4;
                    support(floats[0],i,id,x,y,z,.89);
                    sit(actor,id,floats[0],x,y,z);
                } else {
                    rig.add(actor.root);
                    actor.root.position.set([-0.58, -1.73, 1.73, 0.58][i], 3.35, 26.44);
                    actor.root.rotation.set(0, PI, 0);
                }
            });
        },
        frame(o) {
            t = o.t;
            const cam = o.camera,
                tall = cam.aspect < 0.84;
            if (parade) {
                floats.forEach((f, i) => {
                    const a = ((t - 1.7) * tau) / 27 + (i * PI) / 2;
                    f.position.set(14.6 * sin(a), 0.027, 13 + 3.25 * cos(a));
                    f.rotation.y = 0.16 * cos(a);
                });
                const { x, z } = floats[0].position;
                // Avoid other floats crossing the portrait camera.
                for (const f of floats) f.visible = !o.view || f === floats[0];
                const j = o.view ? x : tall ? x * 0.79 : x*.59;
                cam.position.set(
                    j + Math.sin(o.yaw) * 4,
                    o.view ? 4.46 : 6.91,
                    (o.view ? z : 13) + (o.view ? 7.97 : tall ? 20.3 : 18) * T.MathUtils.clamp(o.zoom, 0.93, 1.37),
                );
                cam.lookAt(j, o.view ? 2.12 : 4.24, o.view ? z : 13);
            } else {
                shells.tick(t, tall);
                lamp.color.setHSL((t * 0.086) % 1, 0.81, 0.65);
                if (o.view) {
                    cam.position.set((tall?.31:1.4)+sin(o.yaw)*2, 5.68, 26.44-(tall?7.69:5.51)*T.MathUtils.clamp(o.zoom,.92,1.26));
                    cam.lookAt(0, 4.34, 26.44);
                } else {
                    cam.position.set(Math.sin(o.yaw) * 4, 4.32, tall ? 39 : 37);
                    cam.lookAt(0, tall ? 11.65 : 11.45, 0);
                }
            }
            cam.updateMatrixWorld();
            return [
                parade ? "切换镜头跟随六一的花车" : "点「放烟花」一起点亮夜空",
                parade ? "鲜花与气球" : t < 10 ? "星光序曲" : t < 22 ? "心愿绽放" : "金色压轴",
                t >= 34,
            ];
        },
    };
}
