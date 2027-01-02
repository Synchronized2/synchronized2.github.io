// Trailheads live on the drivable loop. Build each ride only on first use.
import { group, part, box, ball, cone, drum, rod, pine, seat, sit, tau, row, support, clearSteps, shade, wheel } from "./zootopia-isles.js?v=6";
import { instanceParts } from "./zootopia-art.js?v=5";
import { bays, buildGiants } from "./zootopia-giants.js?v=2";
import { formula, goldenSpyder } from "./zootopia-sports.js?v=1";
const T = window.THREE;
const { sin, cos, PI, abs, hypot } = Math,
    { clamp, damp } = T.MathUtils;
const cream = 0xfff1c5,
    ink = 0x173345,
    wood = 0x91492c,
    gold = 0xffbc35,
    red = 0xf05546,
    blue = 0x26bfd0;
const colors = [gold, red, blue, 0xa791ed];
const vec = (...a) => new T.Vector3(...a);
export const gates = {
    city: ["future", "未来城飞船", -5, 1],
    moon: ["future", "月球探索", 5, 1],
    safari: ["range", "野生动物园", 0, 0],
    giants: ["range", "史前巨兽馆", -6, 4.34],
    ice: ["frost", "冰雪山谷", 0, -5],
    kart: ["frost", "F1车赛", -7, 1],
    bump: ["frost", "碰碰车", 7, 1],
    sub: ["cove", "海底潜水艇", -7, 1],
    splash: ["cove", "水上乐园", 0, 0],
    hunt: ["cove", "海盗寻宝", 7, 1],
};
// Shared radiused panels keep the little cars readable from the chase camera.
const bevel = new T.BoxGeometry(1, 1, 1, 6, 6, 6);
{
    const pos = bevel.attributes.position,
        norm = bevel.attributes.normal;
    const v = vec(),
        inner = vec();
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        inner.copy(v).clampScalar(-0.33, 0.33);
        v.sub(inner).normalize();
        if (v.lengthSq() < 0.1) v.fromBufferAttribute(norm, i);
        norm.setXYZ(i, v.x, v.y, v.z);
        inner.addScaledVector(v, 0.17);
        pos.setXYZ(i, inner.x, inner.y, inner.z);
    }
}
shade(bevel);
function panel(g, c, x, y, z, w, h, d) {
    const m = box(g, c, x, y, z, w, h, d);
    m.geometry = bevel;
    return m;
}
function contact(g, y, w, d) {
    const shadow = new T.Mesh(
        new T.PlaneGeometry(w, d),
        new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.055,.06,.13,.48*(1.-smoothstep(.19,.5,length(p))));}`,
        }),
    );
    shadow.rotation.x = -PI / 2;
    shadow.position.y = y;
    g.add(shadow);
}
function marker(g, x, y, z, r, c) {
    drum(g, ink, x, y, z, r, 0.09).rotation.x = PI / 2;
    drum(g, c, x, y, z + 0.037, r * 0.78, 0.052).rotation.x = PI / 2;
    ball(g, 0xffffff, x - 0.04, y + 0.03, z + 0.065, r * 0.23, r * 0.164, 0.025);
}
function trimKart(g, c, round) {
    contact(g, 0.017, 3.18, 3.68);
    panel(g, ink, 0, 1.14, -0.41, 0.78, 0.85, 0.24);
    panel(g, c, 0, 1.49, -0.41, 0.73, 0.16, 0.255);

    if (round) {
        ball(g, c, 0, 0.52, 0.832, 0.651, 0.124, 0.23);
        ring(g, cream, 0, 0.476, 0, 0.91, 0.05).rotation.x = PI / 2;
        for (const b of [-1, 1]) {
            ball(g, c, b * 0.699, 0.58, 0.038, 0.24, 0.213, 0.64);
            marker(g, b * 0.34, 0.63, 0.968, 0.119, cream);
            ball(g, red, b * 0.436, 0.52, -0.81, 0.14, 0.065, 0.06);
        }
        for (let i = 0; i < 12; i++) ball(g, cream, 0.96 * sin((tau * i) / 12), 0.47, 0.96 * cos((tau * i) / 12), 0.056);
    } else {
        panel(g, c, 0, 0.39, 1.06, 1.55, 0.21, 0.43);
        panel(g, ink, 0, 0.253, 1.16, 1.45, 0.077, 0.31);
        panel(g, c, 0, 0.82, -0.977, 1.72, 0.139, 0.42);
        panel(g, cream, 0, 0.641, 1.02, 0.247, 0.048, 0.437);
        for (const b of [-1, 1]) {
            marker(g, b * 0.447, 0.531, 1.153, 0.131, cream);
            panel(g, c, b * 0.61, 0.49, 0, 0.266, 0.356, 0.783);
            panel(g, ink, b * 0.45, 0.62, -0.864, 0.088, 0.49, 0.071);
            panel(g, ink, b * 0.821, 0.85, -0.97, 0.064, 0.29, 0.431);
            panel(g, red, b * 0.42, 0.491, -1, 0.25, 0.12, 0.14);
            for (const k of [-1, 1]) drum(g, c, b * 0.841, 0.275, k * 0.655, 0.081, 0.025).rotation.z = PI / 2;
        }
    }
}
function stands(land, round) {
    for (let j = 0; j < 24; j++) {
        const a = (tau * j) / 24,
            b = group(land);
        b.position.set(sin(a) * (round ? 15.3 : 38.8), 0, cos(a) * (round ? 15.3 : 38.8));
        b.rotation.y = a;
        const c = colors[j % 4];
        if (!round && j % 3 === 0) {
            for (let i = -3; i <= 3; i++) {
                box(b, cream, i * 1.26, 3.75, 0, 1.26, 0.27, 5.6).rotation.x = -0.23;
                box(b, c, i * 1.26, 3.15, -2.74, 1.27, 0.38, 0.11);
                for (let row = 0; row < 3; row++) {
                    const z = 1.48 * row - 1.64,
                        y = 0.53 + row * 0.56;
                    box(b, ink, i * 1.26, y * 0.5, z, 1.29, y, 1.51);
                    ball(b, colors[(i + 5 + row) % 4], 1.26 * i, y + 0.24, z, 0.25, 0.31, 0.22);
                    ball(b, 0xffcd9e, 1.26 * i, y + 0.68, z, 0.204);
                }
            }
            for (const h of [-4, 4]) drum(b, ink, h, 1.97, 1.8, 0.084, 4.13);
        } else {
            for (const h of [-1, 1]) {
                drum(b, ink, h, 2.49, 0, 0.083, 5);
                box(b, c, h, 3.42, 0, 0.91, 2.95, 0.073);
                for (let i = 0; i < 4; i++)
                    for (let k = 0; k < 2; k++)
                        box(
                            b,
                            (i + k) % 2 ? cream : ink,
                            h + (k - 0.5) * 0.43,
                            2.27 + i * 0.413,
                            -0.05,
                            0.435,
                            0.42,
                            0.066,
                        );
            }
        }
        b.updateMatrix();
        for (const part of [...b.children]) {
            part.applyMatrix4(b.matrix);
            land.add(part);
        }
        land.remove(b);
    }
    if (round) {
        for(let j=0;j<48;j++){
            const a=j*tau/48,x=sin(a),z=cos(a);
            const c=colors[j%4];
            panel(land,ink,12.96*x,.812,12.96*z,1.79,.21,.481).rotation.y=a;
            for(let i=-1;i<=1;i++){
                const k=a+.04*i;
                ball(land,c,12.84*sin(k),.937,12.84*cos(k),.112);
            }
            if(j%3===0){
                drum(land,ink,13.83*x,3.39,13.83*z,.16,6.8);
                for(let i=0;i<3;i++)drum(land,c,13.83*x,4.8+i*.55,13.83*z,.236,.259);
                ball(land,c,13.83*x,6.85,13.83*z,.419);
            }
        }
        for(const r of [13.75,14.17])ring(land,gold,0,6.54,0,r,.145).rotation.x=PI/2;
        for (const r of [4, 8.8, 10.65]) ring(land, 0x88c3dc, 0, 0.013, 0, r, 0.04).rotation.x = PI / 2;
        for (let i = 0; i < 8; i++) {
            const a = (tau * i) / 8;
            part(land, "gem", colors[i % 4], 1.59 * sin(a), 0, 1.59 * cos(a), 0.31, 0.036, 1.13).rotation.y = a;
        }
    } else {
        box(land, blue, 0.78, 5.67, 27, 0.88, 1.11, 15);
        for (let j = 0; j < 20; j++)
            for (let i = 0; i < 2; i++)
                box(land, (i + j) % 2 ? ink : cream, 0.78, 5.38 + i * 0.53, 20.75 + j * 0.65, 0.93, 0.536, 0.65);
        for (const z of [19.8, 34.2]) drum(land, red, 0.78, 2.83, z, 0.27, 5.68);
        for (let j = 0; j < 50; j++) pine(land, 47 * sin(j * 2.4), 47 * cos(j * 2.4), 7 + 4 * sin(j));
    }
}
function flume(ice, at, land, rig) {
    const arches=[];
    for (let j = 1; j < 50; j++) {
        const f = j / 51;
        for (const b of [-1, 1]) {
            const { p, a } = at(f, (ice ? 6.52 : 5.52) * b);
            if (ice) {
                const h = 4 + 3 * sin(j * j) ** 2;
                part(land,"gem",0x6c94c4,p.x,p.y*.37-1,p.z,3.271,p.y*.72+1.5,3.461);
                ball(land,0xf5fcff,p.x,p.y-.49,p.z,2.24,.819,2.68);
                if (j % 2) {
                    drum(land, 0x694633, p.x, p.y - 1.3, p.z, 0.22, 4.64);
                    for (let k = 0; k < 3; k++) {
                        cone(land, 0x246168, p.x, p.y + h * (0.25 + 0.22 * k), p.z, 1.62 - 0.31 * k, h * 0.58);
                        cone(land, 0xf8ffff, p.x, p.y + h * (0.318 + 0.22 * k), p.z, 1.34 - 0.26 * k, h * 0.48);
                    }
                } else part(land, "gem", 0xb0d8f9, p.x, p.y + 0.43, p.z, 1.16, 1.71, 1.14);
            } else {
                const m = at(f, 4.29 * b).p;
                if (j % 4 === 0) {
                    for(const h of [-1,1]){
                        const q=at(f,4.37*h).p;
                        drum(land,blue,q.x,q.y+.482,q.z,.25,1.06);
                    }
                    const arch=group(land);
                    arches.push({arch,f});
                    for (let k = 0; k <= 13; k++) {
                        const d = (k / 13 - 0.5) * PI;
                        const q = at(f, 4.37 * sin(d)).p;
                        ball(arch, colors[(j / 4 + k) % 4], q.x, q.y + 1 + 4.6 * cos(d), q.z, 0.58);
                    }
                    instanceParts(arch);
                    break;
                }
                drum(land, cream, m.x, m.y + 1.9, m.z, 0.075, 2.12);
                box(land, colors[j % 4], m.x, m.y + 2.57, m.z, 0.09, 0.61, 1.12).rotation.y = a;
                if (j % 3 === 1) {
                    const shore = at(f, 8.3 * b).p;
                    palm(land, shore.x, shore.z, Math.max(6, p.y + 2.45));
                }
            }
        }
    }
    if (ice) {
        panel(rig, blue, 0, 0.62, 1.89, 2.98, 0.89, 0.34);
        for (const b of [-1, 1]) {
            panel(rig, blue, b * 1.44, 0.49, 0, 0.17, 0.84, 3.92);
            rod(rig, cream, [b * 1.4, 0.97, 1.78], [b * 1.4, 0.97, -1.77], 0.081);
            panel(rig, 0x3153b4, b * 1.02, 0.095, 0, 0.22, 0.18, 4.82);
            rod(rig, blue, [b * 1.02, 0.1, 2.39], [b * 1.02, 0.55, 2.73], 0.127);
            for (let j = -2; j <= 2; j++)
                panel(rig, cream, b * 1.533, 0.54, j * 0.62, 0.03, 0.145, 0.29).rotation.x = -0.42;
        }
        panel(rig, blue, 0, 0.49, -1.89, 2.99, 0.59, 0.27);
        for (const b of [-1, 1]) panel(rig, red, b * 0.89, 0.5, -2.04, 0.63, 0.27, 0.06);
    } else {
        for (const b of [-1, 1]) {
            ball(rig, gold, 0, 0.44, 1.89 * b, 1.71, 0.37, 0.43);
            for (let j = -2; j <= 2; j++) {
                const z = j * 0.815;
                drum(
                    rig,
                    j % 2 ? cream : red,
                    b * 1.41,
                    0.446,
                    z,
                    0.464 * Math.sqrt(1 - (z / 2.47) ** 2),
                    0.234,
                ).rotation.x = PI / 2;
            }
        }
        for (let i = -1; i <= 1; i++) ball(rig, red, i * 0.79, 0.44, -2.23, 0.146, 0.13, 0.105);
    }
    return arches;
}

function palm(g, x, z, s) {
    rod(g, wood, [x, 0, z], [x + 0.4, s, z], 0.15);
    for (let j = 0; j < 7; j++) {
        const a = (tau * j) / 7;
        const m = ball(g, j % 2 ? 0x14a466 : 0x53b947, x + 0.4 + 0.97 * sin(a), s, z + 0.97 * cos(a), 0.54, 0.19, 1.41);
        m.rotation.set(0.28, a, 0, "YXZ");
    }
    for (let k = -1; k < 2; k++) ball(g, wood, x + 0.4 + k * 0.28, s - 0.37, z + 0.2, 0.23);
}
function chest(g, x, z) {
    const base = group(g, x, 0, z),
        lid = group(base, 0, 0.87, -0.56);
    box(base, wood, 0, 0.46, 0, 1.85, 0.91, 1.13);
    box(lid, 0x783534, 0, 0.19, 0.56, 1.85, 0.42, 1.13);
    for (const s of [-1, 1]) {
        box(base, gold, s * 0.64, 0.46, 0, 0.14, 0.96, 1.18);
        box(lid, gold, s * 0.64, 0.22, 0.56, 0.14, 0.47, 1.17);
    }
    for(const side of [-1,1]) {
        for(let j=0;j<3;j++) box(base,0x6f342a,0,.14+.279*j,.568*side,1.788,.043,.024);
        for(const x of [-.641,.641])for(let j=0;j<3;j++)ball(base,cream,x,.181+j*.289,side*.591,.034);
        box(base,ink,side*.953,.556,0,.077,.116,.432);
        for(let j=-3;j<=3;j++){
            const a=j*.399;
            box(lid,side>0?gold:0xb76632,.639*side,.367+.236*cos(a),.56+.535*sin(a),.156,.099,.236).rotation.x=-a*.6;
        }
    }
    ball(lid,wood,0,.379,.56,.911,.209,.552);
    ball(base,ink,0,.764,.661,.062,.079,.023);
    box(base, gold, 0, 0.75, 0.61, 0.36, 0.36, 0.08);
    for (let i = 0; i < 15; i++)
        part(base, "gem", colors[i % 4], sin(i * 8) * 0.66, 0.87 + 0.04 * cos(i), 0.35 * cos(2 * i), 0.15);
    instanceParts(base);
    instanceParts(lid);
    return lid;
}
function ring(g, c, x, y, z, r, t) {
    const m = new T.Mesh(new T.TorusGeometry(r, t, 7, 28), new T.MeshStandardMaterial({ color: c }));
    m.position.set(x, y, z);
    g.add(m);
    return m;
}
function ship(g) {
    // Clinker hull, curved canvas, yards, shrouds and a stern cabin.
    for(let j=-9;j<=9;j++){
        const u=j/9,x=j*.436,y=.62*u*u,w=1.54-1.12*Math.abs(u)**2.64;
        for(let k=0;k<4;k++)box(g,[0x553124,0x854229,0xa35431,0xca7338][k],
            x,.19+y+k*.428,0,.454,.439,w*(1.4+k*.2));
        box(g,cream,x,1.814+y,0,.452,.14,2*w+.13);
        for(const side of [-1,1]){
            box(g,gold,x,.82+y,side*w*.87,.443,.097,.08);
            if(j%2===0)ball(g,ink,x,1.34+y,side*w,.148,.148,.112);
        }
    }
    for(const x of [-1.96,.34,2.34]){
        const h=x===.34?7.7:6.19;
        drum(g,wood,x,h/2,0,.113,h);
        for(let i=0;i<2;i++){
            const w=1.97-i*.35,top=h-.69-(h-2.91)*i*.5,len=(h-2.91)*.47;
            const canvas=new T.PlaneGeometry(w,len,8,8),p=canvas.attributes.position;
            for(let j=0;j<p.count;j++){
                const v=p.getY(j)/len;
                p.setXYZ(j,p.getX(j)*(1.008-.19*v),p.getY(j),.13+.39*cos(PI*v));
            }
            canvas.computeVertexNormals();
            const sail=new T.Mesh(canvas,new T.MeshStandardMaterial({color:i?red:cream,side:T.DoubleSide}));
            sail.position.set(x,top-len*.5,0);g.add(sail);
            rod(g,wood,[x-w*.61,top,0],[x+w*.61,top,0],.062);
            ball(g,i?cream:gold,x,top-len*.5,.51,.238,.238,.042);
        }
        for(const b of [-1,1])rod(g,ink,[x,h-.5,0],[x+.52,2.11,b*1.17],.024);
        box(g,ink,x+.464,h-.171,0,.948,.482,.055);
        ball(g,gold,x+.424,h-.172,.031,.159,.159,.044);
    }
    box(g,wood,-3.159,2.365,0,1.09,.86,1.432);
    box(g,red,-3.159,2.82,0,1.23,.114,1.534);
    for(let j=-1;j<=1;j++)box(g,gold,-3.159+.293*j,2.46,.727,.181,.304,.064);
}
export function decorate(id, p) {
    const g = group(p.node);
    const theme = { cove: 0xb95438, range: 0x437c3e, frost: 0x3678bd, future: 0x41338c }[id];
    // Give every stop a recognisable silhouette on the approach from the road.
    for (const side of [-1, 1]) {
        const x = side * 4.84;
        drum(g, cream, x, 1.67, 10, 0.114, 3.32);
        panel(g, theme, x, 2.56, 10, 1.07, 1.59, 0.143);
        for (let j = -1; j <= 1; j++)
            panel(g, cream, x + 0.28 * j, 2.28 + 0.19 * cos(3 * j), 10.089, 0.158, 0.62, 0.04).rotation.z = -j * 0.31;
        part(g, "gem", gold, x, 3.58, 10, 0.271, 0.445, 0.271);
        p.block(x, 10, 0.49);
        for (let j = 0; j < 5; j++) {
            const a = side * (5 + j * 1.31),
                z = 8.46 - j * 0.55;
            ball(g, id === "frost" ? 0xfffaff : 0x519760, a, 0.325, z, 0.838, 0.598, 0.64);
            for (let k = -1; k <= 1; k++)
                part(g, "gem", colors[(j + k + 1) % 4], a + k * 0.33, 0.84, z + 0.19, 0.163, 0.226, 0.163);
            p.block(a, z, 0.72);
        }
    }
    for (let j = 0; j < 5; j++) box(g, cream, 0, 0.042, 9.6 - j * 0.957, 2.9, 0.021, 0.597);
    if (id === "future") {
        for (const b of [-1, 1]) {
            const x = b * 10;
            drum(g, cream, x, 3.84, -1, 1.12, 7.69);
            cone(g, red, x, 9, -1, 1.13, 2.7);
            marker(g, x, 5.74, 0.144, 0.533, blue);
            for (const h of [-1, 1]) cone(g, blue, x + h * 1.29, 1.69, -1, 0.678, 3.5);
            p.block(x, -1, 1.93);
        }
        for (let i = -2; i <= 2; i++) {
            skyscraper(g, i * 4, -6, 10 + 7 * cos(i), i % 2 ? 0xa873e8 : blue);
            p.block(i * 4, -6, 1.73);
        }
        for (const x of [-5, 5]) ring(g, x > 0 ? gold : blue, x, 2.6, 1, 2.63, 0.197);
        for (const x of [-7.64, -2.36, 2.36, 7.64]) p.block(x, 1, 0.46);
    }
    if (id === "range") {
        museumGate(g,p);
        for (const b of [-1, 1]) {
            const x = b * 9.71;
            drum(g, wood, x, 1.52, 1, 0.192, 3.02);
            cone(g, 0xc68537, x, 3.78, 1, 2.04, 1.82);
            drum(g, wood, x, 1.89, 1, 1.21, 0.223);
            p.block(x, 1, 0.76);
        }
        for (let j = -4; j <= 4; j++) {
            drum(g, wood, j * 1.74, 0.49, 0.51, 0.09, 0.98);
            p.block(j * 1.74, 0.51, 0.119);
            if (j < 4) {
                rod(g, wood, [j * 1.74, 0.6, 0.51], [j * 1.74 + 1.74, 0.6, 0.51], 0.085);
                p.block(j * 1.74 + 0.87, 0.51, 0.39);
            }
        }
        for (let i = 0; i < 3; i++) {
            const x = (i - 1) * 6,
                z = i === 1 ? -5 : -2;
            const a = animal(g, i);
            a.position.set(x, 0, z);
            p.block(x, z, 2.5);
            palm(g, x, -8, 6);
            p.block(x, -8, 0.75);
        }
    }
    if (id === "frost") {
        for (const b of [-1, 1]) {
            const x = b * 10.6;
            ball(g, 0xf7f9ff, x, 0.93, -1, 0.94);
            ball(g, 0xffffff, x, 2.14, -1, 0.66);
            drum(g, ink, x, 2.72, -1, 0.68, 0.089);
            drum(g, blue, x, 2.99, -1, 0.46, 0.61);
            drum(g, red, x, 1.66, -1, 0.71, 0.19);
            cone(g, 0xff8822, x, 2.14, -0.18, 0.139, 0.56).rotation.x = PI / 2;
            for (const i of [-1, 1]) ball(g, ink, x + 0.258 * i, 2.34, -0.424, 0.072);
            p.block(x, -1, 1.08);
        }
        drum(g, 0xc8e9fe, 0, 0.017, 0, 13.3, 0.043);
        for (let j = -2; j <= 2; j++) {
            const x = j * 4,
                z = -9 + abs(j) * 1.4,
                h = 12 - abs(j) * 2;
            cone(g, 0x6794cb, x, h / 2, z, 3, h);
            cone(g, 0xf9ffff, x, 0.85 * h, z, 1.1, 0.33 * h);
            p.block(x, z, 3);
        }
        for (const x of [-7, 7]) {
            buggy(g, x > 0 ? 1 : 0, x > 0).position.set(x, 0.06, 1);
            p.block(x, 1, 1.2);
        }
    }
    if (id === "cove") {
        drum(g, 0x4fcada, 0, 0.022, -6, 5, 0.041);
        ship(group(g, 0, 0, -7));
        p.block(0, -6, 5);
        for (const x of [-10, 10]) {
            palm(g, x, -4, 5);
            p.block(x, -4, 1);
        }
        ball(g, gold, -7, 1, 1, 1.87, 1.12, 1.25);
        drum(g, gold, -7, 2.29, 1, 0.133, 0.86);
        rod(g, red, [-7, 2.69, 1], [-7, 2.69, 1.62], 0.159);
        marker(g, -7, 2.69, 1.64, 0.224, blue);
        for (const b of [-1, 1]) ball(g, red, -7 + 1.71 * b, 0.69, 1, 0.49, 0.27, 0.68);
        for (let i = -1; i <= 1; i++) marker(g, -7 + i, 1.2, 2.22 - 0.22 * i * i, 0.34, blue);
        chest(g, 7, 1);
        p.block(7, 1, 1.12);
        p.block(-7, 1, 1.86);
        for (let i = 0; i < 3; i++) ring(g, colors[i], 0, 1.7, -1.45 - i * 1.4, 1.72, 0.19);
    }
    instanceParts(g);
}
// A gradient sky that follows the camera. All colours here are in linear
// space. No panoramas or extra downloads on the first visit.
function atmosphere(scene,horizon,top) {
    const sky=new T.Mesh(new T.SphereGeometry(510,24,14),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,
        uniforms:{lo:{value:new T.Color(horizon)},hi:{value:new T.Color(top)}},
        vertexShader:`varying vec3 dir;
        void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
        fragmentShader:`varying vec3 dir;uniform vec3 lo,hi;
        void main(){ vec3 d=normalize(dir);
          float b=pow(max(0.,dot(d,normalize(vec3(.41,.31,1.)))),32.);
          gl_FragColor=vec4(mix(lo,hi,smoothstep(-.11,.57,d.y))+.18*b*lo,1.);
          #include <encodings_fragment>
        }`
    }));
    sky.renderOrder=-4;sky.frustumCulled=false;scene.add(sky);
}
function stage(bg, density) {
    const scene = new T.Scene();
    const zenith=({[0xffdfae]:0x469cbb,[0x88d9f0]:0x3086d5,[0x97e0ef]:0x208ac4,
        [0xc3def7]:0x5361b7,[0x117f9c]:0x67ffed,[0x065375]:0x47e2dc,[0x242054]:0x080924,[0xa0d7ef]:0x526bcd})[bg];
    if(zenith)atmosphere(scene,bg,zenith);
    scene.background = new T.Color(bg);
    scene.fog = new T.FogExp2(bg, density);
    const sun = new T.DirectionalLight(0xffedcf, 1.66);
    sun.position.set(7, 14, 6);
    scene.add(new T.HemisphereLight(0xfff6ee, 0x9289af, .88), sun);
    return { scene, land: group(scene), rig: group(scene) };
}
function cabin(g, paint) {
    panel(g, ink, 0, 0.16, 0, 2.77, 0.27, 3.64);
    for (const side of [-1, 1]) {
        box(g, paint, side * 1.37, 0.51, 0, 0.21, 0.58, 3.74);
        box(g, cream, side * 1.37, 0.825, 0, 0.22, 0.08, 3.76);
    }
    for (let i = 0; i < 4; i++) {
        const [x, z] = seat(i);
        const h = benchHeight(i);
        panel(g, paint, x, 0.28 + (h - 0.33) / 2, z - 0.12, 0.87, h - 0.33, 0.392);
        panel(g, ink, x, h + 0.16, z - 0.39, 0.86, 0.627, 0.141);
        panel(g, paint, x, h + 0.38, z - 0.4, 0.82, 0.23, 0.18);
        panel(g, cream, x, h - 0.038, z - 0.125, 0.817, 0.076, 0.419);
    }
}
function benchHeight(i) {
    return i >= 2 ? 0.91 : 0.772;
}
// Distances measured from each seated CharacterKit pelvis to the soles.
// Refit the platform when a different family member takes the same seat.
function seatWithStep(person, rig, i, x, height, z, floor) {
    support(rig,i,person.id,x,height,z,floor);
    sit(person.actor, person.id, rig, x, height, z);
}
function board(rig, team) {
    clearSteps(rig);
    team.forEach((person,i)=>{
        const j=row(team,i),[x,z]=seat(j);
        seatWithStep(person,rig,i,x,benchHeight(j),z,.295);
    });
}
function orbit(cam, at, az, tilt, d) {
    const h = clamp(tilt, 0.15, 1.3);
    cam.position
        .set(sin(az) * cos(h), sin(h), cos(az) * cos(h))
        .multiplyScalar(d * (cam.aspect < 0.84 ? 1.37 : 1))
        .add(at);
    cam.lookAt(at);
    cam.updateMatrixWorld();
}
// A small twin-turret aquarium on the animal park plaza. The three
// portholes and brass nautilus above the door match the exhibits inside.
function museumGate(g,p){
    const teal=0x106076,bronze=0xe5a756;
    const x=-6,z=3.83;
    box(g,teal,x,1.75,z,5.58,3.5,3.22);
    box(g,cream,x,.35,z,5.72,.67,3.35);
    box(g,bronze,x,3.43,z,5.88,.24,3.54);
    ball(g,0x3aabc0,x,3.45,z,2.72,1.54,1.67);
    for(let i=-2;i<=2;i++){
        const h=1.59*Math.sqrt(1-(i*.346)**2);
        for(let j=0;j<7;j++){
            const arc=k=>[x+i*.94,3.49+h*sin(k*PI/7),z+h*1.064*cos(k*PI/7)];
            rod(g,bronze,arc(j),arc(j+1),.048);
        }
    }
    for(const b of [-1,1]){
        const a=x+b*2.48;
        drum(g,0x1b465d,a,1.76,z+1.38,.61,3.5);
        for(const h of [.32,2.8,3.36])drum(g,bronze,a,h,z+1.38,.69,.18);
        ball(g,teal,a,3.53,z+1.38,.69,.91,.69);
        part(g,"gem",cream,a,4.56,z+1.38,.19,.33,.19);
        for(const h of [1.25,2.13])marker(g,a,h,z+1.98,.24,0x83f9fd);
        panel(g,0x103346,x+b*.49,1.17,z+1.64,.96,2.31,.11);
        box(g,0x53cddd,x+b*.49,1.48,z+1.72,.76,1.25,.05);
        box(g,bronze,x+b*.13,1.12,z+1.8,.06,.58,.07);
        for(let i=0;i<3;i++)marker(g,x+b*1.53,.97+i*.82,z+1.63,.258,0x64e2f0);
    }
    box(g,bronze,x,2.54,z+1.83,2.64,.18,.79);
    marker(g,x,3.39,z+1.79,.885,teal);
    const curl=a=>[x+(.05+.054*a)*cos(a),3.4+(.05+.054*a)*sin(a),z+1.91];
    for(let i=0;i<33;i++)rod(g,cream,curl(i*.344),curl((i+1)*.344),.069);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)p.block(x+1.1*i,z+1.07*j,.82);
}

