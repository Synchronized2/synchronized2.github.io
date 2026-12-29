import {linkZ} from "./zootopia-roads.js?v=2";
import {group,box,ball,drum,rod} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=3";

const T=window.THREE;
const {abs,cos,sin,min,max,PI}=Math;

// Local +Z is forward on both family vehicles. Floats carry passengers
// facing the kerb, so their LONG dimension is local X. Project both
// footprints on all four axes, including the mirrors and the RV's rear.
export function carHull(h,x,z,yaw,rv){
    h.s=sin(yaw);h.c=cos(yaw);
    const offset=rv?-.245:0;
    h.x=x+offset*h.s;h.z=z+offset*h.c;
    h.length=rv?2.615:2.37;
    h.width=1.38;
    return h;
}
export function atFloat(h,f,pad=0){
    const dx=h.x-f.position.x,dz=h.z-f.position.z;
    if(abs(dx)>7+pad||abs(dz)>7+pad)return false;
    const u=cos(f.rotation.y),v=sin(f.rotation.y);
    const a=abs(u*h.c+v*h.s),b=abs(u*h.s-v*h.c);
    return abs(dx*u-dz*v)<2.84+pad+h.width*a+h.length*b &&
        abs(dx*v+dz*u)<1.85+pad+h.width*b+h.length*a &&
        abs(dx*h.c-dz*h.s)<h.width+pad+2.84*a+1.85*b &&
        abs(dx*h.s+dz*h.c)<h.length+pad+2.84*b+1.85*a;
}
export function atPerson(h,p,r=.52){
    const dx=p.x-h.x,dz=p.z-h.z;
    return abs(dx*h.c-dz*h.s)<h.width+r && abs(dx*h.s+dz*h.c)<h.length+r;
}

// One crossing warden, with articulated limbs. All road markings and lamps
// use shared geometry and materials. No texture download or NPC skeleton.
export function crossing(parent){
    const x=6.7,edge=5.81,ivory=0xfff2ce,ink=0x273953,orange=0xff7e29;
    const paint=group(parent,x,.114,linkZ);
    for(let j=-5;j<=5;j++)box(paint,ivory,0,0,.79*j,2.34,.018,.44);
    for(const side of [-1,1]){
        box(paint,ivory,side*2.32,0,side*-2.26,.23,.019,3.91);
        for(let i=0;i<3;i++){
            const u=side*(4.3+i*.47);
            box(paint,0xffc850,u,0,-side*2.24,.16,.018,.96);
        }
    }
    instanceParts(paint);
    const lights=new T.InstancedMesh(new T.BoxGeometry(.33,.021,.15),
        new T.MeshBasicMaterial({color:0x50deb6}),16);
    const matrix=new T.Matrix4();
    for(let i=0;i<16;i++)lights.setMatrixAt(i,matrix.makeTranslation(i%8*.67-2.35,.01,i<8?4.39:-4.39));
    paint.add(lights);

    const body=group(parent,x,0,linkZ-edge),jacket=group(body);
    body.name="斑马线行人";
    const skin=0xf5b083;
    ball(jacket,orange,0,1.01,0,.32,.414,.21);
    for(const y of [.86,1.1])drum(jacket,ivory,0,y,0,.325,.066).scale.z=.221;
    ball(jacket,skin,0,1.566,0,.352,.369,.335);
    ball(jacket,ink,0,1.663,-.101,.369,.306,.286);
    ball(jacket,orange,0,1.832,0,.387,.186,.387);
    ball(jacket,ink,0,1.783,.27,.356,.047,.24);
    ball(jacket,ivory,0,1.889,.358,.069);
    box(jacket,0x1b837c,0,1.008,-.213,.482,.462,.202);
    box(jacket,ivory,0,1.052,-.323,.284,.158,.028);
    const limbs=[];
    for(const side of [-1,1]){
        ball(jacket,ink,side*.139,1.576,.312,.033,.047,.032);
        ball(jacket,0xf37b6a,side*.21,1.479,.26,.056,.025,.025);
        const leg=group(body,side*.142,.729,0),arm=group(jacket,side*.321,1.225,0);
        ball(leg,ink,0,-.277,0,.129,.359,.125);
        ball(leg,0x26344d,0,-.623,.045,.135,.105,.191);
        box(leg,ivory,0,-.669,.062,.239,.055,.29);
        rod(arm,orange,[0,0,0],[side*.061,-.375,.035],.093);
        ball(arm,skin,side*.06,-.433,.049,.097,.107,.098);
        limbs.push({leg,arm,side});
    }
    instanceParts(jacket);
    let side=-1,cooldown=2.4,walking=false,pace=0;
    const p=body.position;
    function tick(dt,floats,walkers,h){
        if(!walking){
            cooldown-=dt;
            if(cooldown>0)return;
            // Never call a red light under a vehicle or invite someone to
            // walk into a stopped car. Wait for the crossing to clear first.
            if(h&&abs(h.x-x)<6.25&&abs(h.z-linkZ)<9.8)return;
            if(floats.some(f=>abs(f.position.x-x)<5.4))return;
            if(walkers.some(w=>abs(w.x-x)<.96&&abs(w.z-linkZ)<edge+1))return;
            walking=true;
            lights.material.color.setHex(0xff5437);
        }
        const next=p.z-side*min(1.81*dt,abs(linkZ-side*edge-p.z));
        if(walkers.some(w=>abs(w.x-x)<.85&&abs(w.z-next)<.85))return;
        const prev=p.z;
        p.z=next;
        if(h&&atPerson(h,p,.64)){p.z=prev;return;}
        body.rotation.y=side<0?0:PI;
        p.y=abs(next-linkZ)<4.91?.132:.018;
        pace+=dt*9;
        if(abs(next-(linkZ-side*edge))<.001){
            walking=false;side=-side;cooldown=12;pace=0;
            lights.material.color.setHex(0x50deb6);
        }
        for(const {leg,arm,side:b} of limbs){
            leg.rotation.x=sin(pace)*.44*b;
            arm.rotation.x=-sin(pace)*.51*b;
        }
        jacket.position.y=.038*abs(sin(pace));
    }
    return {tick,p,x,get active(){return walking;}};
}
