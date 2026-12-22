// Run with node tools/build-zootopia-boy.cjs. No external build dependencies.
// +Y is up, +Z faces forward. One indexed, vertex-painted skinned mesh.
const fs = require("node:fs");
const path = require("node:path");
const T = require("../js/vendor/three-r149.min.js");
T.ColorManagement.legacyMode = false;
const { sin, cos, PI, pow, abs } = Math;
const tau = 2 * PI, V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
const rgb = c => c.isColor ? c.clone() : new T.Color(c);
const sideName = s => s < 0 ? "Right" : "Left";
const skin = 0xffb48a, pink = 0xe46387, lightPink = 0xff9bb6, cream = 0xfff8ee;
const hair = 0x40251f, frame = 0x221f27, gold = 0xffb52c;

const bones = [], byName = {};
function bone(name, parent, x, y, z = 0, spread = 0) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    b.rotation.z = spread;
    if (parent) byName[parent].add(b);
    byName[name] = b;
    bones.push(b);
}
bone("Hips", null, 0, .51);
bone("Spine", "Hips", 0, .092);
bone("Chest", "Spine", 0, .184);
bone("Neck", "Chest", 0, .195);
bone("Head", "Neck", 0, .092);
bone("Eyes", "Head", 0, .242, .31);
for (const s of [-1, 1]) {
    const k = sideName(s);
    bone(k+"UpperArm", "Chest", s*.225, .124, 0, s*.68);
    bone(k+"ForeArm", k+"UpperArm", 0, -.189);
    bone(k+"Hand", k+"ForeArm", 0, -.176);
    bone(k+"UpperLeg", "Hips", s*.119, -.006);
    bone(k+"LowerLeg", k+"UpperLeg", 0, -.204, .01);
    bone(k+"Foot", k+"LowerLeg", 0, -.18, -.01);
}
byName.Hips.updateMatrixWorld(true);
const inverse = bones.map(b => b.matrixWorld.clone().invert());
const joints = [], weights = [], xyz = [], colors = [], indices = [];
let bind = null;
function vert(p, color, joint) {
    const join = typeof joint === "function" ? joint(p) : joint;
    const [a,b,w] = Array.isArray(join) ? join : [join, join, 0];
    const t = Math.round(255 * clamp(w));
    const ia = bones.indexOf(byName[a]), ib = bones.indexOf(byName[b]);
    if (ia < 0 || ib < 0) throw Error("Unknown joint: " + join);
    joints.push(t < 255 ? ia : 0, t > 0 ? ib : 0, 0, 0);
    weights.push(255 - t, t, 0, 0);
    if (bind) p.applyMatrix4(bind);
    xyz.push(p.x, p.y, p.z);
    const c = rgb(color);
    colors.push(...[c.r,c.g,c.b].map(v => Math.round(65535*clamp(v))),65535);
    return xyz.length / 3 - 1;
}