// The car faces the glass. Its wheel bogies roll sideways along the rail.
function gallery(){
    const s=stage(0x065375,.02),{scene,land,rig}=s;
    const teal=0x11586a,bronze=0xd99b50,plinth=0x162d43;
    cabin(rig,0xcc5834);
    for(const b of [-1,1]){
        panel(rig,teal,0,.47,1.86*b,2.95,.64,.23);
        panel(rig,bronze,0,.78,1.86*b,2.98,.088,.24);
        panel(rig,teal,b*1.44,.37,0,.19,.46,3.82);
        for(const k of [-1,1]){
            drum(rig,ink,1.19*b,.033,1.24*k,.28,.22).rotation.x=PI/2;
            drum(rig,bronze,1.19*b,.033,1.39*k,.147,.094).rotation.x=PI/2;
            ball(rig,cream,b*1.12,.54,k*1.98,.111,.119,.055);
        }
        for(let i=-1;i<=1;i++)
            part(rig,"gem",gold,i*.41,.51,b*1.98,.112,.156,.05);
    }
    contact(rig,-.325,4.3,5);
    const length=26*(bays.length-1),mid=length/2;
    box(land,plinth,mid,-.32,-15,length+118,.58,39);
    for(let i=-21;i<=length+21;i++){
        box(land,i%2?0x467486:0x406b7d,i,0,-13,.984,.05,33);
        box(land,ink,i,.052,-2.7,.236,.068,3.35);
        if(i%3===0){
            drum(land,bronze,i,.52,3.56,.069,1.04);
            ball(land,cream,i,1.06,3.56,.106);
        }
    }
    for(const b of [-1,1])box(land,bronze,mid,.105,b*1.24-2.7,length+42,.105,.172);
    box(land,bronze,mid,.92,3.56,length+42,.073,.085);
    const windows=[];
    function display(j,visible){
        if(windows[j]){windows[j].visible=visible;return;}
        if(!visible)return;
        const tank=windows[j]=group(land),x=j*26,accent=bays[j].accent;
        tank.name="展窗 · "+bays[j].name;
        box(tank,plinth,x,.46,4.56,26,1.04,1.72);
        box(tank,teal,x,14.56,4.83,26,4.1,1.55);
        for(const h of [1,12.71,13.8]){
            box(tank,bronze,x,h,4.19,26,.133,.63);
            box(tank,accent,x,h+.115,4.19,26,.087,.49);
        }
        for(const b of [-1,1]){
            const a=x+b*12.27;
            box(tank,0x115176,a,7,14.1,1.45,15,19.8);
            drum(tank,teal,a,6.75,4.32,.82,13.48);
            for(const h of [1.25,2.24,9.99,11.7,12.36])drum(tank,bronze,a,h,4.32,.91,.214);
            for(let i=0;i<8;i++){
                const arch=k=>[x+b*(7.65+3.79*cos(k*PI/16)),9.56+3.01*sin(k*PI/16),4.16];
                rod(tank,bronze,arch(i),arch(i+1),.142);
                rod(tank,teal,arch(i).map((v,k)=>k===1?v+.52:v),arch(i+1).map((v,k)=>k===1?v+.52:v),.47);
            }
            for(let i=0;i<6;i++)ball(tank,accent,a,3.05+i*1.175,3.51,.095,.132,.09);
        }
        for(const [r,c,z] of [[1.15,bronze,3.73],[.974,ink,3.64]])
            drum(tank,c,x,12.54,z,r,.14).rotation.x=PI/2;
        const digits=["I","II","III","IV","V","VI","VII","VIII"][j];
        let pen=x-[...digits].reduce((w,n)=>w+(n==="V"?.66:.31),0)/2;
        // Viewers face +Z, so the leftmost glyph has the largest world X.
        for(const n of [...digits].reverse()){
            if(n==="I")box(tank,accent,pen+.155,12.54,3.51,.128,.91,.09);
            else for(const side of [-1,1])
                rod(tank,accent,[pen+.33,12.09,3.51],[pen+.33+side*.27,12.99,3.51],.077);
            pen+=n==="V"?.66:.31;
        }
        for(let i=0;i<23;i++){
            const a=x+10.9*sin(17.11*i),z=7.3+(i*5.99)%15;
            const h=.24+.68*abs(cos(i*3.76));
            part(tank,"gem",i%2?0x163c60:0x15657c,a,.63,z,2,h,1.68);
            for(let k=-1;k<=1;k++){
                const l=.69+.34*sin(i+k);
                rod(tank,i%3?accent:0x35cb9e,[a,h,z],[a+.34*k,h+l,z+.19*k],.078);
                part(tank,"gem",cream,a+.34*k,h+l,z+.19*k,.11,.124,.11);
            }
        }
        box(tank,0x206481,x,.24,16,26,.38,23);
        for(const b of [-1,1]){
            // Kelp forest, basalt stacks and glowing fan corals in separate bays.
            for(let i=0;i<13;i++){
                const a=x+b*(9.44+1.52*cos(i*4)),z=6.43+i*1.41;
                const h=1.73+1.28*sin(i*8+j)+.121*i;
                part(tank,"gem",i%2?0x18466d:0x1a6884,a,.1,z,1.66,h,1.62);
                if(j%3===0)for(let k=-1;k<=1;k++){
                    const u=h+.64+.96*cos(k*3+i);
                    ball(tank,k?0x269782:0x8cc573,a+.21*k,u,z,.223,1.63,.087).rotation.z=k*.42;
                }
                if(j%3===1){
                    drum(tank,0x36647e,a,h*.6,z,.93,h*1.12);
                    drum(tank,0x449293,a,h*1.16,z,.92,.13);
                    part(tank,"gem",accent,a,h*1.24,z,.26,.65,.24);
                }
                if(j%3===2)for(let k=-2;k<=2;k++){
                    const v=h+1.29+.33*cos(k);
                    rod(tank,0xef6783,[a,h-.36,z],[a+.38*k,v,z+.12*k],.117);
                    part(tank,"gem",0xffb761,a+.38*k,v,z+.12*k,.16,.22,.16);
                }
            }
            for(let i=0;i<22;i++){
                const a=x+b*(8.56+.51*cos(i*5.2)),h=2.9+.37*i,z=9.7+1.26*sin(i);
                const r=.036+.081*abs(cos(i));
                ball(tank,0x91eff7,a,h,z,r);
            }
        }
        for(let i=0;i<17;i++){
            const h=2.52+1.82*sin(i*.8+j)+.65*cos(i*3);
            part(tank,"gem",i%2?0x22597c:0x105d77,x+(i-8)*1.48,.11,24,3,h,3.5);
        }
        instanceParts(tank);
    }
    // Close the gallery at both ends and behind the family. Continue
    // the trim through the pillars, including on ultra-wide displays.
    box(land,plinth,mid,26,5,length+124,19.1,1.5);
    for(const b of [-1,1]){
        box(land,teal,mid+b*(mid+24),8.25,5,22,16.5,1.42);
        for(const h of [.94,1.18,12.72,13.74])box(land,bronze,mid+b*(mid+24),h,4.17,22,.119,.31);
        for(let j=0;j<4;j++){
            const a=mid+b*(mid+15.65+5*j);
            for(const [r,c,z] of [[1.73,bronze,4.11],[1.58,plinth,3.94],[1.4,0x28769a,3.82]])
                drum(land,c,a,6.46,z,r,.19).rotation.x=PI/2;
            for(let i=0;i<=6;i++)
                ball(land,cream,a+.35*cos(i*1.76),5.63+.26*i,3.69,.09+.055*cos(i*3),.105,.036);
        }
    }
    box(land,plinth,mid,9,-25,length+96,21,1);
    for(let j=-5;j<=Math.ceil(length/6)+5;j++){
        const a=6*j;
        box(land,teal,a,6,-24,5.84,12,.54);
        box(land,bronze,a,3.96,-23.69,5.83,.168,.19);
        part(land,"gem",cream,a,4,-23.56,.45,.64,.125);
    }
    const exhibits=buildGiants(scene,land,display);
    return {...s,exhibits,
        start(team){board(rig,team);exhibits.reset();},
        frame(o){return exhibits.frame(o,rig);}
    };
}

