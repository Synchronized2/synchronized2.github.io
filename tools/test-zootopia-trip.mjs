// Node 22+ · real Three scene graph and game controls without a WebGL context.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const THREE=createRequire(import.meta.url)("../js/vendor/three-r149.min.js");
globalThis.window={THREE};
const ui=new Map();
function element(id){
    if(!ui.has(id))ui.set(id,{id,children:[],dataset:{},style:{},textContent:"",
        classList:{toggle(){}},append(child){this.children.push(child);},setAttribute(){},
        addEventListener(type,fn){this[type]=fn;}});
    return ui.get(id);
}
globalThis.document={createElement:()=>element(Symbol()),getElementById:element};
const store=new Map();
globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
const {createTrip}=await import("../js/zootopia-trip.js");
const {road,ground,buildIsles,tau,stops}=await import("../js/zootopia-isles.js");
const {buildCamp,buildDino,activities,taskInfo,loadPack}=await import("../js/zootopia-trails.js");
const outside=new THREE.Group();
const map=buildIsles(new THREE.Scene());
buildCamp(map.pads.camp);buildDino(map.pads.dino);
for(let i=0;i<2048;i++)for(const lane of [-4.18,0,4.18]){
    const {x,z}=road(i*tau/2048,lane);
    assert.ok(ground(x,z)&&map.clear(x,z,.05),"road blocked "+i);
}
function person(id){
    const root=new THREE.Group();outside.add(root);
    root.scale.setScalar(id==="sister"?.43:.83);
    return {id,actor:{root,animate(){}}};
}
const camera=new THREE.PerspectiveCamera(55,1.55,.08,900);
const boy=person("boy"),family=["father","mother","sister"].map(person);
const {buildIsland}=await import("../js/zootopia-island.js");
const {canWalk,walkHeight}=await import("../js/zootopia-world.js");
const town=new THREE.Scene();
town.add(outside);
buildIsland(outside,{seasons:{surface(){}},batch(){},mesh(){},group(){return new THREE.Group()}});
const trip=createTrip({scene:town,camera,townWalk:canWalk,height:walkHeight,world:{player:boy.actor},notice(){},stamp(){},reset(){}});
assert.equal(trip.scene,town);
boy.actor.root.position.set(-16,0,5.2);
for(const [x,z] of [[22,16],[-16,2.25],[-5,-7],[0,33],[123,-13],[350,0],[0,8]])assert.ok(!trip.drivable(x,z),"solid "+[x,z]);
const click=(id,dataset={})=>element("trip-ui").click({target:{closest:()=>({id:"trip-"+id,dataset})}});
const go=()=>click("go"), visit=trail=>click("",{trail});
const dt=.1;
let team;
function tick(n=1,x=0,y=0) {
    for(let i=0;i<n;i++){
        trip.tick(dt,x,y,i*.23,.33,1,0);
        assert.ok(Number.isFinite(camera.position.length()));
        const taken=[];
        for(const {actor:{root}} of team){
            const p=root.getWorldPosition(new THREE.Vector3());
            assert.ok(taken.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>.6),"overlap "+p.toArray());
            if(root.parent===trip.scene)assert.ok(trip.pass(p.x,p.z),"invalid foot "+p.toArray());
            taken.push(p);
        }
    }
}
function route(id){
    click("",{to:id});
    assert.equal(trip.auto,id);
    assert.ok(element("trip-swap").hidden);
    let frames=0, previous=trip.car.position.clone();
    while(trip.auto&&++frames<840){
        tick();
        assert.ok(trip.drivable(trip.car.position.x,trip.car.position.z),"drove into a solid");
        assert.ok(previous.distanceTo(trip.car.position)<=2.06,"car skipped a segment");
        previous.copy(trip.car.position);
    }
    assert.equal(trip.phase,"foot",id+" stalled at "+trip.car.position.toArray());
    const dest=id==="home"?{x:-28.6,z:2.5}:id==="tower"?{x:-6,z:25.5}:road(stops[id]);
    assert.ok(Math.hypot(trip.car.position.x-dest.x,trip.car.position.z-dest.z)<.02,"early exit "+id);
}
for(let mask=0;mask<8;mask++){
    const guests=family.filter((r,i)=>mask&(1<<i));
    team=[boy,...guests];
    trip.enter("garage",guests);
    assert.equal(trip.car.name,mask?"家庭越野车":"六一方程式赛车");
    assert.equal(element("trip-swap").hidden,!!mask);
    if(!mask){
        assert.equal(boy.actor.root.position.x,0);
        const initial=trip.car,at=initial.position.clone();
        click("swap");
        assert.equal(trip.car.name,"黄金版兰博基尼");
        assert.ok(!initial.visible&&at.equals(trip.car.position)&&boy.actor.root.parent===trip.car);
        assert.equal(store.get("zootopia-solo-car-v1"),"gold");
        click("swap");assert.equal(trip.car.name,"六一坦克");
        click("swap");assert.equal(trip.car,initial);
    }else{
        click("swap");assert.equal(trip.car.name,"家庭越野车");
    }
    assert.ok(trip.position.x<0);
    tick(6,0,1);tick(5,1,0);
    const stopped=trip.car.position.clone();
    go();tick();
    assert.equal(trip.phase,"foot");
    assert.ok(trip.car.position.equals(stopped));
    go();tick();
    assert.ok(trip.car.position.equals(stopped));
    assert.equal(element("trip-dest").hidden,true);
    route("camp");
    assert.ok(element("trip-dest").hidden);
    if(!mask){
        visit("cook");go();tick();
        assert.equal(loadPack().meals,0);
    }
    for(const id of Object.keys(activities)){
        if(id==="feed"){
            go();
            route("dino");
            assert.equal(element("trip-dest").hidden,true);
        }
        visit(id);tick();
        const info=taskInfo(id,loadPack());
        assert.ok(!info.need);
        assert.equal(element("trip-go").textContent,info.name);
        for(let i=0;i<info.hits;i++){go();tick(15);}
        if(id==="raft")tick(250,1);
        else {
            assert.equal(element("trip-go").textContent,"回到步道");
            go();tick(16,.3,1);
        }
    }
    const {gates}=await import("../js/zootopia-adventure.js");
    const visited=new Set();
    for(const [id,[area,label]] of Object.entries(gates)){
        if(mask===7&&!visited.has(area)){route(area);visited.add(area);}
        visit(id);tick();
        assert.equal(element("trip-go").textContent,label);
        go();tick();
        assert.equal(trip.phase,"adventure");
        const ride=trip.rideScene;
        for(let j=0;j<(mask===7?430:8);j++){
            tick(1,Math.sin(.06*j),Math.cos(.05*j));
            const pos=team.map(r=>r.actor.root.getWorldPosition(new THREE.Vector3()));
            assert.ok(pos.every(p=>Number.isFinite(p.length())));
            assert.ok(team.every(r=>ride.getObjectById(r.actor.root.id)));
        }
        if(id==="giants"){
            click("pause");tick();
            assert.equal(element("trip-pause").textContent,"自动巡游");
            click("giants");tick();
            assert.equal(element("trip-giants").textContent,"回到展车");
            assert.ok(!element("trip-previous").hidden);
            const stop=element("zoo-place").textContent;
            click("species");tick();
            assert.notEqual(element("zoo-place").textContent,stop);
            click("previous");tick();
            assert.equal(element("zoo-place").textContent,stop);
            assert.ok(element("zoo-place").textContent.includes("打招呼"));
            click("look");tick();
            assert.ok(element("trip-giants").hidden);
            click("look");click("giants");tick();
        }
        click("look");tick();go();tick();
        assert.ok(element("trip-pause").hidden&&element("trip-giants").hidden&&element("trip-species").hidden&&element("trip-previous").hidden);
        assert.equal(trip.phase,"foot");
        assert.ok(!trip.rideScene);
        if(mask===7) console.log("4 travelers:",id,"OK");
    }
    if(mask===7){
        route("tower");
        assert.ok(trip.position.x<0);
        route("home");
        assert.ok(trip.position.x<-18);
    }
    trip.leave();
    for(const r of team){
        assert.equal(r.actor.root.parent,outside);
        assert.equal(r.actor.root.scale.x,r.id==="sister"?.43:.83);
    }
}
// Every direct link from the shared region menu must bring the party
// to the selected district, even when no vehicle has been requested.
{
    const {gates}=await import("../js/zootopia-adventure.js");
    team=[boy,...family];
    for (const [id,[district]] of Object.entries({...activities,...gates})) {
        assert.ok(trip.enter(id,family),id);
        assert.equal(trip.phase,gates[id]?"adventure":id==="raft"?"river":"foot",id);
        assert.ok(Math.abs(trip.position.x-map.pads[district].x)<24,id+" opened in the wrong region");
        trip.leave();
        for(const r of team)assert.equal(r.actor.root.parent,outside,id);
    }
    console.log("20 region shortcuts with four travelers passed.");
}
// A scenic-area map jump keeps the family on foot and leaves the vehicle parked.
{
    team=[boy,...family];
    assert.ok(trip.enter("camp",family,true));
    assert.equal(trip.phase,"foot");
    assert.ok(Math.abs(trip.position.x-map.pads.camp.x)<24);
    assert.equal(trip.car.visible,false);
    trip.leave();
    assert.ok(trip.enter("dino",family,true));
    assert.equal(trip.phase,"foot");
    assert.ok(Math.abs(trip.position.x-map.pads.dino.x)<24);
    assert.equal(trip.car.visible,false);
    trip.leave();
    console.log("Direct on-foot camp and dinosaur transfers passed.");
}
// Start off the paved lanes and from a walled pocket, not just from a
// preselected garage. Never accept cancelling a route as an arrival.
{
    const {trunk,treeClear}=await import("../js/zootopia-roads.js?v=2");
    trunk(-48,0,1.1);
    assert.ok(!treeClear(-48,0,.3)&&trip.drivable(-48,0),"tree is a walking obstacle only");
    for(const [x,z] of [[39,-7.55],[70.64,-7.55],[0,33.4],[-5,-8],[-16,2.25],[0,8]]){
        assert.ok(!trip.drivable(x,z),"car entered a wall at "+[x,z]);
    }
    const volcano=map.pads.dino.pos(0,-24);
    assert.ok(!trip.drivable(volcano.x,volcano.z));
    for(const [x,z,to,n] of [[-48,0,"camp",0],[55,-8,"dino",1],[0,0,"home",2],
        [350,32,"dino",3],[481,-82,"camp",0],[127,-19.5,"tower",3]]){
        team=[boy,...family.slice(0,n)];
        boy.actor.root.position.set(x,0,z);
        assert.ok(trip.enter("garage",team.slice(1)));
        assert.equal(trip.car.name,n?"家庭越野车":"六一方程式赛车");
        assert.ok(team.every(r=>r.actor.root.parent===trip.car));
        if(x===-48)assert.equal(trip.car.position.x,x);
        if(x===481){click("swap");assert.equal(trip.car.name,"黄金版兰博基尼");}
        route(to);
        if(x===481){assert.equal(trip.car.name,"黄金版兰博基尼");click("swap");}
        trip.leave();
    }
    console.log("Off-road pickups, shops, volcano, bridge and automatic car selection passed.");
}
// A real user can start at the treehouse, board the racer there, and then pick
// a remote destination. Keep that route covered separately from garage starts.
team=[boy];
trip.enter("garage",[]);
route("home");
route("camp");
trip.leave();
// On foot and behind the wheel the bridge uses the same world coordinates.
const {createWildlife}=await import("../js/zootopia-wildlife.js");
const updateAnimals=createWildlife(town,canWalk,walkHeight);
const batch=town.getObjectByName("林间小动物");
for(let i=0;i<420;i++){
    const p=new THREE.Vector3(i-20,0,-19.5);
    updateAnimals(true,.16,p,true,trip);
    assert.ok(batch.count>0&&batch.count<=320);
}
assert.ok([...batch.instanceMatrix.array].every(Number.isFinite));
updateAnimals(false,.03,boy.actor.root.position,false,trip);assert.ok(!batch.visible);
const lead=boy.actor.root;
lead.position.set(96,0,-19.5);
trip.enter("walk",family);tick();
const heading=lead.rotation.y-Math.PI;
for(let i=0;i<138;i++)trip.tick(.1,0,1,-Math.PI/2-heading,.33,1,0);
assert.ok(lead.position.x>151,"walk from town across the sea");
go();tick(2);assert.equal(trip.phase,"drive");
trip.routeTo("home");
while(trip.auto&&trip.position.x>125)tick();
go();tick();assert.equal(trip.phase,"foot");
assert.ok(trip.position.x>110&&trip.position.x<134);
const parked=trip.car.position.clone();
go();tick();
assert.ok(parked.equals(trip.car.position));
route("home");trip.leave(true);
assert.ok(lead.position.x<0&&lead.parent===outside);
console.log("Roads: parking, crossing on foot, driving home and wildlife pool passed.");
const bag=loadPack();
assert.equal(bag.meals,8);assert.equal(bag.babies,8);assert.equal(bag.wood,35);
console.log("Mainland: 6144 road samples, 8 family combinations, 10 activities, backpack and return passed.");

