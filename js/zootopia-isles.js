import {east,linkZ,mainland,forestRoad} from "./zootopia-roads.js?v=2";
// The road normal orients every trailhead and both bridge guardrails.
import { instanceParts } from "./zootopia-art.js?v=3";
const T=window.THREE;
export const tau=Math.PI*2;
export const stops={garage:0,camp:.84,dino:2.82,cove:3.82,future:2.09,range:5.72,frost:5.14};
export function road(t,offset=0) {
    const a=83*Math.cos(t), b=122*Math.sin(t), n=Math.hypot(a,b);
    return {x:east-122*Math.cos(t)-offset*a/n,z:-83*Math.sin(t)-offset*b/n,yaw:Math.atan2(a,b),n};
}
export function relative(p,x,z) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    return {x:p.x+x*c+z*s,z:p.z+z*c-x*s};
}
export function ground(x,z,pad=0) {
    const u=Math.abs(x-east);
    if(u<21+pad){
        const gap=Math.abs(Math.abs(z)-83*Math.sqrt(1-(u/122)**2));
        if(gap<4.32-pad)return true;
        if(gap<5.55+pad)return false;
    }
    return mainland(x,z,.55+pad);
}
const shapes={
    box:new T.BoxGeometry(), ball:new T.SphereGeometry(1,12,8),
    gem:new T.IcosahedronGeometry(1,0), cone:new T.ConeGeometry(1,1,12),
    drum:new T.CylinderGeometry(1,1,1,14), rod:new T.CylinderGeometry(1,1,1,7)
};
// A subtle painted falloff on the shared meshes adds volume on phones
// without shadow maps. Instance colours multiply the same vertex tint.
export function shade(geometry) {
    const p=geometry.attributes.position, c=[];
    for(let i=0;i<p.count;i++) {
        const u=.83+.17*Math.min(1,p.getY(i)*1.45);
        c.push(u,u*.98+.014,.89*u+.086);
    }
    geometry.setAttribute("color",new T.Float32BufferAttribute(c,3));
    return geometry;
}
Object.values(shapes).forEach(shade);
const materials=new Map();
export function group(parent,x=0,y=0,z=0) {
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
export function part(g,shape,color,x,y,z,w,h=w,d=w) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.72,vertexColors:true}));
    const m=new T.Mesh(shapes[shape],materials.get(color));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.solid=true;
    g.add(m);return m;
}
export const box=(g,...v)=>part(g,"box",...v),ball=(g,...v)=>part(g,"ball",...v),
    drum=(g,...v)=>part(g,"drum",...v),cone=(g,...v)=>part(g,"cone",...v);
