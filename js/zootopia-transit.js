import {group,box,ball,rod,drum,wheel,sit,support,row,seat} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=5";
const T=window.THREE, ink=0x234459,ivory=0xfff4cf,red=0xe85438,mint=0x149b93,gold=0xffb634;
const {PI,sin,cos}=Math;

// The surrey uses the same four seat contacts and doorway envelope as the SUV.
export function surrey(parent){
    const root=group(parent),g=group(root),wheels=[],boosters=[],pedals=[];
    const steering=wheel(root,.57,1.403,.751,.131);
    const awning=group(root),brakes=group(root);
    drum(g,0x59615c,0,.048,0,1.08,.008,1.52);
    for(const s of [-1,1]){
        rod(g,mint,[s*.91,.55,-1.36],[s*.91,.55,1.36],.052);
        for(const z of [-1.18,.041,1.34])rod(g,red,[0,.53,z],[s*.91,.53,z],.054);
        rod(g,mint,[0,.53,-1.18],[s*.91,.53,.041],.038);
        rod(g,mint,[0,.53,.041],[s*.91,.53,1.34],.038);
        for(const z of [-1.28,1.23]){
            ball(g,ink,s*.7,.929,z,.112,.112,.073);
            ball(g,z>0?ivory:red,s*.7,.929,z*1.036,.096,.096,.061);
            rod(g,gold,[s*.7,.92,z],[s*.91,.65,z],.035);
        }
    }
    box(g,mint,0,.736,1.313,1.05,.093,.48);
    for(let i=0;i<4;i++)box(g,0xca7342,0,.776+i*.072,1.51,1.01,.048,.065);
    rod(g,ink,[.57,1.403,.751],[.61,.67,1.29],.027);
    for(let j=-2;j<=2;j++){
        const x=j*.18,y=1.07+.095*cos(j*4);
        ball(g,0x659745,x,1.01,1.35,.138,.113,.15);
        for(let i=0;i<5;i++)ball(g,j%2?ivory:red,x+.066*cos(i*1.257),y+.066*sin(i*1.257),1.45,.058);
        ball(g,gold,x,y,1.493,.055);
    }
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
    const canopy=group(root);
    for(let j=-5;j<=5;j++){
        const y=2.74-j*j*.007;
        box(canopy,j%2?red:ivory,j*.205,y,-.1,.213,.072,2.97).rotation.z=-.07*j;
        for(const s of [-1,1])ball(canopy,j%2?red:ivory,j*.205,y-.04,-.1+s*1.48,.104,.132,.049);
    }
    for(let i=0;i<4;i++){
        const [x,z]=seat(i),h=.996+(i>=2?.18:0);
        box(g,mint,x,h-.19,z,.12,.47,.14);
        box(g,gold,x,h-.059,z-.101,.72,.118,.38);
        box(g,mint,x,h+.19,z-.33,.72,.46,.08);
        const pad=box(root,ivory,x,0,z-.095,.52,1,.36);pad.visible=false;boosters.push(pad);
        for(const s of [-1,1])pedals.push(box(root,ink,x+s*.113,h-.38,z+.32,.16,.045,.139));
    }
    for(let i=-3;i<=3;i++)rod(g,gold,[i*.094,.67,1.487],[i*.1,1.037,1.52],.034);
    for(const s of [-1,1]){
        for(let i=-6;i<=6;i++)ball(canopy,i%2?red:ivory,s*1.093,2.52,i*.219-.1,.051,.114,.114);
        for(const z of [-1.1,1.1])for(let j=-3;j<=3;j++)
            box(g,red,.98*s,.427+.49*cos(j*.39),z+.49*sin(j*.39),.174,.055,.199).rotation.x=j*.39;
    }
    const arms=pedals.map(()=>drum(root,mint,0,0,0,.017,1));
    instanceParts(canopy);instanceParts(g);return {root,canopy,steering,wheels,brakes,awning,boosters,pedals,arms};
}
export function signals(car,front,back){
    const lights=group(car.root),blink=group(car.root),reverse=group(car.root);
    if(front>2){
        const trim=group(car.root);
        for(const s of [-1,1]){
            for(const z of [-.77,.51]){
                box(trim,0x804531,s*.57,1.252+(z<0?.18:0),z-.295,.58,.385,.034);
                for(let k=-2;k<=2;k++)box(trim,0xe49756,s*.57+k*.115,1.252+(z<0?.18:0),z-.27,.012,.331,.016);
            }
            for(let i=0;i<4;i++)box(trim,ink,s*(.42+i*.087),1.356,1.51,.034,.059,.213);
            box(trim,ink,s*1.069,1.247,-.084,.063,.064,2.58);
            if(back<-2.5)for(let k=0;k<4;k++)box(trim,gold,s*1.206,1.922,-2.282+k*.091,.042,.59,.072);
        }
        for(let i=-2;i<=2;i++)box(trim,i===0?red:mint,i*.061,1.296,1.192,.043,.056,.043);
        instanceParts(trim);
    }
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
    const roof=group(root),panels=group(root);
    box(g,mint,0,.61,0,2,.75,6);box(g,ivory,0,.98,0,2,.1,6.03);
    box(g,ink,0,.434,0,2.02,.136,6.04);
    for(const s of [-1,1]){
        box(g,mint,s*.973,1.18,0,.083,.43,6.02);
        for(const z of [-2.93,-1.52,1.57,2.93])rod(g,gold,[s*.965,1.39,z],[s*.965,2.78,z],.043);
        box(roof,ivory,s*.965,2.78,0,.065,.066,6.07);
        for(const z of [-2.22,2.22])box(g,ivory,s*.965,2.78,z,.111,.118,1.49);
        for(const z of [-1.93,1.93]){
            drum(g,ink,s*.93,.351,z,.35,.219).rotation.z=PI/2;
            drum(g,ivory,s*.93,.351,z,.19,.235).rotation.z=PI/2;
        }
        box(g,ivory,0,2.78,s*2.93,2,.124,.18);
        box(g,mint,0,1.23,s*2.93,2,.46,.14);
        box(g,gold,s*.68,1,3.04,.39,.22,.07);
    }
    // Open centre section keeps the aisle visible in the family camera.
    for(const s of [-1,1]){
        const z=s*2.201;
        box(panels,mint,0,2.837,z,2.043,.144,1.63);
        for(let i=-3;i<=3;i++)box(panels,ivory,i*.249,2.913,z,.055,.031,1.484);
        for(let j=-3;j<=3;j++){
            box(g,ivory,s*.999,.791,j*.76,.029,.072,.726);
            if(j%2){
                rod(roof,ink,[s*.809,2.762,j*.69],[s*.809,2.47,j*.69],.016);
                for(const a of [-1,1])rod(roof,gold,[s*.809,2.47,j*.69],[s*.809,2.32,j*.69+a*.105],.019);
                box(roof,gold,s*.809,2.314,j*.69,.041,.04,.232);
            }
        }
        rod(g,ink,[s*.934,2.56,2.74],[s*1.143,2.28,2.76],.027);
        box(g,ink,s*1.143,2.19,2.76,.157,.315,.074);
        box(g,0x73b5c7,s*1.143,2.19,2.712,.132,.267,.029);
        rod(g,ivory,[s*.932,1.55,-2.9],[s*.932,1.55,2.9],.032);
        for(const z of [-1.93,1.93])for(let j=-3;j<=3;j++)
            box(g,ink,1.01*s,.355+.403*cos(j*.407),z+.403*sin(j*.407),.084,.059,.18).rotation.x=j*.407;
        box(g,ink,0,.534,s*3.03,1.93,.139,.103);
        box(g,gold,0,.623,s*3.084,.48,.141,.033);
        for(let j=0;j<3;j++)box(g,ink,0,.811+j*.079,s*3.044,.88,.045,.034);
        box(g,red,s*.74,1.11,-3.025,.226,.366,.068);
        box(g,ivory,s*.74,1.11,-3.064,.209,.091,.035);
        box(g,ink,0,1.329,s*2.663,1.846,.073,.46);
    }
    wheel(g,.47,1.576,2.312,.181);
    rod(g,ink,[.47,1.576,2.312],[.47,1.22,2.687],.037);
    for(let i=0;i<4;i++){
        const [x,z]=seat(i);
        box(g,ink,x*.81,1.23,z,.18,.47,.13);
        box(g,red,x*.81,1.44,z-.107,.79,.133,.399);
        box(g,red,x*.81,1.71,z-.348,.79,.565,.11);
        box(g,gold,x*.81,2.01,z-.348,.48,.052,.11);
    }
    for(const z of [-2.36,2.39])box(g,ivory,0,2.825,z*1.16,2,.09,.44);
    box(g,ink,0,2.58,2.97,1.5,.35,.078);
    for(let i=-3;i<=3;i++)box(g,gold,i*.159,2.58,3.02,.09,i%2?.166:.097,.04);
    instanceParts(g);instanceParts(roof);instanceParts(panels);
    const pads=Array.from({length:4},()=>box(root,ivory,0,0,0,.53,1,.39));
    let bus=null;
    return {root,roof,panels,attach(v,party){
        bus=v;v.g.children[0].visible=false;v.g.add(root);
        pads.forEach(m=>m.visible=false);
        party.forEach(({actor,id},i)=>{
            const [dx,z]=seat(row(party,i)),x=dx*.81,lift=id==="sister"?.285:id==="boy"?.128:0;
            if(lift){const p=pads[i];p.visible=true;p.position.set(x,1.507+lift/2,z-.097);p.scale.y=lift;}
            sit(actor,id,root,x,1.507+lift,z);support(root,i,id,x,1.507+lift,z,1.03);
        });
    },release(){
        if(!bus)return;
        root.removeFromParent();bus.g.children[0].visible=true;bus=null;
        for(const child of root.children)if(child.name.startsWith("footrest-"))child.visible=false;
    }};
}