// Transform the production GLB vertices with the actual seated skeleton.
// The cabin floor and the front edge of a bench must not cut into shoes.
const {readFileSync}=await import("node:fs");
const {parseBoy,boyAnimator}=await import("../js/zootopia-boy.js");
const {sit,seat,vehicle}=await import("../js/zootopia-isles.js");
const {buildRiver}=await import("../js/zootopia-trails.js");
const scene=new THREE.Scene();
const car=vehicle(scene,false),raft=buildRiver(scene);
const pos=new THREE.Vector3();
const models=["boy","father","mother","sister"];
const {formula,goldenSpyder,tank}=await import("../js/zootopia-sports.js");
const singles=[formula(scene),goldenSpyder(scene),tank(scene)];
for(const [i,id] of models.entries()){
    const bytes=readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url));
    const model=parseBoy(new Uint8Array(bytes).buffer);
    const pose=boyAnimator(model);
    const actor={root:new THREE.Group()};
    actor.root.add(model.root);
    actor.root.scale.setScalar([1.2,1.8,1.6,.8][i]/model.height);
    const [sx,sz]=seat(i);
    const seatHeight=.996+(i>=2?.18:0)+(id==="sister"?.29:id==="boy"?.085:0);
    const cases=[{base:raft.boat,x:sx,z:sz,y:.542,floor:.122},{base:car.root,x:sx,z:sz,y:seatHeight,floor:.585}];
    if(id==="boy")for(const single of singles)cases.push({base:single.root,...single.seat});
    for(const {base,x,z,y:height,floor} of cases){
        sit(actor,id,base,x,height,z);
        pose(.1,.1,0,true,0,null,"trip");
        scene.updateMatrixWorld(true);
        const local=base.matrixWorld.clone().invert();
        let lowest=Infinity,front=Infinity;
        actor.root.traverse(o=>{
            if(!o.isSkinnedMesh)return;
            o.skeleton.update();
            for(let j=0;j<o.geometry.attributes.position.count;j++){
                pos.fromBufferAttribute(o.geometry.attributes.position,j);
                o.boneTransform(j,pos);
                pos.applyMatrix4(o.matrixWorld).applyMatrix4(local);
                lowest=Math.min(lowest,pos.y);
                if(pos.y<height-.018)front=Math.min(front,pos.z-z);
            }
        });
        assert.ok(Number.isFinite(lowest)&&lowest>floor,id+" shoes below floor "+lowest);
        assert.ok(front>.09,id+" shins cut through seat "+front);
    }
}
console.log("Four seated GLBs clear SUV, sports car and raft footwells.");

