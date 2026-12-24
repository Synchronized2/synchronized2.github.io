import { kit } from "./beijing-kit.js";
import { areas, sites, roads, entrance, lake, volcano, distanceToRoad } from "./beijing-park.js";
import { buildGate } from "./beijing-gate.js";
import { buildJungle } from "./beijing-jungle.js";
import { buildTrack } from "./beijing-tracks.js";
import { buildLand } from "./beijing-lands.js";
import { buildStudio } from "./beijing-studios.js";
import { buildSpinner } from "./beijing-spinners.js";
import { buildExperience } from "./beijing-experiences.js";
import { buildTower } from "./beijing-tower.js";

const T = window.THREE;
const {box, cyl, ball, beam, group, sign, glow, batch} = kit;
const pi = Math.PI, tau = pi * 2;
const gold = 0xdba548, cream = 0xffe7bc, ink = 0x234457, glass = 0x3b7481;
const pairs = [-1,1];
function randomSource() {
    let n = 19281;
    return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function paving(scene, random) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = innerWidth < 700 ? 2048 : 4096;
    const ctx = canvas.getContext("2d");
    const scale = canvas.width / 208;
    ctx.setTransform(scale, 0, 0, scale, canvas.width/2, canvas.height/2);
    ctx.fillStyle = "#78a565";
    ctx.fillRect(-104,-104,208,208);
    function disc(x,z,r,fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x,z,r,0,tau);
        ctx.fill();
    }
    for (let i=0; i<12000; i++) disc(random()*208-104,random()*208-104,random()*1.7,i%2?"#254d3310":"#dddf8111");
    for (const s of sites) {
        if (s.type === "gate") continue;
        ctx.fillStyle = ["#ddd2ba","#c6bac1","#a0a9ad","#d8b495","#ad9980","#a6a1a0","#b09e7e","#e8c093","#b0d7d8"][s.area];
        ctx.fillRect(s.x-8,s.z-9,16,10);
        disc(s.x,s.z,5.2,"#e4caa8");
    }
    ctx.lineJoin = ctx.lineCap = "round";
    for (const [width,color] of [[7.25,"#8c8977"],[6.95,"#f2dfbc"],[6.3,"#c19a7b"],[6.05,"#e1c6a7"]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        for (const road of roads) {
            ctx.beginPath();
            for (const [x,z] of road) ctx.lineTo(x,z);
            ctx.stroke();
        }
    }
    ctx.fillStyle = "#d8bca4";
    ctx.fillRect(-64,34,28,60);
    for(let i=-5; i<=5; i++){
        ctx.fillStyle = Math.abs(i) === 4 ? "#af795f" : i%2 ? "#e8c9af" : "#e2bfa4";
        ctx.fillRect(-51+i*2,34,2,60);
    }
    for (const z of [73,47]) {
        for (const [r,c] of [[12.4,"#bd805e"],[12.1,"#ffe1ba"],[11.5,"#e4ba92"],[10.7,"#ad6c56"],[10.5,"#f0caa7"]]) disc(-50,z,r,c);
        for (let i=0;i<32;i++) {
            ctx.beginPath();
            ctx.moveTo(-50,z);
            for (const a of [i/32,(i+.52)/32]) ctx.lineTo(-50+Math.cos(a*tau)*10.5,z+Math.sin(a*tau)*10.5);
            ctx.fillStyle = "#cc9276";
            ctx.fill();
        }
        disc(-50,z,6.6,"#ffdfad");
    }
    ctx.strokeStyle = "#573b2515";
    ctx.lineWidth = .045;
    for(let i=-103; i<=103; i++) {
        ctx.beginPath();
        ctx.moveTo(i,-104);ctx.lineTo(i,104);ctx.moveTo(-104,i);ctx.lineTo(104,i);
        ctx.stroke();
    }
    const texture = new T.CanvasTexture(canvas);
    texture.encoding = T.sRGBEncoding;
    texture.anisotropy = 8;
    const ground = new T.Mesh(new T.PlaneGeometry(208,208), new T.MeshLambertMaterial({map:texture}));
    ground.rotation.x = -pi/2;
    ground.receiveShadow = true;
    scene.add(ground);
}

