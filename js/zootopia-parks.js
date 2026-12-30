import {sizeCabin} from "./zootopia-seats.js?v=1";
import { instanceParts } from "./zootopia-art.js?v=5";
import { buildRailway } from "./zootopia-rail.js?v=5";

const T = window.THREE;
const tau = Math.PI*2;
const gold=0xffb534, coral=0xdb4d42, pink=0xf281a3, cream=0xffe9bb;
const teal=0x167d83, ink=0x1d445a, violet=0x7458ba, wood=0x88472b;
const sweets = [coral,gold,teal,pink,violet,0x6eb74c];

// Park origin and boarding point are separate so all entrances face a clear path.
export const parks = {
    coaster: {name:"赤岩过山车", action:"坐过山车", cx:-51, cz:-38, entry:16, color:"#ad4b2e", radius:22},
    cups: {name:"糖果茶杯", action:"转茶杯", cx:0, cz:-52, entry:7, color:"#be4972", radius:15},
    rocket: {name:"星环飞船", action:"登上飞船", cx:53, cz:-43, entry:8, color:"#5855a9", radius:16},
    pirate: {name:"灯塔海盗船", action:"坐海盗船", cx:65, cz:20, entry:5, color:"#177295", radius:19},
    balloon: {name:"风车花田", action:"乘热气球", cx:-62, cz:41, entry:3.1, color:"#b77420", radius:17},
    jungle: {name:"雨林小火车", action:"坐小火车", cx:6, cz:64, entry:-15.1, color:"#337755", radius:22}
};
for (const park of Object.values(parks)) {
    park.ride = true;
    park.x=park.cx;
    park.z=park.cz+park.entry;
}

export const trails = [
    [[-16,5.3],[-22,4.2],[-30,-6],[-42,-15],[-51,-22]],
    [[-51,-22],[-34,-28],[-19,-34],[0,-45],[24,-36],[42,-30],[53,-35]],
    [[-1,4.1],[3.8,1.8],[5.6,-11],[4,-25],[0,-45]],
    [[12,3.72],[18,4.3],[28,-1],[37,-16],[53,-35]],
    [[53,-35],[69,-24],[78,-3],[76,14],[72,24],[65,25]],
    [[28,-1],[39,3],[44,18],[51,27],[65,25]],
    [[65,25],[51,35],[28,43],[6,48.9],[-22,40],[-47,46],[-62,44.1]],
    [[0,20],[0,26],[-3,38],[6,48.9]],
    [[-62,44.1],[-72,33],[-77,12],[-73,-12],[-62,-19],[-51,-22]],
    [[-62,44.1],[-45,34],[-31,29],[-24,17],[-22,4.2]]
];

function craft(kit,parent) {
    const part=(...args)=>kit.mesh(parent,...args);
    const group=(...args)=>kit.group(parent,...args);
    const orb=(c,x,y,z,r,h=r,d=r)=>part("bud",c,x,y,z,r,h,d);
    const box=(c,x,y,z,w,h,d,cast=false)=>part("box",c,x,y,z,w,h,d,cast);
    const drum=(c,x,y,z,r,h,cast=false)=>part("cylinder",c,x,y,z,r,h,r,cast);
    const rod=(a,b,r,c)=>kit.bar(parent,a,b,r,c);
    const rim=(color,x,y,z,r,t)=>part(new T.TorusGeometry(r,t,6,40).rotateX(Math.PI/2),color,x,y,z,1,1,1);
    const lathe=(color,profile,x,y,z,start=0,span=tau,steps=28)=>{
        const geom=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),steps,start,span);
        return part(geom,color,x,y,z,1,1,1,true);
    };
    return {group,part,orb,box,drum,rod,rim,lathe};
}

