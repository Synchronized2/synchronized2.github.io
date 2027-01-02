import {atFloat,atPerson,crossing} from "./zootopia-traffic.js?v=2";
import { linkZ, townClear } from "./zootopia-roads.js?v=2";
import { shade, group, box, ball, cone, drum, rod, sit, seat, tau, row, support, clearSteps } from "./zootopia-isles.js?v=6";
import { instanceParts } from "./zootopia-art.js?v=5";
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
// Petals and trim cover only a few pixels on a phone. Keep the full
// round mesh on balloons, passengers and the big themed ornaments.
const trim=shade(new T.SphereGeometry(1,8,5));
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
    {
        for (let j = 0; j < 4; j++) {
            const [x, z] = seat(j);
            box(f, blue, x, 1.145 + (j > 1 ? 0.195 : 0), z - 0.142, 0.82, j > 1 ? 0.9 : 0.51, 0.423);
            const back=1.41+(j>1?.39:0);
            box(f,blue,x,back,z-.4,.84,.96,.14);
            box(f,cream,x,back+.48,z-.4,.87,.061,.15);
            box(f,c,x,back,z-.482,.69,.79,.043);
            partStar(f,x,back+.09,z-.52,.16);
            box(f,c,x,back+.11,z-.317,.69,.61,.049);
        }
    }
    // The floats share a real tiered seating deck. The themed pieces
    // live outside the seats, so there is no prop swap when someone boards.
    if(i===0){
        for (const side of [-1, 1])
            for (let j = 0; j < 3; j++) {
                const x = side * (1.6 + 0.41 * j),
                    y = 3.6 + 0.42 * cos(4 * j);
                rod(f, cream, [side * 1.68, 0.88, -1], [x, y, -1], 0.022);
                ball(f, paint[(j + 2) % 5], x, y, -1, 0.384, 0.53, 0.384);
            }
    } else {
        for(const side of [-1,1]){
            const ornament=group(f,side*1.79,.62,-.59);
            ornament.scale.set(i===1?.249:.45,.54,.46);
            if (i === 1) {
                for(let j=-1;j<=1;j++){
                    rod(ornament,0x338756,[0,.82,0],[j*1.57,j?2:3.7,0],.106);
                    ball(ornament,0x59bb52,j*.714,1.621,0,.298,.64,.149).rotation.z=-j*.72;
                }
                for (let j = -1; j <= 1; j++) flower(ornament, j * 1.57, j ? 2 : 3.7, 0, paint[j + 2], j ? 0.68 : 1.05);
            } else if (i === 2) {
                drum(ornament, cream, 0, 2.44, 0, 0.92, 3.1);
                cone(ornament, paint[0], 0, 4.94, 0, 0.96, 2);
                ball(ornament, blue, 0, 3, 0.9, 0.45, 0.45, 0.12);
                for (const b of [-1, 1]) cone(ornament, paint[0], b * 1.07, 1.79, 0, 0.6, 1.87);
            } else {
                ball(ornament, cream, 0, 2.22, 0, 1.25, 1.46, 1.03);
                ball(ornament, cream, 0, 3.6, 0.21, 1.2, 1.12, 1.03);
                for (const b of [-1, 1]) {
                    ball(ornament, cream, b * 0.56, 5, 0, 0.35, 1.12, 0.291).rotation.z = -b * 0.22;
                    ball(ornament, paint[0], b * 0.56, 5, 0.18, 0.2, 0.84, 0.155).rotation.z = -b * 0.22;
                    ball(ornament, 0x272336, b * 0.45, 3.6, 1.16, 0.135);
                }
                ball(ornament, paint[0], 0, 3.26, 1.21, 0.153);
                for(const b of [-1,1]){
                    ball(ornament,0xff948c,b*.667,3.347,1.034,.196,.115,.094);
                    ball(ornament,0xffffff,b*.473,3.651,1.29,.039);
                    ball(ornament,paint[0],b*.253,2.634,1.046,.304,.202,.12);
                    ball(ornament,cream,b*.882,2.18,.568,.346,.59,.394).rotation.z=-b*.521;
                }
                ball(ornament,blue,0,2.621,1.145,.144);
            }
            instanceParts(ornament);
        }
    }
    for(let k=-3;k<=3;k++) {
        const x=k*.66;
        rod(f,cream,[x-.33,1.16,1.57],[x+.33,1.16,1.57],.021);
        cone(f,paint[(k+4+i)%5],x,1.045,1.57,.125,.25).rotation.x=PI;
    }
    for(const x of [-1.98,1.98])rod(f,cream,[x,.85,1.57],[x,1.23,1.57],.046);
    // A single instanced strip of marquee bulbs stays readable at night.
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(.063,6,4),
        new T.MeshBasicMaterial({color:0xffef9e}),28);
    const matrix=new T.Matrix4();
    for(let j=0;j<28;j++)bulbs.setMatrixAt(j,matrix.makeTranslation(
        (j%14-6.5)*.36,1.022,j<14?1.68:-1.68));
    f.add(bulbs);
    for(const m of f.children){
        if(m.geometry?.type==="SphereGeometry"&&m.userData.solid&&
            Math.max(m.scale.x,m.scale.y,m.scale.z)<.28)m.geometry=trim;
    }
    instanceParts(f);
    return f;
}