function buildLake(root, random) {
    const {x,z,rx,rz} = lake;
    const shore = group(root,x,0,z);
    for (const [r,h,c] of [[1.05,.115,0xa78e77],[1.035,.133,0xe8d1aa],[1,.14,0x379fab],[.92,.15,0x318ca3]]) {
        cyl(shore,c,0,h/2,0,rx*r,rx*r,h,96).scale.z *= rz/rx;
    }
    for (let i=0; i<72; i++) {
        const a = i*tau/72, b=(i+1)*tau/72;
        const point = t => [Math.cos(t)*rx*1.024,1,Math.sin(t)*rz*1.024];
        const [u,,v] = point(a);
        if (v < -10) continue;
        cyl(shore,ink,u,.56,v,.058,.082,.92,6);
        ball(shore,gold,u,1.04,v,.105);
        beam(shore,ink,point(a),point(b),.042);
    }
    for (let i=0; i<128; i++) {
        const a = random()*tau, r = Math.sqrt(random())*.94;
        box(shore,i%3 ? 0x5bb8bc : 0x94d9cd,Math.cos(a)*rx*r,.16,Math.sin(a)*rz*r,.22+random()*1.25,.009,.06);
    }
    // A cross-river walkway connects CityWalk with the hotel arcade.
    box(root,0x3a9cab,-50,.035,65.5,70,.07,3.6);
    box(root,0xecc692,-50,.068,65.5,11.2,.1,3.75);
    for (const dir of pairs) {
        for (const y of [.26,1.1]) box(root,cream,-50+dir*5.6,y,65.5,.34,.2,3.76);
        for (let i=0; i<8; i++) cyl(root,cream,-50+dir*5.6,.66,63.9+i*.46,.089,.12,.86,8);
    }
}

function palm(root,x,z,h) {
    const stem = group(root,x,0,z);
    const crown = group(stem,.36,h,0);
    beam(stem,0x826142,[0,0,0],[.36,h,0],.17,8);
    for(let i=0; i<12; i++){
        const a = i*2.4;
        const frond = group(crown);
        frond.rotation.y = a;
        const color = [0x39794e,0x458749,0x71a845][i%3];
        const lift = i%2 ? .89 : .26;
        const end = i%2 ? 1.6 : 2.2;
        const joint = [0,lift,1.03], tip = [0,lift-.86,end];
        const leaf = (p,q,r1,r2) => {
            const a = new T.Vector3(...p), b = new T.Vector3(...q);
            const piece = cyl(frond,color,...a.clone().lerp(b,.5).toArray(),r2,r1,a.distanceTo(b),4);
            piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), b.sub(a).normalize());
            piece.scale.z *= .29;
        };
        leaf([0,0,0],joint,.12,.45);
        leaf(joint,tip,.45,.014);
    }
    for (let i=0; i<3; i++) ball(crown,0x775530,Math.cos(i*2)*.3,-.15,Math.sin(i*2)*.3,.21,.29,.21);
}

function lamp(root,x,z) {
    cyl(root,ink,x,1.48,z,.05,.105,2.96,8);
    cyl(root,ink,x,.27,z,.14,.24,.54,8);
    for (const y of [.49,2.85,3.03]) cyl(root,gold,x,y,z,.17,.18,.1,8);
    ball(root,glow(0xffdf99),x,3.29,z,.29,.37,.29);
    cyl(root,ink,x,3.66,z,.025,.31,.19,8);
}