function signboard(root,kit,title,x,y,z,yaw) {
    const canvas=document.createElement("canvas");
    canvas.width=512;
    canvas.height=116;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#224943";
    ctx.fillRect(0,0,512,116);
    ctx.strokeStyle="#ffcf76";
    ctx.lineWidth=5;
    ctx.strokeRect(7,7,498,102);
    ctx.fillStyle="#fff0ce";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font='bold 65px "Microsoft YaHei", sans-serif';
    ctx.fillText(title,256,59);
    const map=new T.CanvasTexture(canvas);
    map.encoding=T.sRGBEncoding;
    const sign=kit.group(root,x,0,z);
    sign.rotation.y=yaw;
    const {part,orb,box}=craft(kit,sign);
    for(const s of [-1,1]){
        box(wood,s*1.74,y*.5,0,.13,y+.51,.13);
        orb(gold,s*1.74,y+.55,0,.13);
    }
    box(wood,0,y,0,4.42,1.1,.158);
    part(new T.PlaneGeometry(4.26,.966),new T.MeshStandardMaterial({map}),0,y,.083,1,1,1);
    instanceParts(sign);
}

function teacups(root,kit,glow) {
    const {drum,group,rim,orb,lathe,part,rod}=craft(kit,root);
    drum(0xd76585,0,.153,0,5.23,.31);
    drum(cream,0,.325,0,5.18,.09);
    rim(gold,0,.321,0,5.17,.066);
    for(let i=0;i<46;i++)orb(i%2?teal:pink,5.21*Math.sin(i*tau/46),.15,5.21*Math.cos(i*tau/46),.103);
    const turn=group();
    const c=craft(kit,turn);
    c.orb(pink,0,1.73,0,1.38,1.25,1.38);
    c.drum(cream,0,2.69,0,.916,.176);
    c.orb(teal,0,2.79,0,.89,.315,.89);
    c.orb(gold,0,3.2,0,.183);
    c.part(new T.TorusGeometry(.66,.137,9,28),pink,1.21,1.91,0,1,1,1);
    c.rod([-.87,1.41,0],[-1.94,2.52,0],.23,pink);
    c.drum(cream,-1.94,2.52,0,.325,.134);
    const cups=[];
    for(let i=0;i<6;i++){
        const a=i*tau/6;
        const cup=c.group(Math.sin(a)*3.68,.389,Math.cos(a)*3.68);
        const m=craft(kit,cup);
        m.drum(sweets[i],0,.063,0,1.27,.127);
        m.drum(cream,0,.147,0,1.18,.069);
        m.lathe(sweets[i],[[.02,.15],[.61,.18],[.93,.43],[1,.84],[1.01,.978],[.91,.98],[.80,.45],[.45,.31],[0,.31]],0,0,0);
        m.rim(gold,0,.974,0,.979,.056);
        m.drum(0x8a4b3e,0,.368,0,.733,.141);
        m.part(new T.TorusGeometry(.312,.073,6,24),cream,1.12,.638,0,1,1,1);
        for(let j=0;j<14;j++)m.orb(cream,.982*Math.sin(j*tau/14),.711,.982*Math.cos(j*tau/14),.065);
        for (let j=0;j<7;j++) {
            const a=(j+.25)*tau/7;
            m.orb(gold,.917*Math.sin(a),.531,.917*Math.cos(a),.048);
            m.orb(cream,.994*Math.sin(a),.86,.994*Math.cos(a),.049,.073,.049);
        }
        instanceParts(cup);
        cups.push(cup);
    }
    for(let i=0;i<13;i++){
        const a=i*.338-1.96,r=i%2?10:13;
        const x=r*Math.sin(a),z=-r*Math.cos(a),h=2.4+i%4;
        rod([x,0,z],[x,h,z],.131,cream);
        part(new T.TorusGeometry(.876,.34,10,24),sweets[i%6],x,h,z,1,1,1);
        for (let j=0;j<9;j++)orb(cream,x+.868*Math.sin(j*.698),h+.868*Math.cos(j*.698),.338,.084);
    }
    for(const [x,z] of [[-6,-6],[0,-10],[7,-8]]){
        const h=x===0?7:4;
        for (let j=0;j<3;j++) {
            const r=2.63-j*.53,y=h*j/3;
            drum(j%2?pink:0xffb482,x,y+h/6,z,r,h/3,true);
            drum(cream,x,y+h/3,z,r+.08,.28);
            for(let i=0;i<18;i++)orb(i%2?cream:coral,x+r*Math.sin(i*tau/18),y+h/3,z+r*Math.cos(i*tau/18),.21,.227,.21);
        }
        orb(coral,x,h+.531,z,.61);
        rod([x,h+1,z],[x+.276,h+1.6,z],.075,0x49844c);
    }
    const seats = [];
    const bowl=craft(kit,cups[0]);
    for (let i=0;i<4;i++) {
        const a=tau*i/4, x=Math.sin(a), z=Math.cos(a);
        const mount=bowl.group(x*.59,.804,z*.59);
        mount.rotation.y=a+Math.PI;
        seats.push(mount);
        bowl.part("rounded",cream,x*.633,.642,z*.633,.604,.324,.29).rotation.y=a;
    }
    bowl.drum(wood,0,.732,0,.048,.588);
    bowl.rim(gold,0,1.026,0,.143,.027);
    instanceParts(cups[0]);
    for (const cup of cups) sizeCabin(cup,cup===cups[0]?seats:[],1.2);
    return {seat:seats[0],seats,seconds:18, sample(t){
        turn.rotation.y=t*tau*2;
        cups.forEach((cup,i)=>cup.rotation.y=-t*tau*(i%2?2:3)+i*tau/6);
    }};
}

