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
const variant = process.argv[2] || "boy";
const profiles = {
    boy: { skin: 0xffbd9c, sweater: 0xee7798, sweaterLight: 0xffb4c7, pants: 0xfff8ee,
        hair: 0x40251f, frame: 0x221f27, gold: 0xffb52c, cord: 0xb51a2c, pendant: 0xf5a318,
        bodyScale: 1.13, headScale: .79, chin: 1.19 },
    father: { skin: 0xffbd9c, sweater: 0xf0eee9, sweaterLight: 0xffffff, pants: 0xe9e6df,
        hair: 0x38251f, frame: 0x22232b, gold: 0xb9c0c8, cord: 0xf0eee9, pendant: 0xf0eee9,
        bodyScale: 1.17, headScale: .76, chin: 1.20 },
    mother: { skin: 0xffbd9c, sweater: 0xd878a6, sweaterLight: 0xf4b4d1, pants: 0xfffaf5,
        hair: 0x754532, frame: 0xfff8f1, gold: 0xf0b65f, cord: 0xf28daa, pendant: 0xf28daa,
        bodyScale: 1.10, headScale: .78, chin: 1.18 },
    sister: { skin: 0xffbd9c, sweater: 0xf15f91, sweaterLight: 0xffb7cf, pants: 0xf7c0d4,
        hair: 0x4a2d26, frame: 0xfff8f1, gold: 0xffb52c, cord: 0x9c2437, pendant: 0xf5a318,
        // Keep the child proportions in the mesh while keeping a generous
        // overlap between the neck collar and the head. The final actor scale
        // is applied by the world, so this relationship remains stable in play.
        bodyScale: 1.05, headScale: .88, chin: 1.16 }
};
const profile = profiles[variant] || profiles.boy;
const modelName = variant === "boy" ? "Boy" : variant[0].toUpperCase() + variant.slice(1);
const skin = profile.skin, pink = profile.sweater, lightPink = profile.sweaterLight, cream = profile.pants;
const hair = profile.hair, frame = profile.frame, gold = profile.gold;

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
const rib = (base,n) => (p,a) => rgb(base).multiplyScalar(.93+.106*cos(n*a));
const yarn = (p,a,v)=>rgb(pink).lerp(rgb(lightPink),.26+.15*cos(a*17))
    .multiplyScalar(.84+.18*sin(v*PI)-.19*smooth(v,.8,1));
lathe(torso,yarn,0,[[.529,0],[.541,.21,.153],[.606,.25,.19],[.647,.263,.20],
    [.72,.247,.184],[.81,.241,.178],[.89,.251,.17],[.938,.231,.157],[.977,.151,.119],[.994,0]],36);
// The outer knit follows each character's outfit. This used to be hard-coded
// pink, which made the father and sister look like recoloured copies of the boy.
lathe(torso,rib(pink,28),0,[[.525,0],[.533,.226,.164],[.542,.244,.177],[.593,.242,.183],[.61,.229,.172],[.612,0]],56);
// A short tapered neck joins the chest collar and the underside of the head.
// The previous capsule left a visible gap after the child scale was applied.
lathe("Neck",(p,a,v)=>rgb(skin).multiplyScalar(.82+.14*sin(v*PI)),0,
    [[.892,.108,.095],[.932,.130,.112],[.982,.140,.121],[1.035,.136,.117],
        [1.083,.127,.110],[1.125,.101,.089],[1.155,.070,.062],[1.175,0]],28);
lathe("Chest",rib(0xffa2b7,20),0,[[.937,0],[.951,.153,.136],[.981,.144,.132],[1.01,.129,.117],[1.013,0]],40);
// Interlaced cable-knit columns, including the back seen by the chase camera.
const knitDark = variant === "father" ? 0xd4d1cc : variant === "mother" ? 0xc45b8f :
    variant === "sister" ? 0xd43d79 : 0xff9fb9;
const knitLight = variant === "father" ? 0xfaf9f5 : variant === "mother" ? 0xed9fc2 :
    variant === "sister" ? 0xff91b4 : 0xffb9cc;