// The same character rigs move between the real town, each show and the
// new ride stages. Verify replay, actual skinned shoe heights and restoration.
const {buildAdventure,stepAdventure}=await import("../js/zootopia-adventure.js");
const {festival}=await import("../js/zootopia-festival.js");
const actors=models.map((id,i)=>{
    const bytes=readFileSync(new URL("../models/characterkit-"+id+".glb",import.meta.url));
    const model=parseBoy(new Uint8Array(bytes).buffer),pose=boyAnimator(model);
    const root=new THREE.Group();
    root.add(model.root);root.scale.setScalar([1.2,1.8,1.6,.8][i]/model.height);
    return {id,actor:{root,animate(t,dt,pace,seated,turn,jump,wave,mode){pose(t,dt,pace,seated,turn,jump,mode);}}};
});
const mock={castle:new THREE.Group()};
for(const [id,floor] of Object.entries({sub:.295,splash:.295,safari:.295,giants:.295,ice:.295,kart:.636,bump:.645,moon:.295,city:.295,parade:.89})){
    if(id==="parade"){
        const street=new THREE.Group();
        const parade=festival(street);
        parade.board(parade.floats[0],actors);
        actors.forEach(({actor},i)=>actor.animate(.2,.08,0,true,0,null,0,parade.pose(i,.2)));
        street.updateMatrixWorld(true);
    }else{
        const activity=buildAdventure(id);
        activity.start(actors);
        stepAdventure(activity,actors,camera,.02,0,0,0,.33,1,.02,0);
        activity.scene.updateMatrixWorld(true);
    }
    for(const {actor:{root},id:person} of actors){
        const local=root.parent.matrixWorld.clone().invert();
        let low=Infinity;
        root.traverse(o=>{
            if(!o.isSkinnedMesh)return;
            o.skeleton.update();
            for(let j=0;j<o.geometry.attributes.position.count;j++){
                pos.fromBufferAttribute(o.geometry.attributes.position,j);
                o.boneTransform(j,pos);
                low=Math.min(low,pos.applyMatrix4(o.matrixWorld).applyMatrix4(local).y);
            }
        });
        assert.ok(Number.isFinite(low)&&low>floor,id+" "+person+" below floor at "+low);
        if(id!=="parade"){
            const step=root.parent.getObjectByName("footrest-"+models.indexOf(person));
            const gap=low-(step.position.y+step.scale.y*.5);
            assert.ok(gap>0&&gap<.01,id+" "+person+" footrest gap "+gap);
        }
    }
}
console.log("Skinned feet clear all new seating floors.");
// Test the new continuous land route outside the bridges. Test the
// vehicle envelope, not just the centreline of the visible road.
for(let x=89;x<=464;x+=.25){
    assert.ok(trip.drivable(x,32,3.04),"RV cross-island shortcut "+x);
    assert.ok(trip.pass(x,32),"footpath "+x);
}
for(let z=-19.5;z<=32;z+=.25)assert.ok(trip.drivable(89,z,3.04),"town fork "+z);
for(const [x,z] of [[122,-40],[350,-29],[350,61],[543,62],[310,-157]]) {
    assert.ok(!trip.drivable(x,z)&&!trip.pass(x,z),"bay boundary "+x+","+z);
}
console.log("Windchime mainland: RV and walking route, three bays and coast passed");
lead.position.set(-16,0,5.2);
team=[boy,...family];
trip.enter("garage",family); click("swap");
for(const stop of ["range","cove","future","frost","home"])route(stop);
trip.leave(true);
assert.ok(lead.position.x<0);
console.log("Family route from town to safari, cove, future city, valley and home passed.");