// Join adjacent rings with a wraparound seam, allowing single-vertex end caps.
function surface(count, steps, point, tint, joint, poles = true) {
    let prev = [];
    for (let y = 0; y <= steps; y++) {
        const v = y/steps, row = [];
        const n = poles && (!y || y === steps) ? 1 : count;
        for (let i = 0; i < n; i++) {
            const a = i*tau/count, p = point(a,v,y);
            const c = typeof tint === "function" ? tint(p,a,v) : tint;
            row.push(vert(p,c,joint));
        }
        if (y) for (let i = 0; i < count; i++) {
            const j = (i+1)%count;
            const a = prev[i%prev.length], b = prev[j%prev.length];
            const c = row[i%n], d = row[j%n];
            if (a !== b) indices.push(a,b,c);
            if (c !== d) indices.push(c,b,d);
        }
        prev = row;
    }
}
function ball(j,c,x,y,z,w,h,d,n=12,m=8,rz=0,ry=0) {
    n = Math.max(7,Math.round(n*.8));
    m = Math.max(4,Math.round(m*.74));
    const rot = new T.Euler(0,ry,rz);
    surface(n,m,(a,v)=>{
        const r = sin(PI*v);
        return V(w*r*sin(a),-h*cos(PI*v),d*r*cos(a)).applyEuler(rot).add(V(x,y,z));
    },c,j);
}
// Profile: y, radius across, radius in depth, forward offset.
function lathe(j,c,x,rows,n=20) {
    surface(n,rows.length-1,(a,v,i)=>{
        const [y,r,d=r,z=0] = rows[i];
        return V(x+sin(a)*r,y,z+cos(a)*d);
    },c,j);
}
// A varying-width sweep with parallel-transported frames for curls, yarn and cord.
function sweep(j,c,points,width,steps=10,sides=6,depth=1,guide=[0,0,1],closed=false) {
    const curve = new T.CatmullRomCurve3(points.map(p=>V(...p)),closed);
    let normal = V(...guide), prev;
    const rows = [];
    for (let i=0;i<=steps;i++) {
        const t=i/steps, center=curve.getPoint(t), axis=curve.getTangent(t);
        if (prev) normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(prev,axis));
        normal.addScaledVector(axis,-normal.dot(axis)).normalize();
        const across=axis.clone().cross(normal);
        const r=typeof width==="function"?width(t):width;
        rows.push({center,n:normal.clone().multiplyScalar(r*depth),w:across.multiplyScalar(r)});
        prev=axis;
    }
    const start = xyz.length/3;
    for(let i=0;i<(closed?steps:steps+1);i++) {
        const {center,n,w}=rows[i];
        for(let k=0;k<sides;k++) {
            const a=tau*k/sides, v=i/steps;
            const p=center.clone().addScaledVector(n,cos(a)).addScaledVector(w,sin(a));
            vert(p,typeof c==="function"?c(p,a,v):c,j);
            if (closed || i<steps) {
                const b=start+i*sides, next=start+((i+1)%steps)*sides, h=(k+1)%sides;
                indices.push(b+k,b+h,next+k,next+k,b+h,next+h);
            }
        }
    }
    if (!closed) for(const end of [0,steps]) {
        const base=start+end*sides;
        for(let k=1;k<sides-1;k++) {
            if(end) indices.push(base,base+k,base+k+1);
            else indices.push(base,base+k+1,base+k);
        }
    }
}
function loop(j,c,x,y,z,rx,ry,r,n=20,curve=0,exponent=1) {
    const q=a=>Math.sign(a)*pow(abs(a),exponent);
    const pts = Array.from({length:n},(_,i)=>{
        const a=i*tau/n, dx=x+rx*q(cos(a));
        return [dx,y+ry*q(sin(a)),z-curve*dx*dx];
    });
    sweep(j,c,pts,r,n,6,1,[0,0,1],true);
}
const torso = p => p.y < .68 ? ["Hips","Spine",smooth(p.y,.52,.66)] :
    ["Spine","Chest",smooth(p.y,.69,.86)];
const rib = (base,n) => (p,a) => rgb(base).multiplyScalar(.92+.14*cos(n*a));
const yarn = (p,a,v)=>rgb(pink).lerp(rgb(lightPink),.24+.08*cos(a*17)).multiplyScalar(.83+.21*sin(v*PI));
lathe(torso,yarn,0,[[.529,0],[.541,.21,.153],[.606,.25,.19],[.647,.263,.20],
    [.72,.247,.184],[.81,.241,.178],[.89,.251,.17],[.938,.231,.157],[.977,.151,.119],[.994,0]],36);