function rockets(root,kit,glow) {
    const {drum,orb,group,part,rim}=craft(kit,root);
    drum(ink,0,.1,0,6.51,.2);
    for (const r of [2.2,4.7,6.4]) rim(glow,0,.24,0,r,.057);
    drum(violet,0,4.24,0,.82,8.46,true);
    for(let i=0;i<8;i++) drum(i%2?teal:cream,0,i+.52,0,.86,.186);
    orb(0x6b8dee,0,10,0,2.1);
    part(new T.TorusGeometry(2.996,.339,6,40),gold,0,10,0,1,1,.27).rotation.x=1.18;
    orb(glow,1.54,12.4,0,.43);
    const hub=group();
    const arms=craft(kit,hub);
    let seat;
    const seats = [];
    for (let i=0;i<6;i++){
        const a=i*tau/6, x=5.12*Math.sin(a), z=5.12*Math.cos(a);
        arms.rod([0,0,0],[x,0,z],.098,teal);
        arms.rod([0,.61,0],[x,0,z],.046,cream);
        const rocket=arms.group(x,.12,z);
        rocket.rotation.y=a+Math.PI/2;
        const m=craft(kit,rocket);
        const color=sweets[i];
        m.orb(cream,0,.182,0,.575,.555,1.367);
        m.orb(color,0,.173,.917,.469,.456,.791);
        m.orb(ink,0,.57,-.18,.419,.157,.53);
        m.orb(teal,0,.516,.569,.451,.228,.259);
        m.orb(color,0,.603,-1.047,.096,.61,.393);
        for(const s of [-1,1]){
            m.orb(color,s*.54,.14,-.657,.537,.081,.528);
            m.orb(gold,s*.523,.205,.27,.068,.184,.18);
        }
        m.orb(glow,0,.191,-1.44,.192,.194,.439);
        m.part("rounded",ink,0,.871,-.244,.633,.392,.415);
        m.part("rounded",0x9f4936,0,1.124,-.27,.689,.156,.342);
        m.part("rounded",ink,0,1.255,-.491,.627,.461,.115);
        for(const s of [-1,1]){
            m.orb(ink,s*.965,.136,-.717,.072,.082,.31);
            m.orb(glow,s*.965,.136,-.977,.062,.059,.109);
            for(let j=0;j<3;j++) m.orb(cream,s*.561,.227,.021-j*.161,.033);
        }
        const mountSeat = m.group(0,1.202,-.194);
        seats.push(mountSeat);
        if(!i)seat=mountSeat;
        instanceParts(rocket);
    }
    instanceParts(hub);
    for (const [x,z,r,color] of [[-10,-7,3,0xe89b4a],[10,-5,2.6,teal],[5,-12,2,violet]]){
        drum(ink,x,1.88,z,.191,3.76);
        orb(color,x,r+2,z,r);
        part(new T.TorusGeometry(r*1.44,.152,6,36),cream,x,r+2,z,1,1,1).rotation.set(1.24,.26,.14);
        orb(glow,x+1.31*r,2+r*1.86,z,.407);
    }
    return {seat,seats,seconds:21,sample(t){
        hub.rotation.y=t*tau*3;
        hub.position.y=.847+Math.sin(t*Math.PI)**2*(5.32+1.23*Math.cos(4*tau*t));
    }};
}

