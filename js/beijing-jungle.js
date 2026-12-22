const T = window.THREE;
const tau = Math.PI * 2;
const sides = [-1,1];
const steel = 0x73808a, silver = 0xdceded, ink = 0x19344a, teal = 0x116280;
const amber = 0xffb731, bone = 0xffecc2;

// A ring of triangular fronds sharing a folded central rib.
function leafGeometry() {
    const geometry = new T.BufferGeometry();
    const points = [], indices = [];
    for(let i=0;i<=6;i++) {
        const t = i/6;
        const w = .014 + .17*Math.sin(t*Math.PI);
        const y = Math.sin(t*Math.PI)*.3 - .22*t;
        points.push(-w,y-w*.52,t,0,y,t,w,y-w*.52,t);
        for(const j of [0,1]) {
            if (!i) continue;
            const n = 3*i+j;
            indices.push(n-3,n,n+1,n-3,n+1,n-2,n-3,n+1,n,n-3,n-2,n+1);
        }
    }
    geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geometry.setIndex(indices);
    // Separate faces keep the upper and lower normals independent.
    const flat = geometry.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
}

const blade = leafGeometry();
const foliage = [0x2c6950,0x358347,0x719b3d,0x588832].map(color=>new T.MeshLambertMaterial({color}));
function palm(root,kit,x,y,z,h,seed) {
    const {group,beam} = kit;
    const head = group(root,x,y,z);
    if(h>1.5) {
        const dx = Math.cos(seed*6.7)*.51;
        beam(head,0x8e5631,[0,0,0],[dx*.82,h*.55,0],h*.048);
        beam(head,0xb78452,[dx*.82,h*.51,0],[dx,h,0],h*.04);
        const crown = group(head,dx,h,0);
        fronds(crown,h*.41);
    } else fronds(head,h);
    function fronds(pivot,size) {
        for (let i=0;i<9;i++) {
            const leaf = new T.Mesh(blade,foliage[(i+seed)%4]);
            leaf.scale.setScalar(size*(1+.18*Math.sin(i*1.7)));
            leaf.rotation.set(i<6 ? -.09 : -.76,i*2.38+seed,0,"YXZ");
            pivot.add(leaf);
        }
    }
}

function discoveryCenter(root,kit) {
    const {group,cyl,box,beam,sign,glow} = kit;
    const dome = group(root,4.7,0,3.01);
    dome.rotation.y = .52;
    const blue = glow(0x8addff);
    for (const [y,h,base,top,c] of [
        [.26,.5,3.22,3.1,steel],[1.38,1.94,2.91,2.91,teal],[2.46,.26,3.04,3.19,ink],
        [2.65,.18,3.23,3.11,silver],[3.28,1.1,2.93,2.7,teal],[3.98,.31,3,3.38,steel],
        [4.19,.14,3.47,3.47,silver],[4.32,.13,3.38,3.42,blue],
        [4.76,.79,3.48,2.89,0xc4d6de],[5.62,1.06,2.89,1.48,0xdcebf1],
        [6.19,.16,1.6,1.5,steel],[6.35,.23,1.28,1.28,ink],[6.59,.26,1.36,.4,silver]
    ]) cyl(dome,c,0,y,0,top,base,h,32);
    for(let j=0;j<16;j++) {
        const a = j*tau/16;
        const rib = group(dome);
        rib.rotation.y = a;
        box(rib,silver,0,1.48,2.92,.13,1.98,.23);
        beam(rib,silver,[0,2.68,2.93],[0,3.92,2.73],.052);
        beam(rib,steel,[0,4.32,3.51],[0,5.16,2.9],.058);
        beam(rib,steel,[0,5.16,2.9],[0,6.21,1.54],.055);
        if(j===0 || j%4!==0) continue;
        beam(rib,ink,[0,.14,3.63],[0,4,3.18],.18);
        beam(rib,silver,[0,.14,3.73],[0,4,3.28],.15);
    }
    box(dome,ink,0,2.62,3.37,3.37,.7,.25);
    sign(dome,"侏罗纪世界探索中心",0,2.63,3.51,3.28,.61,"#14324a","#e6f6ff");
}

