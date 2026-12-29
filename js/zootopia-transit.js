import {group,box,ball,rod,drum,wheel,sit,support,row,seat} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=3";
const T=window.THREE, ink=0x234459,ivory=0xfff4cf,red=0xe85438,mint=0x149b93,gold=0xffb634;
const {PI,sin,cos}=Math;

// The surrey uses the same four seat contacts and doorway envelope as the SUV.
export function surrey(parent){
    const root=group(parent),g=group(root),wheels=[],boosters=[],pedals=[];
    const steering=wheel(root,.57,1.24,1.04,.17);
    const awning=group(root),brakes=group(root);
    drum(g,0x59615c,0,.048,0,1.08,.008,1.52);
    box(g,ink,0,.55,0,1.88,.062,2.8);
    for(const s of [-1,1]){
        for(const z of [-1.1,1.1]){
            const w=group(root,s*.98,.427,z);
            const rim=new T.Mesh(new T.TorusGeometry(.364,.066,7,24),new T.MeshStandardMaterial({color:ink}));
            rim.rotation.y=PI/2;w.add(rim);
            for(let i=0;i<10;i++)rod(w,ivory,[0,0,0],[0,.36*cos(i*.628),.36*sin(i*.628)],.014);
            drum(w,gold,0,0,0,.095,.176).rotation.z=PI/2;
            rod(g,red,[s*.91,.427,z],[s*.91,.84,z-.08],.054);instanceParts(w);wheels.push(w);
            rod(g,mint,[s*.94,.55,z],[s*.94,2.57,z-.12],.036);
            ball(g,gold,s*.94,2.54,z-.12,.075);
        }
        rod(g,mint,[s*.92,.68,-1.32],[s*.92,.68,1.31],.065);
        box(brakes,red,s*.75,.79,-1.4,.18,.11,.06);
    }
    for(let j=-5;j<=5;j++){
        const y=2.74-j*j*.007;
        box(g,j%2?red:ivory,j*.205,y,-.1,.213,.072,2.97).rotation.z=-.07*j;
        for(const s of [-1,1])ball(g,j%2?red:ivory,j*.205,y-.04,-.1+s*1.48,.104,.132,.049);
    }
    for(let i=0;i<4;i++){
        const [x,z]=seat(i),h=.996+(i>=2?.18:0);
        box(g,mint,x,h-.19,z,.12,.47,.14);
        box(g,gold,x,h-.059,z,.72,.118,.44);
        box(g,mint,x,h+.19,z-.25,.72,.46,.08);
        const pad=box(root,ivory,x,0,z,.52,1,.4);pad.visible=false;boosters.push(pad);
        for(const s of [-1,1])pedals.push(box(root,ink,x+s*.113,h-.38,z+.32,.16,.045,.139));
    }
    for(let i=-3;i<=3;i++)rod(g,gold,[i*.094,.67,1.487],[i*.1,1.037,1.52],.034);
    for(let i=0;i<5;i++)ball(g,i%2?red:gold,.12*(i-2),1.05,1.37,.115);
    instanceParts(g);return {root,steering,wheels,brakes,awning,boosters,pedals};
}
export function signals(car,front,back){
    const lights=group(car.root),blink=group(car.root),reverse=group(car.root);
    const lens=(g,x,z,color,w)=>{
        const dot=box(g,color,x,.95,z,w,.118,.045);
        dot.material=new T.MeshBasicMaterial({color});
    };
    for(const s of [-1,1]){
        lens(lights,s*.68,front,0xfff6bb,.293);lens(lights,s*.68,back,0xff5544,.18);
        lens(reverse,s*.39,back,0xffffff,.18);
        const spot=drum(lights,ivory,s*.68,.172,front+1.47,.81,.009,1.82);
        spot.material=new T.MeshBasicMaterial({color:0xffed99,transparent:true,opacity:.24,depthWrite:false});
    }
    lens(blink,.95,front,0xff9a0a,.154);lens(blink,.95,back,0xff9a0a,.154);
    lights.visible=blink.visible=reverse.visible=false;
    return (night,turn,t,speed)=>{
        lights.visible=night;reverse.visible=speed<-.15;
        blink.visible=Math.abs(turn)>.15&&t% .74<.43;
        blink.position.x=turn<0?-1.9:0;
    };
}
export function honk(bike){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    const ctx=honk.ctx??=new Audio();
    ctx.resume();
    for(const freq of bike?[1480,2220]:[350,431]){
        const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
        osc.frequency.value=freq;osc.type=bike?"sine":"triangle";
        gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.063,now+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,now+(bike?.66:.34));
        osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(now+.69);
    }
}

// Replace only the opaque shell of the actual scheduled bus being ridden.
// The chassis keeps its original lane, signal checks, queue and stop timers.
export function sightseeing(){
    const root=new T.Group(),g=group(root);
    box(g,mint,0,.61,0,2,.75,6);box(g,ivory,0,.98,0,2,.1,6.03);
    box(g,ink,0,.434,0,2.02,.136,6.04);
    for(const s of [-1,1]){
        box(g,mint,s*.973,1.18,0,.083,.43,6.02);
        for(const z of [-2.93,-1.52,1.57,2.93])rod(g,gold,[s*.965,1.39,z],[s*.965,2.78,z],.043);
        box(g,ivory,s*.965,2.78,0,.136,.14,6.07);
        for(const z of [-1.93,1.93]){
            drum(g,ink,s*.93,.351,z,.35,.219).rotation.z=PI/2;
            drum(g,ivory,s*.93,.351,z,.19,.235).rotation.z=PI/2;
        }
        box(g,ivory,0,2.78,s*2.93,2,.124,.18);
        box(g,mint,0,1.23,s*2.93,2,.46,.14);
        box(g,gold,s*.68,1,3.04,.39,.22,.07);
    }
    for(let i=0;i<4;i++){
        const [x,z]=seat(i);
        box(g,ink,x*.81,1.23,z,.18,.47,.13);
        box(g,red,x*.81,1.44,z,.79,.133,.49);
        box(g,red,x*.81,1.71,z-.236,.79,.565,.11);
        box(g,gold,x*.81,2.01,z-.236,.48,.052,.11);
    }
    for(const z of [-2.36,2.39])box(g,ivory,0,2.825,z*1.16,2,.09,.44);
    box(g,ink,0,2.58,2.97,1.5,.35,.078);
    for(let i=-3;i<=3;i++)box(g,gold,i*.159,2.58,3.02,.09,i%2?.166:.097,.04);
    instanceParts(g);
    const pads=Array.from({length:4},()=>box(root,ivory,0,0,0,.53,1,.39));
    let bus=null;
    return {root,attach(v,party){
        bus=v;v.g.children[0].visible=false;v.g.add(root);
        pads.forEach(m=>m.visible=false);
        party.forEach(({actor,id},i)=>{
            const [dx,z]=seat(row(party,i)),x=dx*.81,lift=id==="sister"?.285:id==="boy"?.128:0;
            if(lift){const p=pads[i];p.visible=true;p.position.set(x,1.507+lift/2,z);p.scale.y=lift;}
            sit(actor,id,root,x,1.507+lift,z);support(root,i,id,x,1.507+lift,z,1.03);
        });
    },release(){
        if(!bus)return;
        root.removeFromParent();bus.g.children[0].visible=true;bus=null;
        for(const child of root.children)if(child.name.startsWith("footrest-"))child.visible=false;
    }};
}
