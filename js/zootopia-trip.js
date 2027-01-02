import {formula,goldenSpyder,tank} from "./zootopia-sports.js?v=2";
import {overlap} from "./zootopia-streets.js?v=9";
import {controls as poseControls,span} from "./zootopia-action.js?v=1";
import {selection,guide,trailSites,halo,pickSurface} from "./zootopia-access.js?v=2";
import {carHull,atFloat} from "./zootopia-traffic.js?v=2";
import {east,aisle,home,towerBay,linkZ,crossing,highway,forestRoad,townClear,treeClear} from "./zootopia-roads.js?v=2";
import {navigate,segmentClear,townGround} from "./zootopia-drive.js?v=1";
import {createFormation} from "./zootopia-party.js?v=5";
import {instanceParts} from "./zootopia-art.js?v=5";
import {group,box,ball,drum,buildIsles,ground,road,stops,vehicle,seat,sit,row,support,clearSteps,rod,part,tau} from "./zootopia-isles.js?v=6";
import {activities,buildCamp,buildDino,buildRiver,makeProps,taskInfo,loadPack,savePack} from "./zootopia-trails.js?v=7";
import {gates,decorate,buildAdventure,stepAdventure} from "./zootopia-adventure.js?v=10";
import {surrey,signals,sightseeing,honk} from "./zootopia-transit.js?v=2";
const trails={...activities,...gates};
const T=window.THREE;
const {PI,sin,cos,hypot,abs}=Math;
const clamp=T.MathUtils.clamp;
const names={home:"风铃树屋",tower:"天际塔",town:"石桥小镇",bridge:"风铃湾大桥",forest:"林间大道",garage:"风铃车站",camp:"森林露营谷",dino:"远古恐龙岛",cove:"海盗岛",future:"星际未来城",range:"野生动物园",frost:"冰雪山谷"};
const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);

