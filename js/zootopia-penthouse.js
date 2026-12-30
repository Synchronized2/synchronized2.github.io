import { createDailyLife, createHousehold } from "./zootopia-household.js?v=5";
import { instanceParts } from "./zootopia-art.js?v=5";

const T = window.THREE;
const oak = 0xc18a60, walnut = 0x694737, brass = 0xd8a25a, cream = 0xfff0d6;
const jade = 0x36847b, ink = 0x26394a, coral = 0xe8896e, sky = 0x75bbdb, pink = 0xf69da9;

// Label centre, walk-in point and camera azimuth. All dimensions are local metres.
export const destinations = [
    ["云端露台", 0,-12.6, 0,-12,0],
    ["主卧", -16,-5, -13,-2.9,.81],
    ["星空房", 16,-5.5, 13,-3,-.82],
    ["水疗室", -16,3, -12.5,3,1.53],
    ["花园房", 16,3, 13,5,-.92],
    ["影院", -16,10.6, -12.8,10.3,1.47],
    ["游戏室", 16,11, 13,12,-1.2],
    ["会客厅", -5.2,-3.3, -2.25,-2.65,1.39],
    ["餐厨", 5.6,-3.3, 2.09,-3.38,-.84],
    ["琴房", -5,9.7, -2.4,11.5,.93],
    ["书房", 5,9.7, 3.15,9.18,-2.21]
];
export function roomName(x,z) {
    if (z < -10) return "云端露台";
    if (x < -10) return z < 0 ? "主卧" : z < 6 ? "水疗室" : "影院";
    if (x > 10) return z < -1 ? "星空房" : z < 7 ? "花园房" : "游戏室";
    if (Math.abs(x) < 1.8) return "中央长廊";
    return x < 0 ? (z < 5 ? "会客厅" : "琴房") : (z < 5 ? "餐厨" : "书房");
}