// Verify all riders use the original scene and return to their own parents.
// Sweep deck corners on both lanes, including when a parked car shortens it.
const parade=festival(outside);
const {highway,townClear,linkZ}=await import("../js/zootopia-roads.js");
const clearExit=(x,z)=>canWalk(x,z)&&townClear(x,z,.38);
const facing=new THREE.Vector3(),eye=new THREE.Vector3();
assert.deepEqual(parade.floats.map(f=>f.name),["彩虹气球","棉花兔"]);
const boardedFloats=new Set();
for(const car of [null,{x:0,z:linkZ},{x:1,z:linkZ},{x:22,z:linkZ}]){
    parade.route(car);
    let checkedBend=false;
    for(let n=0;n<900;n++){
        parade.tick(.05,[],clearExit);
        const [a,b]=parade.floats;
        assert.ok(Math.abs(a.position.z+b.position.z-2*linkZ)<1e-6,"floats must stay half a lap apart");
        if(!checkedBend&&Math.abs(Math.sin(a.rotation.y))>.5){
            const q=parade.watch();
            assert.ok(parade.curb(q)&&clearExit(q.x,q.z)&&!parade.blocked(q.x,q.z));
            assert.ok(!parade.nearby(q),"do not board on a bend");
            for(let j=0;j<300&&!parade.nearby(q);j++)parade.tick(.05,[q],clearExit);
            assert.ok(parade.nearby(q),"no float reached the waiting family");
            checkedBend=true;
        }
        for(const f of parade.floats){
            for(const x of [-2.51,2.51])for(const z of [-1.69,1.69]){
                const v=pos.set(x,0,z).applyQuaternion(f.quaternion).add(f.position);
                assert.ok(highway(v.x,v.z),"deck off road "+v.toArray());
                if(car)assert.ok(Math.hypot(car.x-v.x,car.z-v.z)>3.4);
            }
        }
    }
    assert.ok(checkedBend);
    for(let mask=0;mask<8;mask++){
        const q=parade.watch();
        for(let n=0;n<300&&!parade.nearby(q);n++)parade.tick(.05,[q],clearExit);
        const f=parade.nearby(q);
        assert.ok(f&&canWalk(q.x,q.z)&&!parade.blocked(q.x,q.z),"unsafe curb");
        const team=[boy,...family.filter((r,i)=>mask&(1<<i))];
        const parents=team.map(r=>r.actor.root.parent);
        assert.ok(parade.board(f,team));
        boardedFloats.add(f);
        assert.ok(!parade.board(f,team));
        for(let n=0;n<110;n++){
            parade.tick(.3,[],clearExit);
            parade.camera(eye,facing,n%2?.52:1.66,Math.sin(n),.31,1,n%3===0);
            assert.ok(eye.distanceTo(facing)>3);
            for(const r of team){
                assert.equal(r.actor.root.parent,f);
                assert.ok(town.getObjectById(r.actor.root.id));
            }
        }
        parade.requestExit();
        let end;
        for(let n=0;n<120&&!end;n++)end=parade.tick(.2,[],clearExit);
        assert.ok(end&&parade.curb(end)&&clearExit(end.x,end.z)&&!parade.blocked(end.x,end.z));
        team.forEach((r,i)=>assert.equal(r.actor.root.parent,parents[i]));
    }
}
assert.equal(boardedFloats.size,2);
parade.route(null);
for(let n=0;n<6;n++)parade.tick(.5,[],clearExit);
const f=parade.floats.find(f=>Math.abs(f.position.x)<21);
const walker=f.position.clone().add(new THREE.Vector3(4*Math.cos(f.rotation.y),0,0));
for(let i=0;i<5;i++)parade.tick(.8,[walker],clearExit);
assert.ok(!parade.blocked(walker.x,walker.z),"pedestrian collision");
assert.ok(f.position.distanceTo(walker)<3.6);
const stopped=f.position.clone();
parade.tick(.6,[],clearExit);
assert.ok(f.position.distanceTo(stopped)>1,"convoy did not resume");
console.log("Town parade: two floats, waiting on bends, parked cars, pedestrian yield and 8 family combinations passed.");
const {castleNight}=await import("../js/zootopia-sky.js");
const display=castleNight(mock.castle);
display.update(false,true,.2,true);
assert.equal(mock.castle.children.length,0,"daylight allocates no fireworks");
display.update(true,true,.25,true);
const emitter=mock.castle.getObjectByName("城堡夜空");
assert.ok(emitter?.visible&&emitter.geometry.drawRange.count>0);
display.burst();
for(let i=0;i<240;i++)display.update(true,true,.2,false);
assert.equal(mock.castle.children.length,1,"one emitter after looping");
assert.ok(emitter.geometry.drawRange.count>0);
display.update(true,false,.2,false);assert.ok(!emitter.visible);
display.update(false,true,.2,false);assert.ok(!emitter.visible);
console.log("Castle fireworks: night only, manual launch, repeat, indoor and dawn passed.");