function pirateShip(root,kit,glow) {
    const {rod,drum,orb,group,lathe,part}=craft(kit,root);
    // A tidal pool, breakwater and striped harbour light.
    part("cylinder",0x329da4,0,.004,-3,15,.071,11);
    for(let i=0;i<50;i++) {
        const a=i*tau/50;
        if(Math.abs(Math.sin(a))<.25 && Math.cos(a)>0) continue;
        part("pebble",i%2?0x806e61:0xbbaa8c,15*Math.sin(a),.28,11*Math.cos(a)-3,1.17,.51+i%4*.2,1.11);
    }
    for(let i=0;i<15;i++)part("box",i%2?0xc48b53:0xaf7644,0,.072,2.29+i*.47,4,.14,.452);
    const braces = [];
    for(const z of [-2.32,2.32]){
        const frame = group();
        const support = craft(kit,frame);
        braces.push({frame,z});
        for(const s of [-1,1]) {
            support.rod([s*5,.14,z],[0,8.15,z],.186,teal);
            support.drum(wood,s*5,.35,z,.425,.72);
        }
        support.orb(gold,0,8.15,z,.437);
        instanceParts(frame);
    }
    rod([0,8.15,-2.35],[0,8.15,2.35],.24,ink);
    const pivot=group(0,8.15,0), m=craft(kit,pivot);
    const boat=m.group(0,-7.12,0);
    const b=craft(kit,boat);
    for (let i=-9;i<=9;i++){
        const u=i/9, w=1.43-.99*Math.pow(Math.abs(u),3), h=u*u*.79;
        b.box(i%2?0x9a482e:wood,i*.46,h,0,.471,1.186,w*2,true);
        b.box(0xf6ba68,i*.46,.591+h,0,.47,.106,2*w+.06);
        for(const s of [-1,1]){
            b.box(gold,i*.46,.285+h,s*w,.47,.082,.07);
            if(i%2===0)b.orb(ink,i*.46,h,s*w,.136,.136,.072);
        }
    }
    for(const s of [-1,1]) {
        for(const z of [-1.34,1.34])m.rod([0,0,z],[s*2.6,-6.304,z],.075,cream);
        b.box(coral,s*2.52,1.08,0,.13,1.11,2.23);
        b.orb(gold,s*4.32,1.36,0,.343);
    }
    const seats=[];
    for(const x of [-1.94,-.71,.52,1.75]){
        const seat=b.group(x+.026,1.168,0);
        seat.rotation.y=Math.PI/2;
        seats.push(seat);
        b.part("rounded",cream,x-.013,1.118,0,.238,.104,2.26);
        b.rod([x+.44,1.471,-1.134],[x+.44,1.471,1.134],.035,gold);
        for(const s of [-1,1]) {
            b.rod([x+.44,.78,s*1.134],[x+.44,1.471,s*1.134],.033,ink);
            b.orb(gold,x+.44,1.471,s*1.134,.071);
        }
        b.box(teal,x-.028,.856,0,.271,.45,2.38);
        b.box(ink,x-.253,1.228,0,.125,.64,2.38);
    }
    instanceParts(boat);
    instanceParts(pivot);
    const light=group(-10,0,-7), l=craft(kit,light);
    for(let i=0;i<6;i++) {
        const r=2.31-i*.18;
        l.lathe(i%2?cream:coral,[[r,0],[r-.18,1.72]],0,i*1.72,0);
    }
    l.drum(ink,0,10.39,0,2,.27);
    l.drum(glow,0,11.52,0,1.06,2.06);
    l.part("cone",coral,0,13.2,0,1.69,1.54,1.69);
    l.orb(gold,0,14,0,.182);
    for(let i=0;i<10;i++)l.rod([1.17*Math.cos(i*tau/10),10.5,1.17*Math.sin(i*tau/10)],
        [1.17*Math.cos(i*tau/10),12.5,1.17*Math.sin(i*tau/10)],.064,ink);
    instanceParts(light);
    // Two cloth sails on the wreck.
    rod([7,0,-7],[7,10,-7],.13,wood);
    for(let i=0;i<2;i++){
        const sail=new T.PlaneGeometry(5.4-i,3.46,12,8), v=sail.attributes.position;
        for(let j=0;j<v.count;j++)v.setZ(j,.74*Math.cos(v.getY(j)*.903));
        sail.computeVertexNormals();
        part(sail,new T.MeshStandardMaterial({color:i?coral:cream,side:T.DoubleSide}),7,3.86+3.6*i,-7,1,1,1);
        rod([4,5.61+3.6*i,-7],[10,5.61+3.6*i,-7],.087,wood);
    }
    part("sphere",wood,7,.88,-7,4.84,1.18,1.67);
    return {seat:seats[0], seats, seconds:22,
        // Cut away only the near A-frame in the external ride view.
        showSupports(eye) {
            for (const {frame,z} of braces)
                frame.visible = !eye || (eye.z-root.position.z)*Math.sign(z) < Math.abs(z);
        },
        sample(t){pivot.rotation.z=Math.sin(t*tau*4)*Math.sin(t*Math.PI)*1.02;}
    };
}