export function buildPenthouse(scene, {mesh,group}, tower) {
    const lounge = group(scene,tower.x,tower.deckY+.255,tower.z);
    lounge.visible = false;
    const deckBounds = {minX:-21.5,maxX:21.5,minZ:-14.56,maxZ:14.5};
    const solids = [], cuts = [];
    let mediaWall;
    const decor = group(lounge), lamps = group(lounge);
    let ready = false;
    const rect = (x,z,w,d) => ({x,z,rx:w*.5,rz:d*.5});
    const block = (x,z,w,d) => solids.push(rect(x,z,w,d));
    function clearDeck(x,z) {
        x -= tower.x;
        z -= tower.z;
        return x>=deckBounds.minX && x<=deckBounds.maxX && z>=deckBounds.minZ && z<=deckBounds.maxZ &&
            !solids.some(b=>Math.abs(x-b.x)<b.rx+.36 && Math.abs(z-b.z)<b.rz+.36);
    }
    const box = (c,x,y,z,w,h,d,parent=decor) => mesh(parent,"box",c,x,y,z,w,h,d);
    const soft = (c,x,y,z,w,h,d,parent=decor) => mesh(parent,"rounded",c,x,y,z,w,h,d);
    const ball = (c,x,y,z,w,h=w,d=w,parent=decor) => mesh(parent,"bud",c,x,y,z,w,h,d);
    const drum = (c,x,y,z,r,h,d=r,parent=decor) => mesh(parent,"cylinder",c,x,y,z,r,h,d);
    function screen(x,z,w,d) {
        const node = group(lounge);
        cuts.push({...rect(x,z,w,d),node});
        return node;
    }
    // A swept sight line hides complete wall assemblies including their fittings.
    // Footprints stay solid while a partition is cut away.
    function cutaway(eye,target,overview) {
        lamps.visible = !overview;
        const dx = eye.x-target.x, dz = eye.z-target.z;
        const count = Math.ceil(Math.hypot(dx,dz)/.4);
        for (const {node,x,z,rx,rz} of cuts) {
            node.scale.y = overview ? .32 : 1;
            node.visible = true;
            if (overview) continue;
            for (let i=0; i<=count; i++) {
                const t = i/Math.max(1,count);
                if (Math.abs(target.x-tower.x+dx*t-x)<rx+.21+.74*t && Math.abs(target.z-tower.z+dz*t-z)<rz+.21+.74*t) {
                    node.visible = false;
                    break;
                }
            }
        }
    }
    function plant(x,z,size=1) {
        block(x,z,.8*size,.8*size);
        drum(brass,x,.07,z,.37*size,.14);
        drum(cream,x,.37*size,z,.42*size,.58*size);
        drum(walnut,x,.66*size,z,.36*size,.035);
        for (let i=0; i<10; i++) {
            const a = i*2.4, r = (.13+i*.034)*size;
            const leaf = ball([0x357361,0x609d65,0x89b56a][i%3],x+Math.sin(a)*r,
                (1.47-.056*i)*size,z+Math.cos(a)*r,.18*size,.84*size,.10*size);
            leaf.rotation.set(.18+i*.108,a,0,"YXZ");
        }
    }
    function rug(x,z,w,d,c) {
        soft(c,x,.009,z,w,.018,d);
        soft(cream,x,.02,z,w-.23,.012,d-.23);
        soft(c,x,.028,z,w-.33,.012,d-.33);
    }
    function pendant(x,z,r) {
        for (let i=-1;i<=1;i++) {
            const h = 2.84+.28*Math.abs(i);
            drum(brass,x+i*r,(h+4)/2,z,.018,4-h,.018,lamps);
            ball(0xffedbb,x+i*r,h,z,.34,.32,.34,lamps);
            drum(brass,x+i*r,h+.21,z,.27,.16,.27,lamps);
        }
    }
    function sofa(x,z,n,c,sign=1) {
        block(x,z,n*1.05,1.36);
        soft(walnut,x,.18,z,n*1.03,.27,1.12);
        soft(c,x,.65,z+.49*sign,n*1.05,.97,.31);
        for (let i=0;i<n;i++) {
            const a = x+(i-(n-1)/2)*1.01;
            soft(c,a,.43,z-.13*sign,.995,.35,1.02);
            soft(c,a,.84,z+.27*sign,.99,.62,.28).rotation.x=.18*sign;
            if (i===0 || i===n-1) soft(i ? coral : brass,a,.8,z-.05*sign,.55,.55,.25).rotation.z=i ? -.32:.26;
        }
        for (const s of [-1,1]) soft(c,x+s*(n*.52-.09),.64,z,.21,.51,1.29);
    }
    function tea(x,z,r) {
        block(x,z,r*2,r*2);
        drum(walnut,x,.26,z,r*.68,.45);
        drum(brass,x,.48,z,r,.065);
        drum(cream,x,.54,z,r,.07);
        drum(jade,x,.68,z,.17,.24);
        ball(0xf7b446,x+.28,.67,z-.14,.10);
    }
    function bed(x,z,c,adult=false) {
        const w = adult ? 3.84 : 2.82;
        rug(x,z+.95,w+2.9,5.3,adult ? 0x91aca6 : c===sky ? 0x6484ac : 0xedb3a0);
        block(x,z,w,4.12);
        soft(walnut,x,.24,z,w,.44,4);
        soft(cream,x,.56,z,w,.38,3.95);
        soft(c,x,.79,z+.53,w+.06,.33,2.96);
        soft(cream,x,.97,z-.7,w+.05,.11,.46);
        soft(adult ? jade : coral,x,.98,z+1.33,w+.08,.08,.45);
        const head = screen(x,z-2.04,w+3.5,.32);
        block(x,z-2.04,w+3.5,.32);
        box(adult ? walnut : c===sky ? ink : 0xca727c,x,1.84,z-2.04,w+3.5,3.68,.27,head);
        for (let i=-3;i<=3;i++) soft(c,x+i*w/7,1.04,z-1.8,w/7-.022,1.51,.23,head);
        for (const s of [-1,1]) {
            soft(cream,x+s*w*.225,.93,z-1.29,w*.42,.31,.78).rotation.x=.18;
            const a = x+s*(w/2+.77);
            block(a,z-1.2,1.03,1);
            soft(oak,a,.42,z-1.2,1.03,.8,1);
            box(brass,a,.5,z-.69,.32,.045,.04);
            drum(brass,a,1.06,z-1.2,.07,.5);
            ball(0xffedb3,a,1.42,z-1.2,.29);
        }
        if (c===sky) {
            ball(0xffbc63,x,2.64,z-1.85,.55,.55,.1,head);
            ball(cream,x,2.64,z-1.74,.92,.065,.095,head).rotation.z=.26;
            for (let i=0;i<31;i++) ball(cream,x+Math.sin(i*3.41)*2.87,2+.049*i,z-1.88,.045,.045,.04,head);
        } else {
            for (let i=-1;i<=1;i++) {
                const a=x+i*1.37;
                box(brass,a,2.72,z-1.88,1.14,1.41,.045,head);
                box(cream,a,2.72,z-1.84,1.03,1.30,.045,head);
                ball(i ? c : coral,a,2.85,z-1.79,.31,.31,.04,head);
                ball(i ? jade : brass,a,2.36,z-1.77,.41,.16,.04,head).rotation.z=.22*i;
            }
        }
    }
    function library(x,z,w) {
        const shelf = screen(x,z,w,.56);
        block(x,z,w,.56);
        box(walnut,x,1.72,z,w,3.44,.48,shelf);
        for(let j=0;j<5;j++) {
            box(oak,x,.33+j*.61,z+.12,w,.08,.6,shelf);
            for(let i=0;i<Math.floor(w/.19)-2;i++) {
                const h=.28+(i*11+j*7)%6*.042;
                if ((i+j*3)%9>6) continue;
                box([cream,jade,coral,sky,brass][(i+3*j)%5],x-w/2+.26+i*.19,.37+j*.61+h/2,z+.23,.167,h,.29,shelf);
            }
        }
    }
    function build() {
        if (ready) return;
        ready = true;
        const glass = new T.MeshBasicMaterial({color:0x99edf8,opacity:.13,transparent:true,depthWrite:false});
        box(ink,0,-.35,0,44.3,.63,30.3);
        box(brass,0,-.14,0,44.34,.07,30.34);
        box(0xaa8164,0,-.05,0,44,.09,30);
        for (let i=0;i<88;i++) {
            const x=-21.75+i*.5;
            const c=[0xe5c09b,0xeac7a2,0xe9c29a,0xe8c49e,0xe2bb92][i%5];
            box(c,x,-.02,2.5,.495,.04,25);
            box(i%2 ? oak : 0xb17c58,x,-.02,-12.5,.486,.04,5);
        }
        for (const s of [-1,1]) box(brass,s*1.56,.006,2.5,.052,.012,25);
        function wall(x,z,w,d,c,window=false,h=4) {
            const node=screen(x,z,w,d);
            block(x,z,w,d);
            const along=w>d;
            box(window ? glass : c,x,h/2,z,w,h,d,node);
            for (const y of [.09,h-.09]) box(window ? ink : oak,x,y,z,w+.05,.18,d+.05,node);
            box(brass,x,h-.23,z,w+.066,.038,d+.066,node);
            const length=along?w:d, n=window ? Math.ceil(length/2.55):1;
            for (let i=0;i<=n;i++) {
                const a=length*(i/n-.5);
                box(window ? ink : walnut,x+(along?a:0),h/2,z+(along?0:a),
                    along ? .085:w+.026,h,along ? d+.026:.085,node);
            }
        }
        for(const s of [-1,1]) {
            wall(22*s,2.5,.09,25,0,true);
            wall(22*s,-12.5,.08,5,0,true,1.15);
            wall(12.3*s,-15,19.4,.08,0,true,1.15);
            wall(12*s,-10,20,.08,0,true);
            const borders=s<0 ? [-10,0,6,15] : [-10,-1,7,15];
            for (let i=0;i<3;i++) {
                const start=borders[i], end=borders[i+1], len=(end-start-3.4)/2;
                for(const z of [start+len/2,end-len/2]) wall(10*s,z,.21,len,cream);
                if (i) wall(16*s,start,12,.21,i===1 ? 0xbcd8d3 : cream);
            }
            wall(6.9*s,5,6.2,.22,cream);
            plant(s*8.84,4.02,1.15);
            plant(s*8.7,-8.7,1.21);
            plant(s*20.5,13.6);
            plant(s*4.04,-13.93);
            plant(s*2.98,13.72,1.32);
        }
        wall(0,15,44,.09,0,true);
        // Living area, with a media wall and two low nesting tables.
        rug(-5.67,-3.42,7.14,8.97,0x6a9e99);
        sofa(-5.55,-.45,5,cream);
        soft(cream,-7.6,.4,-1.78,1.12,.46,1.76);
        block(-7.6,-1.78,1.12,1.76);
        tea(-5.86,-3.47,1.03);
        tea(-4.21,-3.12,.57);
        pendant(-5.65,-3.4,1.04);
        const tv=screen(-5.59,-7.6,5.86,1);
        mediaWall=tv;
        block(-5.59,-7.6,5.86,1);
        for(let i=0;i<32;i++) box(i%2 ? walnut : oak,-8.38+i*.18,1.76,-7.88,.172,3.52,.27,tv);
        soft(ink,-5.59,1.97,-7.64,4.31,2.24,.18,tv);
        box(0x64999f,-5.59,1.97,-7.54,4.1,2.04,.04,tv);
        ball(0xffda87,-4.65,2.35,-7.49,.38,.38,.04,tv);
        for (let i=0;i<3;i++) ball([0x477078,jade,0x224c54][i],-6.55+i,1.46-i*.13,-7.45+i*.05,1.03,.46,.04,tv);
        soft(oak,-5.59,.39,-7.53,5.86,.65,.9,tv);
        // Kitchen island, cooktop, six places around an oak table.
        for (const [z,w,d] of [[-7.95,5.15,1.42],[-4.95,4.68,1.38],[-.22,4.6,2.06]]) {
            block(5.58,z,w,d);
            if (z> -1) {
                for (const x of [4.7,6.46]) box(walnut,x,.45,z,.35,.9,1.12);
            } else box(jade,5.58,.48,z,w-.23,.92,d-.26);
            soft(z> -1 ? oak : cream,5.58,.97,z,w,.15,d);
            if(z< -1) for(let i=0;i<4;i++) box(brass,5.58+(i-1.5)*w/4,.76,z+d/2-.1,.42,.05,.09);
        }
        box(ink,4.56,1.06,-7.95,1.74,.04,.97);
        for(let i of [-1,1]) drum(0x9a9990,4.56+i*.39,1.09,-7.95,.32,.026);
        for(const s of [-1,1]) for(let i=-1;i<=1;i++) {
            const x=5.58+1.52*i,z=-.22+s*1.66;
            block(x,z,.86,.88);
            box(walnut,x,.27,z,.52,.5,.5);
            soft(jade,x,.57,z,.87,.17,.84);
            soft(jade,x,.93,z+.35*s,.86,.87,.16);
            drum(cream,x,1.065,-.22+s*.6,.32,.043);
            drum(brass,x,1.087,-.22+s*.6,.23,.012);
        }
        pendant(5.58,-.22,1.36);
        for(let i=0;i<7;i++) ball(i%2 ? coral:brass,5.58+.31*Math.cos(i),1.2,-4.95+.29*Math.sin(i),.15);
        bed(-16.65,-6.61,0x85b9aa,true);
        bed(16.77,-6.61,sky);
        bed(16.77,1.81,pink);
        plant(-20.57,-2.09,1.35);
        plant(20.62,-3.3,1.18);
        plant(20.62,5.15);
        library(13.05,-9.38,3.22);
        library(-12.76,-9.38,3.03);
        // Spa, screening room, play tent.
        for(let i=0;i<12;i++) for(let j=0;j<6;j++)
            box((i+j)%2 ? 0xb2d4cf:0xc1dfd7,-21.5+i,.008,.5+j,.985,.016,.985);
        block(-18.3,3.24,4.52,2.37);
        drum(cream,-18.3,.4,3.24,2.26,.8,1.18);
        drum(0x6acbce,-18.3,.81,3.24,1.99,.04,.94);
        plant(-20.62,1.19);
        soft(oak,-13.89,.52,.84,5,1.01,1.21);
        block(-13.89,.84,5,1.21);
        for (const x of [-15.1,-12.68]) {
            drum(cream,x,1.09,.9,.77,.2,.46);
            drum(0x92bec7,x,1.2,.9,.57,.025,.32);
        }
        rug(-16.05,10.49,10.7,7.8,ink);
        const cinema=screen(-21.39,10.5,.29,7.84);
        block(-21.39,10.5,.29,7.84);
        box(ink,-21.39,2,10.5,.29,4,7.84,cinema);
        box(0xbbd7dd,-21.22,2,10.5,.05,3.53,7.35,cinema);
        for(let i=0;i<14;i++) ball(brass,-21.18,2.92+Math.sin(i*2.23)*.68,7.44+i*.46,.035,.07,.07,cinema);
        for(const x of [-16.95,-14.38]) for(const z of [8.05,9.65,11.25,12.85]) {
            block(x,z,1.27,1.31);
            soft(0xa9434e,x,.42,z,1.27,.67,1.31);
            soft(0x813349,x+.47,.91,z,.36,1.42,1.32);
            for (const s of [-1,1]) soft(walnut,x,.71,z+s*.57,1.18,.35,.17);
        }
        rug(16.52,11.04,8.3,6.28,0xebad5f);
        block(18.59,9.82,3.87,3.56);
        for(const s of [-1,1]) {
            soft(s<0 ? sky : cream,18.59+s*.9,1.43,9.82,.12,3.45,3.55).rotation.z=s*.58;
            box(oak,18.59+s*.73,1.58,11.62,.12,4.21,.12).rotation.z=s*.58;
        }
        soft(coral,18.59,.27,10.31,2.58,.45,2.34);
        for (let i=0;i<6;i++) {
            const x=14.65+i%3*.62,z=9.84-Math.floor(i/3)*.64;
            for(let j=0;j<=i%3;j++) soft([coral,sky,jade,cream][(i+j)%4],x,.34+j*.6,z,.59,.59,.59);
        }
        block(15.27,9.52,1.84,1.27);
        for(let i=0;i<5;i++) ball([coral,jade,cream][i%3],16.8+i*.61,.31,12.88+Math.sin(i)*.62,.27);
        // Piano and library off the entrance gallery.
        rug(-5.85,9.94,6.87,6.65,0xc47957);
        library(6.69,5.54,5.74);
        sofa(6.13,12.28,4,0xdb9c64);
        rug(6.13,10.83,6.8,5.52,0x598683);
        tea(6.13,9.66,.96);
        plant(8.98,8.13);
        block(-5.76,9.24,3.42,3.77);
        for(const x of [-7.07,-4.45]) box(ink,x,.56,10.31,.14,1.12,.14);
        box(ink,-5.76,.56,7.94,.15,1.12,.15);
        soft(ink,-5.76,1.27,9.67,3.42,.58,2.79);
        drum(ink,-5.76,1.32,8.66,1.65,.55,1.29);
        for(let i=0;i<28;i++) {
            const x=-7.25+i*.11;
            box(cream,x,1.21,11.17,.1,.09,.39);
            if(i%7!==2 && i%7!==6) box(ink,x+.05,1.28,11.07,.058,.09,.28);
        }
        soft(walnut,-5.76,.48,11.99,1.8,.89,.73);
        block(-5.76,11.99,1.8,.73);
        // Open-air terrace with an inset reflecting pool and a brass runway.
        sofa(-10.7,-11.16,5,cream);
        tea(-10.7,-13.48,.78);
        for (const x of [-20,-17,-14,16.8,20]) plant(x,-12.52,1.34);
        block(10.3,-12.59,9.54,3.4);
        soft(cream,10.3,.22,-12.59,9.54,.44,3.4);
        soft(0x4bc3ca,10.3,.45,-12.59,9.13,.07,3.01);
        for(let i=0;i<9;i++) drum(jade,7+i*.67,.49,-12.42+Math.sin(i*4)*.92,.25,.02);
        soft(jade,0,.028,-12.49,4.44,.056,4.92);
        for(const s of [-1,1]) {
            box(brass,s*2.03,.063,-12.5,.07,.015,4.87);
            for(const z of [-11.66,-12.66,-13.66]) box(cream,s*.46,.068,z,1.19,.021,.19).rotation.y=-s*.56;
        }
        instanceParts(decor);
        instanceParts(lamps);
        for(const {node} of cuts) instanceParts(node);
    }
    return {lounge,deckBounds,clearDeck,build,cutaway,get mediaWall(){return mediaWall;}};
}