function shop(root,x,z,yaw,w,h,color,title,hotel=false) {
    const wall = group(root,x,0,z);
    wall.rotation.y = yaw;
    box(wall,color,0,h/2,0,w,h,6);
    box(wall,cream,0,h+.15,0,w+.22,.36,6.4);
    box(wall,gold,0,3.12,0,w+.22,.19,6.38);
    if(hotel) {
        cyl(wall,0xb75337,0,h+.96,0,.15,4.45,1.92,4).rotation.y = pi/4;
        cyl(wall,cream,0,h+2.12,0,1.34,1.43,1.95,8);
        ball(wall,0x317a70,0,h+3,0,1.46,1.59,1.46);
        cyl(wall,gold,0,h+4.65,0,.02,.14,1.4,8);
    }
    for (const face of [0,pi]) {
        const f = group(wall);
        f.rotation.y = face;
        const n = Math.floor(w/1.76);
        for (let i=0;i<n;i++){
            const u = ((i+.5)/n-.5)*w;
            box(f,glass,u,1.39,3.03,w/n-.16,2.77,.14);
            box(f,cream,u,1.29,3.11,.063,2.58,.05);
            box(f,cream,u,2.31,3.11,w/n-.12,.069,.05);
            for(let j=4.49; j<h-.29; j+=1.97) {
                box(f,cream,u,j,3.04,1.22,1.64,.15);
                box(f,(i+Math.ceil(j))%4 ? glass : glow(0xffcb77),u,j,3.13,.99,1.37,.08);
                box(f,cream,u,j,3.2,.06,1.37,.06);
                box(f,cream,u,j-.84,3.21,1.39,.12,.35);
            }
        }
        for(let i=0; i<16; i++){
            const u = w*((i+.5)/16-.5);
            box(f,i%2 ? cream : hotel ? 0xb75337 : ink,u,2.86,3.58,w/16,.16,1.31).rotation.x = .28;
        }
    }
    if(title) sign(wall,title,0,3.64,3.37,w*.84,.94,"#164756");
}

function boulevard(root, block) {
    for (const dir of pairs) {
        for (const z of [76,86,54,44,35]) {
            const x = -50+dir*(z>60 ? 13 : 10.65);
            const hotel = z===54;
            const name = z===76 ? (dir<0?"CITYWALK":"环球城市大道") :
                z===44 ? (dir<0?"HOLLYWOOD":"环球影城商店") : "";
            shop(root,x,z,-dir*pi/2,9.85,hotel ? 11.4 : z===35 ? 6.9 : 8,
                [0xe6996a,0x7dc4bb,0xe9a987,0xf2d190,0xb8cfbd][[76,86,54,44,35].indexOf(z)],name,hotel);
            block(x,z,6.3,9.85);
        }
        for(const z of [37,47,56,70,77,85]){
            const x = -50 + dir*(z >60 ? 8.4 : 5.6);
            cyl(root,cream,x,.28,z,.89,.73,.56,12);
            cyl(root,0x4b8053,x,.59,z,.76,.8,.16,12);
            palm(root,x,z,5.6 + (z%3)*.55);
            lamp(root,x,z+1.8);
            block(x,z,1.27,1.27);
        }
        for (const z of [51,42,33,84]) {
            const x = -50+dir*4.55;
            for(let i=0; i<5; i++) {
                const a = i*tau/5;
                cyl(root,gold,x+Math.sin(a)*.235,.012,z+Math.cos(a)*.235,.31,.31,.024,3).rotation.y = a;
            }
        }
    }
    for(const [x,z,c,title] of [[47,52,0xe7859b,"FUN LAND"],[57,52,0xf0c95b,"冰淇淋商店"],[68,52,0x6cc2bd,"POP CORN"]]) {
        shop(root,x,z,pi,9.92,6.2,c,title);
        block(x,z,10,6);
    }
    sign(root,"好 莱 坞    HOLLYWOOD", -50, 5.25, 33, 10, 1.16, "#914432");
    for (const side of pairs) cyl(root,ink,-50+side*5.35,2.94,33,.088,.14,5.88);
    box(root,gold,-50,5.26,32.88,10.96,1.32,.19);
    for (let i=0; i<22; i++) ball(root,glow(0xffe58b),-55.25+i*.5,6,33,.082);
}