const up=new T.Vector3(0,1,0);
export function rod(g,col,a,b,r) {
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a));
    const m=part(g,"rod",col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,dir.length(),r);
    m.quaternion.setFromUnitVectors(up,dir.normalize());return m;
}
export function pine(g,x,z,s) {
    drum(g,0x865035,x,s*.27,z,s*.058,s*.54);
    for(let i=0;i<3;i++) cone(g,[0x276c58,0x398661,0x65a659][i],x,s*(.46+.175*i),z,s*(.29-.045*i),s*.48);
    drum(g,0x76ae66,x,-.034,z,s*.26,.076);
}
export function buildIsles(scene) {
    const cells=new Map(), chunks=[], pads={};
    const key=(x,z)=>Math.floor(x/10)*100+Math.floor(z/10);
    function block(x,z,r) {
        const b={x,z,r,enabled:true};
        for(let i=Math.floor((x-r-1)/10);i<=Math.floor((x+r+1)/10);i++)
            for(let j=Math.floor((z-r-1)/10);j<=Math.floor((z+r+1)/10);j++) {
                const k=i*100+j;
                if(!cells.has(k))cells.set(k,[]);
                cells.get(k).push(b);
            }
        return b;
    }
    function clear(x,z,pad=.4) {
        return ground(x,z,pad) && !cells.get(key(x,z))?.some(o=>o.enabled && (o.x-x)**2+(o.z-z)**2<(o.r+pad)**2);
    }
    const land=group(scene),sea=group(scene,east);
    // Offshore ridges stay beyond the playable shore.
    for(const side of [-1,1])for(let j=-3;j<=3;j++){
        if(side>0)cone(sea,0x528f85,side*245,14,44*j,35,45+17*Math.cos(j*4));
        cone(sea,0x6fa594,60*j,9,side*199,37,43+12*Math.sin(j*4));
    }
    for(const [id,t] of Object.entries(stops)) {
        const p=road(t,21), node=group(scene,p.x,0,p.z);
        node.rotation.y=p.yaw;
        const pos=(x,z)=>relative(p,x,z);
        pads[id]={...p,node,pos,block(x,z,r){const a=pos(x,z);return block(a.x,a.z,r);}};
        drum(node,0xf3d38c,0,-.03,0,14,.083,12);
        box(node,0xe9bf76,0,-.025,12,4.8,.07,10);
        const gantry=pads[id].gantry=group(node);
        for(const s of [-1,1]) {
            const x=s*3.35;
            drum(gantry,0x92513a,x,1.98,14,.16,4);
            box(gantry,0xffca52,x,3.61,14,.47,.55,.47);
            pads[id].block(x,14,.25);
        }
        const col={garage:0x166f80,camp:0xe17b35,dino:0x228761,cove:0xc2583e}[id]??0x3659a5;
        box(gantry,col,0,4.16,14,7.65,.58,.5);
        for(let i=-4;i<=4;i++) part(gantry,"gem",0xffedab,i*.72,4.18,14.26,i===0?.25:.115);
        // Low border planting and a ribbon of pennants frame each trailhead.
        for(let j=0;j<21;j++){
            const u=j/20, y=3.97-.62*Math.sin(Math.PI*u);
            cone(gantry,[0xff6c41,0x198894,0xffc23b,0xf2f4cb][j%4],(u-.5)*6.45,y,14,.163,.331).rotation.x=Math.PI;
            if(j)rod(gantry,0x703a2e,[(u-.55)*6.45,4.12-.62*Math.sin(Math.PI*(u-.05)),14],
                [(u-.5)*6.45,y+.15,14],.017);
        }
        instanceParts(gantry);
        for(let j=0;j<35;j++){
            const a=.31+j*.17, x=14.25*Math.sin(a),z=12.5*Math.cos(a);
            if(id==="dino" && z<0 || id==="camp"&&(Math.abs(x)<5.5||x<0&&z>7.3))continue;
            const color=id==="camp"?0x438b54:0x58a858;
            part(node,"gem",color,x,.18,z,.75,.41,.74);
            for(let k=-1;k<2;k++)ball(node,k?0xffae29:0xfff5ca,x+k*.27,.51,z+.18*Math.sin(j+k),.119);
            pads[id].block(x,z,.58);
        }
        instanceParts(node);
    }
    // Overlapping ribbons on each segment avoid cracks on the inside of bends.
    for(let i=0;i<256;i++) {
        const t=tau*i/256,p=road(t),len=p.n*tau/256;
        function strip(offset,width,y,h,color,l=len+.19) {
            const q=road(t,offset);
            box(land,color,q.x,y,q.z,l,h,width).rotation.y=p.yaw;
        }
        strip(0,10,.007,.065,0x596b75,len+.37);
        if(i%2===0)strip(0,.13,.049,.015,0xffde79,len*.89);
        for(const s of [-1,1]) {
            strip(s*4.46,.12,.049,.015,0xffefc7);
            if(Math.abs(p.x-east)<19.6) {
                strip(s*4.91,.21,.6,1.19,i%2?0xd74f39:0xf6ca62);
                strip(s*4.91,.23,1.24,.12,0xffe4a6);
            }
        }
    }
    for(const z of [-83,83]) for(const s of [-1,1]) {
        for(const h of [-1,1]) {
            box(land,0xb54538,east+h*13,5.8,z+s*5.13,.85,13,.85);
            if(h===1) for(let i=-12;i<12;i++) {
                const y=x=>2.8+.053*x*x;
                rod(land,0xf7ba47,[east+i,y(i),z+s*5],[east+i+1,y(i+1),z+s*5],.11);
                if(!(i%2)) rod(land,0xf5f0d0,[east+i,1,z+s*5],[east+i,y(i),z+s*5],.055);
            }
        }
        box(land,0xdf6540,east+s*13,10.3,z,.85,.83,11);
    }
    let seed=61;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for(let i=0;i<120;i++){
        const t=tau*i/120,p=road(t,7.31);
        if(!mainland(p.x,p.z,.5)||forestRoad(p.x,p.z,1.4)||p.x<235 && Math.abs(p.z-linkZ)<7 || Math.abs(p.x-east)<22 || Object.values(pads).some(o=>Math.hypot(o.x-p.x,o.z-p.z)<19))continue;
        drum(land,0x667064,p.x,.52,p.z,.108,1.03);
        drum(land,i%2?0xff7542:0xffda68,p.x,.92,p.z,.121,.35);
        block(p.x,p.z,.134);
    }
    instanceParts(land);
    for(let i=0;i<110;i++) {
        const x=28*rand()-14,z=rand()*320-160;
        if(!mainland(x+east,z))box(sea,0x90dfd7,x,-.458,z,.6+3*rand(),.04,.23);
    }
    instanceParts(sea);
    // Build and batch one forest cell at a time, only upon first approach.
    const trails=Object.values(pads);
    for(const side of [-1,1]) for(let i=0;i<5;i++)for(let j=0;j<8;j++) {
        const x=east+side*(37+i*37), z=j*37-130;
        const trees=[];
        for(let k=0;k<17;k++) {
            const a=x+(rand()-.5)*34,b=z+(rand()-.5)*34,h=3+rand()*6;
            if(!mainland(a,b,2)||forestRoad(a,b,2.1)||a<240&&Math.abs(b-linkZ)<7 || Math.abs(Math.hypot((a-east)/122,b/83)-1)<.125 || trails.some(p=>Math.hypot(a-p.x,b-p.z)<33))continue;
            trees.push([a,b,h,rand()]);block(a,b,.078*h);
        }
        chunks.push({x,z,trees});
    }
    // Sparse groves along the land route. Leave the bay and the roads clear.
    for(let j=0;j<10;j++){
        const x=113+36*j,trees=[];
        for(let i=0;i<17;i++){
            const a=x+rand()*32-16,b=32+(i%2?1:-1)*(8+rand()*11),h=3+rand()*4;
            if(a<155 || !mainland(a,b,2)||Math.abs(Math.hypot((a-east)/122,b/83)-1)<.13||
                trails.some(p=>Math.hypot(a-p.x,b-p.z)<23))continue;
            trees.push([a,b,h,rand()]);block(a,b,.078*h);
        }
        if(trees.length)chunks.push({x,z:32,trees});
    }
    function near(x,z) {
        for(const c of chunks) {
            const visible=Math.hypot(c.x-x,c.z-z)<92;
            if(!visible){if(c.node)c.node.visible=false;continue;}
            if(!c.node) {
                const g=c.node=group(scene);
                for(const [a,b,h,r] of c.trees) {
                    if(a<east && r<.78)pine(g,a,b,h);
                    else {
                        drum(g,0x784835,a,h*.35,b,h*.064,h*.7);
                        for(let k=0;k<3;k++)part(g,"gem",[0x438650,0x68ac50,0x9fc848][k],a+Math.cos(k*2)*h*.13,h*(.65+.11*k),b+Math.sin(k*2)*h*.15,h*.34,h*.29,h*.32);
                    }
                    for(let i=0;i<3;i++)part(g,"gem",i?0xffeb8e:0xff8e6c,a+.89+i*.22,.18,b+.76*Math.sin(i),.11,.17,.11);
                }
                instanceParts(g);
            }
            c.node.visible=true;
        }
        for(const p of trails)p.node.visible=Math.hypot(p.x-x,p.z-z)<108;
    }
    return {pads,clear,near};
}