// Build the walking grid only on first use. Reject diagonals that cut a
// furniture corner, including during a detour around another family member.
export function deckRoutes(valid) {
    const grid=new Map();
    for(let i=-71;i<=71;i++) for(let j=-48;j<=48;j++)
        if(valid(i*.3,j*.3)) grid.set(i*128+j,[i*.3,j*.3]);
    function nearest(x,z) {
        let best=Infinity,key;
        for(const [k,[a,b]] of grid) {
            const dist=(a-x)**2+(b-z)**2;
            if (dist<best) { best=dist; key=k; }
        }
        return key;
    }
    return (x,z,origin,avoid)=>{
        const start=nearest(origin.x,origin.z), end=nearest(x,z);
        const queue=[start], prev=new Map([[start,null]]);
        for(const k of queue) {
            if (k===end) break;
            for(const a of [0,128,-128]) for(const b of [0,1,-1]) {
                const next=k+a+b;
                if(!grid.has(next) || prev.has(next) || !grid.has(k+a) || !grid.has(k+b) || avoid?.(...grid.get(next))) continue;
                prev.set(next,k);
                queue.push(next);
            }
        }
        const path=[];
        if (prev.has(end)) for(let k=end;k!=null;k=prev.get(k)) path.push(grid.get(k));
        return path.reverse();
    };
}