// Share one real street between both vehicles and both floats, including
// slow frames, a turn from the opposite kerb and a return over the bridge.
{
    const {carHull,atFloat,atPerson}=await import("../js/zootopia-traffic.js");
    const street=festival(outside);
    const convoy=createTrip({scene:town,camera,townWalk:canWalk,height:walkHeight,parade:street,
        world:{player:boy.actor,residents:family},notice(){},stamp(){},reset(){}});
    const hull={};
    let crossed=false,followed=false;
    function check(){
        const car=convoy.car,p=car.position;
        if(Math.abs(p.x)>36||Math.abs(p.z-linkZ)>10)return;
        assert.ok(street.root.visible,"parade hidden during drive");
        carHull(hull,p.x,p.z,car.rotation.y,false);
        for(const f of street.floats)assert.ok(!atFloat(hull,f),"intersected "+f.name);
        if(atPerson(hull,street.zebra.p,.44))crossed=true;
        const label=element("zoo-place").textContent;
        assert.ok(!label.includes("礼让行人"));
        if(label.includes("礼让花车"))followed=true;
    }
    // Only the family car may pass pedestrians. Keep the float checks above.
    for(let n=0;n<600&&!street.zebra.active;n++)street.tick(.05,[],clearExit);
    assert.ok(street.zebra.active);
    boy.actor.root.position.set(-1,0,linkZ+6.05);
    assert.ok(convoy.enter("garage",family));
    for(let n=0;n<120;n++){
        convoy.tick(.1,0,1,0,.33,1);
        check();
        if(street.zebra.active&&convoy.car.position.x>=street.zebra.x)crossed=true;
    }
    assert.ok(crossed&&convoy.car.position.x>street.zebra.x+5);
    convoy.leave();
    for(let i=0;i<6;i++){
        const start=i%3===0?street.watch():i%3===1?{x:-16,z:5.2}:{x:0,z:16.7};
        boy.actor.root.position.set(start.x,0,start.z);
        assert.ok(convoy.enter("garage",family));
        assert.equal(convoy.car.name,"家庭越野车");
        for(const id of ["camp",i%2?"tower":"home"]){
            convoy.routeTo(id);
            const step=[.08,.21,.61][i%3];
            for(let n=0;n*step<90&&convoy.auto;n++){
                convoy.tick(step,0,0,0,.33,1);
                check();
            }
            assert.equal(convoy.phase,"foot","stalled on route to "+id);
            if(id==="camp")go();
        }
        convoy.leave();
    }
    assert.ok(followed&&crossed,"expected to follow floats and pass pedestrians");
    console.log("Shared traffic: SUV, right-hand lanes, crossing and 6 round trips passed.");
}