function balloons(root,kit,glow) {
    const {group,box,rod,part,drum,orb}=craft(kit,root);
    const basket=group(), b=craft(kit,basket);
    const profile=[[.63,4],[1.1,4.64],[2.3,6],[2.97,7.5],[3.14,8.8],[2.77,10.24],[2.12,10.99],[1.32,11.52],[0,11.78]];
    for(let j=0;j<12;j++){
        const a=j*tau/12;
        b.lathe([coral,gold,cream,teal][j%4],profile,0,0,0,a,tau/12,5);
        b.orb(gold,2.31*Math.sin(a),6,2.31*Math.cos(a),.075);
    }
    b.drum(ink,0,4,0,.69,.263);
    b.orb(glow,0,3.74,0,.261,.53,.261);
    for(const x of [-.88,.88])for(const z of [-.88,.88]){
        b.rod([x,.75,z],[x*.48,4,z*.48],.038,wood);
        b.orb(cream,x,.693,z,.203,.312,.182);
    }
    b.box(wood,0,.266,0,1.89,.422,1.89);
    for (let i=0;i<7;i++)for(const s of [-1,1]){
        const col=i%2?0xc6763c:0xe89d51;
        b.box(col,s*.91,.47+.098*i,0,.1,.098,1.8);
        b.box(col,0,.47+.098*i,s*.91,1.92,.098,.1);
    }
    const seats=[];
    for(const s of [-1,1]){
        b.part("rounded",wood,0,.605,s*.611,1.58,.262,.312);
        b.part("rounded",cream,0,.759,s*.611,1.59,.102,.312);
        b.part("rounded",teal,0,.919,s*.798,1.59,.418,.105);
        for(const x of [-.368,.368]){
            const mount=b.group(x,.81,s*.539);
            mount.rotation.y=s===1?Math.PI:0;
            seats.push(mount);
        }
        for(let i=-4;i<=4;i++){
            b.box(wood,s*.969,.776,i*.197,.042,.696,.036);
            b.box(wood,i*.197,.776,s*.969,.036,.696,.042);
        }
        b.part("rounded",ink,0,1.138,s*.911,1.944,.088,.134);
        b.part("rounded",ink,s*.911,1.138,0,.134,.088,1.9);
    }
    instanceParts(basket);
    sizeCabin(basket,seats,1.2);
    const vanes=[];
    for (const [x,z,size] of [[-9,-6,1.18],[9,-9,.82],[16,-1,.54]]){
        const mill=group(x,0,z), m=craft(kit,mill);
        mill.scale.setScalar(size);
        m.lathe(cream,[[2.22,0],[1.42,6.7]],0,0,0);
        m.part("cone",coral,0,7.71,0,2.28,2.82,2.28,true);
        m.box(teal,0,1.06,2.09,1.07,2.24,.32);
        m.orb(ink,0,2.21,2.08,.527,.527,.161);
        m.drum(wood,0,3.62,0,1.99,.21);
        const fan=m.group(0,5.973,2.32), f=craft(kit,fan);
        f.orb(gold,0,0,0,.412);
        for(let i=0;i<4;i++){
            const blade=f.group();
            blade.rotation.z=tau*i/4;
            const wing=craft(kit,blade);
            wing.box(wood,0,2.33,0,.135,4.84,.133);
            wing.box(i%2?cream:0xf1c377,.448,3,0,.867,3.41,.073);
            for(let j=0;j<6;j++)wing.box(0xb67542,.422,1.47+j*.596,.071,.924,.049,.064);
            instanceParts(blade);
        }
        vanes.push(fan);
    }
    for(let i=0;i<8;i++)for(let j=0;j<52;j++){
        const s=i<4?1:-1,x=s*(3.9+(i%4)*2.18+Math.sin(j*2.15)*.47);
        const z=-4+j*.313, y=.394+.171*Math.sin(i*7+j*11);
        box(0x548135,x,y/2,z,.049,y,.046);
        orb([gold,coral,cream,violet][i%4],x,y,z,.205,.243,.219);
    }
    const flight = {
        phase: "parked",
        x: 0, z: 0, y: 0, yaw: 0,
        elapsed: 0, returnStart: null, returnTime: 0,
        launchDuration: 2.8, returnDuration: 4.8,
        begin() {
            this.phase = "launch";
            this.elapsed = 0;
            this.x = this.z = this.y = 0;
            this.yaw = 0;
            this.returnStart = null;
            basket.position.set(0, 0, 0);
            basket.rotation.set(0, 0, 0);
        },
        returnHome() {
            if (this.phase !== "cruise") return false;
            this.phase = "return";
            this.returnTime = 0;
            this.returnStart = { x: this.x, y: this.y, z: this.z, yaw: this.yaw };
            return true;
        },
        control(dt, horizontal, forward) {
            if (this.phase === "launch") {
                this.elapsed += dt;
                const t = T.MathUtils.clamp(this.elapsed / this.launchDuration, 0, 1);
                const lift = T.MathUtils.smoothstep(t, 0, 1);
                this.y = 13.72 * lift;
                if (t >= 1) {
                    this.phase = "cruise";
                    this.elapsed = 0;
                }
            } else if (this.phase === "cruise") {
                this.yaw += horizontal * dt * .88;
                const speed = forward * 5.6;
                this.x += Math.sin(this.yaw) * speed * dt;
                this.z += Math.cos(this.yaw) * speed * dt;
                const radius = Math.hypot(this.x, this.z);
                if (radius > 28) {
                    const scale = 28 / radius;
                    this.x *= scale;
                    this.z *= scale;
                }
            } else if (this.phase === "return") {
                this.returnTime += dt;
                const t = T.MathUtils.clamp(this.returnTime / this.returnDuration, 0, 1);
                const e = T.MathUtils.smoothstep(t, 0, 1);
                const start = this.returnStart || { x: 0, y: 13.72, z: 0, yaw: 0 };
                this.x = T.MathUtils.lerp(start.x, 0, e);
                this.z = T.MathUtils.lerp(start.z, 0, e);
                this.y = T.MathUtils.lerp(start.y, 0, e);
                this.yaw = T.MathUtils.lerp(start.yaw, 0, e);
                if (t >= 1) {
                    this.phase = "landed";
                    this.x = this.y = this.z = 0;
                    this.yaw = 0;
                }
            }
            basket.position.set(this.x, this.y, this.z);
            basket.rotation.y = this.yaw;
            return this.phase === "landed";
        },
        reset() {
            this.phase = "parked";
            this.x = this.y = this.z = this.yaw = 0;
            this.returnStart = null;
            basket.position.set(0, 0, 0);
            basket.rotation.set(0, 0, 0);
        }
    };
    return {seat:seats[0],seats,seconds:Infinity,balloon:true,
        begin:flight.begin.bind(flight), control:flight.control.bind(flight), returnHome:flight.returnHome.bind(flight),
        reset:flight.reset.bind(flight), get phase(){return flight.phase;}, flight,
        idle(time){vanes.forEach((v,i)=>v.rotation.z=(.36+i*.09)*time);},
        sample(t){
            if (!t) flight.reset();
        }};
}