export const cushions={boy:[.34,.198],father:[.136,.245],mother:[.182,.298],sister:[.425,.166]};
export function sit(actor,id,parent,x,y,z,yaw=0) {
    const root=actor.root,[lift,front]=cushions[id];
    parent.add(root);
    root.rotation.set(0,yaw,0);
    root.position.set(x+Math.sin(yaw)*front,y+lift-.54,z+Math.cos(yaw)*front);
}
export function seat(i) {return [i%2 ? -.57:.57,i<2?.51:-.77];}
export const picnicSeats=[[3.19,.53],[2.02,.53],[2.02,-1.58],[3.19,-1.58]];
// Sit in two tiers with the small riders in front for the family camera.
export function row(team,i) {
    const little=team.findIndex(r=>r.id==="sister");
    return little>1 ? (i===1?little:i===little?1:i) : i;
}
export function support(parent,i,id,x,y,z,floor,yaw=0) {
    const reach={boy:.196,father:.39,mother:.346,sister:.109}[id];
    const name="footrest-"+i;
    let step=parent.getObjectByName(name);
    if(!step){step=box(parent,0x32435a,0,0,0,.57,1,.411);step.name=name;}
    step.visible=true;
    step.scale.y=Math.max(.001,y-reach-floor-.006);
    step.position.set(x+.31*Math.sin(yaw),floor+step.scale.y*.5,z+.31*Math.cos(yaw));
    step.rotation.y=yaw;
}
export function clearSteps(parent) {
    for(const node of parent.children)if(node.name.startsWith("footrest-"))node.visible=false;
}
export function wheel(g,x,y,z,r) {
    const base=group(g,x,y,z), rim=group(base);
    base.rotation.x=-.62;
    rim.add(new T.Mesh(new T.TorusGeometry(r,.022,6,24),
        new T.MeshStandardMaterial({color:0x253545})));
    for(let i=0;i<3;i++) {
        const a=tau*i/3;
        rod(rim,0x4a5860,[0,0,0],[r*Math.sin(a),-r*Math.cos(a),0],.016);
    }
    ball(rim,0xffb638,0,0,0,.042,.042,.029);
    instanceParts(rim);
    return rim;
}
export function vehicle(scene,rv) {
    const root=group(scene),g=group(root),wheels=[],awning=group(root),boosters=[];
    const paint=rv?0x3eaaa5:0xff9941, cream=0xffefcb, tire=0x253545;
    const back=rv?-2.66:-1.95;
    drum(g,0x434f58,0,.067,0,1.48,.009,2.43);
    box(g,tire,0,.385,0,2.14,.192,3.99);
    box(g,paint,0,.52,0,2.27,.13,4.28);
    box(g,paint,0,1,1.71,2.31,.65,.97);
    box(g,cream,0,1.34,1.72,2.29,.06,.95);
    box(g,tire,0,.92,2.21,1.22,.41,.055);
    for(let j=-3;j<=3;j++)box(g,0x819097,j*.15,.92,2.25,.065,.33,.04);
    box(g,cream,0,.59,2.19,2.38,.14,.26);
    box(g,paint,0,1,(back-1.32)/2,2.3,.72,-back-1.32);
    box(g,cream,0,1.39,(back-1.32)/2,2.35,.10,-back-1.33);
    for(const side of [-1,1]) {
        box(g,paint,side*1.106,.867,-.06,.13,.64,3.07);
        box(g,cream,side*1.11,1.21,-.09,.14,.08,3.06);
        box(g,tire,side*1.125,.49,-.08,.25,.1,1.94);
        for(const z of [-1.42,1.38]) {
            const wheel=group(root,side*1.134,.459,z);
            drum(wheel,tire,0,0,0,.42,.31).rotation.z=Math.PI/2;
            drum(wheel,cream,side*.166,0,0,.253,.037).rotation.z=Math.PI/2;
            for(let i=0;i<5;i++)ball(wheel,tire,side*.19,.14*Math.sin(i*tau/5),.14*Math.cos(i*tau/5),.036);
            instanceParts(wheel);wheels.push(wheel);
        }
        drum(g,0xffed9e,.872*side,1.01,2.195,.178,.077).rotation.x=Math.PI/2;
        box(g,0xde4738,.91*side,.93,back,.27,.21,.09);
        for(const z of [-.77,.51]){
            box(g,tire,1.174*side,1.086,z-.27,.027,.047,.24);
            box(g,0xb65333,1.175*side,.935,z-.53,.025,.47,.021);
        }
        rod(g,tire,[side*1.04,1.29,1.28],[side*1.04,1.48,1.24],.062);
        box(g,tire,side*1.22,1.45,1.22,.24,.17,.1);
    }
    rod(g,tire,[-1.06,1.48,1.24],[1.06,1.48,1.24],.034);
    for(let i=0;i<4;i++) {
        const [x,z]=seat(i);
        const bench=group(root,x,i>=2?.18:0,z);
        // The seat reference is under the pelvis. Even the smallest rider's
        // shins start 11 cm forward of it. Keep that volume open to the floor.
        box(g,tire,x,i>=2?.775:.68,z-.13,.52,i>=2?.42:.22,.241);
        const booster=box(root,0xf9ba49,x,1,z-.105,.64,.17,.39);
        booster.visible=false;boosters.push(booster);
        box(bench,0x783d2c,0,.84,-.13,.85,.17,.415);
        box(bench,0xf5cb85,0,.94,-.115,.82,.11,.41);
        box(bench,0xb45b3d,0,1.246,-.359,.82,.62,.112);
        box(bench,0x96452e,0,1.59,-.385,.46,.16,.12);
        instanceParts(bench);
    }
    const steering=wheel(g,.57,1.407,.752,.136);
    rod(g,tire,[.57,1.405,.752],[.57,1.22,1.32],.037);
    box(g,tire,0,1.31,1.27,.41,.26,.09);
    box(g,0x6ce5ed,0,1.31,1.217,.337,.174,.018);
    for(const side of [-1,1]) {
        // Wheel arches, step boards, contrasting belt line and lamps.
        for(const z of [-1.42,1.38])for(let j=-3;j<4;j++) {
            const a=j*.4;
            box(g,tire,side*1.181,.46+.49*Math.cos(a),z+.49*Math.sin(a),.235,.091,.209).rotation.x=a;
        }
        box(g,cream,1.183*side,.746,-.055,.048,.082,1.87);
        box(g,0xc3392f,side*.91,.995,back-.052,.314,.22,.065);
        box(g,0xffb343,side*.91,1.109,back-.056,.314,.055,.068);
        box(g,tire,side*.83,.539,back-.017,.74,.186,.26);
        box(g,tire,side*.91,1,2.198,.437,.42,.039);
        box(g,0xffb441,side*.89,.739,2.213,.222,.082,.058);
        for(const z of [-.81,.45]) {
            box(g,cream,side*1.195,1.07,z-.231,.04,.041,.226);
            if(z>0)box(g,tire,side*1.207,1.492,1.159,.197,.106,.03);
        }
    }
    box(g,cream,0,.636,back-.081,.572,.186,.057);
    for(let i=-2;i<=2;i++)box(g,tire,i*.085,.636,back-.113,.041,.094,.012);
    if(rv) {
        box(g,cream,0,1.89,-2.04,2.32,1.04,1.22);
        box(g,0x325968,0,1.94,-2.66,1.68,.64,.04);
        for(const s of [-1,1]) box(g,0x325968,s*1.165,1.9,-2.01,.035,.63,.89);
        for(const s of [-1,1]) {
            box(g,cream,s*.901,1.924,-2.698,.106,.878,.071);
            box(g,cream,s*1.185,1.927,-2.031,.055,.73,.066);
            if(s===1)for(const y of [1.56,2.291])box(g,cream,0,y,-2.688,1.91,.081,.061);
            for(let i=0;i<3;i++)box(g,0xfd9d47,s*(.52+i*.119),1.94,-2.711,.107,.602,.064);
            rod(g,tire,[s*.99,2.51,-2.57],[s*.99,2.51,-1.41],.046);
            for(const z of [-2.55,-1.45])rod(g,tire,[s*.99,2.54,z],[-s*.99,2.54,z],.038);
        }
        box(g,0x285678,0,2.534,-2,1.77,.064,.92);
        for(let j=-4;j<=4;j++)box(g,0xb4e3de,j*.201,2.57,-2,.016,.018,.93);
        box(g,paint,0,2.44,-2,2.4,.16,1.39);
        for(let i=0;i<12;i++)box(awning,i%2?cream:0xfaad46,2.52,2.28,-2.32+i*.33,2.81,.07,.333).rotation.z=-.09;
        for(const z of [-2.3,1.3])drum(awning,cream,3.89,1.07,z,.041,2.12);
        box(awning,0xd97442,2.63,.057,-.6,2.51,.028,3.7);
        for(let i=-2;i<3;i++)box(awning,cream,2.63,.074,-.6+i*.7,2.45,.01,.074);
        box(awning,0xf8c56e,2.6,.716,-.53,1.98,.092,1);
        for(const [x,z] of picnicSeats) {
            const s=z>0?1:-1;
            box(awning,cream,x,.451,z+s*.101,.67,.108,.374);
            drum(awning,tire,x,.235,z+s*.101,.112,.341);
            drum(awning,cream,x,.778,-.53+s*.265,.172,.029);
            ball(awning,s===1?0xed703a:0x78b74c,x,.854,-.53+s*.265,.101);
        }
        for(const x of [1.88,3.28])box(awning,0x985437,x,.373,-.53,.096,.621,.64);
        for(let j=0;j<12;j++) {
            const z=-2.32+j*.33;
            ball(awning,j%2?cream:0xfaad46,3.91,2.113,z,.059,.145,.167);
            if(j%2)ball(awning,0xffdd87,3.881,1.92,z,.063);
        }
        for(const [x,z] of picnicSeats) {
            const k=z>0?1:-1;
            box(awning,0x168a86,x,.701,z+k*.309,.673,.564,.068);
            box(awning,cream,x,.956,z+k*.309,.683,.062,.082);
            drum(awning,0xb96338,x-.276,.848,-.53+k*.205,.073,.168);
            drum(awning,cream,x-.276,.935,-.53+k*.205,.077,.02);
        }
        instanceParts(awning);
    } else {
        drum(g,tire,0,1.15,back-.08,.42,.26).rotation.x=Math.PI/2;
        drum(g,cream,0,1.15,back-.22,.245,.04).rotation.x=Math.PI/2;
    }
    instanceParts(g);
    awning.visible=false;
    return {root,wheels,awning,boosters,steering};
}