function landscape(scene,root,random,clear) {
    const trunk = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3();
    // One instance buffer for the forest canopy, one for the trunks.
    const trees = [];
    for(let i=0; i<1050; i++){
        const x = random()*204-102, z = random()*196-95;
        if (z>60 && x<-18 && x>-80) continue;
        if (!clear(x,z,2.25) || distanceToRoad(x,z)<5 ||
            sites.some(s=>Math.hypot(s.x-x,s.z-z)<8 || Math.hypot(s.x-x,s.z+4.5-z)<6)) continue;
        trees.push([x,z,random()*2.1+2.3]);
    }
    for(const leaves of [false,true]){
        const geometry = leaves ? new T.IcosahedronGeometry(1,0) : new T.CylinderGeometry(.11,.24,1,5);
        const tree = new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),trees.length);
        trees.forEach(([x,z,h],i)=>{
            const r = h*.4;
            trunk.compose(v.set(x,leaves ? h : h*.5,z),q,leaves ? new T.Vector3(r,r*1.36,r) : new T.Vector3(1,h,1));
            tree.setMatrixAt(i,trunk);
            tree.setColorAt(i,new T.Color(leaves ? [0x366c50,0x508550,0x467c43,0x659749][i%4] : 0x78583f));
        });
        tree.castShadow = tree.receiveShadow = true;
        scene.add(tree);
    }
    for(let i=0;i<78;i++){
        const a = tau*i/78;
        ball(root,i%2 ? 0x628e85 : 0x659779,Math.sin(a)*125,-4,Math.cos(a)*125,23,12+random()*21,23);
    }
    for(const [x,z] of [[-31,13],[-25,27],[-14,31],[-2,31],[11,30],[16,20],[17,11],[-31,-1],[-40,-4],
        [-41,-15],[-29,-41],[12,-44],[39,-38],[42,-9],[50,-4],[49,13],[33,42],[18,42],[-62,43]]) {
        lamp(root,x,z);
        if(x===-25||x===11||x===-31||x===17) palm(root,x+1.3,z,4.6);
    }
    for(const [x,z] of [[-31,20],[-21,30],[5,30],[18,16],[32,12],[-33,-6],[-58,12],[-18,-43],[12,-43],[-62,47]]) {
        for(let i=0; i<5; i++) {
            const u = x+i*.62;
            ball(root,0x4b8248,u,.38,z,.6,.56,.64);
            for(let j=0;j<3;j++) ball(root,[0xf67769,0xffc236,0xffebe1][j],u+.22*Math.sin(j*2),.87,z+.24*Math.cos(j*2),.145);
        }
    }
}

export function createGuest(scene) {
    const root = group(scene);
    const body = group(root,0,.56,0);
    const navy=0x26375b, blue=0x268ab7, skin=0xf3b482, orange=0xf5852f;
    cyl(body,blue,0,.285,0,.225,.274,.58);
    ball(body,skin,0,.84,.04,.369,.388,.36);
    ball(body,0x51392f,0,.91,-.069,.405,.42,.332);
    ball(body,orange,0,1.115,0,.425,.254,.435);
    ball(body,orange,0,1.059,.307,.417,.045,.307);
    ball(body,cream,0,1.373,0,.049);
    box(body,0xda7440,0,.277,-.263,.397,.477,.24);
    box(body,0xffbf58,0,.27,-.395,.354,.21,.072);
    const limbs=[];
    for (const side of pairs) {
        ball(body,navy,side*.137,.822,.37,.043,.066,.029);
        ball(body,skin,side*.357,.811,-.01,.081,.103,.076);
        box(body,cream,side*.153,.385,.195,.069,.349,.09);
        const leg = group(body,side*.129,0,0);
        const arm = group(body,side*.275,.474,0);
        for (const obj of [leg,arm]) obj.userData.dynamic=true;
        cyl(leg,navy,0,-.203,0,.105,.088,.47,8);
        ball(leg,cream,0,-.454,.05,.124,.109,.183);
        cyl(arm,blue,0,-.101,0,.107,.116,.232,8);
        ball(arm,skin,0,-.304,0,.092,.191,.1);
        batch(leg);batch(arm);
        limbs.push({leg,arm,side});
    }
    batch(body);
    const shadow = cyl(root,new T.MeshBasicMaterial({color:0x282012,transparent:true,opacity:.21}),0,.028,0,.37,.37,.008,16);
    let stride = 0;
    return {root, animate(dt, speed, jump) {
        stride += dt*speed*2.18;
        body.position.y = .56+jump+Math.abs(Math.sin(stride))*.063*Math.min(1,speed);
        shadow.scale.x = shadow.scale.z = .37/(1+jump*.65);
        for(const {leg,arm,side} of limbs) {
            leg.rotation.x = side*(jump ? .46 : Math.sin(stride)*Math.min(speed*.16,.85));
            arm.rotation.x = jump ? -1.42 : -leg.rotation.x*.8;
        }
    }};
}