function ocean() {
    const s = stage(0x117f9c, 0.044),
        { land, rig, scene } = s;
    box(land, 0xe1c188, 0, -0.35, 40, 95, 0.6, 180);
    for (let j = 0; j < 112; j++) {
        const x = (j % 2 ? 1 : -1) * (7 + 11 * abs(sin(j * 4))),
            z = j - 10;
        part(land, "gem", 0x387888, x, 0.15, z, 2, 0.8 + sin(j) * 0.5, 1.7);
        for (let i = -2; i <= 2; i++)
            rod(
                land,
                [0xfe7561, 0xf8b669, 0xc08bde][j % 3],
                [x, 0.4, z],
                [x + i * 0.35, 1.8 + 0.7 * cos(i + j), z + sin(i)],
                0.12,
            );
    }
    // Reef fans, sponge chimneys, sand ripples and striped shoals.
    for(let i=0;i<70;i++){
        const x=(i%2?1:-1)*(6.9+2.67*abs(sin(i))),z=i*1.54-7;
        for(let k=-1;k<=1;k++) {
            const h=.66+.416*cos(i*2+k);
            drum(land,i%2?0xe79053:0xc96493,x+k*.36,h*.5,z,.191,h);
            drum(land,0xffc278,x+k*.36,h,z,.234,.082);
            drum(land,0x834366,x+k*.36,h+.047,z,.136,.02);
            ball(land,k?0x19896f:0x5aaf59,x+k*.42,h,z+.55,.143,.93,.086).rotation.z=k*.36;
        }
        for(let k=-2;k<=2;k++){
            ball(land,0xf5d69c,3*sin(i)+k*.74,-.042,z+.18*sin(k+i),.581,.018,.104);
        }
    }
    const fish = Array.from({ length: 25 }, (_, i) => {
        const f = group(scene);
        ball(f, colors[i % 4], 0, 0, 0, 0.58, 0.32, 0.21);
        cone(f, colors[i % 4], -0.56, 0, 0, 0.31, 0.46).rotation.z = -PI / 2;
        for(const j of [-1,1]){
            ball(f,cream,j*.186,0,0,.066,.312,.209);
            ball(f,colors[i%4],-.051,-.04,j*.21,.187,.064,.103);
        }
        ball(f,colors[i%4],-.093,.296,0,.187,.128,.066);
        for (const b of [-1, 1]) ball(f, ink, 0.32, 0.07, b * 0.16, 0.057);
        instanceParts(f);
        return f;
    });
    cabin(rig, gold);
    ball(rig, gold, 0, 0.05, 0, 1.73, 0.24, 2.61);
    for (const b of [-1, 1]) {
        ball(rig, gold, b * 1.47, 0.39, 0, 0.37, 0.55, 2.32);
        ring(rig, cream, b * 1.47, 0.42, -2.15, 0.351, 0.092);
        ball(rig, ink, b * 1.47, 0.42, -2.12, 0.324, 0.32, 0.17);
        ball(rig, red, b * 1.47, 0.42, -2.29, 0.094, 0.25, 0.046);
        ball(rig, red, b * 1.47, 0.42, -2.29, 0.25, 0.094, 0.046);
    }
    ball(rig, gold, 0, 0.5, 1.99, 1.53, 0.6, 0.65);
    ball(rig, gold, 0, 0.47, -1.9, 1.4, 0.46, 0.47);
    for (let i = -1; i <= 1; i++) ball(rig, cream, i, 0.63, 2.56 - 0.15 * i * i, 0.2);
    const glass = new T.Mesh(
        new T.SphereGeometry(1, 24, 14, 0, tau, 0, PI / 2),
        new T.MeshPhongMaterial({ color: 0x8feaff, opacity: 0.132, transparent: true, depthWrite: false }),
    );
    glass.scale.set(1.97, 2.35, 2.79);
    glass.position.y = 0.72;
    rig.add(glass);
    const crown = ring(rig, gold, 0, 0.72, 0, 1.89, 0.079);
    crown.rotation.x = PI / 2;
    crown.scale.y = 1.419;
    for (const b of [-1, 1]) {
        for (const z of [-1, 0, 1]) drum(rig, ink, b * 1.756, 0.456, z, 0.19, 0.107).rotation.z = PI / 2;
        panel(rig, ink, b * 0.71, 0.63, -2.27, 0.73, 0.22, 0.14);
        for (let i = 0; i < 4; i++) panel(rig, blue, b * (0.46 + 0.156 * i), 0.65, -2.35, 0.054, 0.14, 0.045);
        panel(rig, red, b * 1.57, 0.88, -1.63, 0.15, 0.82, 0.57).rotation.x = -0.39;
    }
    const fans=[];
    for(const b of [-1,1]){
        const fan=group(rig,b*1.47,.42,-2.354);
        for(let i=0;i<3;i++){
            const a=i*tau/3;
            ball(fan,cream,.161*sin(a),.161*cos(a),0,.093,.177,.039).rotation.z=-a;
        }
        ball(fan,red,0,0,-.045,.108);
        instanceParts(fan);fans.push(fan);
        for(let j=-1;j<=1;j++){
            drum(rig,cream,b*1.809,.45,j*.88,.221,.06).rotation.z=PI/2;
            drum(rig,blue,b*1.856,.45,j*.88,.154,.051).rotation.z=PI/2;
        }
        for(let j=0;j<7;j++)ball(rig,cream,b*1.694,.831,j*.39-1.17,.039);
        marker(rig,b*.741,.677,2.534,.212,0xc3ffff);
    }
    rod(rig, gold, [0, 0.41, -2], [0, 2.47, -2], 0.121);
    rod(rig, cream, [0, 2.47, -2], [0, 2.47, -1.56], 0.15);
    marker(rig, 0, 2.47, -1.54, 0.194, blue);
    const bubbles = group(rig);
    for (let j = 0; j < 32; j++)
        ball(
            bubbles,
            0xa8f7ff,
            (j % 2 ? 1 : -1) * (1.61 + 0.28 * sin(j)),
            0.51 + j * 0.097,
            -2.64 - j * 0.11,
            0.041 + (j % 4) * 0.015,
        );
    instanceParts(bubbles);
    const hoops = Array.from({ length: 8 }, (_, i) =>
        ring(scene, cream, 2.7 * sin(i * 2), 3.8 + 1.8 * sin(i), 10 + i * 10, 3.54, 0.16),
    );
    let z, x, y, count;
    return {
        ...s,
        start(team) {
            board(rig, team);
            x = z = count = 0;
            y = 3;
            hoops.forEach((h) => (h.visible = true));
        },
        frame(o) {
            fans.forEach((fan,i)=>fan.rotation.z=(i?1:-1)*o.t*8);
            bubbles.position.y = 0.31 * sin(o.t * 5);
            z += o.dt * 3.6;
            x = clamp(x - o.x * o.dt * 5, -4, 4);
            y = clamp(y + o.y * o.dt * 5, 0.87, 7.2);
            rig.position.set(x, y, z);
            rig.rotation.z = o.x * 0.091;
            for (const h of hoops)
                if (h.visible && abs(h.position.z - z) < 1) {
                    if (h.position.distanceTo(vec(x, y + 0.77, z)) < 1.93) count++;
                    h.visible = false;
                }
            fish.forEach((f, i) => {
                const a = o.t * 0.6 + i;
                f.position.set(9 * sin(a), 2 + 1.8 * sin(a * 2) + (i % 5), 4 * i);
                f.rotation.y = cos(a) > 0 ? 0 : PI;
                f.visible = abs(f.position.z - z) > 3.7 || abs(f.position.x - x) > 3;
            });
            o.look(rig, 9.14, 0.45);
            // Suppress foreground hoops in the portrait only. Crossing tests
            // still use the object's visibility, so steering remains active.
            for (const h of hoops) h.material.visible = !o.view || h.position.z > o.camera.position.z + 1;
            if (o.view) for (const f of fish) {
                if (f.position.z > z && f.position.z < o.camera.position.z && abs(f.position.x - x) < 4) f.visible = false;
            }
            return ["左右转向，上浮下潜穿过光环", "穿过 " + count + " 个光环", z > 88];
        },
    };
}
function slide(ice) {
    const s = stage(ice ? 0xc3def7 : 0x88d9f0, 0.013),
        { land, rig } = s;
    const track = new T.CatmullRomCurve3(
        (ice
            ? [
                  [0, 28, 0],
                  [-2, 25, 21],
                  [14, 19, 38],
                  [32, 18, 34],
                  [38, 17, 16],
                  [19, 10, 8],
                  [12, 7, -12],
                  [25, 2, -25],
                  [45, 1, -27],
              ]
            : [
                  [0, 26, 0],
                  [0, 26, 17],
                  [9, 16, 36],
                  [34, 12, 48],
                  [54, 11, 32],
                  [54, 10, 5],
                  [40, 2, -17],
                  [13, 1, -24],
                  [-16, 1, -24],
              ]
        ).map((a) => vec(...a)),
    );
    const at = (f, lane) => {
        const p = track.getPointAt(f),
            v = track.getTangentAt(f),
            a = Math.atan2(v.x, v.z);
        p.x += lane * cos(a);
        p.z -= lane * sin(a);
        return { p, a, h: -Math.asin(v.y) };
    };
    box(land, ice ? 0xdeefff : 0x47bed1, 20, -0.6, 10, 380, 1, 380);
    // Adjacent sections share edge vertices so tight bends have no cracks.
    const path = [],
        faces = [];
    for (let i = 0; i < 172; i++) {
        const f = i / 171,
            { p } = at(f, 0),
            k = i * 4;
        for (const lane of [-4.62, -4.46, 4.46, 4.62]) {
            const q = at(f, lane).p;
            path.push(q.x, q.y + (abs(lane) > 4.5 ? 1.17 : 0), q.z);
        }
        if (i) for (let j = k; j < k + 3; j++) faces.push(j - 4, j, j + 1, j - 4, j + 1, j - 3);
        if(i%9===0){
            drum(land, cream, p.x, p.y*.5-.21,p.z,.54,p.y+.5);
            const l=at(f,-4.42).p,r=at(f,4.42).p;
            rod(land,blue,[l.x,l.y-.212,l.z],[r.x,r.y-.212,r.z],.218);
            for(const tip of [l,r])rod(land,cream,[p.x,Math.max(.1,p.y-3.7),p.z],
                [tip.x,tip.y-.31,tip.z],.139);
        }
        if(i%2===1){
            for(const side of [-1,1]) {
                const u=side*(3.22+.49*sin(i)),l=at(f,u).p,r=at((i-.68)/171,u).p;
                rod(land,ice?0x96d5f4:0xbaffff,[l.x,l.y+.042,l.z],[r.x,r.y+.042,r.z],.049);
            }
        }
        if (i < 171 && i % 3 === 0)
            for (const side of [-1, 1]) {
                const a = at(f, side * 4.62).p,
                    b = at((i + 3) / 171, side * 4.62).p;
                rod(
                    land,
                    ice ? 0x88b4ec : colors[Math.floor(i / 9) % 4],
                    [a.x, a.y + 1.17, a.z],
                    [b.x, b.y + 1.17, b.z],
                    0.167,
                );
            }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(path, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    land.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: ice ? 0xd3faff : 0x29cdea, side: T.DoubleSide })));
    for (let j = 0; j < 39; j++) {
        const x = 24 + 63 * cos(j * 2.4),
            z = 8 + 60 * sin(j * 2.4);
        if (ice) {
            const h = 24 + 21 * sin(j);
            cone(land, 0x678bb0, x, h * 0.5, z, 12, h);
            cone(land, 0xffffff, x, h * 0.86, z, 4.1, h * 0.31);
        } else palm(land, x, z, 9 + 6 * sin(j));
    }
    cabin(rig, red);
    for (const side of [-1, 1]) {
        if (ice) box(rig, ink, side * 0.97, 0.055, 0, 0.18, 0.14, 4.1);
        else ball(rig, gold, side * 1.39, 0.43, 0, 0.45, 0.45, 2.44);
    }
    const flags = Array.from({ length: 10 }, (_, i) => {
        const { p } = at(0.09 + i * 0.09, 2.12 * sin(2 * i));
        return part(s.scene, "gem", ice ? 0x6266fc : 0xffae16, p.x, p.y + 1.06, p.z, 0.51, 0.84, 0.51);
    });
    const arches=flume(ice, at, land, rig);
    for(const b of [-1,1]){
        if(ice){
            for(let j=-1;j<=1;j++){
                panel(rig,cream,b*.754,.72,-2.057,.103,.465,.04).rotation.z=j*PI/3;
            }
            panel(rig,ink,0,.192,-1.994,2.54,.151,.157);
        }else{
            for(let j=-2;j<=2;j++)ball(rig,cream,.492*j,.698,-1.954,.098);
            rod(rig,ink,[b*1.39,.913,-1.76],[b*1.39,.913,1.76],.044);
            for(let j=-2;j<=2;j++)rod(rig,cream,[b*1.39,.932,.77*j],[b*1.39,.643,.77*j],.042);
        }
    }
    const spray = group(rig);
    for (let j = 0; j < 48; j++)
        ball(
            spray,
            0xe7ffff,
            (j % 2 ? 1 : -1) * (1.7 + 0.43 * sin(3 * j)),
            0.41 + 0.31 * sin(j),
            -1.86 + 0.99 * cos(j),
            0.099,
            0.067,
            0.133,
        );
    instanceParts(spray);
    let f, lane, n;
    return {
        ...s,
        start(team) {
            board(rig, team);
            f = lane = n = 0;
            flags.forEach((b) => (b.visible = true));
        },
        frame(o) {
            f = Math.min(1, f + o.dt * (0.035 + Math.max(0, rig.rotation.x) * 0.093 + o.y * 0.012));
            lane = clamp(lane - o.x * o.dt * 5.4, -2.37, 2.37);
            const { p, a, h } = at(f, lane);
            rig.position.copy(p);
            rig.rotation.set(h, a, 0, "YXZ");
            flags.forEach((b, i) => {
                b.rotation.y = o.t * 3;
                if (b.visible && abs(0.09 + i * 0.09 - f) < 0.012 && b.position.distanceToSquared(p) < 4.1) {
                    n++;
                    b.visible = false;
                }
            });
            spray.position.y = 0.12 * sin(o.t * 10);
            spray.scale.z = 0.91 + 0.14 * sin(o.t * 15);
            o.look(rig, 8.9, 0.43 + Math.max(0, h));
            for(const a of arches){
                const gap=(a.f-f)*(o.view?-1:1);
                a.arch.visible=gap>0||gap<-.085;
            }
            return ["左右转弯，向前加速", "碰到 " + n + " 颗水晶", f >= 1];
        },
    };
}
function treasure() {
    const s = stage(0x97e0ef, 0.012),
        { land, rig } = s;
    drum(land, 0x30bcca, 0, -0.55, 0, 115, 0.7);
    drum(land, 0xfadd9e, 0, -0.17, 0, 17, 0.32);
    for (let i = 0; i < 14; i++) palm(land, 15 * sin(i * 2.4), 15 * cos(i * 2.4), 4 + (i % 3));
    const wreck = group(land, -5, 0, -20);
    ship(wreck);
    instanceParts(wreck);
    for (let i = 0; i < 98; i++) {
        const a = i * 0.87,
            r = 3 + abs(sin(i * 5)) * 10;
        ball(land, i % 3 ? 0xeac482 : 0xffefc0, r * sin(a), -0.01, r * cos(a), 0.25, 0.017, 0.127);
        if (!(i % 4)) part(land, "gem", 0xbba880, 13 * sin(a), 0.31, 13 * cos(a), 0.87, 0.86, 0.79);
    }
    for (const side of [-1, 1]) {
        const x = side * 11.7;
        for (let j = 0; j < 5; j++) ball(land, 0x7ea64e, x + 0.36 * sin(j), 0.25, j * 0.61, 0.54, 0.59, 0.55);
    }
    for (let j = 0; j < 24; j++) {
        const x = 10.88 * sin(j * 2.4),
            z = 10.88 * cos(j * 2.4);
        for (let k = 0; k < 5; k++)
            ball(
                land,
                j % 2 ? 0xed6237 : 0xff9a32,
                x + 0.127 * sin((k * tau) / 5),
                0.066,
                z + 0.127 * cos((k * tau) / 5),
                0.068,
                0.067,
                0.23,
            ).rotation.y = (k * tau) / 5;
    }
    for (const b of [-1, 1])
        for (const h of [-1, 1]) {
            for (let j = 1; j <= 8; j++) {
                const a = j / 9;
                ball(land, 0xcc985a, b * 6.5 * a + 0.37 * cos(j), 0.016, h * 6.32 * a, 0.14, 0.024, 0.21).rotation.y =
                    b * h * 0.78;
            }
        }
    const lids = [
        [-8, -5],
        [6, -6],
        [8, 6],
        [-7, 7],
    ].map(([x, z]) => ({ x, z, lid: chest(land, x, z) }));
    let n;
    return {
        ...s,
        start(team) {
            n = 0;
            lids.forEach((k) => (k.lid.rotation.x = 0));
            rig.position.set(0, 0, 0);
            team.forEach(({ actor }, i) => {
                rig.add(actor.root);
                actor.root.position.set(((i % 2) - 0.5) * 1.15, 0, Math.floor(i / 2) * 1.34);
                actor.root.rotation.set(0, PI, 0);
            });
        },
        walk: true,
        frame(o) {
            const p = rig.position;
            if(abs(o.x)+abs(o.y)>.02)for(const a of rig.children){
                const d=Math.atan2(o.x,-o.y)-a.rotation.y;
                a.rotation.y+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-13*o.dt));
            }
            for (const k of ["x", "z"]) {
                const v = p[k];
                p[k] += o.dt * 5.4 * (k === "x" ? o.x : -o.y)/Math.max(1,hypot(o.x,o.y));
                if (
                    rig.children.some(({position:q})=>hypot(p.x+q.x,p.z+q.z)>11.41 ||
                        (abs(abs(p.x+q.x)-11.7)<1.27 && p.z+q.z>-.88 && p.z+q.z<3.41)) ||
                    lids.some((q) => abs(p.x - q.x) < 1.95 && p.z - q.z < 1.3 && p.z - q.z > -2.64)
                )
                    p[k] = v;
            }
            let nearest = Infinity;
            for (const b of lids)
                if (!b.lid.rotation.x) {
                    const dist = hypot(b.x - p.x, b.z - p.z);
                    if (dist < 3.35) {
                        n++;
                        b.lid.rotation.x = -1.28;
                    } else nearest = Math.min(nearest, dist);
                }
            orbit(o.camera,vec(p.x,.62,p.z+.4),0,clamp(.88+o.pitch-.33,.74,1.19),12.4*clamp(o.zoom,.69,1.35));
            return [
                "走到宝箱旁边，和家人一起打开它",
                "宝箱 " + n + " / 4" + (n < 4 && isFinite(nearest) ? " · 最近 " + Math.ceil(nearest) + " 米" : ""),
                n === 4,
            ];
        },
    };
}
function animal(parent, species) {
    const g = group(parent),
        long = species === 0,
        elephant = species === 1;
    const c = long ? 0xf0ae3d : elephant ? 0x8399b2 : 0xfff6da;
    const h = long ? 4.3 : elephant ? 2 : 1.72;
    ball(g, c, 0, 1.23, 0, 0.61, 0.72, 1.09);
    for (const b of [-1, 1]) {
        for (const k of [-1, 1]) {
            drum(g, c, b * 0.39, 0.61, k * 0.66, elephant ? 0.214 : 0.123, 1.21);
            drum(g, ink, b * 0.39, 0.105, k * 0.66, elephant ? 0.22 : 0.127, 0.2);
        }
        ball(
            g,
            c,
            b * (elephant ? 0.76 : 0.37),
            h + 0.32,
            1.02,
            elephant ? 0.56 : 0.19,
            elephant ? 0.67 : 0.29,
            0.13,
        ).rotation.z = -b * 0.57;
        ball(g, ink, b * 0.302, h + 0.08, 1.51, 0.072);
        if (long) {
            rod(g, wood, [b * 0.15, h + 0.23, 1.1], [b * 0.22, h + 0.67, 1.15], 0.055);
            ball(g, wood, b * 0.22, h + 0.68, 1.15, 0.088);
            for (let i = 0; i < 5; i++) ball(g, wood, b * 0.212, 2 + i * 0.44, 0.79 + i * 0.043, 0.081, 0.12, 0.12);
        }
    }
    if (long) rod(g, c, [0, 1.5, 0.75], [0, h, 1.03], 0.24);
    if (elephant) {
        rod(g, c, [0, h, 1.48], [0, 0.97, 1.82], 0.19);
        rod(g, c, [0, 0.97, 1.82], [0, 1.19, 2.28], 0.173);
    } else {
        ball(g, long ? cream : ink, 0, h - 0.1, 1.63, 0.32, 0.21, 0.29);
        for (let i = -3; i <= 3; i++) {
            if (long) for(const side of [-1,1]) ball(g,wood,side*(.568-.012*i*i),1.21+.22*sin(i*4),i*.21,.111,.172,.102);
            else ball(g, ink, 0, 1.27, i * 0.273, 0.626 - 0.023 * i * i, 0.738 - 0.026 * i * i, 0.069);
        }
    }
    for(const b of [-1,1]){
        ball(g,0xffffff,b*.321,h+.105,1.562,.023);
        if(elephant){
            ball(g,0xd29c9d,b*.93,h+.223,1.121,.294,.423,.083).rotation.z=-b*.44;
            rod(g,cream,[b*.22,h-.12,1.52],[b*.265,h-.29,1.881],.065);
        }else{
            ball(g,long?wood:cream,b*.136,h-.093,1.893,.043);
            ball(g,0xcf925d,b*.367,h+.324,1.136,.096,.191,.04).rotation.z=-b*.57;
        }
    }
    rod(g,c,[0,1.5,-.76],[.153,.81,-1.38],.07);
    ball(g,ink,.16,.733,-1.42,.086,.192,.086);
    if(!elephant)for(let k=0;k<7;k++)ball(g,long?wood:ink,0,h-.21-k*(long?.36:.071),long?.725-k*.039:.86-k*.106,.089,.244,.176);
    ball(g, c, 0, h, 1.22, 0.47, 0.45, 0.48);
    instanceParts(g);
    return g;
}
function safari() {
    const s = stage(0xffdfae, 0.01),
        { land, rig } = s;
    box(land, 0xcdbf69, 0, -0.12, 45, 260, 0.2, 240);
    box(land, 0xe8ba72, 0, 0, 45, 7, 0.05, 126);
    for (let i = 0; i < 72; i++) {
        const x = (i % 2 ? 1 : -1) * (12 + 23 * abs(sin(i * 3))),
            z = i * 1.66 - 12;
        drum(land, wood, x, 2.8, z, 0.25, 5.6);
        ball(land, i % 2 ? 0x809535 : 0x7a9e46, x, 5.45, z, 3.23, 1.43, 2.73);
        part(land, "gem", 0x8b8559, x, 0.18, z, 1.67, 1.12, 1.3);
    }
    for(let i=0;i<147;i++){
        const z=i*.711-7;
        for(const b of [-1,1]){
            ball(land,0xcca161,b*1.47,.027,z,.224,.007,.412);
            if(i%2)ball(land,i%3?0xc68f52:0xf6d492,b*(2.42+sin(i)*.84),.027,z,.163,.014,.097);
        }
    }
    for(let j=0;j<14;j++){
        const b=j%2?1:-1,x=b*(9+sin(j)),z=j*7;
        drum(land,0x92ab4e,x,.013,z,2.95,.031,2.38);
        for(let k=-2;k<=2;k++){
            const h=2.8+.55*sin(j+k);
            rod(land,wood,[x,0,z],[x+k*.83,h,z+.49*cos(k)],.138);
            ball(land,k%2?0x658731:0x878e36,x+k*.93,h,z+.49*cos(k),1.546,.606,1.47);
        }
    }
    const herd = Array.from({ length: 9 }, (_, i) => animal(s.scene, i % 3));
    cabin(rig, 0x548a53);
    wheel(rig,.57,1.105,.754,.135);
    rod(rig,ink,[.57,1.105,.754],[.57,.895,1.587],.046);
    for(const b of [-1,1]){
        for(const k of [-1,1]){
            drum(rig,cream,b*1.619,.21,k*1.2,.236,.045).rotation.z=PI/2;
            drum(rig,ink,b*1.649,.21,k*1.2,.119,.042).rotation.z=PI/2;
        }
        box(rig,red,b*.994,.624,-1.867,.348,.138,.064);
        panel(rig,ink,b*.856,.241,-1.877,.889,.158,.252);
    }
    box(rig, 0x598447, 0, 0.65, 1.96, 2.8, 0.78, 0.79);
    for (const b of [-1, 1])
        for (const k of [-1, 1]) drum(rig, ink, b * 1.45, 0.21, k * 1.2, 0.445, 0.32).rotation.z = PI / 2;
    contact(rig, -0.23, 5, 6);
    for (const b of [-1, 1]) {
        panel(rig, ink, b * 1.48, 0.32, 0, 0.32, 0.21, 1.9);
        marker(rig, b * 0.91, 0.662, 2.38, 0.204, cream);
        for (const z of [-1.38, 1.34]) rod(rig, ink, [1.34 * b, 0.58, z], [1.34 * b, 2.3, z], 0.044);
        rod(rig, ink, [1.34 * b, 2.29, -1.4], [1.34 * b, 2.29, 1.39], 0.06);
        for (const j of [-1, 0, 1]) panel(rig, cream, b * 1.49, 0.61, j * 0.48, 0.054, 0.44, 0.19).rotation.x = 0.38;
    }
    for (let j = -3; j < 4; j++) panel(rig, ink, j * 0.17, 0.63, 2.378, 0.091, 0.44, 0.059);
    drum(rig, ink, 0, 0.82, -1.91, 0.51, 0.26).rotation.x = PI / 2;
    drum(rig, cream, 0, 0.82, -2.04, 0.298, 0.046).rotation.x = PI / 2;
    for (let j = 0; j < 180; j++) {
        const x = (j % 2 ? 1 : -1) * (3.9 + 10 * abs(sin(j * 2.52)));
        for (let b = -1; b <= 1; b++)
            cone(
                land,
                j % 3 ? 0x89a442 : 0xe0ad3f,
                x + b * 0.174,
                0.23,
                j * 0.52,
                0.138,
                0.53 + 0.31 * sin(j * 3),
            ).rotation.z = -b * 0.37;
    }
    return {
        ...s,
        start(team) {
            board(rig, team);
        },
        frame(o) {
            const z = Math.min(90, o.t * 2.35),
                i = Math.min(8, Math.floor(z / 10)),
                side = i % 2 ? 1 : -1;
            rig.position.set(0, 0.27, z);
            herd.forEach((g, j) => {
                const b = j % 2 ? 1 : -1;
                g.position.set(b * (6.45 + 0.54 * cos(o.t + j)), 0, 5 + j * 10 + 1.71 * sin(0.66 * o.t + j));
                g.rotation.y = -b * 1.07 + 0.23 * sin(o.t + j);
            });
            const pan=-cos(PI*(z-5)/10);
            const focus=vec(o.view?0:pan*2.76,1.56,o.view?z:z+1.61);
            orbit(
                o.camera,
                focus,
                o.yaw + (o.view ? 0.31 : pan * 0.54 + PI),
                o.pitch + 0.083,
                o.zoom * (o.view ? 8 : 14.2),
            );
            return ["拖动看动物，拉近观察花纹", ["长颈鹿", "大象", "斑马"][i % 3] + " · " + (i + 1) + " / 9", z >= 90];
        },
    };
}
function buggy(parent, i, round) {
    const g = group(parent),
        c = colors[i];
    if (round) {
        ring(g, ink, 0, 0.32, 0, 0.96, 0.19).rotation.x = PI / 2;
        drum(g, c, 0, 0.39, 0, 0.99, 0.251);
        rod(g, ink, [0, 0.48, -0.74], [0, 2.3, -0.74], 0.028);
        ball(g, c, 0, 2.31, -0.74, 0.145);
    } else {
        box(g, ink, 0, 0.24, 0, 1.16, 0.22, 1.92);
        box(g, c, 0, 0.402, 1.01, 1.24, 0.433, 0.438);
        box(g, c, 0, 0.61, -0.83, 1.61, 0.16, 0.42);
        for (const b of [-1, 1])
            for (const k of [-1, 1]) {
                drum(g, ink, b * 0.688, 0.27, k * 0.655, 0.264, 0.24).rotation.z = PI / 2;
                drum(g, cream, b * 0.812, 0.27, k * 0.655, 0.13, 0.04).rotation.z = PI / 2;
            }
    }
    for (const b of [-1, 1]) {
        panel(g, c, b * .518, .71, .092, .187, .54, .97);
        panel(g, cream, b * .518, .943, .092, .204, .057, .84);
    }
    panel(g, c, 0, 0.69, -.116, .76, .65, .407);
    panel(g, ink, 0, 0.995, -0.124, 0.74, 0.122, 0.408);
    const helm=wheel(g,0,1.38,.238,.124);
    helm.name="helm";
    rod(helm.parent,ink,[0,0,0],[0,-.74,.14],.033);
    trimKart(g, c, round);
    instanceParts(g);
    return g;
}
function motors(round) {
    const raceModes = {
        easy: { name: "轻松", ai: 0.86, player: 1.08, laps: 1, bump: 0.78 },
        normal: { name: "标准", ai: 1, player: 1, laps: 2, bump: 0.93 },
        hard: { name: "挑战", ai: 1.16, player: 1.03, laps: 3, bump: 1.08 },
    };
    let difficulty = "normal";
    const raceMode = () => raceModes[difficulty] || raceModes.normal;
    const s = stage(0xa0d7ef, 0.013),
        { land } = s;
    const familyRiders = colors.map((_, i) => ({ g: buggy(s.scene, i, round), v: vec(), speed: 0, i }));
    const aiColors = [0x6de7ff, 0xff78b7, 0xffd05a];
    const aiRiders = aiColors.map((_, i) => ({
        g: buggy(s.scene, i + 1, false),
        v: vec(),
        speed: 0,
        i: familyRiders.length + i,
        ai: true,
        aiIndex: i,
    }));
    const riders = [...familyRiders, ...aiRiders];
    const formulaCar = round ? null : formula(s.scene);
    const goldCar = round ? null : goldenSpyder(s.scene);
    const raceVehicles = round
        ? null
        : { kart: familyRiders[0].g, formula: formulaCar.root, gold: goldCar.root };
    const vehicleNames = { kart: "卡丁车", formula: "F1方程式赛车", gold: "黄金版兰博基尼" };
    let vehicle = "kart";
    const radius = round ? 12 : 27;
    const track = round
        ? null
        : new T.CatmullRomCurve3(
              [
                  [-27, -17],
                  [-10, -17],
                  [3, -15],
                  [14, -8],
                  [8, -2],
                  [22, 2],
                  [29, 10],
                  [18, 15],
                  [3, 12],
                  [-3, 7],
                  [-16, 9],
                  [-29, 4],
                  [-34, -5],
              ].map(([x, z]) => vec(x, 0, z)),
              true,
              "centripetal",
              0.28,
          );
    const trackLength = track?.getLength() || 1;
    function trackPoint(u, offset = 0) {
        const p = track.getPointAt(((u % 1) + 1) % 1),
            tangent = track.getTangentAt(((u % 1) + 1) % 1).normalize(),
            normal = vec(tangent.z, 0, -tangent.x);
        p.addScaledVector(normal, offset);
        return { p, tangent, normal, yaw: Math.atan2(tangent.x, tangent.z) };
    }
    function boostFx(r) {
        if (r.boostFx) return r.boostFx;
        const g = new T.Group(),
            mat = new T.MeshBasicMaterial({ color: 0x5fe9ff, transparent: true, opacity: 0.88 });
        g.name = r.ai ? "赛车手氮气喷焰" : "赛车氮气喷焰";
        for (const x of [-0.42, 0.42]) {
            const flame = new T.Mesh(new T.ConeGeometry(0.14, 0.72, 8), mat);
            flame.rotation.x = -PI / 2;
            flame.position.set(x, 0.41, -1.32);
            g.add(flame);
            const glow = new T.Mesh(
                new T.SphereGeometry(0.16, 8, 5),
                new T.MeshBasicMaterial({ color: 0xffdf6e, transparent: true, opacity: 0.82 }),
            );
            glow.position.set(x, 0.41, -1.63);
            g.add(glow);
        }
        g.visible = false;
        r.g.add(g);
        r.boostFx = g;
        return g;
    }
    if (round) {
        drum(land, 0x24395f, 0, -0.18, 0, 120, 0.32);
    } else {
        box(land, 0x78a878, 0, -0.18, 0, 105, 0.32, 96);
        for (let j = 0; j < 160; j++) {
            const u = j / 160,
                q = trackPoint(u),
                step = trackLength / 160;
            box(land, 0x59606c, q.p.x, 0, q.p.z, 8.8, 0.07, step * 1.22).rotation.y = q.yaw;
            if (j % 2 === 0)
                box(land, cream, q.p.x, 0.047, q.p.z, 0.14, 0.022, step * 0.44).rotation.y = q.yaw;
            for (const side of [-1, 1]) {
                const curb = q.p.clone().addScaledVector(q.normal, side * 4.57);
                box(land, j % 2 ? red : cream, curb.x, 0.16, curb.z, 0.31, 0.27, step * 1.1).rotation.y = q.yaw;
            }
            if (j % 18 === 0) {
                const tree = q.p.clone().addScaledVector(q.normal, 8.6);
                pine(land, tree.x, tree.z, 4.4 + (j % 3) * 0.45);
            }
        }
        const start = trackPoint(0);
        for (let i = -3; i <= 3; i++) {
            const p = start.p.clone().addScaledVector(start.normal, i * 0.92);
            box(land, i % 2 ? ink : cream, p.x, 0.08, p.z, 0.72, 0.05, 0.58).rotation.y = start.yaw;
        }
        for (const u of [0.19, 0.48, 0.72]) {
            const q = trackPoint(u), p = q.p.clone().addScaledVector(q.normal, 6.25);
            drum(land, ink, p.x, 1.55, p.z, 0.12, 2.9);
            ball(land, colors[Math.floor(u * 10) % colors.length], p.x, 3.1, p.z, 0.35);
        }
    }
    if (round) {
        drum(land, 0x3b7464, 0, 0.02, 0, 19, 0.068);
        for (let j = 0; j < 128; j++) {
            const a = (tau * j) / 128;
            const section = (r, y, w, h, d, c) => {
                box(land, c, r * sin(a), y, r * cos(a), w, h, d).rotation.y = a;
            };
            if (j % 4 === 0) section(6, 0.006, 0.49, 0.021, 0.47, colors[j % 3]);
            section(12.3, 0.37, 0.68, 0.78, 0.46, colors[j % 4]);
            if (j % 5 === 0) {
                const r = 14;
                drum(land, ink, r * sin(a), 2.35, r * cos(a), 0.119, 4.69);
                ball(land, colors[j % 4], r * sin(a), 4.82, r * cos(a), 0.48);
            }
        }
        stands(land, true);
    }
    let cars, hits, lift;
    function bump(a, b) {
        const n = a.g.position.clone().sub(b.g.position),
            d = n.length(),
            space = round ? 2.34 : 2.83;
        if (d >= space) return;
        if (!d) n.set(1, 0, 0);
        else n.divideScalar(d);
        const inward = a.v.clone().sub(b.v).dot(n);
        a.g.position.addScaledVector(n, (space - d) * 0.5);
        b.g.position.addScaledVector(n, (d - space) * 0.5);
        if (inward < 0) {
            const rebound = raceMode().bump;
            a.v.addScaledVector(n, -inward * rebound);
            b.v.addScaledVector(n, inward * rebound);
            if (round && !a.i && inward < -1.8) hits++;
        }
    }
    return {
        ...s,
        start(team) {
            hits = lift = 0;
            const familyCount = team.length;
            if (!round) {
                for (const root of Object.values(raceVehicles)) root.visible = false;
                familyRiders[0].g = raceVehicles[vehicle];
            }
            const family = riders.slice(0, familyCount);
            cars = round ? family : family.concat(aiRiders);
            riders.forEach((r) => (r.g.visible = false));
            cars.forEach((r, i) => {
                const slot = r.ai ? familyCount + r.aiIndex : i;
                if (round) {
                    const a = (i * PI) / 2;
                    r.g.position.set(6 * sin(a), 0, 6 * cos(a));
                    r.g.rotation.y = a + PI;
                } else {
                    r.startU = ((1 - slot * 0.038) % 1 + 1) % 1;
                    r.laneOffset = slot % 2 ? -1.42 : 1.42;
                    const q = trackPoint(r.startU, r.laneOffset);
                    r.g.position.copy(q.p);
                    r.g.position.y = 0.045;
                    r.g.rotation.y = q.yaw;
                }
                r.g.visible = true;
                r.v.set(0, 0, 0);
                r.speed = 0;
                r.distance = 0;
                r.angle = 0;
                r.boost = 0;
                r.boostCooldown = r.ai ? 2.2 + r.aiIndex * 1.15 : Infinity;
                r.helm = r.g.getObjectByName("helm");
                if (r.helm) r.helm.rotation.z = 0;
                clearSteps(r.g);
                if (r.ai) {
                    if (r.helm) r.helm.parent.position.set(0, 1.39, 0.25);
                    boostFx(r).visible = false;
                    return;
                }
                const id = team[i].id;
                const [y, z, size] = { boy: [0.334, 0.23, 1], father: [0.494, 0.29, 1.24], mother: [0.453, 0.32, 1.18], sister: [0.25, 0.195, 0.76] }[id];
                if (r.helm) {
                    r.helm.parent.position.set(0, 1.056 + y, z);
                    r.helm.scale.setScalar(size);
                }
                seatWithStep(team[i], r.g, i, 0, 1.056, 0, round ? 0.516 : 0.35);
            });
        },
        frame(o) {
            const dt = o.dt;
            for (const r of cars) {
                const { g, v, i } = r,
                    p = g.position;
                if (round) {
                    if (i) {
                        const target = cars[0].g.position;
                        const a = Math.atan2(target.x - p.x, target.z - p.z) + 0.88 * sin(o.t * 1.3 + i);
                        g.rotation.y += Math.atan2(sin(a - g.rotation.y), cos(a - g.rotation.y)) * dt * 2.5;
                    } else g.rotation.y -= o.x * dt * 2.72;
                    const speed = i ? 4.7 : 9 * o.y;
                    v.lerp(vec(sin(g.rotation.y) * speed, 0, cos(g.rotation.y) * speed), 1 - Math.exp(-dt * 2.23));
                    p.addScaledVector(v, dt);
                } else {
                    const mode = raceMode();
                    let boosting = false;
                    if (r.ai) {
                        r.boostCooldown -= dt;
                        if (r.boost <= 0 && r.boostCooldown <= 0) {
                            r.boost = 1.18;
                            r.boostCooldown = 5.6 + r.aiIndex * 0.9;
                        }
                        r.boost = Math.max(0, r.boost - dt);
                        boosting = r.boost > 0;
                        const lane = (r.aiIndex % 2 ? -1 : 1) * (1.45 + 0.5 * sin(o.t * 0.73 + r.aiIndex));
                        r.laneOffset = damp(r.laneOffset, lane, 2.4, dt);
                    } else {
                        boosting = !!o.boost;
                        r.laneOffset = clamp(r.laneOffset + o.x * dt * 3.1, -2.55, 2.55);
                    }
                    const base = r.ai ? (12.43 + 1.13 * r.aiIndex) * mode.ai : (11.3 + o.y * 6) * mode.player;
                    r.speed = damp(r.speed, base * (boosting ? 1.32 : 1), 2.4, dt);
                    r.distance += r.speed * dt;
                    r.angle = (r.distance / trackLength) * tau;
                    r.u = (r.startU + r.distance / trackLength) % 1;
                    const q = trackPoint(r.u, r.laneOffset);
                    p.copy(q.p);
                    p.y = 0.045;
                    g.rotation.y = q.yaw;
                    v.copy(q.tangent).multiplyScalar(r.speed);
                    if (r.helm) r.helm.rotation.z = damp(r.helm.rotation.z, r.ai ? 0.16 * sin(o.t * 2 + i) : 0.45 * o.x, 8, dt);
                    const fx = boostFx(r);
                    fx.visible = boosting;
                    if (boosting) fx.scale.setScalar(0.86 + 0.18 * sin(o.t * 28));
                }
            }
            for (let j = 0; j < 4; j++) for (const a of cars) for (const b of cars) if (a.i < b.i) bump(a, b);
            const first = cars[0];
            if (round) {
                const yaw = first.g.rotation.y;
                let block = 0;
                for (const other of cars) {
                    if (other === first) continue;
                    const dx = other.g.position.x - first.g.position.x,
                        dz = other.g.position.z - first.g.position.z,
                        near = dx * sin(yaw) + dz * cos(yaw),
                        side = dx * cos(yaw) - dz * sin(yaw);
                    if (near > 0 && near < 6) block = Math.max(block, clamp((1.65 - abs(side)) / 0.95, 0, 1) * clamp((5.9 - near) / 2.4, 0, 1));
                }
                lift = damp(lift, block, block > lift ? 18 : 4, dt);
                orbit(o.camera, first.g.position.clone().multiplyScalar(o.view ? 1 : 0.86).add(vec(0, o.view ? 1.21 : 0.21, 0)), o.view ? first.g.rotation.y : first.g.rotation.y + PI + o.yaw, o.view ? 0.41 + 0.42 * lift : clamp(0.75 + o.pitch - 0.33, 0.51, 1.17), (o.view ? 5.53 : 13.5) * clamp(o.zoom, 0.86, 1.23));
                return ["前后驾驶，左右转向，碰到家人会弹开", "碰了 " + hits + " 次 · " + Math.max(0, 45 - Math.floor(o.t)) + " 秒", o.t >= 45];
            }
            o.look(first.g, 7.15, 0.37);
            const mode = raceMode();
            return ["沿直道、S 弯和发夹弯竞速，左右换道", mode.name + " · 第 " + Math.min(mode.laps, 1 + Math.floor(first.distance / trackLength)) + " 圈 / " + mode.laps + " · 电脑赛车手 " + aiRiders.length + " 名", first.distance >= mode.laps * trackLength];
        },
        setDifficulty(level) {
            if (raceModes[level]) difficulty = level;
        },
        getDifficulty() {
            return { id: difficulty, ...raceMode() };
        },
        setVehicle(kind) {
            if (!round && raceVehicles[kind]) vehicle = kind;
        },
        getVehicle() {
            return { id: vehicle, name: vehicleNames[vehicle] };
        },
    };
}
function stars(g) {
    const pts = [];
    for (let i = 0; i < 1300; i++) {
        const a = i * 2.39996,
            h = i / 1300,
            r = 160 * Math.sqrt(1 - h * h);
        pts.push(r * sin(a), 160 * h, r * cos(a));
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.add(new T.Points(geo, new T.PointsMaterial({ color: 0xd8edf9, size: 0.413, fog: false })));
}
function skyscraper(g, x, z, h, c) {
    drum(g, ink, x, h / 2, z, 1.6, h);
    for (let i = 0; i < h; i += 2.36) {
        drum(g, c, x, i, z, 1.67, 0.27);
        if(i<h-2)for(let j=0;j<7;j++){
            const a=j*tau/7;
            box(g,j%3===0?0xffcd62:0x53aab9,x+1.612*sin(a),i+.852,z+1.612*cos(a),.481,.63,.043).rotation.y=a;
        }
    }
    cone(g, cream, x, h + 1.6, z, 1.68, 3.2);
    ball(g, c, x, h + 3.2, z, 0.25);
}
function space(moon) {
    const s = stage(moon ? 0x070c21 : 0x242054, moon ? 0.004 : 0.013),
        { rig, land } = s;
    stars(land);
    cabin(rig, cream);
    for(const b of [-1,1]) {
        for(let j=-2;j<=2;j++){
            panel(rig,moon?gold:0x368dc4,b*1.485,.529,j*.617,.046,.323,.436);
            for(let k=-1;k<=1;k++)box(rig,ink,b*1.514,.53,j*.617+.096*k,.034,.213,.038).rotation.x=.38;
        }
        if(moon){
            for(let j=-1;j<=1;j++){
                drum(rig,ink,b*1.687,.06,j*1.38,.191,.045).rotation.z=PI/2;
                for(let i=0;i<6;i++){
                    const a=i*tau/6;
                    ball(rig,gold,b*1.715,.064+.142*sin(a),j*1.38+.142*cos(a),.033);
                }
            }
        }else{
            for(let k=0;k<5;k++)panel(rig,0x1b6282,b*(2.02+.1*k),.502,-.871,.048,.036,.884-.111*k);
            marker(rig,b*.91,.543,2.813,.124,blue);
        }
    }
    const stations = [];
    let n, speed;
    if (moon) {
        drum(land, 0x878894, 0, -0.25, 0, 96, 0.5);
        const earth = ball(land, 0x2875d6, -11, 23, 85, 11);
        // Keep the textured globe independent of the opaque scenery batch.
        earth.userData.solid=false;
        for(let i=0;i<5;i++){
            const x=9+4*i,z=31-i*1.51;
            ball(land,cream,x,1.245,z,2.38,2.61,2.34);
            drum(land,ink,x,1.47,z,2.41,.68);
            drum(land,blue,x,1.49,z,2.446,.165);
            for(const b of [-1,1]){
                rod(land,ink,[x+b*1.32,0,z-2.8],[x+b*1.32,2.32,z-2.8],.083);
                box(land,0x24528c,x+b*1.32,2.34,z-2.8,1.71,.093,1.6).rotation.x=.64;
            }
        }
        contact(rig, -0.41, 5.42, 6.37);
        panel(rig, cream, 0, 0.43, 1.98, 2.96, 0.54, 0.71);
        panel(rig, 0x52576a, 0, 0.55, -1.89, 2.95, 0.66, 0.42);
        for (let i = -1; i <= 1; i++) panel(rig, blue, i * 0.33, 0.66, -2.109, 0.242, 0.098, 0.024);
        for (const b of [-1, 1]) {
            marker(rig, b * 0.884, 0.58, 2.356, 0.191, 0x62c7ee);
            panel(rig, gold, b * 1.01, 0.57, -2.12, 0.542, 0.27, 0.067);
            for (let j = -1; j <= 1; j++) {
                panel(rig, ink, 1.43 * b, 0.635, 1.36 * j, 0.62, 0.181, 1.073);
                rod(rig, gold, [b * 1.64, 0.15, j * 1.38], [b * 1.68, 0.57, j * 1.38 + 0.29], 0.082);
            }
        }
        drum(rig, 0xd4dbe8, -1.1, 1.62, -1.55, 0.065, 2.38);
        ball(rig, cream, -1.1, 2.72, -1.55, 0.582, 0.122, 0.48).rotation.z = 0.57;
        rod(rig, ink, [-1.1, 2.72, -1.55], [-1.3, 3.06, -1.55], 0.038);
        ball(rig, gold, -1.3, 3.06, -1.55, 0.09);
        if (typeof document.createElementNS === "function") {
            new T.TextureLoader().load("images/textures/2k_earth_daymap.jpg", (tex) => {
                tex.encoding = T.sRGBEncoding;
                earth.material = new T.MeshBasicMaterial({ map: tex, fog: false });
            });
        }
        for (let i = 0; i < 84; i++) {
            const a = i * 2.39996,
                r = 31 + 19 * abs(sin(i * 3.41));
            part(
                land,
                "gem",
                i % 2 ? 0x585970 : 0x6d7081,
                r * sin(a),
                0,
                r * cos(a),
                3.4,
                1.32 + 2.65 * sin(i) ** 2,
                3.75,
            );
        }
        for (let i = 0; i < 32; i++) {
            const r = 4 + i * 0.72,
                a = i * 3.78;
            const radius = 0.48 + 1.19 * sin(i * 3.36) ** 2,
                x = r * cos(a),
                z = r * sin(a);
            drum(land, 0x676879, x, 0.002, z, radius, 0.015);
            for (let j = 0; j < 12; j++) {
                const b = (tau * j) / 12;
                part(
                    land,
                    "gem",
                    j % 2 ? 0xa6a7b6 : 0xb4b2ba,
                    x + radius * sin(b),
                    0.015,
                    z + radius * cos(b),
                    0.235 * radius,
                    0.124,
                    0.257 * radius,
                );
            }
        }
        for (let j = 0; j < 230; j++) {
            const x = 23 * sin(j * 3.2),
                z = 23 * cos(j * 1.47);
            part(land, "gem", j % 2 ? 0x575768 : 0xbdbbc3, x, 0.022, z, 0.077, 0.073, 0.122);
        }
        for (let i = 0; i < 4; i++) {
            const x = [0, -14, -7, 13][i],
                z = [12, 5, -12, -6][i];
            const m = group(s.scene, x, 0, z);
            for (let j = -1; j <= 1; j++) part(m, "gem", 0xffae4d, j * 0.55, 0.42, 0, 0.389, 0.58, 0.43);
            ring(m, 0xffcd64, 0, 1.53, 0, 1.45, 0.072);
            instanceParts(m);
            stations.push(m);
        }
        for (const b of [-1, 1])
            for (let j = -1; j <= 1; j++) {
                drum(rig, ink, b * 1.44, 0.06, j * 1.38, 0.486, 0.42).rotation.z = PI / 2;
                drum(rig, cream, b * 1.66, 0.06, j * 1.38, 0.286, 0.03).rotation.z = PI / 2;
            }
        rod(rig, cream, [1.18, 0, -1.7], [1.18, 2.65, -1.7], 0.044);
        ball(rig, 0x73dcfa, 1.18, 2.68, -1.7, 0.149);
    } else {
        box(land, 0x19183a, 0, -0.34, 65, 240, 0.6, 375);
        for (let j = 0; j < 85; j++) {
            const x = (j % 2 ? 1 : -1) * (12 + abs(sin(j) * 21));
            skyscraper(land, x, j * 2.85 - 24, 10 + abs(sin(j * 8)) * 23, j % 3 ? 0x31d6e9 : 0xed81ce);
        }
        for (let i = 0; i < 10; i++)
            stations.push(
                ring(s.scene, i % 2 ? 0x58edff : 0xfc79cc, 3 * sin(i * 3.7), 8 + 3 * cos(i), 14 + 16 * i, 4, 0.23),
            );
        ball(rig, blue, 0, 0.063, 0, 1.6, 0.2, 2.88);
        ball(rig, cream, 0, 0.472, 2.19, 1.42, 0.45, 0.835);
        panel(rig, ink, 0, 0.575, -1.89, 2.68, 0.66, 0.392);
        for (let j = -4; j <= 4; j++) panel(rig, blue, j * 0.22, 0.632, -2.107, 0.091, 0.167, 0.056);
        for (let j = 0; j < 84; j++) {
            const z = j * 2.44 - 25;
            box(land, 0x495c9f, 0, 0.004, z, 13, 0.04, 2.33);
            for (const b of [-1, 1]) box(land, j % 4 === 0 ? 0xff5ecd : 0x5bdde6, b * 6.1, 0.062, z, 0.14, 0.107, 2.45);
        }
        for (const b of [-1, 1]) {
            ball(rig, cream, b * 1.52, 0.31, -0.73, 1.66, 0.18, 1.1);
            panel(rig, 0xff8c55, b * 2.63, 0.67, -1.19, 0.14, 1.12, 0.82).rotation.z = -b * 0.48;
            drum(rig, ink, b * 1.75, 0.34, -2.57, 0.392, 0.55).rotation.x = PI / 2;
            ring(rig, blue, b * 1.75, 0.34, -2.874, 0.334, 0.07);
            ball(rig, 0x9dffff, b * 1.75, 0.34, -2.89, 0.194, 0.194, 0.42);
            ball(rig, blue, b * 1.75, 0.35, -1.64, 0.32, 0.32, 1.19);
        }
    }
    return {
        ...s,
        start(team) {
            board(rig, team);
            n = speed = 0;
            rig.position.set(0, moon ? 0.44 : 9, 0);
            rig.rotation.set(0, 0, 0);
            stations.forEach((m) => (m.visible = true));
        },
        frame(o) {
            const p = rig.position;
            if (moon) {
                rig.rotation.y -= o.x * o.dt * 1.78;
                speed = damp(speed, o.y * 8, 3.8, o.dt);
                p.x += sin(rig.rotation.y) * speed * o.dt;
                p.z += cos(rig.rotation.y) * speed * o.dt;
                const d = hypot(p.x, p.z);
                if (d > 23) {
                    p.x *= 23 / d;
                    p.z *= 23 / d;
                }
                let next = Infinity,
                    turn = 0;
                for (const m of stations)
                    if (m.visible) {
                        m.rotation.y += o.dt;
                        const dx = m.position.x - p.x,
                            dz = m.position.z - p.z,
                            gap = hypot(dx, dz);
                        if (gap < 3.52) {
                            n++;
                            m.visible = false;
                        } else if (gap < next) {
                            next = gap;
                            const a = Math.atan2(dx, dz) - rig.rotation.y;
                            turn = Math.atan2(sin(a), cos(a));
                        }
                    }
                o.look(rig, 9.68, 0.23);
                const hint =
                    n === 4
                        ? "采样完成"
                        : (abs(turn) < 0.32 ? "前进" : turn > 0 ? "左转" : "右转") + " " + Math.ceil(next) + " 米";
                return ["驾驶月球车靠近金色岩石", "月岩 " + n + " / 4 · " + hint, n === 4];
            }
            p.z += o.dt * 6.42;
            p.x = clamp(p.x - o.x * o.dt * 6, -6, 6);
            p.y = clamp(p.y + o.y * o.dt * 6, 3, 14);
            rig.rotation.z = o.x * 0.21;
            for (const m of stations)
                if (m.visible && m.position.z <= p.z) {
                    if (m.position.distanceTo(p) < 3.14) n++;
                    m.visible = false;
                }
            o.look(rig, 9.23, 0.28);
            for (const h of stations) h.material.visible = !o.view || h.position.z > o.camera.position.z + 1;

            return ["上下左右驾驶飞船穿过星门", "穿过 " + n + " 道星门", p.z >= 169];
        },
    };
}

const builders = {
    city: () => space(false),
    moon: () => space(true),
    safari,
    ice: () => slide(true),
    kart: () => motors(false),
    bump: () => motors(true),
    sub: ocean,
    giants: gallery,
    splash: () => slide(false),
    hunt: treasure,
};
export function buildAdventure(id) {
    const ride = builders[id]();
    ride.kind=id;
    instanceParts(ride.land);
    instanceParts(ride.rig);
    return ride;
}
export function stepAdventure(ride, team, camera, dt, x, y, yaw, pitch, zoom, t, view, boost = false) {
    const look = (rig, d, h) =>
        orbit(
            camera,
            rig.position.clone().add(vec(0, view ? 1.21:1, 0)),
            rig.rotation.y + yaw + (view ? 0.28 : PI),
            view ? clamp(.37+pitch-.33,.235,.92) : Math.max(h + pitch - 0.33, .21),
            (view ? (ride.kind==="city"?7.35:ride.kind==="kart"?4.4:5.89) : d) * clamp(zoom, 0.86, 1.4),
        );
    const status = ride.frame({ camera, dt, x, y, yaw, pitch, zoom, t, view, boost, look, skipPose:ride.skipPose });
    if(!ride.skipPose)team.forEach(({ actor }, i) =>
        actor.animate(
            t + i * 0.13,
            Math.min(0.1, dt),
            ride.walk ? Math.min(1, hypot(x, y)) : 0,
            !ride.walk && !ride.standing,
            0,
            null,
            0,
            ride.walk ? "walk" : {
                outing:true, still:ride.standing,
                driver:ride.kind==="kart" || ride.kind==="bump" || (ride.kind==="safari"&&i===0),
                turning:ride.kind==="kart"||ride.kind==="bump" ? (i?.36*sin(t*2+i):x) : x*.52,
                look:ride.kind==="safari" ? -.75*cos(PI*(t*2.35-5)/10) : .26*sin(t*.83+i*2),
                brace:Math.max(0,ride.rig.rotation.x)
            },
        ),
    );
    return status;
}