lathe(torso,rib(0xf887a1,28),0,[[.525,0],[.533,.226,.164],[.542,.244,.177],[.593,.242,.183],[.61,.229,.172],[.612,0]],56);
ball("Neck",skin,0,1.013,0,.109,.139,.105);
lathe("Chest",rib(0xffa2b7,20),0,[[.937,0],[.951,.153,.136],[.981,.144,.132],[1.01,.129,.117],[1.013,0]],40);
// Interlaced cable-knit columns, including the back seen by the chase camera.
for (const f of [-1,1]) for (const col of [-1,0,1]) for(const strand of [-1,1]) {
    const path=[];
    for(let i=0;i<=30;i++) {
        const t=i/30,y=.60+.344*t, a=3.6*t*tau;
        const x=.129*col+strand*.017*sin(a);
        const depth=.198-.04*t, radius=.254-.018*t;
        const z=depth*Math.sqrt(1-(x/radius)**2)+.005+strand*.005*cos(a);
        path.push([x,y,f*z]);
    }
    sweep(torso, strand<0 ? 0xffa1b5 : 0xffb0c2,path,.0105,24,4,.86);
}
for(const s of [-1,1]) {
    sweep(torso,0xb51a2c,[[s*.113,1.014,.011],[s*.108,.989,.10],[s*.082,.943,.156],
        [s*.04,.862,.186],[0,.799,.2]],.009,12);
}
ball(torso,gold,0,.803,.201,.019,.019,.019);
ball(torso,0xf5a318,0,.744,.209,.052,.052,.016,16,8);
loop(torso,0xffde68,0,.744,.219,.046,.046,.006);
for(let i=0;i<5;i++) ball(torso,0xffeb96,.018*sin(i*tau/5),.744+.018*cos(i*tau/5),.225,.011,.014,.005,7,4,-i*tau/5);
ball(torso,0xfff0b2,0,.744,.231,.01,.01,.005,8,4);

// Sleeves, hand silhouettes with a separate thumb and four fingertips, trousers and shoes.
ball("Hips",cream,0,.497,-.008,.222,.086,.125,20,10);
for(const s of [-1,1]) {
    const k = sideName(s), arm = k+"UpperArm", fore = k+"ForeArm", hand=k+"Hand";
    const thigh=k+"UpperLeg", shin=k+"LowerLeg", foot=k+"Foot";
    const x=s*.225, h=s*.119;
    bind = byName[arm].matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(-x,-.91,0));
    const elbow = p=>[fore,arm,smooth(p.y,.65,.79)];
    lathe(elbow,yarn,x,[[.563,0],[.573,.079],[.602,.093],[.643,.099],[.706,.091],
        [.755,.093],[.859,.102],[.91,.095],[.949,.077],[.977,.048],[.984,0]],18);
    lathe(fore,rib(0xf986a5,14),x,[[.523,0],[.529,.073],[.582,.08],[.594,.071],[.597,0]],28);
    for(const f of [-1,1]) sweep(elbow,0xffb2c2,Array.from({length:19},(_,i)=>
        [x+s*(.094+.006*cos(i*1.2)),.598+.017*i,f*.018*sin(i*1.2)]),.010,16,4,.9,[1,0,0]);
    ball(hand,skin,x,.496,.008,.051,.069,.063);
    for (let i=0;i<4;i++) {
        const l=[.039,.049,.053,.047][i];
        ball(hand,skin,x+.002*s,.455-l*.45,-.038+i*.030,.023,l,.018,8,5,s*.12);
    }
    ball(hand,skin,x-.024*s,.491,.066,.026,.051,.028,9,6,-s*.47);
    bind=null;
    const knee = p=>p.y>.39 ? [thigh,"Hips",smooth(p.y,.43,.575)] : [shin,thigh,smooth(p.y,.235,.361)];
    lathe(knee,(p,a,v)=>rgb(cream).multiplyScalar(.80+.21*sin(v*PI)+.032*sin(4*a+6*v)),h,
        [[.108,0],[.123,.079,.092],[.15,.103,.11],[.18,.11,.122],[.203,.103,.114],
        [.22,.109,.12],[.292,.102,.111,.012],[.342,.107,.117,.008],[.43,.121,.133],
        [.50,.115,.136],[.539,.096,.12],[.55,0]],18);
    sweep(knee,0xdec9bc,[[s*.21,.533,.08],[s*.201,.491,.103],[s*.166,.463,.12]],.006,6,5);
    // Closed white soles with a heel, thick piping, inset tongue and laces.
    lathe(foot,0xd3bdad,h,[[0,0,0,.042],[0,.088,.151,.042],[.008,.105,.17,.042],
        [.023,.109,.172,.042],[.034,.103,.167,.042],[.037,0,0,.042]],18);
    lathe(foot,0xfffcf5,h,[[.018,0],[.021,.109,.174,.044],[.048,.111,.176,.044],
        [.058,.106,.17,.044],[.087,.099,.165,.042],[.11,.095,.138,.015],
        [.15,.092,.117,-.006],[.165,.087,.108,-.012],[.17,0]],20);
    ball(foot,0xc8cbd1,h,.119,.093,.072,.031,.071,12,6);
    for(let i=0;i<3;i++) {
        const y=.124+i*.014,z=.147-i*.026;
        sweep(foot,0xffffff,[[h-.062,y-.011,z],[h,y+.008,z+.005],[h+.062,y-.011,z]],.008,5,5);
    }
    ball(foot,0xf1b3a7,h,.087,-.119,.051,.022,.008,10,5);
}