export function buildWorld(scene) {
    const random = randomSource();
    const root = group(scene);
    const obstacles = [], rides = new Map();
    function block(x,z,w,d) { obstacles.push({x,z,rx:w/2,rz:d/2}); }
    function oval(x,z,rx,rz=rx) { obstacles.push({x,z,rx,rz,round:true}); }
    function clear(x,z,r=.34) {
        for(const b of obstacles) {
            const u = Math.abs(x-b.x), v = Math.abs(z-b.z);
            if (u>=b.rx+r || v>=b.rz+r) continue;
            if (!b.round || (u/(b.rx+r))**2+(v/(b.rz+r))**2<1) return false;
        }
        return true;
    }
    paving(scene, random);
    buildLake(root,random);
    oval(lake.x,lake.z,lake.rx*1.03,lake.rz*1.03);
    block(-68,65.5,25.2,3.6);block(-33,65.5,23.2,3.6);
    const gate = buildGate(group(scene,entrance.x,0,entrance.z),kit);
    oval(entrance.x,entrance.z,6);
    for(const dir of pairs) block(-50+9.5*dir,61,11,3.1);
    const jungle = buildJungle(group(scene,volcano.x,0,volcano.z),kit);
    oval(-9,-4,10,8);oval(-18,-8,2.2);oval(9,-5,4);
    boulevard(root,block);
    for (const site of sites) {
        const {x,z,id,type} = site;
        if (type==="gate") continue;
        const area = group(scene,x,0,z);
        let ride;
        if (type==="track") {
            const [w,d] = {decepticoaster:[38,26],hippogriff:[21,15],flyers:[29,21],loop:[18,12]}[id];
            area.position.z -= 3.6;
            block(x,z-1.6-d/2,w,d);
            const track = buildTrack(area,id,kit);
            ride = {...track,update(seconds,t){ track.update(t ?? (seconds/track.duration)%1, t != null); }};
        } else if (type==="land") {
            ride = buildLand(area,id,kit);
            ride.duration = {water:14,castle:20,kungfu:21}[id];
        } else if (type==="studio") {
            ride = buildStudio(area,id,kit);
        } else if (type==="tower") {
            ride = buildTower(area,kit);
        } else if (type==="spin") {
            area.position.z -= 7.6;
            oval(x,z-7.6,6.1);
            ride = buildSpinner(area,id,kit);
        } else {
            ride = buildExperience(area,id);
        }
        for(const [u,v,w,d] of ride.blocks || []) block(x+u,z+v,w,d);
        rides.set(id,ride);
        const c = areas[site.area][4];
        cyl(root,c,x,.014,z,1.39,1.39,.028,32);
        cyl(root,glow(0xffdf8e),x,.034,z,1.29,1.29,.022,32);
        cyl(root,c,x,.049,z,1.18,1.18,.017,32);
        for (const s of pairs) box(root,glow(0xffe9b8),x+s*.29,.061,z,.78,.014,.19).rotation.y = -s*.69;
    }
    landscape(scene,root,random,clear);
    batch(root);
    return {
        rides, clear,
        canWalk(x,z) {
            return x>-79 && x<80 && z>-74 && z<92 && (z<63 || (x>-79 && x<-22)) && clear(x,z);
        },
        update(seconds,id,t,lift) {
            gate(seconds);
            jungle(seconds);
            for (const [name,ride] of rides) ride.update(seconds,name===id ? t : null,lift);
        }
    };
}
