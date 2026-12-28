import {group,part,box,ball,cone,drum,rod,pine,tau} from "./zootopia-isles.js?v=5";
import {instanceParts} from "./zootopia-art.js?v=3";
const T=window.THREE;
const {sin,cos,PI}=Math;
const cream=0xffe9b9,wood=0x8f4a2c,gold=0xffbb35,ink=0x243748;
export const activities={
    chop:["camp","砍树",-8,0], fish:["camp","钓鱼",0,-6],
    cook:["camp","生火烤鱼",0,2], tent:["camp","搭帐篷",8,3],
    cabin:["camp","建木屋",9,-5], plant:["camp","种树",-8,7],
    feed:["dino","喂长颈龙",0,-4], dig:["dino","挖化石",-8,1],
    hatch:["dino","孵恐龙蛋",8,0], raft:["dino","激流勇进",0,6]
};
export function loadPack() {
    const bag={wood:0,fish:0,meals:0,tent:0,cabin:0,trees:0,fossils:0,babies:0,feeds:0};
    try {
        const save=JSON.parse(localStorage.getItem("zoo-isles-v1"));
        for(const k in bag) if(Number.isSafeInteger(save?.[k]) && save[k]>=0)bag[k]=save[k];
    }catch{}
    return bag;
}
export function savePack(bag) {
    try{localStorage.setItem("zoo-isles-v1",JSON.stringify(bag));}catch{}
}
export function taskInfo(id,b) {
    const task={
        chop:["砍树",3,"木材 +6",{wood:6}],
        fish:["抛竿",2,"鲜鱼 +1",{fish:1}],
        cook:["生火烤鱼",3,"全家一起吃烤鱼！",{wood:-1,fish:-1,meals:1}],
        plant:["种下树苗",2,"小树长高啦！",{trees:1}],
        tent:b.tent?["帐篷野餐",2,"一家人分享了点心",{}]:["搭帐篷",3,"帐篷搭好了",{wood:-2,tent:1}],
        cabin:b.cabin?["木屋下午茶",2,"木屋门前喝杯热茶",{}]:["建木屋",4,"森林小屋建好啦！",{wood:-3,cabin:1}],
        feed:["喂长颈龙",3,"长颈龙吃饱啦！",{feeds:1}],
        dig:["挖化石",3,"找到一枚恐龙化石！",{fossils:1}],
        hatch:["孵恐龙蛋",3,"小三角龙破壳啦！",{babies:1}],
        raft:["坐上漂流艇",1,"平安回到码头",{}]
    }[id];
    const [name,hits,done,reward]=task;
    const missing=Object.keys(reward).filter(k=>reward[k]+b[k]<0)
        .map(k=>k==="wood"?"砍树收集 "+(-reward[k])+" 份木材":"在营地钓一条鱼");
    return {name,hits,done,reward,need:missing.length?"先去"+missing.join("、"):""};
}
function fish(g,x,y,z,col) {
    ball(g,col,x,y,z,.34,.147,.092);
    cone(g,col,x-.39,y,z,.16,.22).rotation.z=-PI/2;
    for(const side of [-1,1])ball(g,ink,x+.19,y+.04,z+side*.076,.031);
}
function hut(g,x,z) {
    const h=group(g,x,0,z);
    for(let j=0;j<10;j++) {
        for(const s of [-1,1]) {
            drum(h,j%2?0xb47441:0xbe8548,2.08*s,.155+j*.276,0,.18,3.96).rotation.x=PI/2;
            drum(h,j%2?0xa55732:0xc17942,0,.155+j*.276,1.71*s,.18,4.72).rotation.z=PI/2;
        }
    }
    box(h,0x235658,0,1.08,1.93,1.06,2.16,.15);
    ball(h,gold,.34,1.11,2.04,.072);
    for(const s of [-1,1]){
        box(h,0x205556,s*1.17,3.46,0,2.95,.19,4.37).rotation.z=-s*.56;
        box(h,cream,s*1.17,3.46,2.21,2.96,.15,.10).rotation.z=-s*.56;
        box(h,cream,s*1.37,1.53,1.92,.95,1,.09);
        for(const k of [-1,1])box(h,0x6dbac0,s*1.37+k*.21,1.53,1.99,.36,.83,.08);
    }
    for(let i=0;i<7;i++)box(h,wood,0,2.83+i*.195,0,4.12-i*.62,.22,3.56);
    box(h,0xb85934,1.37,3.84,-1,.6,1.95,.6);
    // Overhanging tiled eaves, shuttered window boxes and a lantern.
    for(const side of [-1,1]){
        for(let j=-5;j<=5;j++){
            rod(h,0x408080,[0,4.335,j*.412],[side*2.44,2.806,j*.412],.053);
        }
        box(h,wood,side*1.36,.938,2.067,1.1,.204,.243);
        box(h,cream,side*1.37,1.51,2.058,.936,.067,.057);
        box(h,cream,side*.584,1.146,2.038,.095,2.286,.155);
        for(let j=-2;j<=2;j++){
            const x=side*1.37+j*.187;
            ball(h,0x41965a,x,1.063,2.154,.158,.122,.094);
            ball(h,j%2?0xff774e:gold,x,1.152,2.205,.073);
        }
    }
    box(h,0x713c32,1.37,4.86,-1,.8,.236,.81);
    drum(h,cream,0,3.179,1.834,.416,.121).rotation.x=PI/2;
    drum(h,0x24586a,0,3.179,1.913,.346,.056).rotation.x=PI/2;
    for(let j=0;j<2;j++)box(h,cream,0,3.18,1.953,.048,.685,.038).rotation.z=j*1.571;
    box(h,wood,0,2.284,2.038,1.462,.165,.248);
    ball(h,gold,0,2.53,2.104,.16,.214,.141);
    instanceParts(h);return h;
}
function tent(g) {
    const h=group(g,8,0,3);
    for(const side of [-1,1]) {
        box(h,side===1?0xf99e35:0xfcc753,side*.925,1.28,0,3.21,.085,3.86).rotation.z=-side*.95;
        for(const z of [-1.99,1.99])rod(h,wood,[side*1.85,.03,z],[-side*.19,2.85,z],.062);
    }
    for(let j=0;j<24;j++)box(h,j<3?0xa9552e:0xf69a33,0,.062+j*.106,-1.9,3.69-j*.15,.11,.04);
    box(h,0x1a7878,0,.071,0,3.55,.085,3.7);
    for(let i=0;i<4;i++){
        box(h,[0xff8159,0x52bba8,0x5489ba,0xed859f][i],(i-1.5)*.66,.16,0,.64,.13,2.82);
        ball(h,cream,(i-1.5)*.66,.285,-1.13,.299,.109,.21);
    }
    for(const b of [-1,1]){
        rod(h,cream,[b*1.816,.09,1.933],[b*.034,2.59,1.933],.058);
        for(let j=-4;j<=4;j++){
            rod(h,0xe68938,[b*1.852,.059,j*.441],[b*.845,1.45,j*.441],.025);
        }
        for(let j=0;j<7;j++){
            const u=j/7;
            ball(h,j%2?cream:0xf48054,b*(.14+1.55*u),2.31-2.1*u,2.034,.069);
        }
        drum(h,ink,b*1.75,.21,2.031,.16,.28);
        ball(h,0xffcd54,b*1.75,.444,2.031,.147,.181,.147);
        cone(h,ink,b*1.75,.651,2.031,.174,.138);
    }
    rod(h,cream,[0,2.63,-2.27],[0,2.63,2.27],.05);
    instanceParts(h);return h;
}
export function buildCamp(pad) {
    const g=pad.node,land=group(g),tree=group(g,-8,0,0),sapling=group(g,-8,0,7);
    pine(tree,0,0,6);pine(sapling,0,0,3.6);
    instanceParts(tree);instanceParts(sapling);
    pad.block(-8,0,.55);pad.block(-8,7,.69);
    drum(land,wood,-8,.12,0,.46,.32);
    drum(land,0xad6946,-8,.035,7,1.1,.07);
    for(const s of [-1,1]){
        for(let j=0;j<6;j++){
            const x=s*(16+2.4*sin(j*3)),z=-16+j*4.71;
            pine(land,x,z,5.7+1.26*sin(j*4));pad.block(x,z,.59);
        }
    }
    for(let i=0;i<10;i++){
        const x=9*sin(i*2.77),z=-7-i;
        if(Math.abs(x)<6.5||z>-9.8)continue;
        part(land,"gem",0x877453,x,.25,z,1.15,.812,.96);pad.block(x,z,1.22);
    }
    const shelter=tent(g), house=hut(g,9,-5);
    for(const [x,z] of [[8,3],[9,-5]]) {
        pad.block(x,z,2.92);
        box(land,0xc5905a,x,.032,z,4.56,.044,4.12);
        for(let i=-1;i<2;i++)drum(land,wood,x+1.88,.28,z+i*.41,.19,1.54).rotation.z=PI/2;
    }
    const fire=group(g,0,.05,2), dinner=group(g,0,.75,2);
    pad.block(0,2,1.03);
    for(let i=0;i<12;i++) {
        const a=tau*i/12;
        part(land,"gem",i%2?0x666760:0x999180,cos(a)*.88,.154,2+sin(a)*.88,.287,.24,.27);
        if(i%2===0)cone(fire,i%4?gold:0xff6730,.3*cos(a),.39,.3*sin(a),.234,.83);
    }
    for(const s of [-1,1]){
        rod(land,wood,[s*.67,.19,1.57],[-s*.67,.19,2.43],.14);
        rod(land,ink,[s*.71,.14,2],[s*.71,1,2],.048);
    }
    rod(land,ink,[-.96,.86,2],[.96,.86,2],.036);
    for(const x of [-.36,.36])fish(dinner,x,.137,0,0xffab4b);
    // Fishing is on the dry bank. The water, cast and collision use the same centre.
    pad.block(0,-10.4,4.86);
    drum(land,0x53c9c6,0,.04,-10.4,4.86,.088);
    drum(land,0x298eaa,0,.085,-10.4,4.33,.025);
    for(let i=0;i<15;i++){
        const a=1.06+i*.299;
        part(land,"gem",0x99947b,4.85*sin(a),.23,-10.4+4.85*cos(a),.45,.48,.48);
        drum(land,0x66b560,3.62*sin(a),.103,-10.4+3.62*cos(a),.28,.02);
    }
    for(let i=0;i<22;i++){
        const a=1.13+i*.19,x=4.38*sin(a),z=-10.4+4.38*cos(a);
        for(let j=-1;j<=1;j++){
            const h=.5+.19*sin(i+j);
            rod(land,0x47823b,[x,.04,z],[x+j*.22,h,z+.1*j],.033);
            ball(land,j?0x87c14a:0x975333,x+j*.22,h,z+.1*j,.061,.146,.061);
        }
        if(i%3===0)for(let j=0;j<6;j++){
            const b=j*tau/6;
            ball(land,i%2?cream:0xff89a1,x*.76+.104*sin(b),.17,-10.4+(z+10.4)*.76+.104*cos(b),.098,.059,.096);
        }
    }
    // Low stepping stones along the camp paths stay below the shoes.
    for(const [x,z] of [[-8,0],[-8,7],[8,3],[9,-5],[0,-6]]){
        for(let i=1;i<9;i++){
            const u=i/11;
            drum(land,i%2?0xc59561:0xd9b478,x*u+.19*sin(i),.017,5+(z-5)*u,.275,.018,.173);
        }
    }
    for(let j=-4;j<=4;j++)rod(land,ink,[j*.166,.789,1.713],[j*.166,.789,2.287],.015);
    for(let i=0;i<6;i++){
        const a=i*tau/6;
        ball(fire,0xffc33b,.246*sin(a),.161,.246*cos(a),.182,.194,.17);
    }
    instanceParts(fire);instanceParts(dinner);
    const school=group(g,0,.123,-10.4);
    for(let i=0;i<4;i++)fish(school,i%2?1.7:-2.17,0,i-1.2,0xfe8243);
    instanceParts(land);instanceParts(school);
    return (b,id,t,f)=>{
        shelter.visible=!!b.tent||id==="tent";
        house.visible=!!b.cabin||id==="cabin";
        shelter.scale.y=b.tent?1:Math.max(.01,f);
        house.scale.y=b.cabin?1:Math.max(.01,f);
        fire.visible=dinner.visible=id==="cook";
        fire.scale.y=.82+.23*sin(t*12);
        dinner.rotation.x=.39*sin(t*3);
        school.rotation.y=t*.38;
        tree.rotation.x=id==="chop"?-.97*f**5-.044*Math.abs(sin(6*t)):0;
        tree.scale.setScalar(id==="chop"?1-.81*f**8:1);
        sapling.scale.setScalar(id==="plant"?Math.max(.04,f):b.trees?1:.12);
    };
}