// The boy keeps the cable-knit columns. Adults and the child use their own
// rib colours so the silhouettes do not read as the same sweater recoloured.
for (const f of [-1,1]) for (const col of [-1,1]) for(const strand of [-1,1]) {
    const path=[];
    for(let i=0;i<=30;i++) {
        const t=i/30,y=.60+.344*t, a=3*t*tau;
        const x=.122*col+strand*.018*sin(a);
        const depth=.188+.015*Math.exp(-(((t-.14)/.18)**2))-.031*t, radius=.255-.018*t;
        const z=depth*Math.sqrt(1-(x/radius)**2)+.005+strand*.005*cos(a);
        path.push([x,y,f*z]);
    }
    sweep(torso, strand<0 ? knitDark : knitLight,path,.015,30,6,.79);
}
if (variant === "boy") {
    for(const s of [-1,1]) {
        sweep(torso,profile.cord,[[s*.113,1.014,.011],[s*.108,.989,.10],[s*.082,.943,.156],
            [s*.04,.862,.186],[0,.799,.2]],.009,12);
    }
    ball(torso,gold,0,.803,.201,.019,.019,.019);
    ball(torso,profile.pendant,0,.744,.209,.052,.052,.016,16,8);
    loop(torso,0xffde68,0,.744,.219,.046,.046,.006);
    for(let i=0;i<5;i++) ball(torso,0xffeb96,.018*sin(i*tau/5),.744+.018*cos(i*tau/5),.225,.011,.014,.005,7,4,-i*tau/5);
    ball(torso,0xfff0b2,0,.744,.231,.01,.01,.005,8,4);
}
if (variant === "father") {
    // A raised zip collar and the dark zipper make the father read as a
    // separate outfit instead of the player's pink pullover.
    sweep(torso,0xffffff,[[-.19,1.005,.08],[-.12,1.058,.15],[0,1.082,.19]],.031,9,6,.72);
    sweep(torso,0xffffff,[[.19,1.005,.08],[.12,1.058,.15],[0,1.082,.19]],.031,9,6,.72);
    sweep(torso,0x24252b,[[0,1.065,.202],[0,.95,.226],[0,.70,.219]],.008,10,5,.75);
    ball(torso,0xb8bec5,0,.982,.231,.028,.040,.014,9,6);
}
if (variant === "mother") {
    // Soft ribbed neckline and cuffs reinforce the pink knit sweater.
    lathe("Chest",0xffb4c5,0,[[.985,0],[.997,.155,.14],[1.018,.164,.146],[1.034,.135,.12],[1.04,0]],24);
    sweep(torso,0xf7c6d9,[[-.19,.985,.08],[-.10,1.035,.16],[0,1.062,.19],[.10,1.035,.16],[.19,.985,.08]],.022,10,6,.76);
    sweep(torso,0xb84f84,[[0,.67,.22],[0,.75,.23],[0,.83,.22]],.009,8,5,.76);
}
if (variant === "sister") {
    // A small ribbed crew neck separates the child's sweatshirt from the
    // adult silhouettes and visually closes the neck-to-body transition.
    lathe("Chest",0xffd0dc,0,[[.982,0],[.994,.132,.12],[1.012,.148,.132],[1.032,.122,.108],[1.04,0]],24);
    // Rounded hoodie pocket and a short centre seam give the child a clear
    // outfit silhouette without sharing the player's pendant or glasses.
    ball(torso,0xffb1c9,0,.704,.222,.145,.062,.018,14,7);
    sweep(torso,0xffdbe8,[[0,.82,.214],[0,.75,.23],[0,.68,.223]],.008,7,5,.76);
}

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
    if (variant === "father") {
        // Straight trouser crease and a clean cuff match the father's loose
        // white jogger-style pants.
        sweep(knee,0xd8d4cf,[[s*.207,.52,.128],[s*.198,.40,.145],[s*.174,.255,.14]],.008,8,5);
    } else if (variant === "mother") {
        // The mother has wider, softer white trouser legs with a separate hem.
        sweep(knee,0xffdfe2,[[s*.205,.27,.13],[s*.19,.18,.14],[s*.158,.13,.12]],.010,8,5);
    } else if (variant === "sister") {
        // Pink tracksuit side stripe and ribbed ankle make the child outfit
        // visibly different from both adult trousers and the player's pants.
        sweep(knee,0xffd7e2,[[s*.204,.52,.125],[s*.205,.39,.145],[s*.178,.23,.14]],.014,8,5);
        sweep(knee,0xd45e94,[[s*.205,.18,.13],[s*.178,.13,.12]],.011,5,5);
    }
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
    if (variant === "sister") {
        sweep(foot,0x3d7d86,[[h-.069,.145,.082],[h,.151,.10],[h+.069,.145,.082]],.014,5,5);
        sweep(foot,0xf3cf49,[[h-.073,.127,.095],[h,.133,.112],[h+.073,.127,.095]],.011,5,5);
    }
    ball(foot,0xf1b3a7,h,.087,-.119,.051,.022,.008,10,5);
}