function falls(root,kit) {
    const water = kit.group(root,-2.32,0,0);
    // The lip overtops two stone shelves. Cross-sections follow the cliff face.
    const profile = [[11.56,.72,.62],[11.39,1.57,.77],[10.85,2.26,.8],[9.1,2.9,.81],
        [6.32,3.51,.89],[5.79,4.12,1.11],[5.65,4.98,1.25],[5.41,5.53,1.35],
        [4.72,6,1.38],[2.22,6.76,1.6],[.43,7.26,1.76],[.11,7.68,1.85],[-.41,7.88,1.9]];
    const points=[], uv=[], indices=[];
    profile.forEach(([h,z,r],i) => {
        for(let j=0;j<=12;j++) {
            const u = j/12, f = 2*u-1;
            points.push(f*r + Math.sin(i*.7)*.1,h,z-f*f*.22+Math.sin(j*4)*.056);
            uv.push(u,(12-h+z*.26)*.22);
            if(!i||!j) continue;
            const k = i*13+j;
            indices.push(k-14,k-1,k,k-14,k,k-13);
        }
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    const time = {value:0};
    const shader = new T.ShaderMaterial({
        side:T.DoubleSide, uniforms:{time},
        vertexShader: /* glsl */ `
            varying vec2 flow;
            void main() {
                flow=uv;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }
        `,
        fragmentShader: /* glsl */ `
            varying vec2 flow;
            uniform float time;
            void main() {
                float u=flow.x, v=flow.y-time*1.3;
                float strands=sin(327.*u+4.*v)+sin(53.*u+v*1.75)+cos(113.*u-3.*v);
                float waves=sin(33.*v+9.*u)+sin(v*12.-16.*u);
                float foam=smoothstep(.91,1.27,flow.y)-smoothstep(1.28,1.52,flow.y)
                    + smoothstep(2.58,2.97,flow.y);
                float t=clamp(.4+strands*.109+waves*.089+foam*.49,.0,1.);
                gl_FragColor=vec4(mix(vec3(.023,.41,.67),vec3(.92,1.,1.),t),1.);
                #include <encodings_fragment>
            }
        `
    });
    water.add(new T.Mesh(geometry,shader));
    const bubbles = kit.group(water);
    for(let j=0;j<35;j++) {
        const r = .24+.19*Math.cos(j*2.41);
        const x = Math.cos(j*3.746)*1.77;
        kit.ball(bubbles, j%2 ? 0xbfedfb : 0xf5ffff,x,.09+r*.68,7.45+Math.sin(j*2.74)*.47,r*1.53,r,r);
    }
    kit.batch(bubbles);
    return seconds => {
        time.value=seconds;
        bubbles.position.y = Math.sin(seconds*4.7)*.088;
        bubbles.position.x = Math.sin(seconds*3.1)*.145;
    };
}

function volcano(root,kit) {
    const {cyl,ball,group} = kit;
    const basalt = [0x586368,0x535457,0x726756,0x8c8273,0x6f6764];
    // Faceted volcanic stacks lean inwards, with greenery on their ledges.
    let seed = 5;
    function stack(x,z,r,height,lean,depth=1) {
        const s = group(root,x,0,z);
        s.rotation.y = Math.atan2(-x,-z);
        s.rotation.x = lean;
        s.scale.z = depth;
        const base = ++seed%5;
        const n = 6+seed%3;
        cyl(s,basalt[base],0,height*.45,0,r*.7,r,height*.91,n);
        cyl(s,basalt[(base+1)%5],0,height*.87,0,r*.67,r*.82,height*.17,n);
        cyl(s,basalt[(base+3)%5],0,height*.968,0,r*.53,r*.76,height*.095,n);
        for(let i=0;i<3;i++) {
            const a = i*2.09 + z;
            const w = .27*r+.11*Math.sin(a*44);
            ball(s,foliage[(i+seed)%4],Math.sin(a)*r*.52,height*.998,Math.cos(a)*r*.48,w,w*.54,w);
        }
    }
    stack(.2,-2.5,5.84,10.37,.04,.86);
    stack(-2.15,-1.65,3.86,11.36,-.057,.87);
    stack(-2.41,2.23,2.71,5.55,.024,.94);
    stack(-2.43,4.28,2.68,1.27,.04,.71);
    for(let j=0;j<15;j++) {
        const a = 1.57 + j*3.12/14;
        const x = 7.18*Math.sin(a), z = 5.95*Math.cos(a);
        stack(x,z,1.74+.4*Math.cos(2.7*j),6.62+Math.sin(1.7*j)*2.28, .14);
    }
    for (const [x,z,r,h,lean] of [
        [-4.57,-.8,1.72,13.58,.039],[-4.3,1.55,1.29,12.14,.03],[-5.99,1.88,2.1,9.31,.18],
        [-7.58,1.73,1.49,6.61,.17],[-6.73,3.72,1.46,5.44,.14],[-5.58,4.5,1.19,6.7,.08],
        [-4.7,4.23,.85,7.81,.1],[-5.05,5.92,.94,3.45,.2],[-4.81,6.86,.65,1.55,.11],
        [-.23,.15,1.6,12.34,.018],[1.4,-1.91,1.73,13.92,-.014],[3.35,-2.96,1.47,12,.028],
        [4.71,-2.41,1.33,9.89,.044],[.79,2.08,2,8.12,.105],[.09,4.09,1.43,7.4,.052],
        [.85,5.35,1.37,4.19,.07],[.13,6.91,.83,1.61,.09]
    ]) stack(x,z,r,h,lean);
    discoveryCenter(root,kit);
    for (const [x,y,z,h] of [
        [-7.66,0,3.37,6.55],[-6.31,0,5.1,3.43],[-4.77,3.5,5.98,2.28],[-7.72,.02,-1,5.14],
        [.58,0,6.81,4.25],[1.82,0,6.29,3.47],[7.91,0,2.95,5.79],[8.68,0,.23,3.76],
        [3.6,11.86,-2.9,1.17],[-4.71,12.13,1.11,1.08],[.84,8,2.04,1.33],
        [-5.54,0,6.18,1.26],[8.12,0,4,1.11],[1.63,0,6.87,.87],[-8.04,0,3.49,.93]
    ]) palm(root,kit,x,y,z,h,seed++);
}

// Tapered segments are joined with overlapping ellipsoids at major joints.
function limb(root,kit,c,start,end,ra,rb) {
    const a = new T.Vector3(...start), b = new T.Vector3(...end);
    const mid = a.clone().lerp(b,.5);
    const part = kit.cyl(root,c,mid.x,mid.y,mid.z,rb,ra,a.distanceTo(b),10);
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
}

function sauropod(root,kit) {
    const {group,ball,batch} = kit;
    const skin=0x51878b, pale=0x95b294, stripe=0x285861;
    const dino = group(root,-9,0,-4);
    dino.rotation.y = -.17;
    ball(dino,skin,0,3.07,0,1.26,1.51,2.42);
    ball(dino,pale,0,2.44,.31,.99,1.02,1.91);
    for (const s of sides) {
        for (const f of sides) {
            const x = s*.73, z = f*1.23+s*f*.15;
            const h = f>0 ? 3.49 : 2.95;
            ball(dino,skin,x,h-.57,z,.58,1.17,.76);
            limb(dino,kit,skin,[x,h-.77,z],[x,.35,z],.49,.32);
            ball(dino,stripe,x,.21,z+.08,.416,.29,.53);
            for (let i=-1;i<=1;i++) ball(dino,bone,x+i*.208,.113,z+.51,.096,.112,.175);
        }
        for(let i=0;i<7;i++) {
            const t = (i-3)/4;
            ball(dino,stripe,s*.91*Math.sqrt(1-t*t),3.93-i*.055,t*2.06,.21,.5,.18);
        }
    }
    batch(dino);
    const tail = group(dino,0,3.04,-1.72);
    limb(tail,kit,skin,[0,0,0],[.18,-.58,-2.54],.82,.48);
    ball(tail,skin,.18,-.58,-2.54,.48);
    limb(tail,kit,skin,[.18,-.58,-2.54],[.54,-.91,-4.35],.48,.23);
    limb(tail,kit,skin,[.54,-.91,-4.35],[1,-.7,-6.14],.24,.06);
    batch(tail);
    const neck = group(dino,0,3.81,1.11);
    const joints = [[0,0,0,.81],[0,1.26,.93,.66],[0,3.02,1.48,.51],[0,4.63,1.7,.39],[0,5.26,2.07,.36]];
    for(let j=1;j<joints.length;j++) {
        const [x,y,z,r]=joints[j], [px,py,pz,pr]=joints[j-1];
        limb(neck,kit,skin,[px,py,pz],[x,y,z],pr,r);
        ball(neck,skin,x,y,z,r);
        limb(neck,kit,pale,[px,py-.19,pz+pr*.71],[x,y-.19,z+r*.72],pr*.31,r*.31);
    }
    ball(neck,skin,0,5.38,2.37,.59,.61,.74);
    ball(neck,pale,0,5.15,2.9,.52,.35,.66);
    ball(neck,stripe,0,5.02,2.96,.49,.071,.6);
    for (const s of sides) {
        ball(neck,bone,s*.459,5.48,2.64,.14,.177,.16);
        ball(neck,ink,s*.534,5.48,2.703,.088,.111,.103);
        ball(neck,stripe,s*.204,5.37,3.302,.073);
    }
    batch(neck);
    return seconds => {
        neck.rotation.x = .115+.14*Math.sin(seconds*.88);
        neck.rotation.y = -.32+.59*Math.cos(seconds*.48);
        tail.rotation.y = Math.sin(seconds*.82)*.24;
    };
}

function paddock(root,kit) {
    const {group,cyl,box,beam,sign,glow} = kit;
    const fence = group(root,18,0,-1);
    cyl(fence,0x918367,0,.043,0,3.98,3.98,.086,32);
    const light = glow(amber);
    for (let i=0;i<9;i++) {
        const a = 1.26+i*.47, b = a+.47;
        const x = Math.sin(a)*3.68, z = Math.cos(a)*3.68;
        const post = group(fence,x,0,z);
        post.rotation.y = a;
        box(post,ink,0,1.95,0,.32,3.92,.43);
        box(post,steel,0,.68,0,.46,1.29,.52);
        box(post,amber,0,1.33,0,.5,.13,.54);
        box(post,steel,0,4.03,-.22,.3,.89,.27).rotation.x = -.61;
        box(post,light,0,4.42,-.45,.25,.15,.26);
        if(i<8) {
            for(let j=0;j<9;j++) {
                const h = .29+j*.445;
                beam(fence,j%3 ? steel : ink,[x,h,z],[Math.sin(b)*3.68,h,Math.cos(b)*3.68],j%3 ? .031 : .061);
            }
        }
    }
    box(fence,ink,0,4.62,-2.89,4.29,1.19,.68);
    sign(fence,"奇遇迅猛龙",0,4.64,-2.53,4.18,1.08,"#222f3d","#ffcc64");
    for (const s of sides) {
        palm(fence,kit,s*2.61,0,-2.11,3.34,s+5);
        palm(fence,kit,s*3.09,0,.48,.88,s+4);
        palm(fence,kit,s*2.54,0,-1.73,1.21,s+3);
    }
}

function raptor(root,kit) {
    const {group,ball,cyl,batch} = kit;
    const russet=0xb55b2e, umber=0x703723, belly=0xe6ae64, dark=0x261f26;
    const dino = group(root,18,.083,-1);
    dino.rotation.y = -.48;
    for (const s of sides) {
        const x = s*.44, z=s*.32;
        ball(dino,russet,x,1.69,z,.34,.63,.51).rotation.x = -.56;
        limb(dino,kit,russet,[x,1.43,z+.28],[x,.71,z-.39],.278,.145);
        limb(dino,kit,belly,[x,.71,z-.39],[x,.135,z+.04],.145,.104);
        for(let j=-1;j<=1;j++) {
            const u = x+j*.125;
            const y = j===-s ? .24 : .09;
            limb(dino,kit,belly,[x,.13,z],[u,y,z+.43],.084,.07);
            limb(dino,kit,dark,[u,y,z+.43],[u,.042,z+.65],.075,.012);
        }
    }
    batch(dino);
    const body = group(dino,0,1.95,0);
    ball(body,russet,0,0,0,.56,.59,1.09).rotation.x = -.11;
    ball(body,belly,0,-.2,.31,.46,.41,.82);
    limb(body,kit,russet,[0,.01,-.61],[0,.22,-2.24],.4,.186);
    limb(body,kit,russet,[0,.22,-2.24],[.41,.52,-3.56],.192,.025);
    for (let i=-4; i<=4; i++) {
        const r = Math.sqrt(1-i*i*.047);
        ball(body,umber,0,r*.49+i*.02,i*.23,.36*r,.124,.09);
    }
    for(const s of sides) {
        const x=s*.39;
        limb(body,kit,russet,[x,0,.63],[x*1.39,-.43,.42],.173,.115);
        limb(body,kit,belly,[x*1.39,-.43,.42],[x*1.23,-.53,1.01],.121,.077);
        for(let j=-1;j<=1;j++) limb(body,kit,dark,[x*1.23,-.53,1.01],[x*1.23+j*.099,-.76,1.19],.042,.009);
    }
    limb(body,kit,russet,[0,.13,.64],[0,.93,1.04],.38,.22);
    batch(body);
    const head = group(body,0,.89,1.07);
    ball(head,russet,0,.18,.13,.38,.39,.52);
    ball(head,russet,0,.15,.56,.31,.19,.62);
    ball(head,umber,0,-.002,.59,.29,.063,.55);
    for(const s of sides) {
        ball(head,dark,s*.327,.245,.297,.072,.121,.153);
        ball(head,amber,s*.377,.245,.312,.043,.092,.093);
        ball(head,dark,s*.413,.244,.328,.018,.071,.019);
        ball(head,umber,s*.311,.375,.28,.091,.063,.236).rotation.x=.29;
        ball(head,dark,s*.162,.22,1.046,.048,.045,.069);
        for(let j=0;j<6;j++) {
            const u = s*(.247-.008*j-.048*Math.max(0,j-4));
            cyl(head,bone,u,-.046,.42+.117*j,.048,.003,j%2 ? .154 : .212,6);
        }
    }
    batch(head);
    const jaw = group(head,0,-.033,.11);
    ball(jaw,belly,0,-.081,.494,.24,.096,.544);
    ball(jaw,0xb5514c,0,-.011,.503,.195,.05,.452);
    batch(jaw);
    return seconds => {
        const bite = Math.pow(Math.max(0,Math.sin(seconds*1.68)),4);
        body.rotation.x = .12*bite+.058*Math.sin(seconds*3.16);
        body.rotation.y = .31+.38*Math.sin(seconds*.93);
        head.rotation.y = .29+.37*Math.cos(seconds*1.51);
        head.rotation.x = -.33*bite+.12*Math.cos(seconds*2);
        jaw.rotation.x = .025+bite*.58;
    };
}

export function buildJungle(parent,kit) {
    volcano(parent,kit);
    paddock(parent,kit);
    kit.batch(parent);
    const flow = falls(parent,kit);
    const graze = sauropod(parent,kit);
    const hunt = raptor(parent,kit);
    return seconds => {
        flow(seconds);
        graze(seconds);
        hunt(seconds);
    };
}