// The neck, head, tail and wings pivot separately; feet stay planted.
function dinosaur(parent,x,z,s,col,horns=false,meat=false) {
    const g=group(parent,x,0,z),neck=group(g,0,1.55,.76),tail=group(g,0,1.48,-1.28);
    g.scale.setScalar(s);
    const top=horns||meat? .53:2.76;
    drum(g,0x80a95f,0,.009,0,1.18,.027,1.99);
    ball(g,col,0,1.44,0,.97,.91,1.72);
    ball(g,cream,0,1.16,.43,.861,.641,1.28);
    for(let i=0;i<9;i++) {
        const r=.57-.059*i;
        ball(tail,col,0,-i*.071,-i*.327,r,r,.49-i*.024);
        cone(tail,0xe79640,0,-i*.071+r,-i*.327,.132,.32-i*.023);
    }
    for(const side of [-1,1]){
        for(const a of [-1,1]){
            if(meat&&a===1) {
                rod(g,col,[side*.59,1.56,.98],[side*.95,1.29,1.43],.146);continue;
            }
            drum(g,col,side*.62,.65,a*.87,.284,1.2);
            ball(g,col,side*.62,.236,a*.87+.06,.353,.236,.415);
            for(let i=-1;i<=1;i++)ball(g,cream,side*.62+.145*i,.155,a*.87+.407,.079,.094,.114);
        }
        for(let i=0;i<5;i++)ball(g,0xffcf6d,side*.821,1.73+.12*sin(i*3),(i-2)*.36,.089,.112,.114);
    }
    for(let i=0;i<=8;i++){
        const p=i/8;
        ball(neck,col,0,top*p,.93*p,.525-.216*p,.46,.51-.189*p);
    }
    const head=group(neck,0,top,1.14);
    ball(head,col,0,0,0,.585,.559,.653);
    ball(head,col,0,-.12,.39,.56,.361,meat?.85:.561);
    ball(head,cream,0,-.28,.45,.522,.235,meat?.78:.468);
    if(horns) {
        ball(head,0xca643a,0,.21,-.44,.91,.92,.21);
        for(let i=0;i<9;i++)ball(head,gold,.8*sin(i*.48-2),.22+.82*cos(i*.48-2),-.43,.137);
        cone(head,cream,0,.29,.802,.121,.38).rotation.x=.47;
    }
    for(const side of [-1,1]){
        ball(head,cream,side*.371,.1,.43,.181,.21,.15);
        ball(head,ink,side*.386,.087,.54,.112,.15,.103);
        ball(head,0xffffff,side*.403,.155,.62,.034);
        ball(head,ink,side*.164,.014,meat?1.16:.879,.038);
        if(horns)cone(head,cream,side*.32,.616,.32,.146,.764).rotation.x=.655;
        else ball(head,gold,side*.29,.52,-.19,.113,.175,.171);
        if(meat)for(let i=0;i<4;i++)cone(head,cream,side*(.53-.038*i),-.23,.42+.17*i,.071,.173).rotation.x=PI;
    }
    for(const p of [g,head,tail,neck])instanceParts(p);
    return (t,bend=0)=>{
        tail.rotation.y=.24*sin(t*1.3+x);
        neck.rotation.x=(horns?.11:.17)+.077*sin(t*1.76)+bend;
        head.rotation.x=-neck.rotation.x*.78;
        head.rotation.y=.24*sin(t*1.18);
    };
}
export function buildDino(pad) {
    const g=pad.node,land=group(g);
    const long=dinosaur(g,0,-9.25,1.35,0x55a485);
    const rex=group(g,-14,0,-11);rex.rotation.y=.61;
    const roar=dinosaur(rex,0,0,1.88,0xdc7744,false,true);
    const adult=dinosaur(g,12,-11,1.35,0x66a7c2,true);
    for(const [x,z,r] of [[0,-10,3.8],[-14,-11,5.1],[12,-11,3.9],[8,0,1.44],[-8,1,1.44]])pad.block(x,z,r);
    for(let i=0;i<3;i++)pad.block(0,-12-i*1.5,1.04);
    const nest=group(g,8,0,0),egg=group(nest),baby=group(nest),bones=group(g,-8,.19,1);
    const hatch=dinosaur(baby,0,0,.366,0xe79a45,true);
    for(let j=0;j<11;j++){
        const a=tau*j/11;
        rod(nest,j%2?wood:gold,[sin(a),.22,cos(a)],[sin(a+.85),.26,cos(a+.85)],.132);
    }
    ball(egg,cream,0,.92,0,.673,.893,.673);
    for(let i=0;i<8;i++)ball(egg,0x46ae97,.594*sin(i*.796),.93+.27*sin(i*3),.594*cos(i*.796),.136);
    drum(land,0xc89961,-8,.066,1,1.52,.111);
    for(let j=0;j<7;j++){
        const z=j*.258-.87;
        ball(bones,cream,0,0,z,.156,.113,.187);
        rod(bones,cream,[-.6+.16*cos(j),0,z],[.6-.16*cos(j),0,z],.068);
    }
    ball(bones,cream,0,.135,1,.37,.261,.418);
    for(const side of [-1,1])ball(bones,ink,side*.214,.34,1,.085,.048,.12);
    for(let j=0;j<11;j++){
        const x=18*sin(j*1.7),z=-16+5*cos(j);
        if(Math.abs(x)<8)continue;
        const h=4.1+.88*j%3;
        drum(land,wood,x,h*.5,z,.22,h);pad.block(x,z,.36);
        for(let m=0;m<8;m++){
            const a=tau*m/8;
            const leaf=ball(land,m%2?0x378651:0x71b644,x+sin(a)*1.29,h,z+cos(a)*1.29,.51,.146,1.95);
            leaf.rotation.set(.22*sin(m),a,0,"YXZ");
        }
    }
    const bird=group(g),wings=[];
    ball(bird,0xb85235,0,0,0,.424,.365,1.06);
    cone(bird,gold,0,.083,1.38,.254,1.21).rotation.x=PI/2;
    for(const s of [-1,1]){
        const w=group(bird);wings.push(w);
        cone(w,0xf59946,s*1.71,0,0,.86,3.48).rotation.z=-s*PI/2;
        w.scale.y=.19;
    }
    const raftGate=group(g,0,0,6);
    drum(raftGate,0x56bccc,0,.077,0,1.7,.12);
    for(let i=0;i<12;i++)ball(raftGate,i%3?0xff7740:cream,sin(i*PI/6),.26,cos(i*PI/6),.37,.24,.37);
    pad.block(0,6,1.78);
    const peak=group(g,0,0,-24);
    const mountain=new T.Mesh(new T.CylinderGeometry(2.35,8.52,12,11),new T.MeshStandardMaterial({color:0x935946,flatShading:true}));
    mountain.position.y=6;peak.add(mountain);
    pad.block(0,-24,8.8);
    drum(peak,0xeb5e33,0,11.98,0,2.58,.59);
    const smoke=[];
    for(let j=0;j<6;j++)smoke.push(part(peak,"gem",0xffd09c,0,13,0,1));
    for(let i=0;i<8;i++){
        const a=i*tau/8;
        rod(peak,0xfc8233,[2.23*sin(a),12,2.23*cos(a)],[5.38*sin(a),6.43,5.38*cos(a)],.192);
    }
    // Fern banks, a woven nest and the fossil pit use the existing footprints.
    for(let i=0;i<24;i++){
        const a=i*tau/24;
        part(land,"gem",i%3?0xb37948:cream,-8+1.362*sin(a),.112,1+1.36*cos(a),.181,.134,.221);
        ball(nest,i%2?0xc98a4a:0x916338,sin(a)*.92,.118,cos(a)*.92,.214,.102,.186);
        if(i%4===0)for(let j=-2;j<=2;j++){
            const leaf=ball(nest,j%2?0x348850:0x70ac43,1.044*sin(a)+j*.071,.252,1.044*cos(a),.12,.107,.412);
            leaf.rotation.set(-.51,a+j*.4,0,"YXZ");
        }
        const h=1.37+.76*sin(4*a);
        part(peak,"gem",i%2?0x734936:0xa6673e,7.66*sin(a),.46,7.66*cos(a),1.54,h,1.66);
        for(let j=0;j<4;j++){
            const x=7.8*sin(a),z=7.8*cos(a);
            ball(peak,j%2?0x176455:0x4a9c4c,x,h,z,.38,.174,1.13).rotation.set(-.42,a+j*.8,0,"YXZ");
        }
    }
    for(const b of [-1,1]){
        ball(bird,cream,b*.284,.125,.69,.13);
        ball(bird,ink,b*.332,.133,.761,.076);
        for(let j=0;j<5;j++) {
            const x=b*(1.14+.46*j);
            ball(wings[b>0?1:0],0xdd713b,x,0,-.486+.071*j,.294,.318,.52-.072*j);
        }
    }
    for(const m of smoke)m.userData.solid=false;
    for(const n of [peak,bird,...wings,land,raftGate,egg,bones,nest])instanceParts(n);
    return (b,id,t,f)=>{
        long(t,id==="feed"?1.08*sin(f*PI):0);
        roar(t*1.33);adult(t);hatch(t*1.81);
        bird.position.set(14*sin(t*.34),9+sin(t*1.85),9*cos(t*.34)-4);
        bird.rotation.y=t*.34+PI/2;
        wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*.49*sin(t*4.7));
        bones.scale.setScalar(id==="dig"?.16+.84*f:b.fossils?1:.24);
        baby.visible=id==="hatch"?f>.7:!!b.babies;
        egg.visible=!baby.visible;
        egg.rotation.z=id==="hatch"?.22*sin(16*t):0;
        smoke.forEach((o,i)=>{
            const q=(t*.245+i/6)%1;
            o.position.set(q*5,12+q*8,sin(i+t)*.88);o.scale.setScalar(.14+1.42*sin(PI*q));
        });
    };
}