// The face sits on a wider cheek profile with a softly rounded jaw.
const head="Head";
const faceStart=xyz.length;
function complexion(p) {
    const blush = Math.exp(-(((abs(p.x)-.215)/.113)**2+((p.y-1.224)/.085)**2))*smooth(p.z,.08,.23);
    const shadow = .90+.10*smooth(p.y,1.02,1.17)-.16*smooth(p.y,1.44,1.55);
    return rgb(skin).lerp(rgb(0xff7871),.81*blush).multiplyScalar(shadow);
}
function faceRadius(y) {
    const cheek=Math.exp(-(((y+.38)/.45)**2));
    const r=Math.sqrt(Math.max(0,1-y*y));
    return [r*(.365+.046*cheek),r*(.322+.037*cheek)];
}
function faceZ(x,y) {
    const [w,d]=faceRadius((y-1.36)/.347);
    return d*Math.sqrt(Math.max(0,1-(x/w)**2));
}
surface(48,32,(a,v)=>{
    const y=-cos(PI*v), [w,d]=faceRadius(y);
    return V(sin(a)*w,1.36+.347*y,cos(a)*d);
},complexion,head);
for (const s of [-1,1]) {
    ball(head,skin,s*.365,1.248,.005,.086,.096,.063,17,10,-s*.47);
    ball(head,0xea927c,s*.393,1.252,.055,.046,.058,.016,14,8,-s*.47);
    ball(head,skin,s*.371,1.226,.066,.032,.024,.01,10,6);
    const x=s*.148, y=1.315;
    // A convex eye patch conforms to the face. Broad upper lid, honey iris and two catchlights.
    function eye(c,dx,dy,rx,ry,lift) {
        const offset=xyz.length/3, count=22;
        for(let k=0;k<=5;k++) {
            const r=k/5;
            for(let i=0;i<count;i++) {
                const a=tau*i/count, u=dx+rx*r*cos(a),v=dy+ry*r*sin(a);
                const py=y+v+.38*Math.max(0,-v-.039), px=x+u;
                const z=faceZ(px,py)+.024*(1-(u/.108)**2-(v/.094)**2)+lift;
                vert(V(px,py,z),typeof c==="function"?c(u,v):c,"Eyes");
                const j=offset+k*count+i, h=offset+k*count+(i+1)%count;
                if(k<5) {
                    indices.push(j,j+count,h+count);
                    if(k) indices.push(j,h+count,h);
                }
            }
        }
    }
    eye(0x4b2623,0,.008,.092,.080,.004);
    eye((u,v)=>rgb(0xfff8f2).lerp(rgb(0xb7857b),.5*smooth(v,.014,.080)),0,-.001,.089,.08,.006);
    eye(0x41201a,-s*.003,-.004,.060,.068,.008);
    eye((u,v)=>rgb(0xb16531).lerp(rgb(0x341c1b),smooth(v,-.06,.034)),-s*.003,-.005,.055,.063,.010);
    eye(0x291919,-s*.003,.003,.039,.048,.012);
    eye(0xffffff,-.018,.036,.013,.014,.014);
    eye(0xffda94,.019,-.036,.005,.005,.014);
    sweep(head,hair,[[s*.075,1.454,.307],[s*.13,1.478,.289],[s*.19,1.476,.264],[s*.246,1.449,.227]],
        t=>.005+.016*pow(sin(t*PI),.62),10,7,.6);
    if (variant === "father" || variant === "mother") {
        loop(head,frame,s*.16,1.327,.395,.137,.107,.009,32,.73,.68);
        sweep(head,frame,[[s*.245,1.42,.351],[s*.303,1.402,.33],[s*.297,1.369,.332]],.012,7,7);
        sweep(head,frame,[[s*.297,1.389,.33],[s*.347,1.38,.281],[s*.397,1.375,.116],[s*.407,1.337,.01]],
            .0125,10,7);
        ball(head,0xffce8b,s*.299,1.395,.344,.007,.007,.005,7,4);
        if (s > 0) sweep(head,frame,[[-.032,1.351,.394],[0,1.359,.398],[.032,1.351,.394]],.012,7,7);
    }
}
ball(head,0xffac88,0,1.237,.332,.035,.026,.032,12,7);
ball(head,0xffd1aa,-.006,1.249,.365,.013,.008,.006,8,5);
// Each horizontal strip follows both the roundness of the chin and the smile.
function mouth(c,width,top,base,offset) {
    const start=xyz.length/3;
    for(let i=0;i<=20;i++) {
        const u=i/10-1,x=u*width;
        for(let k=0;k<=4;k++) {
            const y=top(u)+(base(u)-top(u))*k/4;
            const z=faceZ(x,y)+offset;
            vert(V(x,y,z),c,head);
            if(i<20 && k<4) {
                const p=start+i*5+k;
                indices.push(p,p+1,p+5,p+5,p+1,p+6);
            }
        }
    }
}
mouth(0x762026,.096,u=>1.182+.011*u*u,u=>1.095+.096*u*u,.004);
mouth(0xfff9ee,.079,u=>1.181+.006*u*u,u=>1.162+.015*u*u,.006);
mouth(0xff7975,.064,u=>1.13-.01*u*u,u=>1.098+.021*u*u,.008);