// Face: gently fuller cheeks, warm edge colours, raised eyes, lenses and curved smile.
const head="Head";
function complexion(p) {
    const blush = Math.exp(-(((abs(p.x)-.238)/.089)**2+((p.y-1.21)/.064)**2))*smooth(p.z,.08,.21);
    return rgb(skin).lerp(rgb(0xff776c),.88*blush).multiplyScalar(.91+.09*smooth(p.y,1.02,1.18));
}
surface(32,22,(a,v)=>{
    const y=-cos(PI*v), r=sin(PI*v), cheek=Math.exp(-(((y+.33)/.44)**2));
    return V(sin(a)*r*(.377+.019*cheek),1.36+.347*y,cos(a)*r*(.33+.026*cheek));
},complexion,head);
for (const s of [-1,1]) {
    ball(head,skin,s*.374,1.254,.005,.08,.091,.06,14,9,s*.3);
    ball(head,0xed937b,s*.394,1.257,.055,.039,.05,.014,11,7,s*.23);
    ball(head,skin,s*.384,1.238,.066,.026,.021,.007,8,5);
    const x=s*.155, y=1.315;
    ball("Eyes",0x49251e,x,y+.007,.31,.089,.094,.039,18,11,0,s*.31);
    ball("Eyes",0xfff6eb,x,y-.003,.32,.086,.089,.041,18,11,0,s*.31);
    ball("Eyes",0x381b16,x,y,.35,.066,.079,.021,16,10,0,s*.31);
    ball("Eyes",(p,a,t)=>rgb(0xb56528).lerp(rgb(0x3e1e16),t),x,y-.003,.354,.06,.072,.019,16,9,0,s*.31);
    ball("Eyes",0x21151c,x,y+.007,.363,.042,.054,.016,14,8,0,s*.31);
    ball("Eyes",0xffffff,x-.021,y+.037,.38+.006*s,.019,.02,.008,10,6);
    ball("Eyes",0xffe7b9,x+.018,y-.03,.379-.006*s,.007,.007,.005,8,5);
    sweep(head,hair,[[s*.075,1.453,.323],[s*.13,1.479,.31],[s*.19,1.484,.283],[s*.25,1.455,.241]],
        t=>.005+.016*pow(sin(t*PI),.62),10,7,.6);
    loop(head,frame,s*.161,1.327,.404,.137,.11,.012,28,.58,.75);
    sweep(head,frame,[[s*.293,1.37,.352],[s*.347,1.38,.291],[s*.397,1.375,.116],[s*.407,1.337,.01]],
        .0125,10,7);
    ball(head,0xceaa71,s*.291,1.367,.36,.007,.007,.005,7,4);
}
sweep(head,frame,[[-.032,1.351,.402],[0,1.359,.408],[.032,1.351,.402]],.012,7,7);
ball(head,0xf39771,0,1.237,.344,.034,.027,.03,12,7);
ball(head,0xffd1aa,-.006,1.249,.365,.013,.008,.006,8,5);
// Each horizontal strip follows both the roundness of the chin and the smile.
function mouth(c,width,top,base,offset) {
    const start=xyz.length/3;
    for(let i=0;i<=20;i++) {
        const u=i/10-1,x=u*width;
        for(let k=0;k<=4;k++) {
            const y=top(u)+(base(u)-top(u))*k/4;
            const z=.354*Math.sqrt(1-(x/.39)**2-((y-1.36)/.347)**2)+offset;
            vert(V(x,y-.012,z-.011),c,head);
            if(i<20 && k<4) {
                const p=start+i*5+k;
                indices.push(p,p+1,p+5,p+5,p+1,p+6);
            }
        }
    }
}
mouth(0x6b2125,.089,u=>1.179+.014*u*u,u=>1.102+.088*u*u,.008);
mouth(0xfff9ee,.071,u=>1.178+.009*u*u,u=>1.162+.015*u*u,.012);
mouth(0xff7876,.056,u=>1.134-.01*u*u,u=>1.105+.023*u*u,.014);