// Two lanes of the existing 9.9 m carriageway north of the castle. Distance
// along the centreline, rather than a frame counter, keeps the convoy spaced.
const radius=2.21, bend=PI*radius, speed=3.9;
const names=["彩虹气球","向日葵","小火箭","棉花兔"];
const clamp=T.MathUtils.clamp;
function onRoad(f,d,west,east){
    const length=east-west;
    let x,z,yaw;
    if(d<length){
        x=east-d;z=-radius;yaw=PI;
    }else if((d-=length)<bend){
        yaw=PI+d/radius;x=west+radius*sin(yaw);z=radius*cos(yaw);
    }else if((d-=bend)<length){
        x=west+d;z=radius;yaw=0;
    }else{
        yaw=(d-length)/radius;x=east+radius*sin(yaw);z=radius*cos(yaw);
    }
    f.rotation.y=yaw;
    f.position.set(x,.104,linkZ+z);
}
function touches(f,x,z,pad){
    const u=x-f.position.x,v=z-f.position.z,a=f.rotation.y;
    return Math.abs(u*cos(a)-v*sin(a))<2.78+pad &&
        Math.abs(u*sin(a)+v*cos(a))<1.82+pad;
}

export function festival(outside){
    const root=group(outside);
    root.name="风铃公路 · 花车巡游";
    const zebra=crossing(root);
    // Build just the balloon and rabbit floats, each with four family seats.
    const floats=[0,3].map(i=>{
        const f=float(root,i);
        f.name=names[i];
        return f;
    });
    // Mark the north pavement without adding posts to the crossing.
    const verge=group(root);
    for(let i=-21;i<=21;i++){
        box(verge, i%2?0xffdda4:0xffecc2,i,-.015,linkZ-6.21,.998,.047,2.53);
        box(verge,paint[(i+21)%5],i,.05,linkZ-5.02,.98,.087,.145);
        if(i%4===0){
            const tile=group(verge,i,.014,linkZ-7.08);
            tile.rotation.x=-PI/2;tile.scale.z=.064;
            flower(tile,0,0,0,paint[(i+21)%5],.22);
            instanceParts(tile);
        }
    }
    instanceParts(verge);
    const left=-18.4,right=21;
    let west=left,east=right,lap=0,phase=0,hold=0,riding=null,leaving=false;
    let team=[],stop=null,brake=0;
    function place(){
        floats.forEach((f,i)=>{if(!f.knocked)onRoad(f,(phase+i*lap/floats.length)%lap,west,east);});
    }
    function knockout(f,dx,dz,power=10.5){
        if(!f||f.knocked)return false;
        const n=Math.hypot(dx,dz)||1;
        f.knocked={t:0,vx:dx/n*power,vz:dz/n*power,vy:5.1,lift:0};
        return true;
    }
    function animateKnockout(f,dt){
        const k=f.knocked;
        if(!k)return false;
        k.t+=dt;k.vy-=15.2*dt;k.lift=Math.max(0,k.lift+k.vy*dt);
        f.position.x+=k.vx*dt;f.position.z+=k.vz*dt;
        f.position.y=.104+k.lift;f.rotation.x+=dt*7.5;f.rotation.z+=dt*5.4;
        if(k.t>=1.08){f.knocked=null;f.position.y=.104;f.rotation.x=0;f.rotation.z=0;place();}
        return true;
    }
    // A car left in the avenue keeps its parking place. Turn back before it.
    function route(car){
        const occupied=car && Math.abs(car.z-linkZ)<9 && Math.abs(car.x)<32;
        const l=occupied&&car.x<=0?Math.max(left,car.x+9):left;
        const r=occupied&&car.x>0?Math.min(right,car.x-9):right;
        if(l===west&&r===east&&lap)return;
        west=l;east=r;
        lap=2*(east-west+bend);
        phase=(east-west)*.56;
        place();
    }
    route(null);
    function blocked(x,z,pad=.4){
        return root.visible && (Math.hypot(x-zebra.x,z-zebra.p.z)<pad+.39 ||
            Math.abs(z-linkZ)<6 && floats.some(f=>!f.knocked&&touches(f,x,z,pad)));
    }
    function curb(p){
        return p.x>=west+1 && p.x<=east-1 && Math.abs(p.x)<=21 &&
            Math.abs(p.z-linkZ)>=5 && Math.abs(p.z-linkZ)<=8.5;
    }
    function nearby(p){
        if(!curb(p))return null;
        return floats.find(f=>Math.abs(f.position.x-p.x)<3.25 &&
            Math.sign(f.position.z-linkZ)===Math.sign(p.z-linkZ) && Math.abs(sin(f.rotation.y))<.04);
    }
    function watch(){
        // Meet a passing float on the pavement, never move the convoy.
        // Half a lap apart, both floats can be turning at once. Wait just
        // beyond the eastern bend in that case, letting the next one arrive.
        const f=floats.find(f=>f.position.z<linkZ&&Math.abs(sin(f.rotation.y))<.04);
        const low=Math.max(-20,west+1),high=Math.min(20,east-1);
        const target=f?.position.x??east-2;
        let x=clamp(f?target-1.45:target,low,high);
        if(Math.abs(x-zebra.x)<2.96){
            const before=zebra.x-3,after=zebra.x+3;
            x=before<low||after<=high&&target>zebra.x?after:before;
        }
        const point={x,z:linkZ-6.05};
        if(nearby(point))hold=2.8;
        return point;
    }
    function board(f,people){
        if(riding||!floats.includes(f))return false;
        riding=f;hold=.85;leaving=false;
        clearSteps(f);
        team=people.map(({actor,id},i)=>{
            const parent=actor.root.parent,slot=row(people,i);
            const [x,z]=seat(slot),y=slot>1?1.79:1.4;
            support(f,i,id,x,y,z,.89);
            sit(actor,id,f,x,y,z);
            actor.root.visible=true;
            return {actor,id,parent};
        });
        return true;
    }
    function release(){
        const q=stop;
        for(const {actor,parent} of team)parent.add(actor.root);
        clearSteps(riding);
        riding=null;team=[];leaving=false;hold=2.5;stop=null;
        return q;
    }
    // Reserve a straight, walkable stretch of verge before braking. The exit
    // point is ahead of the current wheelbase, never on the inside of a bend.
    function planExit(clear){
        const side=cos(riding.rotation.y);
        if(Math.abs(side)<.99999)return;
        const x=riding.position.x+side*1.6,z=linkZ+side*6.05;
        if(x<west+1||x>east-1||Math.abs(x)>20)return;
        // Behind the castle only a few gaps between the gardens can fit
        // the entire party and a spectator camera.
        if(side>0&&(x<7||x>15)||Math.abs(x-zebra.x)<2.96)return;
        for(const dx of [-1.6,-.8,0,.8,1.6])for(const dz of [0,.95,1.86])
            if(!clear(x+dx,z+side*dz)||!townClear(x+dx,z+side*dz,.38))return;
        stop={x,z};brake=1.6;
    }
    // Reserve the turning arc for whoever got there first. A car joining
    // the avenue waits before the turn, a float still on the straight
    // waits before swinging across a car already committed to the merge.
    function mergeConflict(h,pad){
        const side=h.x<0?-1:1,edge=side<0?west:east;
        const entry=side*(h.x-edge);
        if(entry<7.82||entry>9.08+pad||Math.abs(h.z-linkZ)>4.8)return false;
        return floats.some(f=>!f.knocked&&side*(f.position.x-edge)>-7.6 &&
            (side*(f.position.z-linkZ)>=0 || Math.abs(sin(f.rotation.y))>.01));
    }
    function hazard(h,dir=0,pad=.12){
        if(Math.abs(h.z-linkZ)>11||Math.abs(h.x)>36)return "";
        if(!h.familyCar&&atPerson(h,zebra.p,.51+pad))return "礼让行人";
        const dx=zebra.x-h.x;
        if(!h.familyCar && zebra.active && Math.abs(h.z-linkZ)<6.1 && (dir===0||dir*h.s*dx>0) &&
            Math.abs(dx)<h.length+2.52+pad)return "礼让行人";
        if(floats.some(f=>!f.knocked&&atFloat(h,f,pad)))return "礼让花车";
        if(dir*h.s*h.x<0 && mergeConflict(h,pad))return "花车转弯";
        return "";
    }
    function yieldToCar(h){
        if(!h||Math.abs(h.z-linkZ)>9||Math.abs(h.x)>32)return false;
        const side=h.x<0?-1:1,edge=side<0?west:east;
        const entry=side*(h.x-edge);
        for(const f of floats){
            if(!f.knocked&&atFloat(h,f,h.familyCar ? .13 : .22))return true;
            if(f.knocked)continue;
            const along=side*(f.position.x-edge);
            if(entry<7.82&&entry>-5.7 && Math.abs(h.z-linkZ)<4.95 &&
                side*(f.position.z-linkZ)>0 && along>-1.96 && along<-.82 &&
                side*(h.z-linkZ)<0 && side*h.s<-.58)return true;
        }
        return false;
    }
    function tick(dt,walkers,clear,car){
        // Give spectators a broad boarding window even on slower devices.
        const passing=walkers.length&&nearby(walkers[0]);
        if(hold>0){
            zebra.tick(dt,floats,walkers,car?.familyCar?null:car);
            hold=Math.max(0,hold-dt);return;
        }
        // Small sweeps prevent a slow frame tunnelling through a pedestrian.
        while(dt>1e-6){
            if(leaving&&!stop)planExit(clear);
            const h=Math.min(.05,dt),old=phase;
            zebra.tick(h,floats,walkers,car?.familyCar?null:car);
            const turn=Math.abs(sin((riding||floats[0]).rotation.y));
            const step=stop?Math.min(brake,h*Math.sqrt(9*brake)):h*(passing?1.04:speed)/(1+.84*turn);
            phase=(phase+step)%lap;
            for(const f of floats)animateKnockout(f,h);
            place();
            if(yieldToCar(car) || floats.some(f=>!f.knocked&&(
                zebra.active && Math.abs(f.position.x-zebra.x)<5.18 ||
                walkers.some(p=>touches(f,p.x,p.z,.51))))){
                phase=old;place();
                if(dt>h)zebra.tick(dt-h,floats,walkers,car?.familyCar?null:car);
                return;
            }
            if(stop && (brake-=step)<.0001)return release();
            dt-=h;
        }
    }
    function camera(eye,aim,aspect,yaw,tilt,zoom,close){
        const p=riding.position,a=riding.rotation.y;
        const d=(close?(aspect<.85?8.25:6.4):(aspect<.85?11.9:10.8))*clamp(zoom,.84,1.32);
        const angle=a+clamp(yaw,-1.19,1.19)+(close?0:.49);
        const lift=clamp(tilt+(close?.045:.26),.22,1.1);
        aim.set(p.x,close?2.13:1.86,p.z);
        eye.set(p.x+d*sin(angle)*cos(lift),aim.y+d*sin(lift),p.z+d*cos(angle)*cos(lift));
        // The south lane is tight against the castle, houses and trees.
        // Raise the camera instead of passing through the skyline.
        const tree=Math.min(Math.abs(eye.x+14),Math.abs(eye.x-2),Math.abs(eye.x+19));
        const edge=linkZ+5.16-2.53*(1-T.MathUtils.smoothstep(tree,1.7,5.3));
        if(eye.z>edge){
            const over=eye.z-edge;
            eye.y=Math.hypot(eye.y,over+2);
            eye.z=edge;
            eye.x+=cos(angle)*over*.52;
        }
    }
    return {root,floats,zebra,hazard,route,blocked,curb,nearby,watch,board,tick,camera,knockout,
        get riding(){return riding;},get leaving(){return leaving;},
        requestExit(){if(riding){leaving=true;hold=0;}},
        pose(i,t){return {outing:true,wave:sin(t*2+i*1.8)>.03,look:.35*sin(t*1.2+i*1.35)};}
    };
}