// Dark cap under overlapping locks. A higher cut at the forehead leaves room for the glasses.
const brown = [0x472922,0x513129,0x42261f,0x50302a,0x59342b];
surface(36,14,(a,t)=>{
    const front=smooth(cos(a),-.31,.94);
    const phi=(-1.18+1.45*front)*(1-t)+PI/2*t;
    return V(.425*sin(a)*cos(phi),1.403+.385*sin(phi),.389*cos(a)*cos(phi)-.029);
},(p,a,v)=>rgb(hair).multiplyScalar(.7+.4*v),head,false);
function lock(points,w,i,normal=[0,0,1],depth=.56) {
    const base=rgb(brown[i%brown.length]);
    sweep(head,(p,a,v)=>base.clone().multiplyScalar(.49+.53*sin(v*PI)+.12*cos(a*4+.6)+.16*cos(a)+.11*sin(9*v+cos(a)*1.8)),
        points,t=>w*(.018+pow(sin(PI*pow(t,.84)),.93)),12,9,depth,normal);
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
    lock(path,.085+.012*sin(i+row),i+row,[sin(a+.45),.42,cos(a+.45)],.46);
}
// Off-centre part, swept fringe and turned-up ends.
lock([[.165,1.699,.205],[.122,1.658,.311],[.062,1.527,.368],[-.031,1.46,.354]],.068,0);
lock([[.142,1.676,.247],[.046,1.606,.346],[-.058,1.525,.364],[-.159,1.467,.312]],.062,1);
lock([[.145,1.687,.172],[.183,1.593,.30],[.156,1.479,.312],[.106,1.443,.327]],.048,2);
lock([[.16,1.693,.172],[.26,1.652,.232],[.338,1.542,.219],[.339,1.413,.172]],.081,3);
lock([[.158,1.668,.223],[.238,1.702,.208],[.372,1.608,.144],[.475,1.581,.062]],.071,4);
lock([[.025,1.722,.195],[-.136,1.621,.335],[-.297,1.505,.265],[-.402,1.54,.175]],.111,3);
lock([[.057,1.698,.236],[-.085,1.692,.321],[-.206,1.586,.322],[-.342,1.567,.224]],.063,2);
lock([[.154,1.687,.213],[.064,1.73,.33],[-.101,1.668,.384],[-.233,1.713,.323]],.094,3);
lock([[.171,1.698,.147],[.046,1.805,.201],[-.143,1.77,.241],[-.266,1.839,.137]],.089,1);
lock([[.14,1.732,.116],[.033,1.812,.161],[-.176,1.805,.136],[-.325,1.737,.034]],.07,4);
for(const s of [-1,1]) {
    lock([[s*.277,1.629,.089],[s*.355,1.555,.106],[s*.382,1.419,.101],[s*.364,1.276,.137]],
        .065,0,[s,0,.3]);
    lock([[s*.29,1.681,.043],[s*.39,1.556,.147],[s*.417,1.467,.117],[s*.489,1.448,.046]],
        .079,1,[s,0,.6]);
    lock([[s*.375,1.608,-.067],[s*.417,1.456,-.118],[s*.46,1.372,-.129],[s*.493,1.389,-.168]],
        .068,3,[s,0,-.5]);
}