// Dark cap under overlapping locks. A higher cut at the forehead leaves room for the glasses.
const brown = [0x40231c,0x4d2c23,0x3e241f,0x4a2925,0x512e26];
surface(36,14,(a,t)=>{
    const front=smooth(cos(a),-.65,.92);
    const phi=(-1.18+1.45*front)*(1-t)+PI/2*t;
    return V(.418*sin(a)*cos(phi),1.403+.375*sin(phi),.377*cos(a)*cos(phi)-.029);
},(p,a,v)=>rgb(hair).multiplyScalar(.7+.4*v),head,false);
function lock(points,w,i,normal=[0,0,1],depth=.56) {
    const base=rgb(brown[i%brown.length]);
    sweep(head,(p,a,v)=>base.clone().multiplyScalar(.76+.29*sin(v*PI)+.19*cos(a*3+.6)),
        points,t=>w*(.025+pow(sin(PI*pow(t,1.13)),.77)),9,6,depth,normal);
}
// Layers across the crown, nape and temples, visible from behind during play.
for(let i=0;i<16;i++) {
    const a=(i+.5)*tau/16, f=smooth(cos(a),-.7,.98);
    const points=[];
    for(let k=0;k<=6;k++) {
        const t=k/6, angle=a+.34*(1-t)+.074*sin(5*t+i);
        const phi=1.52-(2.51-1.34*f+.1*sin(3*i))*t;
        const r=cos(phi);
        points.push([.427*r*sin(angle),1.401+.397*sin(phi),.394*r*cos(angle)-.031]);
    }
    lock(points,.096+.012*sin(i*2),i,[sin(a),.2,cos(a)],.58);
}
for(let i=0;i<11;i++) {
    const a=1.25+i*.376;
    const path=[];
    for(let k=0;k<=5;k++) {
        const t=k/5,phi=.72-t*(1.29-.36*cos(a)+.09*sin(i*2)),angle=a+.60*(1-t)+.14*sin(6*t+i*.3);
        path.push([(.424+.008*t)*sin(angle)*cos(phi),1.402+.394*sin(phi),.411*cos(angle)*cos(phi)-.036]);
    }
    lock(path,.084,i,[sin(a),.2,cos(a)],.54);
}
// Broken diagonal layers and a soft swirl across the back of the head.
for(let row=0;row<2;row++) for(let i=0;i<8;i++) {
    const a=1.62+.397*i-.10*row;
    const path=[];
    for(let k=0;k<=6;k++) {
        const t=k/6, phi=1.34-.61*row-(.96+.13*sin(i*2.6)+.16*row)*t;
        const theta=a+.83*(1-t)+.14*sin(t*tau+.4*i);
        const lift=sin(PI*t)*.018;
        path.push([(.444+lift)*sin(theta)*cos(phi),1.405+(.396+lift)*sin(phi),(.421+lift)*cos(theta)*cos(phi)-.033]);
    }
    lock(path,.077+.011*sin(i+row),i+row,[sin(a+.45),.42,cos(a+.45)],.46);
}
lock([[.25,1.695,.14],[.13,1.705,.261],[-.045,1.645,.349],[-.197,1.554,.309],[-.34,1.53,.211]],.104,1);
lock([[.15,1.69,.228],[.07,1.64,.342],[-.03,1.544,.362],[-.131,1.486,.318]],.073,0);
lock([[.195,1.687,.228],[.18,1.621,.315],[.128,1.55,.327],[.052,1.467,.339]],.071,3);
lock([[.16,1.716,.16],[.269,1.628,.236],[.315,1.551,.189],[.364,1.453,.151]],.081,2);
lock([[-.124,1.697,.202],[-.248,1.613,.276],[-.328,1.532,.206],[-.403,1.458,.089]],.076,4);
lock([[.237,1.68,.116],[.105,1.767,.225],[-.108,1.746,.27],[-.226,1.794,.173]],.091,3);
lock([[-.10,1.703,.183],[-.02,1.797,.118],[.089,1.852,.067],[.121,1.913,.034]],.051,1);
for(const s of [-1,1]) {
    lock([[s*.277,1.629,.089],[s*.355,1.555,.106],[s*.382,1.419,.101],[s*.364,1.276,.137]],
        .065,0,[s,0,.3]);
}

