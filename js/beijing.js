import {createSky} from "./zootopia-sky.js?v=2";
import {sites, areas, entrance, plaza} from "./beijing-park.js";
import {createGuest, buildWorld} from "./beijing-world.js";
import {createGuide} from "./beijing-guide.js";

const T = window.THREE;
const get = id=>document.getElementById(id);
const canvas = get("stage");
const presets = [
    {name:"晴昼",sky:0xc4e9f8,zenith:0x2787dd,cloud:0xfff9e5,sunHeight:.7,night:0,fill:1.35,sun:1.68,color:0xffead1},
    {name:"黄昏",sky:0xffb685,zenith:0x896db0,cloud:0xffc394,sunHeight:.09,night:.08,fill:1.12,sun:1.59,color:0xffac68},
    {name:"星夜",sky:0x425780,zenith:0x0d1748,cloud:0x557195,sunHeight:-.42,night:1,fill:.69,sun:.57,color:0x9ab6fb}
];
const liftRides = new Set(["lantern","swirl"]);
const keys = new Set();
const pointers = new Map();
let axisX=0, axisY=0, stickId=null;
function resetInput() {
    keys.clear();pointers.clear();axisX=axisY=0;stickId=null;
    get("stick").firstElementChild.style.transform="";
}

function startPark() {
    T.ColorManagement.legacyMode=false;
    const {clamp,lerp}=T.MathUtils;
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.83;
    const scene=new T.Scene();
    scene.fog=new T.FogExp2(presets[0].sky,.0105);
    const camera=new T.PerspectiveCamera(51,1,.07,240);
    const sky=createSky(scene,presets[0]);
    const hemi=new T.HemisphereLight(0xf2f9ff,0xdbb09b,1.35);
    const sun=new T.DirectionalLight(0xffeaca,1.68);
    scene.add(sun,sun.target,hemi);
    sun.castShadow=true;
    const size=innerWidth < 750 ? 1024 : 2048;
    sun.shadow.mapSize.set(size,size);
    Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:105});
    sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
    const world=buildWorld(scene);
    const guest=createGuest(scene);
    const pos=guest.root.position;
    pos.set(-50,0,81.5);
    guest.root.rotation.y=Math.PI;
    const guide=createGuide(visit);
    const eye=camera.position, aim=new T.Vector3(), up=camera.up;
    const projected=new T.Vector3(), tint=new T.Color();
    const markers=sites.map(s=>{
        const label=document.createElement("span");
        label.className="marker";label.textContent=s.name;
        get("markers").append(label);
        return label;
    });
    let mode="intro", current=null, nearest=sites[0], nearby=null, area=0, hour=0;
    let yaw=0, pitch=.31, distance=6.7, jump=0, velocity=0, elapsed=0;
    let first=false, rideTime=0, progress=0, lift=.35, liftGoal=.35, step=0, towerArrived=false;
    let prev=performance.now(), messageUntil=0, snapshot=false, lost=false;

    function resize() {
        renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<750?1.6:1.45));
        renderer.setSize(innerWidth,innerHeight,false);
        camera.aspect=innerWidth/innerHeight;
        camera.updateProjectionMatrix();
    }
    resize();
    addEventListener("resize",resize);
    function message(text,seconds=2.6) {
        get("status").textContent=text;
        get("status").hidden=false;
        messageUntil=elapsed+seconds;
    }
    function switchMode(next) {
        resetInput();mode=next;
        const intro=next==="intro", riding=next==="ride";
        get("resort").classList.toggle("welcome",intro);
        get("welcome").hidden=!intro;
        get("hud").hidden=intro;
        get("hud").classList.toggle("riding",riding);
        guest.root.visible=!intro&&!riding;
        for(const id of ["stick","keys","markers","walk"]) get(id).hidden=riding;
        get("action").hidden=get("status").hidden=true;
        get("playing").hidden=!riding;
        canvas.focus({preventScroll:true});
    }
    function resetCamera() {
        yaw=0; pitch=.31;distance=6.7;
    }
    function visit(site) {
        current=null;jump=velocity=0;
        pos.set(site.x,0,site.z);
        guest.root.rotation.y=Math.PI;
        resetCamera();switchMode("walk");locate();
    }
    function finish(complete) {
        const site=current;
        visit(site);
        if(complete) {
            const all=guide.stamp(site);
            message(all ? "全部游玩项目打卡完成！" : "已盖章 · "+site.name);
        }
    }
    function locate() {
        let range=Infinity;
        for(const s of sites) {
            const d=Math.hypot(pos.x-s.x,pos.z-s.z);
            if(d<range){nearest=s;range=d;}
        }
        const inPlaza=pos.z>62;
        area=inPlaza ? 0 : pos.x< -39 && pos.z>20 ? 1 : nearest.area;
        if(area===0&&!inPlaza) area=1;
        nearby=range<3.85 ? nearest : null;
        const name=nearby?.name || areas[area][1];
        if(get("title").textContent!==name) get("title").textContent=name;
        const caption=areas[area][0]===name ? "北京环球度假区" : areas[area][0];
        if(get("zone").textContent!==caption) get("zone").textContent=caption;
        get("action").hidden=!nearby;
        if(nearby && get("action").textContent!==nearby.action) get("action").textContent=nearby.action;
    }
    function viewText() {
        get("view").textContent=first ? "观赏视角" : "乘客视角";
        if(!first && ["film","water","raptor"].includes(current.id)) get("view").textContent="近景视角";
    }
    function interact() {
        if (mode!=="walk"||!nearby) return;
        if (nearby.type==="gate"){
            visit(plaza);message("沿好莱坞大道前行，或打开地图选择设施");return;
        }
        current=nearby;
        switchMode("ride");
        step=rideTime=progress=0;
        towerArrived=false;
        const {id,name,type}=current;
        const ride=world.rides.get(id);
        first=!(["water","film","raptor","castle"].includes(id)||type==="spin");
        viewText();
        get("view").hidden=!!ride.sequence;
        get("lift").hidden=!liftRides.has(id);
        get("lift").textContent="升高";
        lift=liftGoal=.35;
        get("zone").textContent=areas[current.area][0];
        get("title").textContent=name;
        get("time").value=0;
        get("challenge").hidden=!ride.sequence;
        if(ride.sequence) {
            get("challenge").replaceChildren(...["左","中","右"].map((label,i)=>{
                const button=document.createElement("button");
                button.textContent=label+" · "+ride.verb;button.onclick=()=>hit(i);
                return button;
            }));
            message("跟随金色箭头，点下方按钮或按 1、2、3",3);
        } else if(liftRides.has(id)) message("点击升降按钮或按 ↑ ↓ 控制高度");
    }
    function hit(index) {
        if(mode!=="ride") return;
        const sequence=world.rides.get(current.id).sequence;
        if(!sequence) return;
        if(sequence[step]!==index){message("看准金色箭头再试一次",1.1);return;}
        step++;
        if(step===sequence.length) finish(true);
        else message("命中！ "+step+" / "+sequence.length,.65);
    }
    function changeLift(value) {
        liftGoal=value;
        get("lift").textContent=value>.5 ? "降低" : "升高";
    }
    function openGuide(map) {
        resetInput();guide.show(map,area,pos,yaw);
    }
    function leap(){
        if(mode==="walk" && jump===0) velocity=5.9;
    }

    get("start").onclick=()=>visit(sites[0]);
    get("center").onclick=resetCamera;
    get("action").onclick=interact;
    get("view").onclick=()=>{first=!first;viewText();};
    get("lift").onclick=()=>changeLift(liftGoal>.5 ? .05 : .98);
    get("exit").onclick=()=>finish(current?.id==="tower" && progress>=1);
    get("jump").onclick=leap;
    get("map").onclick=()=>openGuide(true);
    get("book").onclick=()=>openGuide(false);
    get("photo").onclick=()=>{snapshot=true;};
    get("sky").onclick=()=>{
        hour=(hour+1)%presets.length;
        get("sky").querySelector("span").textContent=presets[hour].name;
    };

    addEventListener("keydown",event=>{
        if(guide.open||event.metaKey||event.altKey||event.ctrlKey) return;
        const key=event.code;
        if(event.target.tagName==="BUTTON" && ["Space","Enter"].includes(key)) return;
        if(key==="Space" || key.startsWith("Arrow")) event.preventDefault();
        if(event.repeat) return;
        keys.add(key);
        if(key==="KeyM") openGuide(true);
        else if(mode==="intro" && ["Enter","Space"].includes(key)) visit(sites[0]);
        else if(mode==="walk"){
            if(key==="KeyE") interact();
            if(key==="Space") leap();
            if(key==="KeyR") resetCamera();
        } else if(mode==="ride"){
            if(["Escape","KeyE"].includes(key)) finish(false);
            else if(/^Digit[123]$/.test(key)) hit(Number(key[5])-1);
            else if(key==="KeyV"&&!get("view").hidden) get("view").click();
            else if(key==="ArrowUp") changeLift(.98);
            else if(key==="ArrowDown") changeLift(.05);
        }
    });
    addEventListener("keyup",event=>keys.delete(event.code));
    addEventListener("blur",resetInput);
    document.addEventListener("visibilitychange",()=>{prev=performance.now();resetInput();});
    const stick=get("stick");
    function setStick(event){
        if(stickId!==event.pointerId) return;
        const r=stick.getBoundingClientRect();
        const dx=event.clientX-r.left-r.width*.5,dy=event.clientY-r.top-r.height*.5;
        const radius=Math.max(34,Math.hypot(dx,dy));
        axisX=dx/radius;axisY=-dy/radius;
        stick.firstElementChild.style.transform="translate("+axisX*34+"px,"+(-axisY*34)+"px)";
    }
    stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);setStick(e);};
    stick.onpointermove=setStick;
    stick.onlostpointercapture=e=>{if(e.pointerId===stickId)resetInput();};
    const pinch=()=>{
        const [a,b]=pointers.values();
        return Math.hypot(a.x-b.x,a.y-b.y);
    };
    canvas.onpointerdown=e=>{
        if(mode!=="walk" && !(mode==="ride" && current?.id==="tower"))return;
        canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    };
    canvas.onpointermove=e=>{
        if(mode!=="walk" && !(mode==="ride" && current?.id==="tower"))return;
        const p=pointers.get(e.pointerId);
        if(!p) return;
        if(pointers.size===1){
            yaw-=(e.clientX-p.x)*.006;
            pitch=clamp(pitch+(e.clientY-p.y)*.004,-.06,1.16);
        }
        const old=pointers.size===2 ? pinch() : 0;
        p.x=e.clientX;p.y=e.clientY;
        if(old) distance=clamp(distance*old/Math.max(pinch(),1),3,14);
    };
    canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
    canvas.onwheel=e=>{distance=clamp(distance+e.deltaY*.006,3,14);};

    function walk(dt) {
        const down=(a,b)=>Number(keys.has(a)||keys.has(b));
        const u=axisX+down("KeyD","ArrowRight")-down("KeyA","ArrowLeft");
        const v=axisY+down("KeyW","ArrowUp")-down("KeyS","ArrowDown");
        const speed=(keys.has("ShiftLeft")?10:6)/Math.max(1,Math.hypot(u,v));
        const dx=(u*Math.cos(yaw)-v*Math.sin(yaw))*speed;
        const dz=(-v*Math.cos(yaw)-u*Math.sin(yaw))*speed;
        if(world.canWalk(pos.x+dx*dt,pos.z))pos.x+=dx*dt;
        if(world.canWalk(pos.x,pos.z+dz*dt))pos.z+=dz*dt;
        if(dx||dz)guest.root.rotation.y=Math.atan2(dx,dz);
        velocity-=dt*15;
        jump=Math.max(0,jump+velocity*dt);
        if(jump===0)velocity=0;
        guest.animate(dt,Math.hypot(dx,dz),jump);
        locate();
    }

    function positionCamera() {
        up.set(0,1,0);
        let fov=52;
        if(mode==="intro"){
            const d=Math.max(16,10.7/camera.aspect);
            eye.set(entrance.x+Math.sin(elapsed*.12)*1.76,5.1,entrance.z+d);
            aim.set(entrance.x,5.35-d*.134,entrance.z);
        }else if(mode==="walk"){
            aim.set(pos.x,1.44+jump*.47,pos.z);
            const dx=Math.sin(yaw)*Math.cos(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
            let r=distance;
            // Pull the boom in before a building could hide the visitor.
            for(let i=.6;i<r;i+=.23) {
                if(!world.clear(pos.x+dx*i,pos.z+dz*i,.13)){
                    r=Math.max(.53,i-.28);break;
                }
            }
            eye.set(aim.x+dx*r,Math.max(.6,aim.y+r*Math.sin(pitch)),aim.z+dz*r);
            guest.root.visible=r>1.06;
            if(r<1.8) aim.addScaledVector(new T.Vector3(-dx,-Math.sin(pitch),-dz),2);
        }else{
            const ride=world.rides.get(current.id);
            ride.camera(progress,first,eye,aim,up,yaw,pitch,distance);
            fov=first?71:55;
            if(ride.sequence) fov=Math.max(51,2*Math.atan(.72/camera.aspect)*180/Math.PI);
        }
        if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix();}
        camera.lookAt(aim);
        sky.centerOn(camera);
        sun.target.position.copy(eye);sun.target.position.y=0;
        sun.position.set(eye.x-24,42,eye.z+21);
    }
    function showMarkers() {
        camera.updateMatrixWorld();
        const occupied=[];
        for(const [i,s] of sites.entries()){
            const marker=markers[i];
            marker.hidden=true;
            if(s===nearby||Math.hypot(pos.x-s.x,pos.z-s.z)>37) continue;
            projected.set(s.x,3.9,s.z).project(camera);
            const x=(projected.x+1)*innerWidth*.5,y=(1-projected.y)*innerHeight*.5;
            if(projected.z>1||projected.z<0||x<75||x>innerWidth-75||y<110||y>innerHeight-130)continue;
            if(occupied.some(p=>Math.abs(p.x-x)<174&&Math.abs(p.y-y)<52)) continue;
            occupied.push({x,y});
            marker.style.left=x+"px";marker.style.top=y+"px";marker.hidden=false;
        }
    }
    function frame(now) {
        const dt=clamp((now-prev)/1000,0,.08);
        prev=now;
        if(lost||document.hidden||guide.open) return;
        elapsed+=dt;
        if(elapsed>=messageUntil)get("status").hidden=true;
        if(mode==="walk") walk(dt);
        if(mode==="ride"){
            const ride=world.rides.get(current.id);
            rideTime+=dt;
            progress=ride.sequence ? step/ride.sequence.length : Math.min(1,rideTime/ride.duration);
            get("time").value=progress;
            lift=lerp(lift,liftGoal,1-Math.exp(-2*dt));
            if(progress>=1 && current.id==="tower" && !towerArrived) {
                towerArrived=true;
                message("已到达第 99 层，拖动视角环看游乐园，按结束体验返回",5);
            }
            if(progress>=1 && !ride.holdAtEnd)finish(true);
        }
        world.update(elapsed,current?.id,progress,lift);
        positionCamera();
        if(mode==="walk") showMarkers();
        const p=presets[hour],fade=1-Math.exp(-3*dt);
        sky.update(p,fade,elapsed,true,renderer.getPixelRatio());
        scene.fog.color.copy(sky.horizon);
        hemi.intensity=lerp(hemi.intensity,p.fill,fade);
        sun.intensity=lerp(sun.intensity,p.sun,fade);
        sun.color.lerp(tint.setHex(p.color),fade);
        renderer.render(scene,camera);
        if(snapshot) {
            snapshot=false;
            canvas.toBlob(blob=>{
                if(!blob){message("拍照失败，请重试");return;}
                const a=document.createElement("a");
                a.download="北京环球度假区-"+Date.now()+".png";a.href=URL.createObjectURL(blob);
                a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
            });
        }
    }
    canvas.addEventListener("webglcontextlost",e=>{
        e.preventDefault();lost=true;message("正在恢复画面…",Infinity);
    });
    canvas.addEventListener("webglcontextrestored",()=>{lost=false;message("画面已恢复");});
    switchMode("intro");
    frame(performance.now());
    renderer.setAnimationLoop(frame);
    get("start").textContent="开始游园　→";
    for(const id of ["sky","photo","map","book","start"])get(id).disabled=false;
}

try {
    startPark();
} catch(error) {
    console.error(error);
    get("start").textContent="重新载入";
    get("start").disabled=false;
    get("start").onclick=()=>location.reload();
    get("loading").textContent="无法初始化三维场景，请检查浏览器 WebGL 支持。";
}