// Family-specific silhouette details keep the three characters distinct
// while sharing the same mobile-friendly rig and vertex-painted material.
if (variant === "father") {
    // Keep the father clean-shaven. His identity comes from the short hair,
    // dark glasses and white zip sweater rather than a beard silhouette.
} else if (variant === "mother") {
    for (const s of [-1,1]) {
        lock([[s*.29,1.58,.04],[s*.36,1.48,.02],[s*.39,1.31,.03],[s*.37,1.14,.045]],.095,2,[s,0,.2]);
        lock([[s*.33,1.53,-.01],[s*.41,1.39,-.015],[s*.40,1.23,.01]],.06,4,[s,0,.1]);
    }
} else if (variant === "sister") {
    for (const s of [-1,1]) {
        lock([[s*.20,1.72,.17],[s*.27,1.62,.27],[s*.31,1.48,.29],[s*.30,1.34,.20]],.088,1,[s,0,.3]);
        lock([[s*.31,1.68,.08],[s*.39,1.55,.13],[s*.41,1.40,.09]],.072,3,[s,0,.3]);
    }
    // Short straight bangs and two rounded side locks match the younger
    // reference silhouette without adding animal-like ears.
    for (let i = -3; i <= 3; i++) {
        const x = i * .07;
        lock([[x,1.73,.16],[x * 1.12,1.64,.31],[x * 1.10,1.52,.35]],.052,5 + i,[0,0,1],.52);
    }
    ball(torso,0xfffaf4,.19,.79,.216,.085,.075,.018,12,7);
}

// Resize the rest pose and its bind matrices together. Feet remain on the ground.
const bodyScale=profile.bodyScale, headScale=profile.headScale, chin=profile.chin;
for(let i=0;i<xyz.length;i+=3) {
    const face=i>=faceStart;
    xyz[i]*=face?headScale:.92;
    xyz[i+1]=face?chin+(xyz[i+1]-1.013)*headScale:xyz[i+1]*bodyScale;
    xyz[i+2]*=face?headScale:.98;
}
for (const b of bones) {
    if (b.name==="Eyes") b.position.multiplyScalar(headScale);
    else if (b.name==="Head") b.position.y=chin+.060*headScale-.981*bodyScale;
    else b.position.multiply(V(.92,bodyScale,.98));
}
byName.Hips.updateMatrixWorld(true);
bones.forEach((b,i)=>inverse[i].copy(b.matrixWorld).invert());