// Five in-place clips. The game owns translation, gravity and movement between seats.
const geometry = new T.BufferGeometry();
geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
geometry.setIndex(indices);
geometry.computeVertexNormals();
geometry.computeBoundingBox();
if (xyz.length/3 >= 65536 || xyz.some(x=>!Number.isFinite(x))) throw Error("Invalid geometry");
const model = {
    asset:{ version:"2.0", generator:"Stonebridge | Zootopia boy" }, scene:0,
    scenes:[{name:"Stonebridge",nodes:[0,bones.length]}],
    nodes:bones.map(b=>({
        name:b.name,translation:b.position.toArray(),rotation:b.quaternion.toArray(),
        ...(b.children.length?{children:b.children.map(child=>bones.indexOf(child))}:{})
    })).concat({name:"Boy",mesh:0,skin:0}),
    materials:[{name:"Painted knit",pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.74}}],
    bufferViews:[],accessors:[],animations:[]
};
let size=0;
const chunks=[];
function append(data,type,attributes={}) {
    const componentType={Float32Array:5126, Uint8Array:5121, Uint16Array:5123}[data.constructor.name];
    const count=data.length/({SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type]);
    const bufferView=model.bufferViews.push({buffer:0,byteOffset:size,byteLength:data.byteLength})-1;
    const pad = (4-data.byteLength%4)%4;
    chunks.push(Buffer.from(data.buffer,data.byteOffset,data.byteLength),Buffer.alloc(pad));
    size+=data.byteLength+pad;
    return model.accessors.push({componentType,bufferView,count,type,...attributes})-1;
}
model.skins=[{name:"BoyRig",joints:bones.map((b,i)=>i),skeleton:0,
    inverseBindMatrices:append(Float32Array.from(inverse.flatMap(m=>m.toArray())),"MAT4")}];