export function createDeckFamily(suite,tower,player,tv,random=Math.random) {
    const local=new T.Vector3();
    let family,movie,watch=false;
    function sync() { local.copy(player.position).sub(suite.lounge.position); }
    function start(guests) {
        const scene=suite.lounge;
        sync();
        if (!family) {
            const valid=(x,z)=>suite.clearDeck(x+tower.x,z+tower.z);
            family=createHousehold({scene,player:local,resting:()=>false,doors:[],valid,
                route:deckRoutes(valid),daily:createDailyLife(scene,true,random)});
            movie=new T.Mesh(new T.PlaneGeometry(2.68,2.01),
                new T.MeshBasicMaterial({map:tv.videoTexture,toneMapped:false}));
            movie.position.set(-5.59,1.97,-7.31);
            movie.visible=false;
            suite.mediaWall.add(movie);
        }
        for(const guest of guests) {
            const p=guest.actor.root.position;
            family.add(guest,[p.x-tower.x,p.z-tower.z]);
            family.command(family.guests.get(guest.id),"daily");
        }

    }
    function stop() {
        if (!family?.guests.size) return;
        family.restore();
        if(watch) tv.stopVideo();
        watch=movie.visible=false;
    }
    function tick(dt,t) {
        sync();
        family.tick(dt,t);
        const next=family.watching && !!tv.video;
        if (watch!==next) {
            watch=next;
            if(watch) tv.startVideo();
            else { tv.stopVideo(); movie.visible=false; }
        }
        if(watch) {
            tv.ensureVideoPlaying();
            movie.visible=tv.video.readyState>=2;
        }
    }
    function clear(x,z) {
        return !family?.guests.size || family.clearOfFamily(x-tower.x,z-tower.z);
    }
    return {start,stop,tick,clear,get summary(){return family?.summary || "";},get active(){return !!family?.guests.size;}};
}
