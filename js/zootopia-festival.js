import { group, box, ball, cone, drum, rod, sit, seat, tau, row, support, clearSteps } from "./zootopia-isles.js?v=5";
import { instanceParts } from "./zootopia-art.js?v=3";
const T = window.THREE;
const { sin, cos, PI } = Math;
const paint = [0xff5777, 0x49e5ff, 0xffcd58, 0xbe8bff, 0x7bf4af];
const cream = 0xffedae,
    blue = 0x205294;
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
export function festival(world) {
    const scene = new T.Scene(),
        land = group(scene),
        rig = group(scene);
    scene.background = new T.Color(0xffc99b);
    scene.fog = new T.FogExp2(scene.background, 0.006);
    const light = new T.DirectionalLight(0xffdfc0, 1.75);
    light.position.set(8, 17, 13);
    const lamp = new T.PointLight(0xff9664, 2.8, 26);
    lamp.position.set(0, 5, 7);
    scene.add(light, lamp, new T.HemisphereLight(0xffedd3, 0xae556c, 1.13));
    const castle = world.castle.clone();
    castle.getObjectByName("城堡夜空")?.removeFromParent();
    castle.position.set(0, 0, 0);
    scene.add(castle);
    box(land, 0x82b969, 0, -0.33, 0, 210, 0.6, 190);
    box(land, 0xf9c795, 0, 0, 13, 94, 0.05, 11.24);
    box(land, 0xf9c795, 0, 0.01, 7, 6, 0.05, 6);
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
    for (let j = 0; j < 60; j++) {
            const z = 10 + (j % 5) * 1.52;
            box(land, paint[j % 5], ((j * 11) % 47) - 23, 0.059, z, 0.19, 0.014, 0.108).rotation.y = j * 3;
        }
    const floats=Array.from({length:4},(_,i)=>float(scene,i));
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
    return {
        scene, land, rig, kind:"parade",
        start(team) {
            clearSteps(floats[0]);
            team.forEach(({actor,id},i)=>{
                const slot=row(team,i),[x,z]=seat(slot),y=slot>1?1.79:1.4;
                support(floats[0],i,id,x,y,z,.89);
                sit(actor,id,floats[0],x,y,z);
            });
        },
        frame(o) {
            const {camera:cam,t}=o,tall=cam.aspect<.84;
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
            cam.updateMatrixWorld();
            return [
                "切换镜头跟随六一的花车",
                "鲜花与气球",
                t >= 34,
            ];
        },
    };
}