// Held props are placed from the animated wrist in scene coordinates.
export function makeProps(scene) {
    const g=group(scene),items={};
    for(const key of ["chop","fish","dig","feed","cook","build","snack"])items[key]=group(g);
    for(const key of ["chop","dig","build"]) {
        const p=items[key];
        rod(p,wood,[0,-.14,0],[0,.46,.1],.033);
        box(p,key==="chop"?0x7390a3:gold,0,.46,.16,.114,key==="dig"?.22:.145,.29);
    }
    for(const k of ["chop","dig","build"]){
        box(items[k],ink,0,.107,.032,.081,.056,.081);
        box(items[k],cream,0,.46,.305,.119,k==="dig"?.234:.173,.036);
    }
    const pole=items.fish;
    drum(pole,ink,0,-.081,.171,.099,.116).rotation.z=PI/2;
    drum(pole,gold,0,-.081,.171,.069,.136).rotation.z=PI/2;
    rod(pole,wood,[0,-.12,-.13],[0,.61,2.45],.029);
    const line=rod(items.fish,cream,[0,0,0],[0,1,0],.011);
    const float=ball(items.fish,0xfe4827,0,0,0,.087);
    const catchFish=group(pole,0,-.53,2.81);fish(catchFish,0,0,0,0xf89844);
    for(let i=0;i<3;i++)ball(items.feed,0x74ba3f,.08*(i-1),.091,.19,.082,.217,.063).rotation.z=i-1;
    fish(items.cook,0,.03,.27,0xf48532);
    drum(items.snack,0xffcf57,0,.08,0,.095,.16);
    rod(items.cook,wood,[0,0,0],[0,.066,.581],.022);
    rod(items.snack,wood,[.063,0,0],[.129,.101,0],.024);
    return {g,show(k,f,t) {
        for(const [id,node] of Object.entries(items))node.visible=k===id;
        catchFish.visible=f>.55;
        if(k==="fish"){
            pole.rotation.x=-.11*sin(f*PI);
            const bottom=(.134-g.position.y)+Math.max(0,2*f-1)*.77;
            const length=.61-bottom;
            line.position.set(0,.61-length/2,2.45);
            line.scale.y=length;
            float.position.set(0,bottom,2.45);
            catchFish.position.set(0,bottom-.133,2.45);
        }
        if(k==="cook")items.cook.rotation.z=.34*sin(t*4);
        if(k==="feed")items.feed.rotation.x=.68+.29*sin(t*3);
        items.chop.rotation.x=.97+.56*sin(f*PI*6);
        items.dig.rotation.x=1.55+.48*sin(f*PI*6);
        items.build.rotation.x=.7+.7*cos(f*PI*8);
    }};
}