const angle=x=>Math.atan2(sin(x),cos(x));
const stepOut={sub:3.1,fish:1.99,tent:3.78,cabin:3.78,raft:2.65,feed:1.36};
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
    // Pump hoses, round gauges, striped canopy and shed rafters.
    for(const x of [-3,0,3]){
        for(const b of [-1,1]){
            const a=x+.531*b;
            rod(g,0x273c43,[a,1.32,-4.87],[a,.576,-4.56],.036);
            rod(g,0x273c43,[a,.576,-4.56],[a,.405,-4.69],.034);
            box(g,0xffa244,a,1.23,-4.566,.104,.354,.132);
        }
        for(let j=-1;j<=1;j++)box(g,0x70dfc6,x+j*.182,1.517,-4.489,.112,.18,.039);
        box(g,0x244555,x,.115,-5,1.591,.23,.93);
    }
    for(const x of [-5,5])for(const z of [-6,1]){
        drum(g,0xe79239,x,.362,z,.365,.728);
        rod(g,0x215450,[x,2.833,z],[x*.68,4.11,z],.12);
    }
    for(let i=-7;i<=7;i++){
        box(g,i%2?0xffc456:0xd74b36,i*.737,4.76,-2.5,.736,.24,8.423);
    }
    instanceParts(g);
}
export function createTrip({scene,camera,world,parade,notice,stamp,reset,exit,townWalk=()=>true,height=()=>0}) {
    const land=group(scene);
    // This road reaches the forest long after the town has been culled.
    const link=world.outside?.getObjectByName("风铃公路");
    if(link)scene.add(link);
    const continent=world.outside?.getObjectByName("风铃大陆");
    if(continent)scene.add(continent);
    const {pads,clear,near}=buildIsles(land);
    garage(pads.garage);
    const suv=vehicle(scene,false),cars=[suv],bag=loadPack();
    const soloKey="zootopia-solo-car-v1";
    let racer,spyder,tankCar,vehicleKind="formula";
    try{
        const saved=localStorage.getItem(soloKey);
        vehicleKind=saved==="gold"||saved==="tank"?saved:"formula";
    }catch{}
    const hull={},probe={familyCar:true},pedestrians=[],walkingParty=[];
    const streets=parade?.streets;
    let traffic="",trafficUntil=0,braking=false;
    // A tiny shared lamp per pair, no point lights or per-frame materials.
    suv.root.name="家庭越野车";
    function ensureBoostFx(v){
        if(v.boostFx)return v.boostFx;
        const g=new T.Group();g.name="无限氮气喷焰";
        const mat=new T.MeshBasicMaterial({color:0x5fe9ff,transparent:true,opacity:.9});
        const glow=new T.Mesh(new T.SphereGeometry(.22,10,6),new T.MeshBasicMaterial({color:0xffdf6e,transparent:true,opacity:.85}));
        for(const x of [-.48,.48]){
            const flame=new T.Mesh(new T.ConeGeometry(.18,.92,9),mat);
            flame.rotation.x=-PI/2;flame.position.set(x,.45,-2.16);g.add(flame);
            const halo=glow.clone();halo.position.set(x,.45,-2.48);halo.scale.set(.72,.72,1.25);g.add(halo);
        }
        g.visible=false;v.root.add(g);v.boostFx=g;return g;
    }
    function boostFx(){
        const g=ensureBoostFx(car);g.visible=phase==="drive"&&!bike&&nitro>0;
        if(g.visible)g.scale.setScalar(.88+.16*sin(t*28));
    }
    const lamps=suv.brakes=new T.InstancedMesh(new T.BoxGeometry(.32,.18,.035),
        new T.MeshBasicMaterial({color:0xff3226}),2);
    for(let j=0;j<2;j++)lamps.setMatrixAt(j,new T.Matrix4().makeTranslation(j?-.91:.91,1,-2.05));
    lamps.visible=false;suv.root.add(lamps);
    let bike=false,lampMode=0,halt=false,bell=-1,coach=null,bus=null,stop=null,pedal=0,landing=-2;
    // Seat poses come from the rig. Settle each rider onto their own cushion
    // without ever translating an actor through the body of the vehicle.
    function settle(){
        for(const [i,r] of people.entries()){
            r.seatY=r.actor.root.position.y;
            r.sittingAt=t+i*.055;
        }
    }
    function sitting(r){
        const f=clamp((t-r.sittingAt)/.36,0,1);
        const weight=1-f*f*(3-2*f);
        r.actor.root.position.y=r.seatY+weight*(r.id==="sister"?.056:.106);
        return weight;
    }
    const line=()=>streets.stopsAt.indexOf(stop);
    const nearestStop=()=>phase==="foot"&&streets?.stopsAt.findIndex(q=>gap(q,root.position)<3.2);
    function platform(q){
        for(const offset of [1.65,-1.65,2.6,-2.6,3.65,-3.65]){
            const x=q.x+offset,z=q.z+q.sign*.85;
            if(pass(x,z)&&!busy(x,z,.45))return {x,z};
        }
    }
    // At a stop the carriageway must never be a fallback standing slot.
    function unload(q,slot){
        const safe=(x,z)=>q.sign*(z-q.z)>.09&&pass(x,z)&&!busy(x,z,.43);
        const platformGroup=createFormation(safe,groundY,[]);
        const facing=q.sign>0?Math.PI:0;
        platformGroup.arrange(friends,slot,facing);
        if(friends.some(r=>!r.slot))return false;
        if(phase==="river")river.g.visible=false;
        for(const prop of gear)prop.g.visible=false;
        alight();
        scatter(slot.x,slot.z,facing);
        root.rotation.y=facing;
        platformGroup.arrange(friends,slot,facing,true);
        return true;
    }
    function alight(){
        if(!stop)return;
        coach?.release();bus=null;stop=null;
    }
    // A car left in an active bus lane can stop the whole loop. Check
    // swept bus hulls once per transfer, including the two U-turns. A car
    // parked outside those lanes is left exactly where the family put it.
    function blocksService(){
        const h=parkedHull();
        if(!h)return false;
        const seen=new Set();
        for(const v of streets.cars){
            if(!v.bus||seen.has(v.lane))continue;
            seen.add(v.lane);
            const test={width:v.width,length:v.length+.25};
            for(let d=0;d<v.lane.total;d+=.5){
                v.lane.sample(test,d);
                if(overlap(h,test,.11))return true;
            }
        }
        return false;
    }
    function callBus(i){
        const q=streets?.stopsAt[i];
        if(!q)return false;
        const slot=platform(q);
        if(!slot||!unload(q,slot)){notice("站台太挤啦，请换一个站。");return false;}
        if(blocksService()){
            parked=false;car.root.visible=false;parade?.route?.(null);
            notice("车道要留给公交，家庭车已回库，随时可以再叫车。");
        }
        stop=q;phase="station";view=0;hud();
        return true;
    }
    function transit(dt,yaw,pitch,zoom,night){
        const next=streets.stopsAt[line()^1];
        const riding=!!bus;
        const total=Math.min(1.6,dt*(riding?1:6));
        const steps=Math.ceil(total/.05)||1;
        if(!riding)streets.focus(root.position);
        for(let n=0;n<steps;n++){
            streets.tick(total/steps,pedestrians,parkedHull());
            if(!bus){
                const v=streets.cars.find(c=>c.bus&&c.wait>0&&c.last===stop);
                if(!v)continue;
                bus=v;coach??=sightseeing();coach.attach(bus,people);settle();
                v.wait=Math.max(1.35,v.wait);phase="bus";view=1;
                break;
            }
            if(bus.last===next&&bus.wait>0){
                const q=platform(next);
                if(!q||!unload(next,q)){bus.wait=1;continue;}
                notice("到达"+next.name+"，全家下车啦！");
                if(q.x<93)exit?.(true,next);
                return;
            }
        }
        const p=bus||root.position;
        land.visible=p.x>34;near(p.x,p.z);streets.root.visible=true;streets.focus(p);streets.paint(p,night);
        if(parade){
            parade.root.visible=p.x<110;
            if(parade.root.visible)parade.tick(Math.min(.12,dt),pedestrians,pass,parkedHull());
        }
        for(const [i,r] of people.entries()){
            const brace=bus?sitting(r):0;
            r.actor.animate(t,.06,0,!!bus,0,null,0,bus?{outing:true,look:sin(t+i)*.28,brace}:"walk");
        }
        const a=yaw+(bus?bus.g.rotation.y+(view?1.139:PI+.48):stop.sign>0?0:PI);
        const d=(camera.aspect<.85?9.4:7.2)*clamp(zoom,.9,1.65),h=clamp(pitch+(bus?.42:.25),.49,1.23);
        if(bus){
            // Three r149 skips an object only for the boolean false (not numeric 0).
            coach.panels.visible=Math.abs(sin(a-bus.g.rotation.y))>.812;
            coach.roof.visible=h<.566;
        }
        targetPos.set(p.x,bus?1.646:.96,p.z-(bus?0:stop.sign*1.6));
        camera.position.copy(targetPos).addScaledVector(point.set(sin(a)*cos(h),sin(h),cos(a)*cos(h)),d);
        camera.lookAt(targetPos);camera.updateMatrixWorld();
        hud();
    }
    function pickVehicle(){
        if(bike&&!cycle){cycle=surrey(scene);cycle.root.name="家庭脚踏车";cars.push(cycle);}
        let next=bike?cycle:suv;
        if(!bike&&people.length===1){
            if(!racer){racer=formula(scene);cars.push(racer);}
            if(!spyder){spyder=goldenSpyder(scene);cars.push(spyder);}
            if(!tankCar){tankCar=tank(scene);cars.push(tankCar);}
            next=vehicleKind==="gold"?spyder:vehicleKind==="tank"?tankCar:racer;
        }
        if(car===next)return;
        next.root.position.copy(car.root.position);
        next.root.rotation.copy(car.root.rotation);
        car.root.visible=false;
        car=next;
        car.root.visible=parked;
    }
    const canSwap=()=>people.length===1&&!bike&&!target&&
        (phase==="drive"?abs(speed)<.05:phase==="foot"&&parked&&gap(root.position,car.root.position)<10);
    const gear=Array.from({length:4},()=>makeProps(scene));
    const root=world.player.root;
    const spots=Object.fromEntries(Object.entries(trails).map(([key,[id,,x,z]])=>
        [key,{...pads[id].pos(x,z+(stepOut[key]||1.97)),yaw:pads[id].yaw,id}]));
    const footprints=trailSites(trails,pads,spots),choices=selection(footprints);
    const targetRing=halo(land);
    const footpath=guide((x,z)=>dry(x,z)&&!aroundCar(x,z),pass,notice);
    let facing=0;
    const pins=[];
    for(const [id,p] of Object.entries(spots)) {
        const m=group(land,p.x,.06,p.z);
        drum(m,0xffefbd,0,0,0,.54,.024);
        drum(m,0xc77b28,0,.014,0,.444,.015);
        const label=document.createElement("button");
        label.textContent=trails[id][1];label.dataset.trail=id;
        get("pins").append(label);pins.push({p,label});
    }
    let cycle,car=suv,people=[],friends=[],phase="foot",job=null,zone="garage";
    let nitro=0;
    let t=0,route=[],parked=false,speed=0,target=null,view=0,focus=null,river,score=0,age=0;
    let camp,dino,active=false;
    const rides=new Map(),built=new Set(["garage","camp","dino"]);
    let ride,done=false,rideTime=0;
    const raceLevels=["easy","normal","hard"],raceNames={easy:"轻松",normal:"标准",hard:"挑战"};
    const raceVehicles=["kart","formula","gold"],raceVehicleNames={kart:"卡丁车",formula:"F1方程式赛车",gold:"黄金版兰博基尼"};
    let raceDifficulty="normal",raceVehicle="kart";
    function prepare(id){
        if(!built.has(id)){decorate(id,pads[id]);built.add(id);}
        // Register solid props before choosing a landing slot, even on direct visits.
        if(id==="camp")camp??=buildCamp(pads.camp);
        if(id==="dino")dino??=buildDino(pads.dino);
    }
    function startRide(id){
        if(!rides.has(id))rides.set(id,buildAdventure(id));
        ride=rides.get(id);
        focus=id;done=false;rideTime=0;
        phase="adventure";poseReset();
        for(const {actor} of people)actor.root.visible=true;
        nitro=0;
        if(id==="kart"){
            ride.setDifficulty?.(raceDifficulty);
            ride.setVehicle?.(raceVehicle);
        }
        ride.start(people);
        hud();
    }
    const targetPos=three(0,0,0),point=three(0,0,0);
    const bays={home,tower:towerBay,...Object.fromEntries(Object.entries(stops).map(([k,a])=>[k,road(a)]))};
    const sites=Object.values(pads);
    const busy=(x,z,r)=>world.residents?.some(m=>!people.some(a=>a.actor===m.actor)&&
        hypot(m.actor.root.position.x-x,m.actor.root.position.z-z)<r+.52);
    // Static vehicle clearance is independent of tree/guest registration
    // and of when a district is streamed in. Protect the outlying structures
    // that extend past the circular trailhead pads as well.
    const structures=sites.map(({x,z})=>({x,z,r:14.65}));
    for(const [pad,u,v,r] of [[pads.dino,0,-24,8.8],[pads.dino,-14,-11,5.1],
        [pads.dino,12,-11,3.9],[pads.camp,0,-10.4,4.86]]){
        structures.push({...pad.pos(u,v),r});
    }
    function drivable(x,z,r=2.74) {
        if(x<152)return townGround(x,z,r,true);
        if(!ground(x,z,r))return false;
        for(const q of structures)if((q.x-x)**2+(q.z-z)**2<(q.r+r)**2)return false;
        return true;
    }
    // A little extra room keeps a tangent to a curved wall safe even
    // when the rendering frame samples it between planner checkpoints.
    const routeClear=(x,z)=>drivable(x,z,2.76);
    function danger(x,z,yaw,dir=0,pad=.12){
        if(x>105&&!streets)return "";
        carHull(probe,x,z,yaw,false);
        if(priority&&target)pad=.005;
        const reason=parade?.hazard(probe,dir,Math.max(.26,pad))||streets?.hazard(probe,dir,pad,!dir)||"";
        if(target&&priority>0&&(reason==="路口礼让"||reason==="车辆转弯")){
            // Ignore a stale reservation, never the vehicles occupying it.
            const other=streets.cars.find(c=>overlap(probe,c,pad));
            return other?(other.bus?"礼让公交":"礼让汽车"):"";
        }
        return reason;
    }
    function groundY(x,z){
        if(forestRoad(x,z))return .08;
        if(x<152)return highway(x,z)?.106:height(x,z);
        return abs(hypot((x-east)/122,z/83)-1)<.05?.045:0;
    }
    function put(x,z,yaw) {
        car.root.position.set(x,groundY(x,z)-.034,z);
        car.root.rotation.y=yaw;
        parked=true;
        cars.forEach(c=>c.root.visible=c===car);
    }
    function aroundCar(x,z){
        if(!parked)return false;
        const p=car.root.position,a=car.root.rotation.y;
        const dx=(x-p.x)*cos(a)-(z-p.z)*sin(a),dz=(x-p.x)*sin(a)+(z-p.z)*cos(a);
        return abs(dx)<1.74&&dz>-2.67&&dz<2.77;
    }
    function dry(x,z){
        return x<152 ? crossing(x,z,.45)||townWalk(x,z)&&treeClear(x,z,.28) : clear(x,z);
    }
    let unloading=false;
    function pass(x,z){return (unloading||!aroundCar(x,z))&&!parade?.blocked(x,z)&&!streets?.blocked(x,z)&&dry(x,z);}
    const formation=createFormation(pass,groundY,[]);
    // Exiting a parked car is allowed to use the space immediately beside its
    // own hull. Static buildings, water, parade barriers and other vehicles
    // remain blocking hazards.
    const exitPass=(x,z)=>!parade?.blocked(x,z)&&!streets?.blocked(x,z)&&dry(x,z);
    const exitFormation=createFormation(exitPass,groundY,[]);
    function locate(p) {
        if(p.x<95)return "town";
        if(p.x<155&&abs(p.z-linkZ)<6)return "bridge";
        if(forestRoad(p.x,p.z))return "forest";
        return Object.keys(pads).find(id=>gap(p,pads[id])<34)||"road";
    }
    function findBay(p){
        // A car may fit in a courtyard yet have no way out. Check the
        // connection to open ground before seating anybody in that pocket.
        const free=q=>routeClear(q.x,q.z)&&!danger(q.x,q.z,q.yaw,0,.32)&&
            (q.x<-27||q.x>78||q.z<-16||q.z>40||navigate(q,{x:86,z:linkZ},routeClear,true));
        if(parked && gap(p,car.root.position)<10){
            const q={...car.root.position,yaw:car.root.rotation.y};
            if(free(q))return q;
        }
        if(gap(p,{x:-16,z:5.2})<7&&free(home))return home;
        if(streets&&abs(p.x+28.65)<5&&p.z>-12&&p.z<26){
            const q={x:-28.65,z:p.z,yaw:PI};
            if(free(q))return q;
        }
        if(parade&&abs(p.x)<28&&(abs(p.z-linkZ)<15||p.z<5&&!free({...p,yaw:PI}))){
            const side=p.z<linkZ?-1:1,z=linkZ+side*1.76,yaw=side*PI/2;
            for(let i=0;i<=20;i++){
                const x=p.x+(i%2?1:-1)*Math.ceil(i/2);
                if(free({x,z,yaw}))return {x,z,yaw};
            }
        }
        if(streets&&p.x>35&&p.x<213&&abs(p.z-linkZ)<13){
            const q={x:p.x,z:linkZ,yaw:PI/2};
            if(free(q))return q;
            for(let i=1;i<=12;i++)for(const sign of [1,-1]){
                const bay={...q,x:q.x+sign*i};
                if(free(bay))return bay;
            }
        }
        if((gap(p,{x:0,z:28})<6 || gap(p,{x:0,z:16.7})<5)&&free(towerBay))return towerBay;
        for(const id of Object.keys(pads))if(gap(p,pads[id])<18){
            const q={...bays[id],yaw:bays[id].yaw+PI/2};
            if(free(q))return q;
        }
        // Within a road corridor start between the traffic lanes. Avoid
        // pulling out across both lanes and turning broadside to a bus.
        if(streets&&p.x>88&&p.x<464&&abs(p.z-32)<12){
            const q={x:p.x,z:32,yaw:PI/2};
            if(free(q))return q;
        }
        if(streets&&p.x>=213){
            const a=Math.atan2(-p.z/83,(east-p.x)/122);
            const q=road(a);q.yaw+=PI/2;
            if(gap(p,q)<9&&free(q))return q;
        }
        // On grass or a footpath, start here. Only move the pickup when
        // the vehicle would overlap a building, water or another vehicle.
        for(let r=0;r<=48;r+=1.2)for(let i=0;i<(r?32:1);i++){
            const a=i*PI/16,x=p.x+r*sin(a),z=p.z+r*cos(a);
            const yaw=abs(z-linkZ)<5?PI/2:PI;
            if(free({x,z,yaw}))return {x,z,yaw};
        }
        return Object.values(bays).sort((a,b)=>gap(a,p)-gap(b,p)).find(free);
    }
    function summon(){
        const at=findBay(root.position);
        if(!at)return false;
        put(at.x,at.z,at.yaw);return true;
    }
    function hud() {
        if(!active)return;
        const foot=phase==="foot",drive=phase==="drive",rafting=phase==="river";
        // Family driving is destination-based. Keep manual vehicle controls
        // out of the UI so the automatic route is the only driving flow.
        get("wheelhouse").hidden=true;
        const race=ride?.kind==="kart";
        get("boost").hidden=!((drive&&!bike)||race);
        write(get("boost"),nitro>0?"氮气喷射中":"氮气加速 ∞");
        get("race").hidden=true;
        get("go").hidden=false;
        get("look").hidden=true;
        get("cycle").hidden=!drive||!!target||abs(speed)>.45;
        write(get("cycle"),bike?"换汽车":"脚踏车");
        get("lamps").hidden=bike;
        write(get("lamps"),["自动灯","开灯中","已关灯"][lampMode]);
        write(get("horn"),bike?"铃铛":"鸣笛");
        write(get("stop"),halt?"起步":"刹车");
        get("next").hidden=true;
        get("board").hidden=true;
        targetRing(null);
        get("again").hidden=!ride||!done;
        get("race").hidden=true;
        get("race-car").hidden=true;
        const gallery=ride?.exhibits;
        get("giants").hidden=!gallery||!!view;
        get("previous").hidden=get("species").hidden=!gallery;
        get("pause").hidden=!gallery||gallery.close||!!view;
        if(gallery){
            write(get("giants"),gallery.close?"回到展车":"近看");
            write(get("pause"),gallery.paused?"自动巡游":"暂停巡游");
        }
        get("pack").hidden=!!ride||rafting;
        get("solar").hidden=!ride||!["moon","city"].includes(focus);
        if(stop){
            for(const k of ["swap","awning","dest","cancel","pins","pack","board","next"])get(k).hidden=true;
            const next=streets.stopsAt[line()^1];
            get("look").hidden=!bus;write(get("look"),view?"看街景":"看家人");
            get("go").disabled=false;write(get("go"),bus?"下一站下车":"取消等车");
            write(document.getElementById("zoo-place"),bus?"风铃公交 · 开往"+next.name:stop.name+"站 · 等车中");
            write(document.getElementById("zoo-keys"),bus?"到站自动下车 · 拖动看沿途风景":"公交进站后全家自动上车");
            return;
        }
        if(ride){
            if(ride.kind==="kart"){
                const race=ride.getDifficulty?.(),carChoice=ride.getVehicle?.();
                get("race").hidden=!race;
                get("race-car").hidden=!carChoice;
                if(race)write(get("race"),"赛车难度 · "+(raceNames[race.id]||race.name));
                if(carChoice)write(get("race-car"),"赛车 · "+(raceVehicleNames[carChoice.id]||carChoice.name));
            }
            write(get("go"),gallery?"离馆":done?"回到步道":"结束游玩");
            get("go").disabled=false;
            for(const key of ["swap","awning","dest","cancel","pins"])get(key).hidden=true;
            get("look").hidden=!!ride.walk;
            write(get("look"),view?(gallery?"看巨兽":"看前方"):"看家人");
            return;
        }
        let label,keys,place=names[zone]||"风铃大陆";
        if(foot) {
            focus=choices.update(root.position,facing);
            get("next").hidden=!choices.multiple||!!footpath.goal;
            get("board").hidden=!focus||!!footpath.goal;
            targetRing(choices.current,footpath.goal);
            label=gates[focus]?gates[focus][1]:focus?taskInfo(focus,bag).name:"上车";
            if(nearestStop()>=0&&!focus&&streets){
                label="等公交";get("board").hidden=false;
            }
            if(footpath.goal){
                label="停止前往";place="前往"+(trails[footpath.goal.id]?.[1]||"选中地点");
            }
            keys="点设施游玩　·　点地面走动　·　摇杆接管";
        }else if(drive) {
            label="下车";
            place=car.root.name+" · "+Math.round(abs(speed)*3.6)+" km/h";
            place+=" · "+(traffic||names[locate(car.root.position)]||"环岛公路");
            keys=people.length===1?"点击地图自动驾驶　·　随时可下车":"点击地图自动驾驶　·　全家随时可下车";
            get("go").hidden=false;
            get("go").disabled=false;
            get("look").hidden=true;
        }else if(rafting) {
            label="返回码头";place="激流勇进 · 晶石 "+score+" / 8";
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
        get("awning").hidden=true;
        get("swap").hidden=!canSwap();
        const nextVehicle=vehicleKind==="formula"?"黄金版兰博基尼":vehicleKind==="gold"?"坦克":"方程式赛车";
        write(get("swap"),"换"+nextVehicle);
        // Destination routing is selected from the regional map. The old
        // two-button fixed route strip is intentionally kept empty.
        get("dest").hidden=true;
        get("look").hidden=!rafting;
        write(get("look"),view?"看前方":"看家人");
        get("pins").hidden=!foot;
        boostFx();
        for(const button of get("dest").children)button.classList.toggle("on",button.dataset.to===target);
    }
    function poseReset() {footpath.stop();choices.reset();view=0;reset();}
    function scatter(x,z,yaw) {
        if(phase==="drive"||phase==="bus")landing=t;
        ride=null;phase="foot";job=null;speed=0;target=null;heading=yaw;
        for(const {actor} of people) {
            scene.add(actor.root);
            actor.root.rotation.set(0,yaw+PI,0);
        }
        root.position.set(x,groundY(x,z),z);
        zone=locate(root.position);
        formation.arrange(friends,root.position,root.rotation.y,true);
        poseReset();hud();
    }
    function visit(key) {
        if(phase==="river")river.g.visible=false;
        land.visible=true;
        const p=spots[key];
        if(!p)return false;
        zone=p.id;prepare(zone);
        scatter(p.x,p.z,p.yaw);
        focus=key;
        if(gates[key])return true;
        const info=taskInfo(key,bag);
        if(info.need)notice(info.need);
        return true;
    }
    // A map jump is a scene transfer, not a hidden vehicle trip. The family
    // arrives at the district entrance on foot and can start the car later.
    function enterArea(id) {
        const pad=pads[id];
        if(!pad)return false;
        if(phase==="river")river.g.visible=false;
        land.visible=true;
        prepare(id);
        nitro=0;boostFx();
        car.root.visible=false;
        const p=pad.pos(0,11.55);
        zone=id;
        scatter(p.x,p.z,p.yaw);
        focus=id;
        return true;
    }
    function jumpTo(id) {
        if(!active||phase==="drive"||phase==="bus")return false;
        if(ride||phase==="river"||job)back();
        if(trails[id]) {
            const ok=visit(id);
            if(ok&&(gates[id]||id==="raft"))beginTask(id);
            return ok;
        }
        return enterArea(id);
    }
    function seats(parent,raft=false) {
        clearSteps(parent);
        if(!raft&&bike)for(const m of [...car.pedals,...car.arms])m.visible=false;
        if(!raft)car.boosters.forEach(b=>b.visible=false);
        people.forEach(({id,actor},i)=>{
            if(!raft&&car.seat){
                const {x,y,z,floor}=car.seat;
                support(parent,i,id,x,y,z,floor);
                sit(actor,id,parent,x,y,z);
                return;
            }
            const slot=row(people,i);
            const [x,z]=seat(slot);
            const height=.996+(slot>=2?.18:0);
            const lift=id==="sister"?.29:id==="boy"?.085:0;
            if(!raft && lift) {
                const pad=car.boosters[slot];
                pad.scale.y=lift;pad.position.y=height+lift*.5;pad.visible=true;
            }
            const y=raft?.542:height+lift;
            if(raft||!bike)support(parent,i,id,x,y,z,raft?.122:.585);
            sit(actor,id,parent,x,y,z);
        });
        if(!raft)settle();
    }
    function board() {
        pickVehicle();
        if(!summon())return false;
        halt=false;phase="drive";seats(car.root);
        speed=0;target=null;job=null;traffic="";car.brakes.visible=false;
        poseReset();hud();return true;
    }
    function disembark() {
        const p=car.root.position,a=car.root.rotation.y;
        target=null;speed=0;route=[];car.brakes.visible=false;traffic="";
        const station=Object.keys(pads).find(k=>gap(bays[k],p)<2);
        // Start at the passenger door; on bridges try the other door or
        // either bumper. Reserve valid positions for the entire family.
        const exits=[];
        if(station)exits.push(pads[station].pos(0,11.55));
        for(const z of [0,.99,-1.03])for(const x of [2.39,-2.39,3.1,-3.1])
            exits.push({x:p.x+x*cos(a)+z*sin(a),z:p.z+z*cos(a)-x*sin(a)});
        for(const d of [3.6,4.6,5.6])for(let i=0;i<20;i++)
            exits.push({x:p.x+d*cos(i*PI/10),z:p.z+d*sin(i*PI/10)});
        for(const q of exits) {
            if(!exitPass(q.x,q.z)||busy(q.x,q.z,.43))continue;
            exitFormation.arrange(friends,q,a,true);
            if(friends.some(r=>!r.slot))continue;
            unloading=true;
            scatter(q.x,q.z,station?pads[station].yaw:a+PI);
            unloading=false;
            stamp("motor");
            if(q.x<94)exit?.(true);
            return true;
        }
        notice("车停好了，这里太窄，请挪一点再下车。");return false;
    }
    let steer=0,waiting=0,priority=0,stalled=0;
    const lastProgress={x:0,z:0};
    // If two vehicles are yielding to one another, drive around the queue.
    // Keep the remainder of the itinerary and never bypass a static wall.
    function bypass(p) {
        // Stay between the lanes on bridges, with no shoulder to pass on.
        if(p.x>94&&p.x<157&&abs(p.z-linkZ)<5)return false;
        const objects=[];
        for(const c of streets?.cars||[])if(gap(p,c)<29)objects.push(c);
        for(const f of parade?.floats||[])if(gap(p,f.position)<29){
            objects.push({...f.position,s:cos(f.rotation.y),c:-sin(f.rotation.y),length:2.84,width:1.85});
        }
        if(!objects.length)return false;
        // If an AI vehicle has already pulled up close, allow the first
        // step to move away without requiring a full turning circle.
        const separation=(x,z,c)=>{
            const u=x-c.x,v=z-c.z;
            const dx=Math.max(0,abs(u*c.c-v*c.s)-c.width);
            const dz=Math.max(0,abs(u*c.s+v*c.c)-c.length);
            return dx*dx+dz*dz;
        };
        const margins=objects.map(c=>Math.min(9.2,separation(p.x,p.z,c)-.001));
        const free=(x,z)=>{
            if(!routeClear(x,z)||abs(p.x-x)>30||abs(p.z-z)>30)return false;
            for(let i=0;i<objects.length;i++){
                if(separation(x,z,objects[i])<margins[i])return false;
            }
            return true;
        };
        for(const distance of [12,18,25]){
            let i=0;
            while(i+1<route.length&&gap(p,route[i])<distance)i++;
            const q=route[i],d=gap(p,q),u=Math.min(1,distance/d);
            const join=u===1?q:{x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u};
            if(!free(join)||u<1&&!segmentClear(join,q,routeClear))continue;
            const path=navigate(p,join,free,true);
            if(path&&path.length>1){
                route=[...path,...route.slice(i+(u===1?1:0))];
                return true;
            }
        }
        return false;
    }
    function hitDynamic(x,z,yaw,dx,dz){
        const h=carHull(probe,x,z,yaw,false);
        for(const v of streets?.cars||[]){
            if(v.knocked||!overlap(h,v,.24))continue;
            if(streets.knockout?.(v,dx,dz,12.5)){notice("氮气撞飞了车辆！",.7);return true;}
        }
        for(const f of parade?.floats||[]){
            if(f.knocked||!atFloat(h,f,.24))continue;
            if(parade.knockout?.(f,dx,dz,11.5)){notice("花车被撞飞啦！",.7);return true;}
        }
        return false;
    }
    function driveStep(dt,x,y){
        const p=car.root.position,ox=p.x,oz=p.z,a=car.root.rotation.y;
        priority=Math.max(0,priority-dt);
        if(waiting>1.5&&traffic!=="红灯停车")priority=6;
        drive(dt,x,y);
        // Turning, small corrections or changing a waypoint do not count
        // as leaving a gridlock. A red light still gets its full cycle.
        if(!target||gap(p,lastProgress)>.75){
            lastProgress.x=p.x;lastProgress.z=p.z;stalled=0;
        }else if(traffic==="红灯停车"){
            // A long red must not be followed by a second full timeout
            // when the adjacent queue is still stationary on green.
            stalled=Math.min(3,stalled+dt);
        }else if((stalled+=dt)>7){
            if(traffic==="礼让汽车"||traffic==="礼让公交"||traffic==="车辆转弯"||traffic==="路口礼让")
                streets?.releaseQueue(p,walkingParty);
            stalled=3;
        }
        // At ±π atan2 may alternate by a few ulps. That is not movement.
        if(!target||abs(ox-p.x)+abs(oz-p.z)>.001||abs(angle(a-car.root.rotation.y))>.0001){
            waiting=0;
        }else if((waiting+=dt)>3&&traffic!=="红灯停车"){
            if(bypass(p)){waiting=0;traffic="";trafficUntil=0;}
            else waiting=2;
        }
    }
    function drive(dt,x,y) {
        const p=car.root.position;
        if(halt){
            if(!x&&!y){car.brakes.visible=true;return;}
            halt=false;
        }
        const before=speed;
        const boosting=nitro>0&&!bike&&!halt;
        let a=car.root.rotation.y,ds=0,dx,dz;
        if(t>trafficUntil)traffic="";
        braking=false;
        // Residual stick input after boarding must not cancel a selected trip.
        if(target) {
            const q=route[0],d=gap(p,q);
            if(d<1e-6) {
                route.shift();
                if(!route.length){
                    const id=target,solo=people.length===1;
                    if(disembark())notice("到达"+names[id]+(solo?"，下车啦！":"，全家下车啦！"));
                }
                return;
            }
            let turn=angle(Math.atan2(q.x-p.x,q.z-p.z)-a);
            // Reverse along the clear part of this same segment when a
            // neighbouring vehicle occupies the space needed for a U-turn.
            const reverse=abs(turn)>2.53&&streets&&streets.cars.some(c=>gap(p,c)<6.7);
            if(reverse)turn=angle(turn+PI);
            // At ring-road trailheads a U-turn sweeps both lanes. Hold
            // the original heading until through traffic clears the tail.
            if(streets&&abs(turn)>.62&&!streets.pivot(p)&&waiting<1.6){
                speed=0;traffic="路口礼让";trafficUntil=t+.55;
                car.brakes.visible=true;return;
            }
            a+=clamp(turn,-dt*2.65,dt*2.65);
            const desired=boosting?36:(reverse?3:abs(turn)>.62?0:abs(turn)>.14?6:p.x<91?10:20);
            speed=T.MathUtils.damp(speed,bike?Math.min(6.2,desired):desired,boosting?11:5,dt);
            ds=abs(turn)>.62?0:Math.min(d,Math.max(.01,speed*dt));
            dx=ds*(q.x-p.x)/d;dz=ds*(q.z-p.z)/d;
            if(reverse)ds=-ds;
        }else{
            const manualTarget=boosting?36:y*(bike?(y<0?3:6.2):y<0?7:p.x<91?11:18);
            speed=T.MathUtils.damp(speed,manualTarget,boosting?11:(y?3.6:6),dt);
            if(abs(speed)<.035&&!y)speed=0;
            a-=x*dt*(1.76-.04*abs(speed))*(speed<-.1?-1:1);
            // Ease into the right-hand lane on a straight approach. Any
            // manual steering or reversing immediately releases the assist.
            if(parade&&y>0&&abs(x)<.06&&p.x>-29&&p.x<(streets?222:43)&&abs(p.z-linkZ)<4.5&&abs(sin(a))>.87){
                const dir=Math.sign(sin(a)),lane=streets?clamp((40-p.x)/8,0,1):1;
                const dzLane=linkZ+dir*1.76*lane-p.z;
                a+=clamp(angle(Math.atan2(dir,clamp(dzLane*.45,-.46,.46))-a),-dt*1.5,dt*1.5);
            }
            ds=speed*dt;dx=ds*sin(a);dz=ds*cos(a);
        }
        // The same stopping distance applies to WASD, touch and navigation.
        // Dynamic obstacles never cancel a destination. When the path clears
        // the normal acceleration curve resumes from the actual road speed.
        if(streets||p.x<100){
            const dir=Math.sign(ds);
            const travel=abs(ds);
            if(dir){
                const vx=dx/travel,vz=dz/travel;
                const range=Math.min(target?gap(p,route[0]):Infinity,streets?30:9,1.17+speed*speed/15);
                for(let d=.35;d<range+.35;d+=d<5?.35:.74){
                    const sampleX=p.x+d*vx,sampleZ=p.z+d*vz;
                    if(boosting&&hitDynamic(sampleX,sampleZ,a,vx,vz))continue;
                    const obstruction=danger(sampleX,sampleZ,a,dir,.18);
                    if(!obstruction)continue;
                    if(boosting&&/(汽车|公交|花车)/.test(obstruction)){
                        hitDynamic(sampleX,sampleZ,a,vx,vz);continue;
                    }
                    const limit=Math.sqrt(13*Math.max(0,d-1.12));
                    if(limit<abs(speed)){
                        traffic=obstruction;trafficUntil=t+.55;
                        braking=true;
                        const step=Math.min(travel,limit*dt);
                        speed=target?limit:dir*limit;ds=dir*step;dx=vx*step;dz=vz*step;
                    }
                    break;
                }
            }
            // Also protect the swept tail when turning in place or reversing.
            const contactHit=boosting&&hitDynamic(p.x+dx,p.z+dz,a,dx,dz);
            const contact=contactHit?"":danger(p.x+dx,p.z+dz,a,dir,.125);
            if(contact){
                traffic=contact;trafficUntil=t+.55;speed=0;car.brakes.visible=true;
                return;
            }
        }
        if(!braking&&traffic==="红灯停车")traffic="";
        car.brakes.visible=braking||abs(before)>abs(speed)+.01;
        if((!target||abs(dz)<.000001&&abs(ds)>.000001)&&aisle(p.x+dx,p.z+dz)&&p.x+dx<-7.15&&p.x+dx>-14.25){
            // Keep the rear corners clear of the wing in the narrow aisle.
            a=sin(a)>0?PI/2:-PI/2;
            if(!target)dz=25.5-p.z;
        }
        if(!drivable(p.x+dx,p.z+dz)){
            speed=0;car.brakes.visible=true;
            if(target){
                // Only possible on a boundary between samples. Rejoin from
                // the actual position with more clearance on the next bend.
                route=navigate(p,bays[target],(x,z)=>drivable(x,z,2.82),true);
                if(!route)disembark();
            }
            return;
        }
        steer=T.MathUtils.damp(steer,clamp(angle(car.root.rotation.y-a)/Math.max(.001,dt),-1,1),9,dt);
        car.steering.rotation.z=steer*.42;
        put(p.x+dx,p.z+dz,a);
        if(bike)pedal+=ds*2.4;
        if(car.seat)for(const knuckle of car.knuckles)knuckle.rotation.y=steer*.38;
        for(const w of car.wheels)w.rotation.x+=ds/(car.seat?w.parent.position.y-.038:.42);
    }
    function walk(dt,x,y,yaw) {
        const dir=Math.atan2(x,-y)+yaw, pace=Math.min(1,hypot(x,y));
        const p=root.position;
        const open=(u,v)=>pass(u,v)&&friends.every(({actor})=>{
            const q=actor.root.position;
            return hypot(u-q.x,v-q.z)>.66||hypot(u-q.x,v-q.z)>gap(p,q);
        });
        if(pace>.05)footpath.stop();
        const result=footpath.advance(p,dt,friends);
        if(result?.yaw!=null)root.rotation.y+=angle(result.yaw-root.rotation.y)*(1-Math.exp(-dt*14));
        const dx=sin(dir)*pace*dt*4.62,dz=cos(dir)*pace*dt*4.62;
        if(open(p.x+dx,p.z))p.x+=dx;
        if(open(p.x,p.z+dz))p.z+=dz;
        if(pace>.05)root.rotation.y+=angle(dir-root.rotation.y)*(1-Math.exp(-dt*14));
        people[0].moving=result?.yaw!=null?1:pace;
        // Hold the reserved pavement positions until the leader sets off.
        if(!pace&&!footpath.goal&&!result?.arrived&&nearestStop()>=0){
            for(const r of friends)r.moving=0;
            return;
        }
        formation.arrange(friends,p,root.rotation.y);
        for(const r of friends) {
            r.moving=formation.follow(r,friends,p,dt)?.88:0;
            const q=r.actor.root.position,goal=r.moving?r.slot:p;
            if(goal)r.actor.root.rotation.y+=angle((r.moving&&r.motionYaw!=null?r.motionYaw:Math.atan2(goal.x-q.x,goal.z-q.z))-r.actor.root.rotation.y)*(1-Math.exp(-dt*12));
        }
        zone=locate(p);p.y=groundY(p.x,p.z);
        if(result?.arrived?.id){
            focus=result.arrived.id;
            formation.arrange(friends,p,root.rotation.y,true);
            beginTask(focus);
        }else if(p.x<93)exit?.(true);
    }
    function beginTask(id) {
        if(gates[id]){startRide(id);return;}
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
    function approach(id){
        if(phase!=="foot"||!spots[id])return;
        const q=spots[id];
        prepare(q.id);
        if(gap(root.position,q)<.42){
            footpath.stop();focus=id;beginTask(id);
        }else footpath.start(root.position,q,id);
    }
    function tap(ndc){
        if(ride?.exhibits&&!view){
            const overview=!ride.exhibits.close;
            if(ride.exhibits.tap(ndc,camera)&&overview){poseReset();hud();}
            return;
        }
        if(phase!=="foot")return;
        const hit=pickSurface(scene,camera,ndc,footprints);
        if(hit?.id)approach(hit.id);
        else if(hit)footpath.start(root.position,hit);
        hud();
    }
    function action() {
        if(!active)return;
        if(stop){
            if(bus){notice("下一站停稳后，全家自动下车。");return;}
            const stopHere=stop;alight();phase="foot";if(root.position.x<93)exit?.(true,stopHere);
        }
        else if(footpath.goal)footpath.stop();
        else if(phase==="drive")disembark();
        else if(ride||phase==="river"||job?.finished)back();
        else if(job)hit();
        else if(phase==="foot"&&streets&&!focus&&nearestStop()>=0)callBus(nearestStop());
        else if(focus)approach(focus);
        else board();
        hud();
    }
    function preferredRoute(start,end) {
        const at=p=>Math.atan2(-p.z/83,(east-p.x)/122);
        const junction=Math.asin(-linkZ/83);
        const arc=(from,to)=>{
            const span=angle(to-from),count=Math.ceil(abs(span)/.073);
            return Array.from({length:count},(_,i)=>road(from+span*(i+1)/count));
        };
        // Keep through traffic off the centre line of the parade avenue.
        // The west junction bends away from the coaster before the turn.
        function townLeg(from,to){
            const dir=Math.sign(to.x-from.x);
            if(streets){
                if(from.x>=213&&to.x>=213&&abs(hypot((from.x-east)/122,from.z/83)-1)<.04)
                    return [...arc(at(from),at(to)),to];
                const bay=p=>abs(p.x+28.65)<.45&&p.z> -11&&p.z<26||abs(p.x+6)<.1&&abs(p.z-25.5)<.1;
                const a=bay(from),b=bay(to);
                const westTurn={x:-28.65,z:25.5},westEnd={x:-28.65,z:-14.3};
                const viaTower=q=>q.x> -23?[westTurn]:[];
                if(a&&b)return [...viaTower(from),...viaTower(to),to];
                if(a&&to.x>35){
                    const entry={x:31,z:linkZ+1.76},next=townLeg(entry,to);
                    return next&&[...viaTower(from),westEnd,{x:-26.4,z:entry.z},entry,...next];
                }
                if(b&&from.x>-26.4&&from.x<30&&abs(from.z-linkZ)<5){
                    const path=from.z>linkZ?[{x:32,z:linkZ+1.76},{x:34.4,z:linkZ},{x:32,z:linkZ-1.76}]:[];
                    return [...path,{x:-26.4,z:linkZ-1.76},{x:-28.5,z:linkZ},{x:-28.65,z:-16},...viaTower(to),to];
                }
                if(b&&from.x>=30){
                    const entry={x:31,z:linkZ-1.76};
                    const approach=from.x<40?navigate(from,entry,routeClear,true):townLeg(from,entry);
                    return approach&&[...approach,{x:-26.4,z:linkZ-1.76},{x:-28.5,z:linkZ},
                        {x:-28.65,z:-16},...viaTower(to),to];
                }
                // Leave the parade in the middle of the carriageway.
                // Reserve the outer lanes for through traffic.
                if(from.x>=30&&to.x>=30){
                    const path=[];
                    const fork={x:89,z:linkZ},bend={x:89,z:32};
                    const bridge=p=>abs(p.z-linkZ)<6;
                    // From the lake side, join west of the shop walls. A
                    // diagonal across the storefronts would run along the bus lane.
                    if(from.x<=36&&!bridge(from)&&bridge(to)&&to.x>42){
                        const entry={x:33.5,z:linkZ};
                        const approach=navigate(from,entry,routeClear,true);
                        if(approach)return [...approach,to];
                    }
                    if(from.x>42&&from.x<213&&!bridge(from)&&bridge(to)&&abs(from.z-32)>1){
                        const join={x:from.x,z:linkZ};
                        const approach=navigate(from,join,routeClear,true);
                        if(approach)return [...approach,...(to.x<38?[{x:39,z:linkZ}]:[]),to];
                    }
                    if(bridge(from)&&bridge(to)){
                        if(abs(from.z-linkZ)>.1&&from.x>42)return [{x:from.x,z:linkZ},to];
                        if(from.x<38&&to.x>42)return [{x:39,z:linkZ},to];
                        if(to.x<38&&from.x>42)return [{x:39,z:linkZ},to];
                        return [to];
                    }
                    if(bridge(from)&&abs(to.z-32)<1){
                        if(from.x<38)path.push({x:39,z:linkZ});
                        path.push(fork,bend);
                    }
                    if(bridge(to)&&abs(from.z-32)<1){
                        path.push(bend,fork);
                        if(to.x<38)path.push({x:39,z:linkZ});
                    }
                    if(path.length||abs(from.z-32)<1&&abs(to.z-32)<1)
                        return [...path,to].filter((q,i,list)=>gap(i?list[i-1]:from,q)>.02);
                }
            }
            if(streets&&from.x>35&&to.x>35){
                const z=abs(to.z-linkZ)<.5?linkZ:abs(to.z-32)<.5?32:null;
                if(z!==null){
                    const join={x:clamp(from.x,z===32?89:39,z===32?462:231.4),z};
                    const approach=navigate(from,join,routeClear,true);
                    if(approach&&segmentClear(join,to,routeClear))return [...approach,to];
                }
            }
            if(!parade || !(from.x<30&&to.x>35||to.x<30&&from.x>35||to.x< -25&&from.x> -24&&abs(from.z-linkZ)<9.9))
                return navigate(from,to,routeClear);
            const lane=linkZ+dir*1.76;
            const west={x:-26.4,z:lane}, eastGate={x:32,z:lane};
            const nearAvenue=abs(from.z-linkZ)<9.9&&from.x>-26.4&&from.x<32;
            const path=dir>0?[{x:-28.6,z:-14.3},west,eastGate]:[eastGate,west,{x:-28.6,z:linkZ}];
            // A call from the opposite kerb must continue in its current
            // lane to a turning space beyond the parade, never cut across it.
            if(nearAvenue&&dir*(from.z-linkZ)<-.6){
                if(dir>0)path.splice(0,1,{x:-26.4,z:linkZ-1.76},{x:-28.6,z:linkZ});
                else path.unshift({x:32,z:linkZ+1.76},{x:34.4,z:linkZ});
            }else if(nearAvenue){
                const x=clamp(from.x+dir*4.8,-26.4,32);
                path.splice(0,dir>0?2:1,{x,z:lane});
            }
            let prev=from;
            const result=[];
            for(const q of [...path,to]){
                if(gap(prev,q)<.015)continue;
                const straight=abs(prev.z-q.z)<.05&&abs(abs(q.z-linkZ)-1.76)<.01;
                const segment=straight?[q]:streets&&prev.x>=30&&q.x>=35?townLeg(prev,q):navigate(prev,q,routeClear);
                if(!segment)return navigate(from,to,routeClear);
                result.push(...segment);prev=q;
            }
            return result;
        }
        // Enter beyond the floats' turning arc when leaving the north
        // gardens. Stay clear of the avenue until reaching its east end.
        if(streets&&start.z<linkZ-6&&start.x>-27&&start.x<30){
            const entry={x:34,z:linkZ-1.76},corner={x:34,z:linkZ-8};
            const approach=navigate(start,corner,(x,z)=>z<linkZ-6&&routeClear(x,z),true);
            const next=preferredRoute(entry,end);
            if(approach&&next)return [...approach,entry,...next];
        }
        if(streets&&start.z>26&&start.x<12&&end.x>35){
            const join={x:-28.65,z:25.5};
            const approach=navigate(start,join,routeClear,true),next=preferredRoute(join,end);
            if(approach&&next)return [...approach,...next];
        }
        // Enter the shared forest road at right angles. Grid rounding
        // would put a long diagonal approach in the oncoming bus lane.
        if(streets&&start.x>80&&(abs(start.z-32)<14||start.x<213&&start.z>0)){
            const join={x:clamp(start.x,89,462.6),z:32};
            const delta=Math.asin(32/83);
            if(end.x>213){
                const gate=road(end.x>350?PI+delta:-delta);
                return [join,gate,...arc(at(gate),at(end)),end];
            }
            const back=townLeg({x:89,z:linkZ},end);
            if(back)return [join,{x:89,z:32},{x:89,z:linkZ},...back];
        }
        // Prefer the shortcut when it avoids the long way round the bay.
        if((start.x<213&&end.x>213&&end.z>5)||(end.x<213&&start.x>213&&start.z>5)||
            forestRoad(start.x,start.z)&&start.x>105){
            const turn={x:89,z:32},delta=Math.asin(32/83);
            const eastEnd=road(end.x>350||start.x>350?PI+delta:-delta);
            const stops=start.x<213?[turn,eastEnd,end]:end.x<213?[eastEnd,turn,end]:[eastEnd,end];
            const path=[];
            let from=start;
            for(const via of stops){
                const leg=townLeg(from,via);
                if(!leg){path.length=0;break;}
                path.push(...leg);from=via;
            }
            if(path.length)return path;
        }
        // For long journeys follow the exact road centreline over the two
        // narrow bridges. Only plan a local path to the nearest on-ramp.
        const legs=[];
        if(start.x>=213){
            const a=at(start),on=road(a);
            legs.push(navigate(start,on,routeClear,true),arc(a,end.x>=213?at(end):junction));
        }
        if(start.x<213||end.x<213){
            const first=start.x>=213?road(junction):start,last=end.x>=213?road(junction):end;
            const gate={x:90,z:linkZ};
            if(first.x<78&&last.x>145||last.x<78&&first.x>145)
                legs.push(townLeg(first,gate),townLeg(gate,last));
            else legs.push(townLeg(first,last));
            if(end.x>=213)legs.push(arc(junction,at(end)));
        }
        return legs.every(Boolean)?legs.flat():null;
    }
    function routeTo(id) {
        if(stop){exit?.();return;}
        halt=false;
        if(ride||phase==="river"||job)back();
        land.visible=true;
        if(phase!=="drive"&&!board())return;
        const start=car.root.position,end=bays[id];
        // Even the hand-authored lanes, ring arcs and bridge approaches
        // must fit all the way from the current position to the final stop.
        const lanes=preferredRoute(start,end);
        route=lanes?.length&&gap(lanes.at(-1),end)<.001&&
            lanes.every((q,i)=>segmentClear(i?lanes[i-1]:start,q,routeClear))
            ?lanes:navigate(start,end,routeClear,true);
        if(!route){disembark();return;}
        target=id;traffic="";trafficUntil=0;waiting=priority=stalled=0;
        hud();
    }
    function controls(e) {
        const b=e.target.closest("button");
        if(!b||!active)return;
        const cmd=b.id.slice(5);
        if(cmd==="backtown"){exit?.();return;}
        if(b.dataset.stop!=null){if(!bus)callBus(+b.dataset.stop);else notice("到站下车后再换乘吧。");return;}
        if(stop&&cmd!=="look"&&cmd!=="go"&&cmd!=="close"){notice("请先下车或返回出发地。");return;}
        if(cmd==="boost"&&((phase==="drive"&&!bike)||ride?.kind==="kart")){
            nitro=Math.max(nitro,1.45);boostFx();notice("氮气启动！无限使用",.8);
        }
        else if(cmd==="race"&&ride?.kind==="kart"){
            const index=raceLevels.indexOf(raceDifficulty);
            raceDifficulty=raceLevels[(index+1)%raceLevels.length];
            ride.setDifficulty?.(raceDifficulty);
            done=false;rideTime=0;poseReset();ride.start(people);
            notice("赛车场难度："+(raceNames[raceDifficulty]||raceDifficulty),1.2);
        }
        else if(cmd==="race-car"&&ride?.kind==="kart"){
            const index=raceVehicles.indexOf(raceVehicle);
            raceVehicle=raceVehicles[(index+1)%raceVehicles.length];
            ride.setVehicle?.(raceVehicle);
            done=false;rideTime=0;poseReset();ride.start(people);
            notice("已换上"+(raceVehicleNames[raceVehicle]||raceVehicle),1.2);
        }
        else if(cmd==="swap"&&canSwap()){
            vehicleKind=vehicleKind==="formula"?"gold":vehicleKind==="gold"?"tank":"formula";
            try{localStorage.setItem(soloKey,vehicleKind);}catch{}
            pickVehicle();
            if(phase==="drive")seats(car.root);
        }else if(cmd==="cycle"&&phase==="drive"&&!target&&abs(speed)<.45){
            const {position:p,rotation:r}=car.root;
            bike=!bike;pickVehicle();put(p.x,p.z,r.y);seats(car.root);
        }else if(cmd==="horn"&&t-bell>.55){bell=t;honk(bike);notice(bike?"叮铃铃！":"嘀嘀！",.7);}
        else if(cmd==="lamps")lampMode=(lampMode+1)%3;
        else if(cmd==="stop"){halt=!halt;target=null;speed=0;route=[];reset();}
        else if(cmd==="again"&&ride)startRide(focus);
        else if(ride?.exhibits&&cmd==="pause")ride.exhibits.pause();
        else if(ride?.exhibits&&(cmd==="giants"||cmd==="species"||cmd==="previous")){
            if(cmd!=="giants")ride.exhibits.next(cmd==="previous"?-1:1);
            else ride.exhibits.inspect();
            poseReset();
        }
        else if(cmd==="next")choices.cycle();
        else if(cmd==="board"&&phase==="foot")board();
        else if(b.dataset.trail){
            if(b.parentElement===get("pins"))approach(b.dataset.trail);
            else visit(b.dataset.trail);
        }
        else if(b.dataset.to)routeTo(b.dataset.to);
        else if(cmd==="go")action();
        else if(cmd==="cancel")back();
        else if(cmd==="look"){view=1-view;reset();}
        else if(cmd==="leave")routeTo("home");
        hud();
    }
    get("ui").addEventListener("click",controls);
    function enter(id,guests,direct=false) {
        pedestrians.length=0;
        for(const r of world.residents||[])if(!guests.includes(r)){
            r.actor.root.visible=true;
            pedestrians.push(r.actor.root.position);
        }
        people=[{actor:world.player,id:"boy"},...guests.map(({actor,id})=>({actor,id}))];
        friends=people.slice(1);
        for(const r of people) {
            r.motion=poseControls(r);
            const body=r.actor.root;
            r.restore={parent:body.parent,p:body.position.clone(),q:body.quaternion.clone(),scale:body.scale.clone(),visible:body.visible};
            body.visible=true;r.hand=body.getObjectByName("Hand.R");
        }
        if(link)link.visible=true;
        active=true;get("ui").hidden=false;land.visible=true;
        if(river)river.g.visible=false;
        phase="foot";zone=locate(root.position);
        if(direct&&pads[id])return enterArea(id);
        if(trails[id]){
            visit(id);
            if(gates[id]||id==="raft")beginTask(id);
            return true;
        }
        if(id==="bus"){
            if(callBus(0))return true;
            leave();return false;
        }
        bike=id==="bike";
        if(id==="walk"){scatter(root.position.x,root.position.z,root.rotation.y+PI);return true;}
        if(!board()){leave();return false;}
        if(id!=="garage"&&id!=="bike")routeTo(id);
        return true;
    }
    function leave(here=false) {
        for(const r of people)r.motion?.reset();
        if(car.canopy)car.canopy.visible=true;
        alight();car.signal?.(false,0,t,0);car.brakes.visible=false;
        footpath.stop();targetRing(null);
        if(river)river.g.visible=false;
        if(continent)continent.visible=true;
        target=null;route=[];speed=0;
        for(const {actor,restore:r} of people) {
            const body=actor.root;
            r.parent.add(body);if(!here){body.position.copy(r.p);body.quaternion.copy(r.q);}
            body.scale.copy(r.scale);body.visible=r.visible;
            actor.animate(0,.25,0,false,0,null,0,"walk");
        }
        people=[];friends=[];job=null;active=false;ride=null;nitro=0;
        get("boost").hidden=true;get("ui").hidden=true;
    }
    function cameraAt(yaw,pitch,zoom) {
        const ride=phase==="drive"||phase==="river",rafting=phase==="river";
        const m=rafting?river.boat:car.root;
        let dist=ride?8.2:job?8:6.4,tilt=.34,base=root.rotation.y+PI;
        if(ride) {
            m.getWorldPosition(targetPos);
            base=m.rotation.y+(view?.32:PI+.13);
            tilt=view?.59:.445;
            if(rafting)tilt+=Math.max(0,m.rotation.x*(view?-.82:.82));
            targetPos.y+=.94;
            if(view){dist=5.7;targetPos.y+=rafting?.046:.54;tilt=rafting?.54:.375;}
            if(bike&&view&&!rafting){tilt=.203;targetPos.y=1.256;dist=5.084;base+=.175;}
            if(car.seat&&!view&&!rafting){dist=7.35;tilt=.41;targetPos.y-=.24;}
        }else if(job){
            const [id,,x,z]=activities[job.id],site=pads[id];
            const large=job.id==="cabin"||job.id==="tent";
            const feed=job.id==="feed";
            const p=site.pos(x,z+(large?1.44:feed?-.51:job.id==="fish"?.62:1.01));
            targetPos.set(p.x,feed?2.32:large?1.59:job.id==="chop"?1.88:.93,p.z);
            dist=large?10.6:feed?9.4:job.id==="chop"?8.74:6.71;
            tilt=large?.28:feed?.22:.434;
            // The pitched tent roof is immediately in front of the cabin.
            // Frame from the east, with space for all four people in the arc.
            base=site.yaw+(job.id==="cabin"?.81:large?-.229:feed?.63:job.id==="fish"?.441:.776);
            if(job.id==="cabin")tilt=.46;
        }else{
            targetPos.copy(root.position);targetPos.y+=1.16;base=0;
        }
        if(phase==="foot"){
            base=heading;
            // At the west bridge approach the tree crowns overhang the
            // shoulder. Look back from the road side when stepping out.
            const reach=clamp((17-abs(targetPos.x-92))/7,0,1)*
                clamp((8-abs(targetPos.z-linkZ))/3,0,1);
            if(reach){
                const offset=clamp((targetPos.z-linkZ)*.22,-.72,.72);
                base+=reach*sin(base)*offset;
                tilt+=.46*reach;
            }
        }
        const tall=camera.aspect<.85;
        const az=base+yaw;
        let el=clamp(tilt+pitch-.33,.13,1.19);
        dist*=zoom*(tall?1.18:1);
        if(job)dist=Math.max(dist,tall?8.36:5.5);
        if(phase==="foot"&&tall)dist=Math.max(dist,5.51);
        // A longer lens keeps front and rear passengers similar in apparent
        // size. Preserve the footprint in the frame when pulling back.
        const drive=phase==="drive";
        const fov=drive?(tall?59:46):(tall?72:55);
        if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
        if(drive)dist=Math.max(view?5.9:6.7,dist)*(tall?1.28:1.23);
        if(rafting) {
            // At side angles lift over the canyon wall and keep the boom above the water.
            el=Math.max(el,.38+Math.max(0,m.rotation.x*(view?-1:1))+.49*Math.abs(sin(yaw)));
            dist=Math.min(dist,8.8);
        }
        const dir=three(sin(az)*cos(el),sin(el),cos(az)*cos(el));
        if(phase==="foot"||phase==="drive") {
            for(let d=phase==="drive"?1.52:.8;d<dist;d+=.19){
                const x=targetPos.x+dir.x*d,z=targetPos.z+dir.z*d;
                if((phase==="foot"?!pass(x,z):!dry(x,z)||x<95&&!townClear(x,z,.35)||
                    targetPos.y+d*dir.y<4.8&&parade?.blocked(x,z,.24))&&targetPos.y+d*dir.y<8){
                    // Tilt over a nearby obstacle instead of moving into the boy.
                    if(phase==="drive"||d<3.42){
                        el=Math.max(el,phase==="drive"?Math.acos(clamp((d-.58)*cos(el)/dist,.3,.89)):Math.atan2(3.62,Math.max(.44,d-.28)));
                        dir.set(sin(az)*cos(el),sin(el),cos(az)*cos(el));
                    } else dist=d-.28;
                    break;
                }
            }
        }
        if(car.canopy)car.canopy.visible=!drive||el<.28;
        camera.position.copy(targetPos).addScaledVector(dir,dist);
        camera.lookAt(targetPos);camera.updateMatrixWorld();
        // Raise the family view instead of making a parent disappear when
        // the player rotates around them.
        for(const r of people) {
            r.actor.root.visible=true;
            if(phase!=="foot"||r===people[0])continue;
            const p=r.actor.root.getWorldPosition(point);p.y+=.83;
            const u=p.sub(targetPos).dot(dir);
            if(u>.1&&u<dist&&p.addScaledVector(dir,-u).lengthSq()<.38){
                camera.position.y=Math.max(camera.position.y,targetPos.y+dist*.94);
                camera.lookAt(targetPos);camera.updateMatrixWorld();
            }
        }
        for(const pad of sites)if(pad.node.visible){
            pad.gantry.visible=!(phase==="foot"&&gap(root.position,pad)<15&&gap(root.position,pad)>7);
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
        for(const r of people)r.motion?.reset();
        facing=heading+yaw;
        t+=dt;
        nitro=Math.max(0,nitro-dt);
        if(stop){transit(dt,yaw,pitch,zoom,weather===2);return;}
        if(ride){
            let state;
            const steps=Math.ceil(dt/.04)||1;
            for(let i=0;i<steps;i++){
                if(!done)rideTime+=dt/steps;
                ride.skipPose=i<steps-1;
                state=stepAdventure(ride,people,camera,done?0:dt/steps,x,y,yaw,pitch,zoom,rideTime,view,nitro>0&&ride.kind==="kart");
                done=done||state[2];
            }
            const place=ride.exhibits?.close&&!view?state[1]+" · 点它打招呼":
                trails[focus][1]+" · "+(done?"结束啦":state[1]);
            write(document.getElementById("zoo-place"),place);
            write(document.getElementById("zoo-keys"),done?"全家游玩完成！":state[0]);
            hud();return;
        }
        if(job){
            job.cooldown=Math.max(0,job.cooldown-dt);
            job.f=Math.min(job.count/job.hits,job.f+dt*1.46);
            if(!job.finished&&!job.cooldown&&job.f>=1)finishJob();
        }
        const steps=Math.max(1,Math.ceil(dt/.025));
        const origin=phase==="drive"?car.root.position:root.position;
        const inTown=parade&&abs(origin.x)<120&&abs(origin.z-linkZ)<100;
        if(parade){
            // Restore a shortened parade circuit once the parked vehicle
            // has left town and the change is safely out of sight.
            if(!inTown&&parade.root.visible&&phase==="drive")parade.route(null);
            parade.root.visible=!!inTown;
        }
        if(streets){
            streets.root.visible=phase!=="river";
            streets.focus(origin);
            walkingParty.length=0;
            if(phase==="foot")for(const r of people)walkingParty.push(r.actor.root.position);
            for(const p of pedestrians)walkingParty.push(p);
        }
        for(let i=0;i<steps&&active;i++){
            if(streets)streets.tick(dt/steps,walkingParty,parkedHull());
            if(inTown){
                const h=parkedHull();
                parade.tick(dt/steps,pedestrians,pass,h);
            }
            if(phase==="drive"){driveStep(dt/steps,x,y);if(phase!=="drive")break;}
            else if(phase==="foot"){
                walk(dt/steps,x,y,heading+yaw);
                if(phase!=="foot"){hud();return;}
            }
            else if(phase==="river"){
                age+=dt/steps;
                // Slow lift, accelerate through the drop, coast back to the dock.
                const f=age<12?.36*age/12:age<15?.36+.23*(age-12)/3:.59+.41*(age-15)/11;
                score=river.tick(Math.min(1,f),x,dt/steps,t);
                if(age>=26)back();
            }
        }
        if(!active)return;
        if(link)link.visible=phase!=="river";
        if(continent)continent.visible=phase!=="river";
        const p=phase==="drive"?car.root.position:root.position;
        if(phase!=="river"){
            land.visible=p.x>34;
            near(p.x,p.z);
            // Never defer colliders for a nearby destination. Warm up just
            // the nearest unseen distant gate per rendered frame.
            let queuedPad=null;
            let best=Infinity;
            for(const [id,pad] of Object.entries(pads)){
                if(!pad.node.visible||built.has(id))continue;
                const d=gap(p,pad);
                if(d<38)prepare(id);
                else if(d<best){best=d;queuedPad=id;}
            }
            if(queuedPad)prepare(queuedPad);
            if(pads.camp.node.visible){camp??=buildCamp(pads.camp);camp(bag,job?.id,t,job?.f||0);}
            if(pads.dino.node.visible){dino??=buildDino(pads.dino);dino(bag,job?.id,t,job?.f||0);}
        }
        streets?.paint(origin,weather===2);
        if(parked&&!car.seat){
            car.signal??=signals(car,bike?1.565:2.286,bike?-1.405:-2.069);
            car.signal(!bike&&(lampMode===1||!lampMode&&weather===2),phase==="drive"?-steer:0,t,speed);
        }
        const seated=phase==="drive"||phase==="river";
        for(const prop of gear)prop.g.visible=false;
        people.forEach(({actor,id,moving,hand},i)=>{
            const k=job?.id,tool=k==="fish"?"fish":k==="chop"&&id==="sister"?"feed":
                k==="tent"||k==="cabin"?(job.reward.wood?"build":"snack"):k==="plant"?"feed":k;
            const pose=k==="cook"&&job.finished?"cook":seated?{
                outing:true,driver:i===0&&phase==="drive",
                turning:phase==="drive"?steer:x,
                brace:phase==="river"?Math.max(0,river.boat.rotation.x):phase==="drive"?sitting(people[i]):0,
                look:i===0?0:.31*sin(t*.8+i)
            }:!job||job.finished?"trip":k==="fish"?"fishing":k==="chop"||k==="dig"?"play":"cook";
            actor.animate(t+i*.13,Math.min(.1,dt),phase==="foot"?moving||0:0,seated,0,!seated&&t-landing<.29?{progress:1,landing:1-(t-landing)/.29}:null,0,pose);
            const motion=people[i].motion;
            if(motion&&phase==="drive"&&(bike||i===0)){
                motion.begin();
                for(const s of [-1,1]){
                    if(!i)motion.hold(s,car.steering.localToWorld(new T.Vector3(s*.129,.018,-.012)));
                    if(!bike)continue;
                    const slot=row(people,i),k=slot*2+(s>0?1:0);
                    const foot=car.pedals[k],arm=car.arms[k];
                    foot.visible=arm.visible=true;
                    foot.position.copy(car.root.worldToLocal(motion.pedal(s,pedal+(s>0?PI:0))));
                    const [x,z]=seat(slot);
                    span(arm,new T.Vector3(x,.689+(slot>=2?.18:0),z+.308),foot.position);
                }
            }
            if(job&&hand&&(!job.finished||k==="cook")) {
                const prop=gear[i];
                prop.g.visible=true;hand.getWorldPosition(prop.g.position);
                prop.g.rotation.y=actor.root.rotation.y;
                prop.g.scale.setScalar(k==="fish"?1:id==="sister"?.69:id==="boy"?.86:1);
                prop.show(tool,job.f,t+i*.163);
            }
        });
        cameraAt(yaw,pitch,zoom);hud();
    }
    cars.forEach(c=>c.root.visible=false);
    land.visible=false;
    function outside(visible,p,night=false,overview=false){
        car.signal?.(!bike&&(lampMode===1||!lampMode&&night),0,t,0);
        if(link)link.visible=visible;
        if(continent)continent.visible=visible;
        land.visible=visible&&(overview||p.x>34);
        if(land.visible)near(p.x,p.z);
        car.root.visible=visible&&parked;
        for(const prop of gear)prop.g.visible=false;
    }
    function parkedHull(){
        if(!parked)return null;
        const p=car.root.position;
        hull.parked=!active||phase!=="drive";
        hull.familyCar=!hull.parked;
        hull.waiting=!!target&&priority>0&&waiting>.25&&traffic!=="红灯停车";
        hull.turn=null;
        if(target&&route.length>1){
            const [corner,next]=route,d=gap(p,corner),out=gap(corner,next);
            // Reserve the turning circle before arriving from open land.
            // Straight road segments need no reservation.
            if(d<18&&out>.01&&(corner.x-p.x)*(next.x-corner.x)+
                (corner.z-p.z)*(next.z-corner.z)<.77*d*out)hull.turn=corner;
        }
        return carHull(hull,p.x,p.z,car.root.rotation.y,false);
    }
    return {scene,enter,leave,tick,action,tap,routeTo,jumpTo,teleportTo:enterArea,outside,aroundCar,parkedHull,
        get rideScene(){return ride?.scene;},
        get position(){return ride?spots[focus]:phase==="river"?pads.dino:bus?bus.g.position:stop?root.position:phase==="drive"?car.root.position:root.position;},
        get parkedAt(){return parked?car.root.position:null;},get car(){return car.root;},get phase(){return phase;},
        get onRiver(){return phase==="river";},
        get auto(){return stop||target;},areaOf(id){return trails[id]?.[0]||null;},drivable,pass};
}