const attributes={
    POSITION:append(geometry.attributes.position.array,"VEC3",{
        min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()}),
    NORMAL:append(geometry.attributes.normal.array,"VEC3"),
    COLOR_0:append(Uint16Array.from(colors),"VEC4",{normalized:true}),
    JOINTS_0:append(Uint8Array.from(joints),"VEC4"),
    WEIGHTS_0:append(Uint8Array.from(weights),"VEC4",{normalized:true})
};
const elements=append(Uint16Array.from(indices),"SCALAR");
for (const i of Object.values(attributes)) model.bufferViews[model.accessors[i].bufferView].target=34962;
model.bufferViews[model.accessors[elements].bufferView].target=34963;
model.meshes=[{name:"Boy",primitives:[{attributes,indices:elements,material:0}]}];
function clip(name,duration,frames) {
    const channels=[], samplers=[], rotations=[];
    const samples=Array.from({length:frames+1},(_,i)=>i/frames);
    const times=Float32Array.from(samples,t=>t*duration);
    const input=append(times,"SCALAR",{min:[0],max:[times[frames]]});
    function track(id,path,evaluate) {
        const values=Float32Array.from(samples.flatMap(t=>evaluate(t,t*tau)));
        if (path==="rotation") rotations.push({ bone:byName[id], values });
        // Bake vertical grounding into the clip, using the lowest point of either shoe.
        if (walk && path==="translation") {
            for (let i=0;i<samples.length;i++) {
                for (const {bone, values} of rotations) bone.quaternion.fromArray(values,i*4);
                byName.Hips.updateMatrixWorld(true);
                let bottom=Infinity;
                for(const s of [-1,1]) {
                    const foot=byName[sideName(s)+"Foot"];
                    const matrix=foot.matrixWorld.clone().multiply(inverse[bones.indexOf(foot)]);
                    for (let n=0;n<18;n++) {
                        const a=tau*n/18;
                        const point=V(s*.119+.105*sin(a),.008,.042+.17*cos(a)).applyMatrix4(matrix);
                        bottom=Math.min(bottom,point.y);
                    }
                }
                values[3*i+1]=.518-bottom;
            }
        }
        const output=append(values,path==="rotation"?"VEC4":"VEC3");
        const sampler=samplers.push({input,output,interpolation:"LINEAR"})-1;
        channels.push({sampler,target:{node:bones.indexOf(byName[id]),path}});
    }
    const rotate=(id,fn)=>track(id,"rotation",(t,a)=>new T.Quaternion().setFromEuler(new T.Euler(...fn(t,a),"YXZ")).toArray());
    const walk=name==="walk", sit=name==="sit", jump=name==="jump", wave=name==="wave";
    const air=t=>jump?sin(PI*t):0, hello=t=>wave?smooth(t,0,.24)*(1-smooth(t,.76,1)):0;
    rotate("Hips",(t,a)=>[0,walk?-.125*cos(a):0,walk?-.052*sin(a):0]);
    rotate("Spine",(t,a)=>[sit?-.043:walk ? .114:.017*sin(a)+.134*air(t),0,hello(t)*.082]);
    rotate("Chest",(t,a)=>[0,walk ? .244*cos(a):-.09*hello(t),.016*sin(a)]);
    rotate("Head",(t,a)=>[-.056+(walk?-.10+.031*sin(2*a):.025*cos(a))-.20*air(t),
        walk?-.11*cos(a):.135*sin(a),.033*sin(a)+.13*hello(t)]);
    if (name==="idle") track("Eyes","scale",(t)=>[1,1-.95*Math.max(0,1-abs(t-.75)*20),1]);
    for(const s of [-1,1]) {
        const k=sideName(s), greeting=t=>s===-1?hello(t):0;
        rotate(k+"UpperArm",(t,a)=>[
            sit?-.92:walk ? .61*s*cos(a)-.08:-.085-.68*air(t)-.36*greeting(t),0,
            s*((sit ? .11:.22)+.033*cos(a)+.8*air(t)+1.80*greeting(t))]);
        rotate(k+"ForeArm",(t,a)=>[sit?-.43:walk?-.39+.21*s*cos(a):-.18-.25*air(t),
            0,s*(.025+greeting(t)*(.57+.33*sin(4*a)))]);
        rotate(k+"Hand",(t,a)=>[0,s*(.18+1.15*greeting(t)),s*greeting(t)*.18*sin(4*a)]);
        const flex=a=>Math.max(0,-s*sin(a));
        rotate(k+"UpperLeg",(t,a)=>[sit?-1.42:walk?-.68*s*cos(a)-.44*flex(a):-(s>0?1.12:.62)*air(t),
            0,s*(sit ? .12:.024)]);
        rotate(k+"LowerLeg",(t,a)=>[sit?1.4:walk ? .06+1.02*flex(a):.81*air(t),0,0]);
        rotate(k+"Foot",(t,a)=>[walk ? .24*s*cos(a):-.17*air(t),s*.052,0]);
    }
    track("Hips","translation",(t,a)=>[
        walk ? .022*sin(a):0, sit ? .238 : .51+.005*sin(a)+.016*air(t), sit ? -.072:0
    ]);
    model.animations.push({name,channels,samplers});
}
clip("idle",3.6,40);
clip("walk",.56,24);
clip("jump",.68,14);
clip("sit",2.8,12);
clip("wave",1.84,32);
model.buffers=[{byteLength:size}];
let json=JSON.stringify(model);
while(Buffer.byteLength(json)%4) json+=" ";
const u32=(...v)=>Buffer.from(Uint32Array.from(v).buffer);
const glb=Buffer.concat([u32(0x46546c67,2,28+Buffer.byteLength(json)+size,Buffer.byteLength(json),0x4e4f534a),
    Buffer.from(json),u32(size,0x004e4942),...chunks]);
const dir=path.resolve(__dirname,"../models");
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,"zootopia-boy.glb"),glb);
console.log({bytes:glb.length,vertices:xyz.length/3,triangles:indices.length/3,joints:bones.length});