function railScenery(root,kit,glow,fast) {
    const {group,box,part,rod,orb,drum,lathe}=craft(kit,root);
    if (fast) {
        // Layered sandstone mesas behind the climbing section.
        for(const [x,z,w,h] of [[-10,-20,6,8],[1,-21,5,12],[10,-22,5,14],[-25,-4,4,8],[25,0,4,7],[4,0,2,3.6]]){
            for(let i=0;i<6;i++){
                const r=w*(1-i*.09);
                part("pebble",[0xaf4832,0xc96236,0xe38a4c,0xcf613b,0xe89b54,0xffc77e][i],
                    x+Math.sin(i)*.35,h*(i+.2)/6,z,r,h*.208,r*.85);
            }
        }
        for(const [x,z] of [[-11,16.9],[12,17.3],[-14,-5],[16,-16],[23,8],[4,10],[-8,-5],[-23,5]]) {
            drum(teal,x,1.62,z,.322,3.23);
            orb(teal,x,3.21,z,.325);
            for(const s of [-1,1]){
                rod([x,1.21,z],[x+s*.836,1.49,z],.203,teal);
                drum(teal,x+s*.836,1.89+s*.13,z,.21,1.15);
                orb(pink,x+s*.836,2.54+s*.13,z,.23);
            }
        }
    } else {
        lathe(0x6e594e,[[9,0],[8,1],[6,3],[4.8,6.4],[3,11],[2.66,12.2]],0,0,0);
        lathe(0xce5435,[[3.45,10.2],[3,11.5],[2.77,12.4],[2.29,12.4],[1.84,11.5]],0,0,0);
        drum(0xff9e32,0,12.05,0,2.45,.35);
        for(let i=0;i<24;i++){
            const a=i*tau/24;
            part("pebble",i%3?0x367344:0x68a34a,6.5*Math.sin(a),2.09,6.56*Math.cos(a),1.69,1.5+Math.cos(7*i),1.39);
        }
        for(let j=0;j<7;j++) {
            const x=(j-3)*.329;
            rod([x,10.73,-3.18],[x,.24,-9.02],.228,j%2?0x78dbe4:0x9ceae4);
            orb(cream,x,.39,-9.06,.57,.37,.58);
        }
        part("cylinder",0x39abc1,0,.033,-9,4.16,.097,1.65);
        // A family of spotted giraffes on the bend.
        for(const [x,z,k] of [[-11,-4,1.23],[-14,-2,.83],[13,1,1],[14,-2,.66]]){
            const animal=group(x,0,z), a=craft(kit,animal);
            animal.scale.setScalar(k);
            a.orb(gold,0,1.45,0,1.18,.614,.51);
            a.rod([.67,1.52,0],[1.04,3.91,0],.273,gold);
            a.orb(gold,1.19,4,0,.61,.411,.386);
            a.orb(0xffc795,1.61,3.87,0,.373,.278,.369);
            for(const s of [-1,1]) {
                for(const p of [-1,1]){
                    a.rod([s*.676,.12,p*.307],[s*.57,1.43,p*.307],.112,gold);
                    a.orb(wood,s*.676,.155,p*.307,.15,.138,.148);
                }
                a.rod([1,4,s*.154],[.916,4.57,s*.194],.056,wood);
                a.orb(wood,.916,4.57,s*.194,.089);
                a.orb(ink,1.34,4.09,s*.36,.072);
                for(let i=0;i<6;i++)a.orb(wood,.83+i*.04,1.84+i*.336,s*.248,.107,.122,.047);
                for(let j=0;j<5;j++)a.orb(wood,(j-2)*.346,1.45+.207*Math.cos(j*3),s*.407,.162,.173,.086);
            }
            instanceParts(animal);
        }
    }
    for (const s of [-1,1]){
        const z=fast?16.45:-15.45;
        box(wood,s*4,.796,z,.165,1.6,.165);
        orb(glow,s*4,1.796,z,.213);
    }
    return buildRailway(root,kit,glow,fast);
}

