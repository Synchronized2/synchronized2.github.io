import {createFormation} from "./zootopia-party.js?v=3";
import {instanceParts} from "./zootopia-art.js?v=3";
import {group,box,ball,drum,buildIsles,road,picnicSeats,tau,stops,vehicle,seat,sit} from "./zootopia-isles.js?v=2";
import {activities,buildCamp,buildDino,buildRiver,makeProps,taskInfo,loadPack,savePack} from "./zootopia-trails.js?v=2";
const T=window.THREE;
const {PI,sin,cos,hypot,abs}=Math;
const clamp=T.MathUtils.clamp;
const names={garage:"风铃车站",camp:"森林露营谷",dino:"远古恐龙岛"};
const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);
const wrap=x=>(x%tau+tau)%tau;
const angle=x=>Math.atan2(sin(x),cos(x));
const stepOut={fish:1.99,tent:3.78,cabin:3.78,raft:2.65,feed:1.36};
const get=id=>document.getElementById("trip-"+id);
const write=(node,s)=>{if(node.textContent!==s)node.textContent=s;};
const three=(x,y,z)=>new T.Vector3(x,y,z);
function garage(p) {
    const g=group(p.node);
    for(const x of [-5,5])for(const z of [-6,1]) {
        drum(g,0x17656a,x,2.16,z,.235,4.31);p.block(x,z,.26);
    }
    box(g,0xf36541,0,4.42,-2.5,11.4,.48,8.3);
    box(g,0xffdf80,0,4.16,-2.5,11.15,.12,8.11);
    for(let j=-4;j<=4;j++)ball(g,0xffefac,j,4.4,1.69,.12);
    for(const x of [-3,0,3]) {
        box(g,0x107578,x,1,-5,1.28,2,.72);
        box(g,0xffefbf,x,1.53,-4.61,.97,.56,.08);
        box(g,0x304c5b,x,1.53,-4.55,.81,.4,.08);p.block(x,-5,.81);
    }
    instanceParts(g);
}
export function createTrip({camera,world,notice,stamp,reset,exit}) {
    const scene=new T.Scene(),land=group(scene);
    scene.background=new T.Color(0xa6ddfd);
    scene.fog=new T.FogExp2(0xb8e6f7,.015);
    const fill=new T.HemisphereLight(0xfff8ea,0xb6c89d,1.19),sun=new T.DirectionalLight(0xffeed3,1.46);
    sun.position.set(45,78,34);scene.add(fill,sun);
    const {pads,clear,near}=buildIsles(land);
    garage(pads.garage);
    const cars=[vehicle(land,false),vehicle(land,true)],bag=loadPack();
    const gear=Array.from({length:4},()=>makeProps(scene));
    const root=world.player.root;
    const spots=Object.fromEntries(Object.entries(activities).map(([key,[id,,x,z]])=>
        [key,{...pads[id].pos(x,z+(stepOut[key]||1.97)),yaw:pads[id].yaw,id}]));
    const pins=[];
    for(const [id,p] of Object.entries(spots)) {
        const m=group(land,p.x,.06,p.z);
        drum(m,0xffefbd,0,0,0,.54,.024);
        drum(m,0xc77b28,0,.014,0,.444,.015);
        const label=document.createElement("button");
        label.textContent=activities[id][1];label.dataset.trail=id;
        get("pins").append(label);pins.push({p,label});
    }
    let rv=false,car=cars[0],people=[],friends=[],phase="foot",job=null,zone="garage";
    let t=0,theta=0,lane=0,speed=0,target=null,view=0,focus=null,river,score=0,age=0;
    let camp,dino,active=false,rvPicnic=false;
    const targetPos=three(0,0,0),point=three(0,0,0);
    function placeCar() {
        const q=road(theta,lane);
        car.root.position.set(q.x,0,q.z);
        car.root.rotation.y=q.yaw+PI/2;
        cars.forEach(c=>c.root.visible=c===car);
        car.awning.visible=rvPicnic;
    }
    function pass(x,z) {
        const p=car.root.position,a=car.root.rotation.y;
        const dx=(x-p.x)*cos(a)-(z-p.z)*sin(a),dz=(x-p.x)*sin(a)+(z-p.z)*cos(a);
        if(abs(dx)<1.74&&dz> (rv?-3.14:-2.64)&&dz<2.73)return false;
        if(rvPicnic&&dx>1.2&&dx<4.3&&abs(dz+.53)<2.36)return false;
        return clear(x,z);
    }
    const formation=createFormation(pass,()=>0,[]);
    function hud() {
        const foot=phase==="foot",drive=phase==="drive",rafting=phase==="river";
        let label,keys,place=names[zone]||"双岛环线";
        if(foot) {
            focus=Object.keys(spots).find(id=>gap(spots[id],root.position)<1.67);
            label=focus?taskInfo(focus,bag).name:"全家上车";
            keys="WASD 移动　·　点地标前往　·　E 互动";
        }else if(drive) {
            label="停车下车";
            place=(rv?"家庭房车":"家庭越野车")+" · "+Math.round(abs(speed)*3.6)+" km/h";
            keys="↑↓ 前进倒车　·　←→ 转向　·　选目的地自动驾驶";
        }else if(phase==="picnic") {
            place="房车野餐 · "+people.length+" 人";label="收棚上车";keys="拖动看家人　·　E 收棚上车";
        }else if(rafting) {
            label="返回码头";place="峡谷漂流 · 晶石 "+score+" / 8";
            keys="左右划桨，收集金色晶石";
        }else{
            label=job.finished?"回到步道":job.next+"  "+job.count+" / "+job.hits;
            keys=job.finished?job.done:"点击按钮或按 E 和家人一起完成";
        }
        write(document.getElementById("zoo-place"),place);
        write(document.getElementById("zoo-keys"),keys);
        write(get("pack"),"木材 "+bag.wood+"　鱼 "+bag.fish+"　烤鱼 "+bag.meals+"　化石 "+bag.fossils+"　幼龙 "+bag.babies);
        write(get("go"),label);
        get("go").disabled=!!job?.cooldown;
        get("cancel").hidden=!job||job.finished;
        get("swap").hidden=!foot;
        write(get("swap"),rv?"换越野车":"换房车");
        get("awning").hidden=!foot||!rv;
        write(get("awning"),"展开棚子野餐");
        get("dest").hidden=!drive;
        get("look").hidden=!(drive||rafting);
        write(get("look"),view?"看前方":"看家人");
        get("pins").hidden=!foot;
        for(const button of get("dest").children)button.classList.toggle("on",button.dataset.to===target);
    }
    function poseReset() {view=0;reset();get("panel").hidden=true;}
    function scatter(x,z,yaw) {
        if(rvPicnic){rvPicnic=false;car.awning.visible=false;}
        phase="foot";job=null;speed=0;target=null;heading=yaw;
        for(const {actor} of people) {
            scene.add(actor.root);
            actor.root.rotation.set(0,yaw+PI,0);
        }
        root.position.set(x,.041,z);
        formation.arrange(friends,root.position,root.rotation.y,true);
        poseReset();hud();
    }
    function parkAt(id) {
        zone=id;
        theta=stops[id];lane=0;rvPicnic=false;placeCar();
    }
    function arrive(id) {
        parkAt(id);
        if(id==="garage"){board();return;}
        const p=pads[id],dest=p.pos(0,11);
        scatter(dest.x,dest.z,p.yaw);
        notice("点地标带家人过去，再按下方按钮一起玩。",3);
    }
    function visit(key) {
        if(phase==="river")river.g.visible=false;
        land.visible=true;
        const p=spots[key];
        if(!p)return;
        if(p.id!==zone)parkAt(p.id);
        scatter(p.x,p.z,p.yaw);
        focus=key;
        const info=taskInfo(key,bag);
        if(info.need)notice(info.need);
    }
    function seats(parent,raft=false) {
        if(!raft)car.boosters.forEach(b=>b.visible=false);
        people.forEach(({id,actor},i)=>{
            const [x,z]=seat(i);
            const height=.996+(i>=2?.18:0);
            const lift=id==="sister"?.29:id==="boy"?.085:0;
            if(!raft && lift) {
                const pad=car.boosters[i];
                pad.scale.y=lift;pad.position.y=height+lift*.5;pad.visible=true;
            }
            sit(actor,id,parent,x,raft?.542:height+lift,z);
        });
    }
    function board() {
        phase="drive";rvPicnic=false;placeCar();seats(car.root);
        speed=0;target=null;job=null;
        poseReset();hud();
    }
    function disembark() {
        const station=Object.keys(stops).find(id=>abs(angle(theta-stops[id]))<.042);
        if(station) {
            const pad=pads[station],q=pad.pos(0,station==="dino"?10.9:9.7);
            zone=station;scatter(q.x,q.z,pad.yaw);stamp("motor");return;
        }
        const p=road(theta,lane);
        for(const side of [1,-1]) {
            const exit=road(theta,lane+side*2.34);
            if(pass(exit.x,exit.z)) {
                scatter(exit.x,exit.z,p.yaw+PI/2);
                stamp("motor");return;
            }
        }
        notice("请往前开一点再下车。");
    }
    function drive(dt,x,y) {
        if(x||y)target=null;
        const path=road(theta);
        const delta=target?angle(stops[target]-theta):0;
        const desired=target?clamp(delta*path.n*1.8,-21,21):y*(y<0?7:18);
        speed=T.MathUtils.damp(speed,desired,!x&&!y&&!target?5:3.6,dt);
        const ds=speed*dt;
        theta=wrap(theta+ds/path.n);
        lane=clamp(lane-x*ds*.42,-2.75,2.75);
        if(target)lane*=Math.exp(-dt*3.3);
        placeCar();
        for(const w of car.wheels)w.rotation.x+=ds/.42;
        if(target && abs(delta)*path.n<.38 && abs(speed)<2) {
            const stop=target;parkAt(stop);disembark();notice("到达"+names[stop]+"，全家下车啦！");
        }
    }
    function walk(dt,x,y,yaw) {
        const dir=Math.atan2(x,-y)+yaw, pace=Math.min(1,hypot(x,y));
        const p=root.position;
        const open=(u,v)=>pass(u,v)&&friends.every(({actor})=>{
            const q=actor.root.position;
            return hypot(u-q.x,v-q.z)>.66||hypot(u-q.x,v-q.z)>gap(p,q);
        });
        const dx=sin(dir)*pace*dt*4.62,dz=cos(dir)*pace*dt*4.62;
        if(open(p.x+dx,p.z))p.x+=dx;
        if(open(p.x,p.z+dz))p.z+=dz;
        if(pace>.05)root.rotation.y+=angle(dir-root.rotation.y)*(1-Math.exp(-dt*14));
        people[0].moving=pace;
        formation.arrange(friends,p,root.rotation.y);
        for(const r of friends) {
            r.moving=formation.follow(r,friends,p,dt)?.88:0;
            const q=r.actor.root.position,goal=r.moving?r.slot:p;
            if(goal)r.actor.root.rotation.y+=angle(Math.atan2(goal.x-q.x,goal.z-q.z)-r.actor.root.rotation.y)*(1-Math.exp(-dt*12));
        }
        zone=Object.keys(pads).find(id=>gap(p,pads[id])<34)||"road";
    }
    function beginTask(id) {
        const info=taskInfo(id,bag);
        if(info.need){notice(info.need);return;}
        if(id==="raft"){
            river??=buildRiver(scene);land.visible=false;
            river.g.visible=true;phase="river";age=0;
            score=river.tick(0,0,0,t);seats(river.boat,true);
            notice("左右划桨，捡起河面上的金色晶石！");
        }else{
            const [area,,x,z]=activities[id],p=pads[area];
            phase="task";
            const water=id==="fish";
            const next={fish:"提竿",cook:"翻烤",feed:"递树叶",hatch:"轻轻敲蛋",dig:"挖一下",chop:"砍一下"};
            job={id,...info,next:next[id]||info.name,count:0,cooldown:0,finished:false,f:0};
            people.forEach(({actor},i)=>{
                const a=[-.29,.32,-.92,.95][i],r=stepOut[id]||1.97;
                const dest=p.pos(x+(water?[-.53,.53,-1.59,1.59][i]:sin(a)*r),z+(water?r:cos(a)*r));
                actor.root.position.set(dest.x,.045,dest.z);
                actor.root.rotation.set(0,p.yaw+PI+(water?0:a),0);
            });
            hit();
        }
        poseReset();hud();
    }
    function hit() {
        if(job.cooldown||job.finished)return;
        job.count++;
        job.cooldown=job.id==="fish"&&job.count===1?1.35:.43;
    }
    function finishJob() {
        job.finished=true;
        for(const [k,v] of Object.entries(job.reward))bag[k]+=v;
        savePack(bag);stamp(job.id);
        notice(job.done+"　"+(job.id==="chop"?"去池塘钓鱼吧":job.id==="fish"?"去篝火旁烤鱼吧":""),3.4);
    }
    function back() {
        if(phase==="river"){
            river.g.visible=false;land.visible=true;stamp("raft");notice("漂流结束，收集到 "+score+" 颗晶石！");focus="raft";
        }
        const p=spots[focus];scatter(p.x,p.z,p.yaw);
    }
    function action() {
        if(!active||!get("panel").hidden)return;
        if(phase==="drive")disembark();
        else if(phase==="picnic")board();
        else if(phase==="river"||job?.finished)back();
        else if(job)hit();
        else if(focus)beginTask(focus);
        else board();
        hud();
    }
    function routeTo(id) {
        if(phase==="river")river.g.visible=false;
        land.visible=true;
        if(phase!=="drive")board();
        get("panel").hidden=true;
        target=id;hud();
    }
    function controls(e) {
        const b=e.target.closest("button");
        if(!b||!active)return;
        const cmd=b.id.slice(5);
        if(b.dataset.trail)visit(b.dataset.trail);
        else if(b.dataset.to)routeTo(b.dataset.to);
        else if(cmd==="go")action();
        else if(cmd==="cancel")back();
        else if(cmd==="look"){view=1-view;reset();}
        else if(cmd==="close")get("panel").hidden=true;
        else if(cmd==="leave")exit();
        else if(cmd==="swap"||cmd==="awning") {
            if(phase!=="foot")return;
            if(cmd==="swap"){rv=!rv;rvPicnic=false;car=cars[+rv];}
            else rvPicnic=!rvPicnic;
            const nearest=Object.keys(stops).reduce((a,b)=>gap(root.position,pads[a])<gap(root.position,pads[b])?a:b);
            zone=nearest;theta=stops[zone];lane=0;placeCar();
            if(rvPicnic) {
                phase="picnic";
                people.forEach(({actor,id},i)=>{
                    const [x,z]=picnicSeats[i];
                    sit(actor,id,car.root,x,.505,z,z>0?PI:0);
                });
                poseReset();
            }else{
                const p=road(theta,-5.28);
                scatter(p.x,p.z,p.yaw+.88);
            }
        }
        hud();
    }
    get("ui").addEventListener("click",controls);
    for(const [id,[area,name]] of Object.entries(activities)){
        const btn=document.createElement("button");
        btn.dataset.trail=id;btn.textContent=name;get(area).append(btn);
    }
    function enter(id,guests) {
        people=[{actor:world.player,id:"boy"},...guests.map(({actor,id})=>({actor,id}))];
        friends=people.slice(1);
        for(const r of people) {
            const body=r.actor.root;
            r.restore={parent:body.parent,p:body.position.clone(),q:body.quaternion.clone(),scale:body.scale.clone(),visible:body.visible};
            body.visible=true;r.hand=body.getObjectByName("Hand.R");
        }
        active=true;get("ui").hidden=false;land.visible=true;
        if(river)river.g.visible=false;
        arrive(id);
    }
    function leave() {
        for(const {actor,restore:r} of people) {
            const body=actor.root;
            r.parent.add(body);body.position.copy(r.p);body.quaternion.copy(r.q);
            body.scale.copy(r.scale);body.visible=r.visible;
            actor.animate(0,.25,0,false,0,null,0,"walk");
        }
        people=[];friends=[];job=null;active=false;
        get("ui").hidden=get("panel").hidden=true;
    }
    function panel() {
        const pos=phase==="river"?pads.dino:phase==="foot"||phase==="task"?root.position:car.root.position;
        get("marker").setAttribute("cx",clamp(160+pos.x*107/122,9,311));
        get("marker").setAttribute("cy",clamp(64+pos.z*40/83,8,120));
        reset();
        get("panel").hidden=!get("panel").hidden;
        write(get("bag"),"木材 "+bag.wood+" · 鲜鱼 "+bag.fish+" · 烤鱼 "+bag.meals+" · 种树 "+bag.trees+" · 化石 "+bag.fossils+" · 孵化 "+bag.babies);
    }
    function cameraAt(yaw,pitch,zoom) {
        const ride=phase==="drive"||phase==="river",rafting=phase==="river";
        const m=rafting?river.boat:car.root;
        let dist=ride?8.2:job?8:6.4,tilt=.34,base=root.rotation.y+PI;
        if(phase==="picnic"){
            car.root.localToWorld(targetPos.set(2.6,.89,-.53));
            base=car.root.rotation.y+PI/2+.095;dist=5.02;tilt=.229;
        }else if(ride) {
            m.getWorldPosition(targetPos);
            base=m.rotation.y+(view?.32:PI+.13);
            tilt=view?.59:rv&&!rafting?.53:.445;
            if(rafting)tilt+=Math.max(0,m.rotation.x*(view?-.82:.82));
            targetPos.y+=.94;
            if(view)dist=6.46;
        }else if(job){
            const [id,,x,z]=activities[job.id],p=pads[id].pos(x,z);
            targetPos.set(p.x,job.id==="feed"?2.26:1,p.z);
            base=pads[id].yaw+.41;
            if(job.id==="feed"||job.id==="cabin")dist=10;
            tilt=.39;
        }else{
            targetPos.copy(root.position);targetPos.y+=1.16;base=0;
        }
        if(phase==="foot")base=heading;
        const az=base+yaw;
        let el=clamp(tilt+pitch-.33,.13,1.19);
        dist*=zoom*(camera.aspect<.85?1.24:1);
        if(rafting) {
            // At side angles lift over the canyon wall and keep the boom above the water.
            el=Math.max(el,.38+Math.max(0,m.rotation.x*(view?-1:1))+.49*Math.abs(sin(yaw)));
            dist=Math.min(dist,8.8);
        }
        const dir=three(sin(az)*cos(el),sin(el),cos(az)*cos(el));
        if(phase==="foot") {
            for(let d=.8;d<dist;d+=.19){
                const x=targetPos.x+dir.x*d,z=targetPos.z+dir.z*d;
                if(!pass(x,z)&&targetPos.y+d*dir.y<4.65){
                    // Tilt over a nearby obstacle instead of moving into the boy.
                    if(d<3.42){
                        el=Math.max(el,Math.atan2(3.62,Math.max(.44,d-.28)));
                        dir.set(sin(az)*cos(el),sin(el),cos(az)*cos(el));
                    } else dist=d-.28;
                    break;
                }
            }
        }
        camera.position.copy(targetPos).addScaledVector(dir,dist);
        camera.lookAt(targetPos);camera.updateMatrixWorld();
        for(const r of people) {
            const p=r.actor.root.getWorldPosition(point);p.y+=.83;
            const u=p.sub(targetPos).dot(dir);
            r.actor.root.visible=phase!=="foot"||r===people[0]||u<.1||u>dist||p.addScaledVector(dir,-u).lengthSq()>.32;
        }
        const occupied=[];
        for(const {label,p} of pins) {
            const show=phase==="foot"&&p.id===zone&&gap(p,root.position)>1.69;
            label.hidden=!show;
            if(!show)continue;
            point.set(p.x,1.54,p.z).project(camera);
            label.hidden=point.z>1||point.z<0||abs(point.x)>.83||point.y>.55||point.y<-.58;
            if(!label.hidden){
                const w=globalThis.innerWidth||800,h=globalThis.innerHeight||600;
                const x=w*(.5+point.x*.5);
                let y=h*(.5-point.y*.5);
                while(occupied.some(q=>Math.abs(q.x-x)<88 && Math.abs(q.y-y)<34))y-=36;
                if(y<99){label.hidden=true;continue;}
                occupied.push({x,y});label.style.left=x+"px";label.style.top=y+"px";
            }
        }
    }
    let heading=0;
    function tick(dt,x,y,yaw,pitch,zoom,weather) {
        if(!get("panel").hidden)return;
        t+=dt;
        const night=weather===2;
        scene.background.setHex([0xa6ddfd,0xffce99,0x304674][weather]);
        scene.fog.color.copy(scene.background);fill.intensity=night?.76:1.19;
        sun.intensity=night?.53:1.46;
        sun.color.setHex([0xffeed3,0xffbb83,0xb4ccff][weather]);
        if(job){
            job.cooldown=Math.max(0,job.cooldown-dt);
            job.f=Math.min(job.count/job.hits,job.f+dt*1.46);
            if(!job.finished&&!job.cooldown&&job.f>=1)finishJob();
        }
        const steps=Math.max(1,Math.ceil(dt/.025));
        for(let i=0;i<steps;i++){
            if(phase==="drive")drive(dt/steps,x,y);
            else if(phase==="foot")walk(dt/steps,x,y,heading+yaw);
            else if(phase==="river"){
                age+=dt/steps;
                score=river.tick(Math.min(1,age/26),x,dt/steps,t);
                if(age>=26)back();
            }
        }
        const p=phase==="drive"||phase==="picnic"?car.root.position:root.position;
        if(phase!=="river"){
            near(p.x,p.z);
            if(pads.camp.node.visible){camp??=buildCamp(pads.camp);camp(bag,job?.id,t,job?.f||0);}
            if(pads.dino.node.visible){dino??=buildDino(pads.dino);dino(bag,job?.id,t,job?.f||0);}
        }
        const seated=phase==="drive"||phase==="river"||phase==="picnic";
        for(const prop of gear)prop.g.visible=false;
        people.forEach(({actor,id,moving,hand},i)=>{
            const k=job?.id,tool=k==="fish"?"fish":k==="chop"&&id==="sister"?"feed":
                k==="tent"||k==="cabin"?(job.reward.wood?"build":"snack"):k==="plant"?"feed":k;
            const pose=phase==="picnic"?"eat":!job||job.finished?"trip":k==="fish"?"fishing":k==="chop"||k==="dig"?"play":"cook";
            actor.animate(t+i*.13,Math.min(.1,dt),phase==="foot"?moving||0:0,seated,0,null,0,pose);
            if(job&&hand&&!job.finished) {
                const prop=gear[i];
                prop.g.visible=true;hand.getWorldPosition(prop.g.position);
                prop.g.rotation.y=actor.root.rotation.y;
                prop.g.scale.setScalar(id==="sister"?.69:id==="boy"?.86:1);
                prop.show(tool,job.f);
            }
        });
        cameraAt(yaw,pitch,zoom);hud();
    }
    return {scene,enter,leave,tick,action,panel,get paused(){return !get("panel").hidden;}};
}