// A parked car still occupies the crossing after the family gets out.
// At the bridge approach, keep the default portrait camera off the trees.
{
    const street=festival(outside);
    const drive=createTrip({scene:town,camera,townWalk:canWalk,height:walkHeight,parade:street,
        world:{player:boy.actor,residents:family},notice(){},stamp(){},reset(){}});
    boy.actor.root.position.set(-16,0,5.2);
    assert.ok(drive.enter("garage",family));
    const car=drive.car;
    car.position.set(street.zebra.x,.072,linkZ-1.76);
    car.rotation.y=-Math.PI/2;
    go();
    drive.leave(true);
    street.route(drive.parkedAt);
    for(let i=0;i<200;i++){
        street.tick(.1,[],clearExit,drive.parkedHull());
        assert.ok(!street.zebra.active,"walker stepped into parked car");
    }
    assert.ok(drive.enter("garage",family));
    car.position.set(94.5,.072,linkZ);
    car.rotation.y=Math.PI/2;
    camera.aspect=.53;
    go();
    drive.tick(.05,0,0,0,.33,1);
    assert.equal(drive.phase,"foot");
    assert.ok(camera.position.y>5&&Math.abs(camera.position.z-linkZ)<2,"camera inside bridge trees");
    drive.leave();
}

// Use the live lane controller with a repeatable traffic pattern. Check the
// simulated hulls even for vehicles outside the current camera range.
{
    const {streets,overlap}=await import("../js/zootopia-streets.js");
    const {atPerson}=await import("../js/zootopia-traffic.js");
    const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const street=festival(outside);
    // This seed used to drop an outer-loop vehicle at a busy crossing.
    const alternate=streets(new THREE.Scene(),street,seeded(763736)).cars;
    assert.equal(alternate.length,13);
    for(let i=0;i<alternate.length;i++)
        for(let j=0;j<i;j++)assert.ok(!overlap(alternate[i],alternate[j]),"spawn collision");
    const city=street.streets=streets(town,street,seeded(61));
    const {cars,lights,walkers,posts}=city;
    const seen=new Set(),stops=new Set();
    assert.equal(cars.length,13,"ambient traffic should be one third of 39");
    assert.deepEqual([0,1,2,3,4].map(i=>cars.filter(c=>c.i===i).length),[2,4,1,3,3]);
    assert.deepEqual(cars.filter(c=>c.bus).map(c=>c.i),[0,1,3,4]);
    assert.ok(walkers.length>=20,"traffic reduction must not remove walkers");
    const scout=walkers.at(-1);
    let crossed=false;
    for(let n=0;n<1800;n++){
        city.tick(.05,[],null);
        for(const q of lights){
            assert.ok(q.ew!==2||q.ns!==2,"conflicting greens");
            seen.add(q.ew);
        }
        if(Math.abs(scout.z-linkZ)<4.5){
            assert.equal(lights[0].ew,0);
            crossed=true;
        }
        for(let j=0;j<cars.length;j++){
            const c=cars[j];
            if(c.wait>0){assert.ok(c.bus&&c.v===0);stops.add(c);}
            for(let k=0;k<j;k++)assert.ok(!overlap(c,cars[k]),"overlapping lanes");
            for(const w of walkers)assert.ok(!atPerson(c,w,w.r),"walker in traffic");
            for(const s of posts)assert.ok(!atPerson(c,s,s.r),"vehicle clipped signal");
        }
    }
    assert.ok(crossed&&stops.size&&seen.size===3);
    city.paint({x:0,z:0});
    assert.ok(cars.some(c=>!c.g.visible)&&walkers.some(w=>w.g.visible));
    const drive=createTrip({scene:town,camera,townWalk:canWalk,height:walkHeight,parade:street,
        world:{player:boy.actor,residents:family},notice(){},stamp(){},reset(){}});
    boy.actor.root.position.set(-16,0,5.2);
    assert.ok(drive.enter("garage",family));
    let red=false;
    for(const id of ["camp","home","range","tower","cove","home"]){
        drive.routeTo(id);
        for(let n=0;n<640&&drive.auto;n++){
            drive.tick(.23,0,0,0,.33,1);
            if(element("zoo-place").textContent.includes(" · 0 km/h · 红灯停车"))red=true;
            const h=drive.parkedHull();
            for(const c of cars)assert.ok(!overlap(h,c),"traffic collision en route to "+id);
            assert.ok(!element("zoo-place").textContent.includes("礼让行人"));
        }
        assert.equal(drive.phase,"foot","traffic stalled on "+id);
        go();
    }
    assert.ok(red,"expected red light and restart");
    drive.leave();
    // Board from an ordinary parking bay, then repeat from a blocked lane.
    const bay=drive.parkedAt.clone();
    for(let i=0;i<4;i++){
        if(i===1){
            drive.car.position.set(60.65,.072,linkZ+4);
            drive.car.rotation.y=Math.PI/2;
        }
        assert.ok(drive.enter("bus",family));
        if(i===0)assert.ok(drive.parkedAt.equals(bay),"off-road parking was lost");
        if(i===1)assert.equal(drive.parkedHull(),null,"family car blocking scheduled service");
        if(i)click("",{stop:String(i)});
        assert.equal(drive.phase,"station");
        let boarded=false;
        for(let j=0;j<540&&drive.phase!=="foot";j++){
            drive.tick(.26,0,0,0,.33,1,2);
            if(drive.phase==="bus"){
                boarded=true;
                const cabin=boy.actor.root.parent;
                assert.ok(family.every(r=>r.actor.root.parent===cabin));
                assert.ok(cars.some(v=>v.bus&&v.g===cabin.parent));
            }
        }
        assert.ok(boarded,"no pickup "+i);
        assert.equal(drive.phase,"foot","bus stuck "+i);
        assert.ok(Math.abs(drive.position.x-city.stopsAt[i^1].x)<5);
        assert.ok(family.every(r=>r.actor.root.parent===town));
        const arrival=city.stopsAt[i^1];
        assert.ok(family.every(r=>arrival.sign*(r.actor.root.position.z-arrival.z)>.09),"waiting on pavement");
        drive.leave();
    }
    console.log("Four scheduled bus departures, four seats and safe arrivals passed.");
    console.log("Town traffic: traffic lights, bus stops, pedestrians, culling and six family journeys passed.");
}