// A separate canyon beyond the island. The raft and river sample one spline.
export function buildRiver(scene) {
    const g=group(scene,700,0,0), land=group(g),boat=group(g);
    const curve=new T.CatmullRomCurve3([[0,0,0],[0,.5,25],[14,2,45],[39,6,48],[52,13,28],
        [49,14,5],[46,13,-3],[40,1,-22],[26,0,-41],[3,0,-49],[-14,0,-30],[-4,0,-12]].map(v=>new T.Vector3(...v)),true);
    function sample(f,lane=0){
        const p=curve.getPointAt(f),v=curve.getTangentAt(f);
        const yaw=Math.atan2(v.x,v.z);
        p.x+=lane*cos(yaw);p.z-=lane*sin(yaw);
        return {p,yaw,slope:-Math.asin(v.y)};
    }
    const ring=[];
    for(let j=0;j<16;j++){
        const a=tau*j/16;
        const x=sin(a),z=cos(a);
        ball(boat,j%4?0xf6892f:cream,x*1.72,.4,z*1.72,.467,.36,.467);
        const next=a+tau/16;
        rod(boat,ink,[x*2.135,.466,z*2.135],[sin(next)*2.135,.466,cos(next)*2.135],.054);
        if(j%2===0) {
            ball(boat,ink,x*1.77,.749,z*1.77,.089,.069,.087);
            rod(boat,cream,[x*1.78,.755,z*1.78],[x*2.134,.47,z*2.134],.048);
        }
    }
    drum(boat,0x673f2c,0,.061,0,1.74,.121);
    for(const z of [-.77,.51]) {
        box(boat,0xf1c18c,0,.458,z-.105,2.4,.16,.387);
        for(const x of [-.79,.79])box(boat,wood,x,.253,z-.129,.148,.28,.135);
    }
    for(const z of [-.77,.51])for(const x of [-.57,.57]) {
        box(boat,0x7e4933,x,.673,z-.332,.92,.462,.103);
        box(boat,0xffc884,x,.917,z-.332,.91,.081,.113);
    }
    for(let j=0;j<16;j++){
        const a=j*tau/16,b=a+tau/16;
        rod(boat,0xd45530,[1.71*sin(a),.411,1.71*cos(a)],[1.71*sin(b),.411,1.71*cos(b)],.328);
    }
    // Stitch the river into a single ribbon with a whitewater fringe.
    // Overlapping horizontal slabs flickered at grazing angles on mobile.
    const verts=[],faces=[],tints=[];
    for(let j=0;j<=160;j++){
        const f=j/160;
        for(const side of [-5.51,-4.75,-3.71,0,3.71,4.75,5.51]){
            const p=sample(f,side).p;
            const bank=Math.abs(side)>4.5;
            verts.push(p.x,p.y-.031+(bank?.066*sin(j*4):0),p.z);
            const c=new T.Color(bank?j%3?0x7ee4e4:0xe1fffa:side===0?0x22adbe:0x43ccce);
            tints.push(c.r,c.g,c.b);
        }
        if(j===160)break;
        for(let k=j*7;k<j*7+6;k++)faces.push(k,k+7,k+8,k,k+8,k+1);
        for(const s of [-1,1]) {
            const bank=sample(f,s*7).p;
            const h=4+2*sin(j*.34)+1.43*cos(j*1.3);
            part(land,"gem",j%4?0x9d735d:0xc78f64,bank.x,bank.y-.2,bank.z,2.52,h,2.6);
            if(!(j%4)){
                const tree=sample(f,s*9.55).p;
                const g=group(land,tree.x,tree.y,tree.z);
                pine(g,0,0,5+h);
                for(const m of [...g.children]){m.position.add(g.position);land.add(m);}
                land.remove(g);
            }
            if(j%6===0){
                const q=sample(f,s*5.87).p;
                for(let k=0;k<5;k++)ball(land,k%2?0x43844a:0x89bb43,
                    q.x+.38*sin(k),q.y+.48,q.z+.42*cos(k),.253,.198,.774).rotation.set(-.38,k,0,"YXZ");
            }
            if(j%40===8){
                const q=sample(f,s*5.71).p;
                for(let k=-2;k<=2;k++){
                    const a=sample(f+.0016*k,s*5.71).p,b=sample(f+.0016*k,s*4.6).p;
                    rod(land,k%2?0x3ecde5:0x92e7f0,[a.x,a.y+3.76,a.z],[b.x,b.y,b.z],.26);
                    ball(land,cream,b.x,b.y+.163,b.z,.39,.26,.393);
                }
            }
            if(j%3===0){
                const q=sample(f,s*(4.24+.36*cos(j*3))).p;
                ball(land,cream,q.x,q.y+.036,q.z,.117,.054,.144);
            }
        }
        if(j%20===10) {
            const lane=2*sin(j*2),c=sample(f,lane).p;
            const token=part(g,"gem",gold,c.x,c.y+1.36,c.z,.48,.69,.48);
            ring.push({lane,f,token});
        }
    }
    const water=new T.BufferGeometry();
    water.setAttribute("position",new T.Float32BufferAttribute(verts,3));
    water.setAttribute("color",new T.Float32BufferAttribute(tints,3));
    water.setIndex(faces);water.computeVertexNormals();
    land.add(new T.Mesh(water,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.46})));
    const foam=new T.InstancedMesh(new T.IcosahedronGeometry(.096,0),
        new T.MeshBasicMaterial({color:0xd6fbff}),40);
    foam.frustumCulled=false;boat.add(foam);
    const offset=new T.Matrix4();
    box(land,0x659b50,20,-2.2,0,450,3,450);
    for(let j=0;j<22;j++)cone(land,0x5e9879,20+112*sin(j*2.4),9,105*cos(j*2.4),32,39+18*sin(j));
    instanceParts(land);instanceParts(boat);
    let lane=0,score=0;
    function tick(f,x,dt,t) {
        if(!f){score=lane=0;for(const r of ring)r.token.visible=true;}
        lane=T.MathUtils.clamp(lane-x*dt*4.6,-2.13,2.13);
        const {p,yaw,slope}=sample(f,lane);
        boat.position.copy(p);boat.position.y+=.033*sin(t*5);
        boat.rotation.set(slope,yaw,.045*sin(t*4)-.055*x,"YXZ");
        for(const r of ring) {
            r.token.rotation.y=t*2;
            if(r.token.visible&&Math.abs(r.f-f)<.009&&Math.abs(r.lane-lane)<1.56){score++;r.token.visible=false;}
        }
        for(let i=0;i<40;i++){
            const a=(i*.61803+t*1.81)%1;
            offset.makeTranslation((i%2?1:-1)*(1.78+a*.87+.14*sin(i*2)),sin(PI*a)*(slope>.18?2.45:.64),1.13-a*3.18+.19*cos(i*3));
            foam.setMatrixAt(i,offset);
        }
        foam.instanceMatrix.needsUpdate=true;
        return score;
    }
    return {g,boat,tick};
}