export function buildParks(outside,kit,glow) {
    const rides = {};
    for(const [id,p] of Object.entries(parks)) {
        const root=kit.group(outside,p.cx,0,p.cz);
        const front = Math.sign(p.entry);
        const build = {coaster:railScenery,jungle:railScenery,cups:teacups,balloon:balloons,rocket:rockets,pirate:pirateShip}[id];
        const ride=build(root,kit,glow,id==="coaster");
        const surface = id === "jungle" || id === "balloon"
            ? kit.seasons.surface(new T.MeshStandardMaterial({roughness:.9}), "meadow")
            : {coaster:0xe2a361,cups:0xffb3a5,rocket:0x758abd,pirate:0xf4ce7e}[id];
        kit.mesh(root,"cylinder",surface,0,-.08,0,p.radius,.137,p.radius);
        signboard(root,kit,p.name,front*(ride.rail?7.3:3.88),2.48,p.entry+front*(ride.rail?1.34:-.637),front>0?-.34:Math.PI-.34);
        instanceParts(root);
        ride.sample(0);
        rides[id]={...ride,root,id,seats:ride.seats || [ride.seat],
            get phase(){return ride.phase;}};
    }
    let active=null, elapsed=0;
    return {
        get current(){return active;},
        setRange(eye, range) {
            for (const ride of Object.values(rides)) {
                const p = ride.root.position;
                const limit = range + parks[ride.id].radius;
                ride.root.visible = ride === active || (p.x-eye.x)**2 + (p.z-eye.z)**2 < limit*limit;
            }
        },
        board(id){
            active=rides[id];
            elapsed=0;
            active.sample(0);
            active.begin?.();
            return active.seat;
        },
        leave(){
            active.showSupports?.(null);
            active.sample(0);
            active.reset?.();
            active=null;
        },
        update(dt,time,horizontal=0,forward=0){
            rides.balloon.idle(time);
            if (!active) return false;
            if (active.id === "balloon") return active.control(dt,horizontal,forward);
            elapsed+=dt;
            let t=Math.min(1,elapsed/active.seconds);
            if (!active.rail) t=t*t*(3-2*t);
            active.sample(t);
            return t===1;
        }
    };
}