// Sample actual mesh vertices so a new helmet, animated limb or scaled
// model cannot silently extend beyond its pedestrian collision envelope.
{
    const {guest,names,guestRadius}=await import("../js/zootopia-guests.js?v=1");
    const parent=new THREE.Group(),point=new THREE.Vector3();
    assert.equal(new Set(names).size,150);
    for(let k=0;k<names.length;k++){
        const {g,update}=guest(parent,k),other=guest(parent,k);
        const parts=o=>{
            const meshes=[];
            o.traverse(m=>{if(m.isMesh)meshes.push(m.geometry);});
            return meshes;
        };
        const first=parts(g),second=parts(other.g);
        assert.ok(first.length>0&&first.length===second.length);
        first.forEach((geo,i)=>assert.equal(geo,second[i]));
        const plant=k>=50&&k<100;
        for(let i=0;i<=36;i++){
            const far=i>=32&&i<36;
            update(i*Math.PI/16,i*.5,far?40:2);
            g.updateMatrixWorld(true);
            let bottom=Infinity,radius=0,draws=0;
            g.traverseVisible(m=>{
                if(!m.isMesh)return;
                draws++;
                const pos=m.geometry.attributes.position;
                for(let j=0;j<pos.count;j++){
                    point.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld);
                    bottom=Math.min(bottom,point.y);
                    radius=Math.max(radius,Math.hypot(point.x,point.z));
                }
            });
            assert.ok(bottom>=-.002&&bottom<=(plant?.08:far?.04:.002),names[k]+" ground "+bottom);
            assert.ok(radius<=guestRadius(k),names[k]+" radius "+radius);
            if(!plant&&far)assert.equal(draws,1,names[k]+" distant mesh count");
            else if(!plant)assert.ok(draws>1,names[k]+" articulated mesh count");
        }
    }
    console.log("150 town guests: shared geometry, ground contact, clearance and distance switching passed.");
}