// In-place clips. The game owns translation, gravity and movement between seats.
const geometry = new T.BufferGeometry();
geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
geometry.setIndex(indices);
geometry.computeVertexNormals();
geometry.computeBoundingBox();
if (xyz.length/3 >= 65536 || xyz.some(x=>!Number.isFinite(x))) throw Error("Invalid geometry");
const model = {
    asset:{ version:"2.0", generator:"Stonebridge | Zootopia "+variant }, scene:0,
    scenes:[{name:"Stonebridge",nodes:[0,bones.length]}],
    nodes:bones.map(b=>({
        name:b.name,translation:b.position.toArray(),rotation:b.quaternion.toArray(),
        ...(b.children.length?{children:b.children.map(child=>bones.indexOf(child))}:{})
    })).concat({name:modelName,mesh:0,skin:0}),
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
model.skins=[{name:modelName+"Rig",joints:bones.map((b,i)=>i),skeleton:0,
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
model.meshes=[{name:modelName,primitives:[{attributes,indices:elements,material:0}]}];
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
                values[3*i+1]=.51*bodyScale+.008-bottom;
            }
        }
        const output=append(values,path==="rotation"?"VEC4":"VEC3");
        const sampler=samplers.push({input,output,interpolation:"LINEAR"})-1;
        channels.push({sampler,target:{node:bones.indexOf(byName[id]),path}});
    }
    const rotate=(id,fn)=>track(id,"rotation",(t,a)=>new T.Quaternion().setFromEuler(new T.Euler(...fn(t,a),"YXZ")).toArray());
    const walk=name==="walk", sit=name==="sit", jump=name==="jump", wave=name==="wave";
    const fishing=name==="fish", swimming=name==="swim";
    const air=t=>jump?sin(PI*t):0, hello=t=>wave?smooth(t,0,.24)*(1-smooth(t,.76,1)):0;
    rotate("Hips",(t,a)=>[0,walk?-.125*cos(a):0,walk?-.052*sin(a):0]);
    rotate("Spine",(t,a)=>[sit?-.043:walk ? .114:.017*sin(a)+.134*air(t),0,hello(t)*.082]);
    rotate("Chest",(t,a)=>[swimming?.075*sin(a):0,walk ? .244*cos(a):-.09*hello(t),.016*sin(a)]);
    rotate("Head",(t,a)=>[swimming?-.80+.046*cos(a):fishing?.144+.047*sin(a):-.056+(walk?-.10+.031*sin(2*a):.025*cos(a))-.20*air(t),
        walk?-.11*cos(a):.135*sin(a),.033*sin(a)+.13*hello(t)]);
    if (name==="idle" || fishing || swimming) track("Eyes","scale",(t)=>[1,1-.95*Math.max(0,1-abs(t-.75)*20),1]);
    for(const s of [-1,1]) {
        const k=sideName(s), greeting=t=>s===-1?hello(t):0;
        if (fishing || swimming) {
            // Hands come together around the reel. Swim kick and arm stroke run in opposition.
            rotate(k+"UpperArm",(t,a)=>swimming ? [-1.4+.48*cos(a),0,s*(.95+.52*sin(a))] :
                [s<0?-.72:-.51,s*-.24,s*.046]);
            rotate(k+"ForeArm",(t,a)=>swimming ? [-.42-.34*sin(a),0,s*.14] :
                [-1.04+.065*sin(a),-s*.41,-s*.12]);
            rotate(k+"Hand",()=>[0,-s*.40,0]);
            rotate(k+"UpperLeg",(t,a)=>[swimming?s*.25*sin(a):0,0,s*.066]);
            rotate(k+"LowerLeg",(t,a)=>[swimming?.23+.21*s*cos(a):.015,0,0]);
            rotate(k+"Foot",(t,a)=>[swimming?.63+.08*s*sin(a):-.015,s*.09,0]);
            continue;
        }
        rotate(k+"UpperArm",(t,a)=>[
            sit?-.92:walk ? .61*s*cos(a)-.08:-.085-.68*air(t)-.36*greeting(t),0,
            s*((sit ? .11:.30)+.033*cos(a)+.8*air(t)+1.80*greeting(t))]);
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
        walk ? .022*sin(a):0, sit ? .238 : .51*bodyScale+.005*sin(a)+.016*air(t), sit ? -.072:0
    ]);
    model.animations.push({name,channels,samplers});
}
clip("idle",3.6,40);
clip("walk",.56,24);
clip("jump",.68,14);
clip("sit",2.8,12);
clip("wave",1.84,32);
clip("fish",3.2,36);
clip("swim",1.45,24);
model.buffers=[{byteLength:size}];
let json=JSON.stringify(model);
while(Buffer.byteLength(json)%4) json+=" ";
const u32=(...v)=>Buffer.from(Uint32Array.from(v).buffer);
const glb=Buffer.concat([u32(0x46546c67,2,28+Buffer.byteLength(json)+size,Buffer.byteLength(json),0x4e4f534a),
    Buffer.from(json),u32(size,0x004e4942),...chunks]);
const dir=path.resolve(__dirname,"../models");
fs.mkdirSync(dir,{recursive:true});
const output=variant === "boy" ? "zootopia-boy.glb" : "zootopia-"+variant+".glb";
fs.writeFileSync(path.join(dir,output),glb);
console.log({variant,output,bytes:glb.length,vertices:xyz.length/3,triangles:indices.length/3,joints:bones.length});
