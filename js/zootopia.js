import {rainwear} from "./zootopia-rainwear.js?v=4";
import {company} from "./zootopia-company.js?v=2";
import {groundEffects} from "./zootopia-climate.js?v=2";
import {atDoor,placesToVisit,fields} from "./zootopia-avenue.js?v=2";
import {familyTime} from "./zootopia-bonds.js?v=4";
import {seatBody,footboard} from "./zootopia-seats.js?v=1";
import {treeClear,coast} from "./zootopia-roads.js?v=2";
import {townSites,selection,guide as walkingGuide,pickSurface,halo} from "./zootopia-access.js?v=2";
import { createGlide } from "./zootopia-glide.js?v=1";
import { destinations, roomName, createDeckFamily } from "./zootopia-penthouse.js?v=3";
import { createFormation, sail } from "./zootopia-party.js?v=6";
import { createOutings, castleClear } from "./zootopia-outings.js?v=3";
import { createTreehouse } from "./zootopia-home.js?v=11";
import { loadBoy, loadCharacter } from "./zootopia-boy.js?v=15";
import { createFishing } from "./zootopia-lake.js?v=5";
import { createDive } from "./zootopia-dive.js?v=6";
import { createWorld, walkHeight, walkingSurface, keepBuildingsOutsideCamera, treehouseChime, treeJumpLanding, canWalk, places, inLake, lake, dockPoint, spawn,
    byLake, atBerth, fishingSpot, stumpAt, skyTower } from "./zootopia-world.js?v=48";
import { airfield, createFlight } from "./zootopia-flight.js?v=8";
import { createSky, sunDirection, castleNight } from "./zootopia-sky.js?v=5";
import { seasons } from "./zootopia-seasons.js?v=5";
import { createZootopiaMusic } from "./zootopia-music.js?v=3";

const T = window.THREE;
const get = id => document.getElementById("zoo-" + id);
const canvas = get("stage");
const startButton = get("start");
const actionButton = get("action");
const jumpButton = get("jump");
const viewButton = get("view");
const companionButton = get("companion");
const musicButton = get("music");
const mapPanel = get("map-panel");
const guide = get("guide");
const joystick = get("joystick");
const familyPanel = get("family");
const familyButtons = [...document.querySelectorAll("#zoo-family [data-resident]")];
const labels = [...get("landmarks").children];
const stampNames = {
    castle: "到六一城堡做客", treehouse: "进入风铃树屋并听风铃", wheel: "坐一次星愿摩天轮",
    carousel: "骑一次云朵木马",
    dock: "驾驶小船回到码头", airfield: "驾驶双翼机飞回小镇",
    tower: "登上中央天际塔 98 层",
    motor:"大陆自驾游",chop:"第一次采木",fish:"森林池塘钓鱼",cook:"篝火烤鱼",
    tent:"搭好帐篷",cabin:"建造森林木屋",plant:"种下小树",
    feed:"喂长颈龙",dig:"发现化石",hatch:"孵出小三角龙",raft:"全家挑战激流勇进"
};
const flightActions = { takeoff: "正在起飞", cruise: "返回飞行站", landing: "自动返航中" };
const flightLabels = { takeoff: "起飞", cruise: "巡航", landing: "返航" };
const weather = [
    {
        name: "晴昼", sky: 0xc4e8fa, zenith: 0x4497d3, cloud: 0xfff3d8, sunHeight: sunDirection.y, night: 0,
        ambient: .95, fill: 0xedf5ff, sun: 1.61, color: 0xffe3be, fog: .0115, glass: .16, lamps: 0, water: 1
    },
    {
        name: "黄昏", sky: 0xf3b789, zenith: 0x736eaa, cloud: 0xffd2aa, sunHeight: .12, night: .06,
        ambient: .95, fill: 0xf1dbfb, sun: 1.20, color: 0xffbd8f, fog: .0115, glass: .98, lamps: .92, water: .63
    },
    {
        name: "星夜", sky: 0x344f69, zenith: 0x102241, cloud: 0x38587d, sunHeight: -.35, night: 1,
        ambient: .76, fill: 0xc0d5fb, sun: .55, color: 0xaecbff, fog: .0135, glass: 1.80, lamps: 3.05, water: .34
    }
];
const wheelCameraYaw = -.67;
const carouselCameraYaw = 1.14;
const carouselMelody = [
    [523.25, 659.25, 783.99, 659.25, 587.33, 698.46],
    [659.25, 783.99, 880, 783.99, 659.25, 523.25]
];
const daylight = seasons.map(({ sky, zenith, fill, sun }) => ({ ...weather[0], sky, zenith, fill, color: sun }));
// Remote districts use the same world coordinates as the family-car road
// system.  They are also used by the intro's full-island camera and hit test.
const overviewDestinations = {
    camp: { name: "森林露营谷", x: 268.57, z: -61.81, cx: 268.57, cz: -61.81, ride: true },
    dino: { name: "远古恐龙岛", x: 465.75, z: -26.23, cx: 465.75, cz: -26.23, ride: true },
    cove: { name: "海盗岛", x: 444.99, z: 52.09, cx: 444.99, cz: 52.09, ride: true },
    range: { name: "野生动物园", x: 246.84, z: 44.31, cx: 246.84, cz: 44.31, ride: true },
    frost: { name: "冰雪山谷", x: 299.41, z: 75.53, cx: 299.41, cz: 75.53, ride: true },
    future: { name: "星际未来城", x: 410.54, z: -72.06, cx: 410.54, cz: -72.06, ride: true },
};

async function begin() {
    const startupRequiredIds = ["stage","start","hint","map","book","map-panel","map-art","map-compat","shops","fields","cycle","night-castle","parade","visit-tools","plan"];
    const missingStartupIds = startupRequiredIds.filter(id => !document.getElementById("zoo-" + id));
    if (missingStartupIds.length) throw Error("启动元素缺失：" + missingStartupIds.join(", "));
    T.ColorManagement.legacyMode = false;
    const mobileDevice = matchMedia("(pointer: coarse)").matches || innerWidth < 720;
    const limitedDevice = mobileDevice &&
        (Number(navigator.deviceMemory || 8) <= 4 || Number(navigator.hardwareConcurrency || 8) <= 4);
    const quality = { mobile: mobileDevice, low: limitedDevice };
    const music = createZootopiaMusic();
    const updateMusicButton = () => {
        musicButton.textContent = music.enabled ? "音乐" : "静音";
        musicButton.setAttribute("aria-pressed", String(!music.enabled));
        musicButton.title = music.enabled ? "关闭背景音乐" : "打开背景音乐";
    };
    updateMusicButton();
    musicButton.addEventListener("click", () => {
        music.toggle();
        music.unlock();
        updateMusicButton();
    });
    let renderer;
    let rendererMode = "high-performance";
    try {
        renderer = new T.WebGLRenderer({ canvas, antialias: !mobileDevice, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false });
    } catch (firstError) {
        console.warn("高性能 WebGL 初始化失败，切换低功耗模式", firstError);
        rendererMode = "low-power";
        try {
            renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false });
        } catch (secondError) {
            console.warn("低功耗 WebGL 初始化失败，尝试手动创建 WebGL1 上下文", secondError);
            const context = canvas.getContext("webgl", { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false });
            if (!context) throw secondError;
            rendererMode = "webgl1-fallback";
            renderer = new T.WebGLRenderer({ canvas, context, antialias: false, failIfMajorPerformanceCaveat: false });
        }
    }
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .86;
    renderer.shadowMap.enabled = !limitedDevice;
    renderer.shadowMap.type = T.PCFShadowMap;

    const scene = new T.Scene();
    scene.background = new T.Color(weather[0].sky);
    scene.fog = new T.FogExp2(weather[0].sky, .0105);
    const camera = new T.PerspectiveCamera(47, 1, .08, 900);
    const sky = createSky(scene, weather[0]);
    const fill = new T.HemisphereLight(0xedf5ff, 0xa38a7f, weather[0].ambient);
    scene.add(fill);
    const sun = new T.DirectionalLight(weather[0].color, weather[0].sun);
    sun.position.set(-23, 28, 14);
    sun.castShadow = true;
    const shadowSize = limitedDevice ? 512 : mobileDevice ? 768 : 1536;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.radius = 2.1;
    Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 29, bottom: -29, near: 1, far: 72 });
    sun.shadow.bias = -.00045;
    sun.shadow.normalBias = .023;
    scene.add(sun, sun.target);
    const roomLight = new T.PointLight(0xffbd81, 2.65, 16, 1.5);
    roomLight.visible = false;
    scene.add(roomLight);
    const lanterns = [[-5,1.5,-1.55],[-1.9,1.9,11.7],[-14.1,1.65,6.1],[8.75,1.73,4.4],[6.18,1.94,14.18],
        [12,1.64,2.5],[-13.6,2.32,17.85],[-5.88,2.85,13.54]].map(([x,y,z]) => {
        const lamp = new T.PointLight(0xffc489, 0, 7.8, 1.5);
        lamp.position.set(x, y, z);
        lamp.visible = false;
        scene.add(lamp);
        return lamp;
    });

    // Overlap the GLB transfers with town construction. The buttons only
    // get enabled once each model has parsed and attached successfully.
    const progress = async label => {
        startButton.textContent = label;
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
    };
    performance.mark("park-start");
    const boy = loadBoy().then(model=>{
        performance.mark("park-boy-ready");
        performance.measure("park-boy", "park-start", "park-boy-ready");
        return model;
    }).catch(error => {
        console.warn("男孩模型暂时无法加载，本次使用小兔。", error);
        return null;
    });
    const failedModels = new Set();
    const companions=["father","mother","sister"].map(id=>
        loadCharacter(id).then(model=>({id,model}),()=>({id})));
    const world = await createWorld(scene, boy, progress);
    performance.mark("park-built");
    await progress("正在点亮小镇…");
    const fireworks=castleNight(world.castle);
    const seasonEffects = world.seasons;
    const surfaceEffects=groundEffects(scene,canWalk,walkHeight);
    const player = world.player.root;
    const glide = createGlide(scene, skyTower, walkHeight);
    const suite = world.tower.penthouse;
    const household = createDeckFamily(suite, skyTower, player, world.rooms.castle.interactive);
    const outing = createOutings(scene,world,skyTower);
    let fishing, dive, shoreReturn;
    const shore = get("shore");
    const park = canvas.closest(".zoo");
    const pearl = get("pearl"), depthButtons = get("depth");
    const flight = createFlight(world.aircraft);
    const wanted = new T.Vector3();
    const look = new T.Vector3();
    const lastLook = new T.Vector3();
    const anchor = new T.Vector3();
    const projected = new T.Vector3();
    const desiredColor = new T.Color();
    const playerKeys = new Set();
    const touchKeys = new Map();
    const stick = { id: null, x: 0, y: 0, reach: 0, horizontal: 0, forward: 0 };
    let companion = null;
    const followers = new Set();
    let activeParkId = null;
    let activeRide = null;
    const stamps = new Set();
    const storageKey = "zootopia-guide-v1";
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
        for (const id of saved) {
            if (Object.hasOwn(stampNames, id)) stamps.add(id);
        }
    } catch {
        // The game still runs in a browsing session without persistent storage.
    }

    let parade, paradeLoad, paradeRetry=0, waiting=false, watchingStreet=false, familyCamera=false;
    const pavementClear=(x,z)=>canWalk(x,z)&&treeClear(x,z,.26)&&!trip?.aroundCar(x,z)&&!parade?.blocked(x,z)&&!parade?.streets?.blocked(x,z);
    const sites=townSites(places,airfield),choices=selection(sites);
    const targetRing=halo(world.outside);
    const floorOpen=(x,z)=>canWalk(x,z)&&treeClear(x,z,.26)&&!stumpAt(x,z)&&!trip?.aroundCar(x,z);
    const route=walkingGuide(floorOpen,(x,z)=>pavementClear(x,z)&&!stumpAt(x,z),notice);
    const formation = createFormation(pavementClear,walkHeight,undefined,undefined,true);
    // At the kerb, stand side by side with the two children between the adults.
    // The normal trailing formation would put the youngest below the controls.
    const spectators=createFormation(pavementClear,walkHeight,undefined,
        [[-1.01,-.075],[1.94,-.075],[.93,.09]]);
    let kerb=null;
    function currentFormation(){
        if(kerb){
            if(mode==="walk"&&!room&&!watchingStreet&&player.position.distanceToSquared(kerb.anchor)<.16)return kerb.group;
            kerb=null;
        }
        return watchingStreet?spectators:formation;
    }
    let mode = "intro";
    let drag = null;
    let wideOverview = false;
    let room = null;
    let treehouse = null;
    let hint = null;
    let passenger = false, rideViewYaw = 0, rideViewTilt = 0;
    let cameraYaw = .015;
    let tilt = .285;
    let zoom = 1;
    let sway = 0;
    let turning = 0;
    let walkYaw = Math.PI;
    const jump = { progress: 1, height: 0, peak: .99, landing: 0, from: 0 };
    let treeJump = null;
    let perch = 0;
    let nearbyResident;
    let weatherIndex = 0;
    let wheelPhase = 0;
    let wheelReturn = null;
    let nextCarouselPhrase = 0;
    let carouselPhrase = 0;
    let boatYaw = Math.PI / 2;
    let boatSpeed = 0, returningToDock = false;
    let boatTravel = 0;
    let boatRoll = 0;
    let boatPitch = 0;
    let chimeAt = -Infinity;
    let chimeAudio;
    let ambience = null;
    let ambienceMode = "";
    let towerProgress = 0;
    let towerStart = 0;
    let towerArrived = false;
    let towerReturn = null;
    let glideProgress = 0;
    let glideStart = 0;
    let overview = false, frontView = false, castlePortrait=false;
    let roomSeated = false;
    let roomSeatReturn = null;
    let elapsed = 0, rideTime = 0, activeTime = 0;
    // Closed-form timelines can sample the full foreground interval. Keep
    // physics on bounded steps, and exclude time before a button was pressed.
    const activeNow = () => activeTime + Math.max(0,performance.now()-clock)*.001;
    let clock = performance.now();
    let messageUntil = 0;
    let frameRequested = 0;
    let contextLost = false;
    let focusAfterPanel = null;
    let lastAction = "";
    const walkKeys = "点设施游玩　·　点地面走动　·　拖动观察　·　E 互动";
    player.position.set(spawn.x, 0, spawn.z);
    player.rotation.y = walkYaw;
    world.boat.rotation.y = boatYaw;

    function notice(message, seconds = 2.7) {
        get("status").textContent = message;
        get("status").hidden = false;
        messageUntil = activeNow() + seconds;
    }
    const together=get("together"),moments=get("moments"),invite=get("invite");
    const dress=rainwear();
    const social=company(player,walkHeight,pavementClear);
    const bond=familyTime({world,player,clear:(x,z)=>pavementClear(x,z)&&!stumpAt(x,z),height:walkHeight,notice});
    let sisterWalk=0,carrier=0;
    let chosen="father",nextInvite=18,offer=null;
    function closeMoments(){
        moments.hidden=true;together.setAttribute("aria-expanded","false");
        invite.hidden=true;offer=null;nextInvite=elapsed+24+Math.random()*30;
    }
    function endMoment(){
        social.reset();
        if(bond.current){
            bond.stop();lastLayout=-1;
        }
        closeMoments();
    }
    function pickBuddy(id){
        chosen=id;
        for(const el of moments.querySelectorAll("[data-buddy]")){
            el.setAttribute("aria-pressed",String(el.dataset.buddy===id));
            el.disabled=!world.residents.some(r=>r.id===el.dataset.buddy);
        }
        const who=world.residents.find(r=>r.id===id);
        moments.querySelector('[data-bond="hand"]').textContent=followers.size===3?"全家牵手":"牵手散步";
        const carry=moments.querySelector('[data-bond="carry"]');
        carry.hidden=id==="sister"||!world.residents.some(r=>r.id==="sister");
        carry.textContent=(who?.name||"")+"抱妹妹";
    }
    function beginMoment(kind,id){
        if(mode!=="walk"||room||treehouse?.active||jump.progress<1||player.position.y>.62)return;
        const person=world.residents.find(r=>r.id===id);
        if(!person)return;
        clearInput(kind==="hand");
        watchingStreet=waiting=castlePortrait=false;
        const needed=[person];
        if(kind==="carry")needed.push(world.residents.find(r=>r.id==="sister"));
        if(needed.some(r=>!r))return;
        for(const r of needed)if(!followers.has(r))requestResidentRest(r);
        const party=followedResidents();
        if(party.some(r=>r.actor.root.position.distanceTo(player.position)>3.45))regroup();
        social.reset();
        const paired=kind==="hand"&&party.length===3;
        const partner=paired?party.find(p=>p.id==="father"):person;
        if(!partner||!bond.start(kind,partner,party,walkYaw,cameraYaw,paired)){
            notice("找一块平坦的空地，一起玩吧。");return;
        }
        if(kind==="rest"){
            bond.current.benchTurn=bond.current.cam-cameraYaw;
            boardingTransition();
        }
        get("status").hidden=true;
        if(kind==="hand"){
            bond.current.deadline=performance.now()+6000;
            notice(paired?"爸爸牵六一，妈妈牵妹妹，一起走吧！":"拖动摇杆一起走，点「松开手」就能分开。",3);
        }
        updateMoments();
    }
    together.onclick=()=>{
        if(bond.current){bond.release();updateMoments();return;}
        if(!moments.hidden){closeMoments();return;}
        clearInput(true);pickBuddy(followedResidents().find(r=>r.id===chosen)?.id||followedResidents()[0]?.id||world.residents[0].id);
        moments.hidden=false;together.setAttribute("aria-expanded","true");
    };
    moments.onclick=e=>{
        const el=e.target.closest("button");
        if(el?.dataset.buddy)pickBuddy(el.dataset.buddy);
        if(el?.dataset.bond)beginMoment(el.dataset.bond,chosen);
    };
    invite.onclick=()=>{
        if(!offer)return;
        const {kind,id,ride}=offer;
        closeMoments();
        if(ride)approach(ride);else beginMoment(kind,id);
    };
    const endings={hand:"松开手",hug:"结束拥抱",five:"结束击掌",wave:"结束挥手",carry:"放下妹妹",rest:"站起来"};
    function interestOf(resident,p){
        const nearby=q=>q&&Math.hypot(q.x-p.x,q.z-p.z)<5.3;
        if(resident.id==="father")return nearby(places.fishing)?places.fishing:null;
        if(resident.id==="mother")return atDoor(player.position);
        if(!wildlife?.friends)return null;
        return null;
    }
    function updateMoments(){
        const s=bond.current;
        const enabled=mode==="walk"&&!room&&world.residents.length&&mapPanel.hidden&&guide.hidden&&
            !treehouse?.active&&!route.goal&&jump.progress===1&&player.position.y<.62&&!perch;
        together.hidden=!enabled;
        if(!enabled){if(offer||!moments.hidden)closeMoments();return;}
        const label=s?endings[s.kind]:"亲子互动";
        if(together.textContent!==label)together.textContent=label;
        const state=s?s.locked?s.kind:"approach":"idle";
        if(together.dataset.state!==state)together.dataset.state=state;
        if(!moments.hidden||s||!followers.size||sway>.14||watchingStreet||castlePortrait){
            if(offer){offer=null;invite.hidden=true;}
            return;
        }
        if(elapsed>nextInvite&&!offer){
            const party=followedResidents();
            const girl=party.find(p=>p.id==="sister"),adults=party.filter(p=>p.id!=="sister");
            const wantsLift=sisterWalk>=22&&girl&&adults.length;
            const r=wantsLift?girl:party[Math.floor(Math.random()*party.length)];
            if(!r)return;
            const ride=wantsLift?null:places[hint]?.ride||["carousel","wheel","airfield","dock"].includes(hint)?hint:null;
            const tired=wantsLift?adults[carrier++%adults.length]:r.id==="sister"&&party.find(p=>p.id!=="sister");
            const choices=[["hand","牵着手散散步吧"],["five","击个掌吧"],["hug","来抱一下吧"],["rest","坐下来歇歇吧"]];
            if(tired)choices.push(["carry","想让"+tired.name+"抱抱"]);
            if(wantsLift)sisterWalk=0;
            const [kind,msg]=wantsLift?["carry","走累啦，想让"+tired.name+"抱抱"]:choices[Math.floor(Math.random()*choices.length)];
            offer={kind,id:kind==="carry"?tired.id:r.id,ride,r,until:elapsed+6};
            invite.textContent=r.name+" · "+(ride?"一起去"+places[ride].name+"吧":msg);
            nextInvite=elapsed+28+Math.random()*37;
        }
        if(offer){
            if(elapsed>offer.until){invite.hidden=true;offer=null;return;}
            const r=offer.r;
            projected.copy(r.actor.root.position);projected.y+=r.targetHeight+.31;projected.project(camera);
            invite.hidden=outsideView(projected);
            if(!invite.hidden){
                invite.style.left=T.MathUtils.clamp(innerWidth*(projected.x+1)/2,93,innerWidth-106)+"px";
                invite.style.top=T.MathUtils.clamp(innerHeight*(1-projected.y)/2,85,innerHeight-122)+"px";
            }
        }
    }
    function outsideView(p){return Math.abs(p.x)>.9||Math.abs(p.y)>.79||p.z>1||p.z<0;}
    function renderGuide() {
        get("count").textContent = stamps.size;
        get("stamps").replaceChildren(...Object.entries(stampNames).map(([id, title]) => {
            const item = document.createElement("li");
            item.textContent = title;
            item.classList.toggle("is-earned", stamps.has(id));
            item.setAttribute("aria-label", title + (stamps.has(id) ? "，已完成" : "，待完成"));
            return item;
        }));
    }
    function saveGuide() {
        try { localStorage.setItem(storageKey, JSON.stringify([...stamps])); } catch {}
    }
    function stamp(id) {
        if (stamps.has(id)) return;
        stamps.add(id);
        saveGuide();
        renderGuide();
        notice("手册新印章 · " + stampNames[id]);
    }
    renderGuide();

    const bindings = {
        ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
        ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
        Space: "rise", KeyC: "sink"
    };
    function isDown(command) {
        for (const key of playerKeys) if (bindings[key] === command) return true;
        for (const key of touchKeys.values()) if (key === command) return true;
        return false;
    }
    function clearInput(keepStick=false) {
        endMoment();
        route.stop();
        if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
        drag = null;
        playerKeys.clear();
        touchKeys.clear();
        if(keepStick!==true)releaseStick();
    }
    function followedResidents() {
        return world.residents.filter(resident => followers.has(resident) && !resident.pendingRest);
    }
    let lastLayout=0,layoutYaw=0,layoutX=0,layoutZ=0,layoutMembers="";
    function regroup() {
        lastLayout=-1;
        currentFormation().arrange(followedResidents(), player.position, walkYaw, true);
    }
    function nearestResidentAt(x, z, limit = 1.95) {
        let closest = null, distance = limit;
        for (const resident of world.residents) {
            const dx = x - resident.actor.root.position.x;
            const dz = z - resident.actor.root.position.z;
            const next = Math.hypot(dx, dz);
            if (next < distance) {
                distance = next;
                closest = resident;
            }
        }
        return closest;
    }
    function updateCompanionButton() {
        companionButton.hidden = true;
    }
    let lastPanelState;
    function updateFamilyButtons() {
        const menu = !mapPanel.hidden || !guide.hidden;
        let state = mode + ":" + room + ":" + failedModels.size + ":" + menu;
        for (const r of world.residents) state += r.id + Number(followers.has(r)) + Number(r.attached) + Number(r.pendingRest);
        if (state === lastPanelState) return;
        lastPanelState = state;
        if(mode==="walk")updateFieldOfView();
        familyPanel.hidden = menu || mode === "intro" || mode === "fishing" || mode === "dive" ||
            mode === "tower" || mode === "towerDeck" || mode === "glide" || !!room;
        const residentById = new Map(world.residents.map(resident => [resident.id, resident]));
        familyButtons.forEach(button => {
            const resident = residentById.get(button.dataset.resident);
            const small = button.querySelector("small");
            if (!resident) {
                const failed = failedModels.has(button.dataset.resident);
                button.disabled = !failed || mode !== "walk";
                button.classList.remove("is-following", "is-riding");
                button.setAttribute("aria-pressed", "false");
                if (small) small.textContent = failed ? "点击重试" : "准备中";
                return;
            }
            button.disabled = mode !== "walk" || resident.attached;
            const following = followers.has(resident) && !resident.pendingRest;
            button.classList.toggle("is-following", following);
            button.classList.toggle("is-riding", resident.attached);
            button.setAttribute("aria-pressed", String(following));
            if (small) small.textContent = resident.attached ?
                (resident.pendingRest ? "结束后休息" : "游玩中") : following ? "跟随中" : "休息";
        });
    }
    function familyReady(id, model) {
        const resident = world.addFamily(id, model);
        if (resident) treehouse?.familyArrived(resident);
        updateFamilyButtons();
    }
    function familyFailed(id) {
        failedModels.add(id);
        updateFamilyButtons();
    }
    function toggleFamilyResident(id) {
        endMoment();
        if (failedModels.delete(id)) {
            updateFamilyButtons();
            loadCharacter(id).then(model => familyReady(id, model), () => familyFailed(id));
            return;
        }
        const resident = world.residents.find(item => item.id === id);
        if (!resident) {
            notice("这位家人的模型还没有加载好。", 3.5);
            return;
        }
        if (resident.attached) {
            notice(resident.name + "正在游玩，结束后再安排休息。", 3.5);
            return;
        }
        companion = resident;
        requestResidentRest(resident);
        updateFamilyButtons();
    }
    function restoreResidentScale(resident) {
        const scale = resident.baseScale ?? (resident.id === "sister" ? .82 : .98);
        resident.actor.root.scale.setScalar(scale);
    }
    function safeGroundPosition(x, z, fallback) {
        const candidates = [[x, z], [x - 1.15, z + .82], [x + 1.15, z + .82],
            [x - 1.15, z - .82], [x + 1.15, z - .82], [x - 2.0, z + 1.4], [x + 2.0, z + 1.4]];
        for (const [px, pz] of candidates) if (pavementClear(px, pz)&&!stumpAt(px,pz)) return { x: px, z: pz };
        return fallback ? { x: fallback.x, z: fallback.z } : { x, z };
    }
    function restoreResidentToGround(resident, safePosition, keepFollowing = true) {
        const point = safeGroundPosition(safePosition?.x, safePosition?.z, resident.safeGroundPosition);
        world.outside.add(resident.actor.root);
        resident.actor.root.position.set(point.x, walkHeight(point.x, point.z), point.z);
        resident.actor.root.rotation.set(0, Math.PI, 0);
        restoreResidentScale(resident);
        resident.attached = false;
        resident.attachedRide = null;
        resident.seatIndex = null;
        resident.previousParent = world.outside;
        resident.safeGroundPosition = { x: point.x, z: point.z };
        resident.followState = keepFollowing ? "following" : "resting";
    }
    function boardingTransition(){
        if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
            canvas.animate?.([{opacity:.68},{opacity:1}],{duration:270,easing:"ease-out"});
    }
    function mountPassenger(root, seat, id) {
        if(id==="boy")boardingTransition();
        seatBody(root,id,seat);
        if(mode!=="carousel")footboard(root,id,seat);
        root.visible = true;
    }
    function boardFollowersToRide(ride, seatSlots) {
        const slots = (seatSlots || []).filter(Boolean);
        const list = followedResidents();
        if (!list.length || !slots.length) return { boarded: [], waiting: list };
        const rideInfo = typeof ride === "string" ? { rideId: ride, rideName: ride } : ride;
        // Keep the shorter passenger next to the driver on two-row rides.
        if (["flight","boat","wheel","balloon"].includes(rideInfo.rideId))
            list.sort((a,b) => Number(b.id==="sister")-Number(a.id==="sister"));
        const boarded = [], waiting = [];
        list.forEach((resident, i) => {
            if (!slots[i]) { waiting.push(resident); resident.followState = "following"; return; }
            const root = resident.actor.root;
            resident.safeGroundPosition = { x: root.position.x, z: root.position.z };
            resident.previousParent = root.parent || world.outside;
            mountPassenger(root, slots[i], resident.id);
            resident.attached = true;
            resident.attachedRide = rideInfo.rideId;
            resident.seatIndex = i;
            resident.pendingRest = false;
            resident.followState = "riding";
            boarded.push(resident);
        });
        activeRide = { ...rideInfo, capacity: slots.length + 1, passengerSlots: slots,
            seatParent: slots[0]?.parent || null, boardingPoint: null, disembarkPoint: null,
            activePassengers: boarded };
        if (waiting.length) notice(waiting.map(resident => resident.name).join("、") + "先在原地等候，座位空出后再一起玩。", 4);
        validateRidePassengers(activeRide);
        return { boarded, waiting };
    }
    function validateRidePassengers(ride = activeRide) {
        if (!ride) return true;
        const invalid = (ride.activePassengers || []).filter(resident =>
            !resident.attached || resident.attachedRide !== ride.rideId || !ride.passengerSlots.includes(resident.actor.root.parent));
        if (invalid.length) console.warn("NPC 乘客挂点异常", ride.rideId, invalid.map(resident => resident.name));
        return invalid.length === 0;
    }
    function disembarkAllAttachedFollowers(reason, anchor) {
        validateRidePassengers();
        const attached = world.residents.filter(resident => resident.attached);
        attached.forEach((resident, i) => {
            const point = safeGroundPosition((anchor?.x ?? resident.safeGroundPosition.x) - 1.05 - (i % 2) * .82,
                (anchor?.z ?? resident.safeGroundPosition.z) + .72 + Math.floor(i / 2) * .72,
                resident.safeGroundPosition);
            const keepFollowing = !resident.pendingRest && followers.has(resident);
            restoreResidentToGround(resident, point, keepFollowing);
            if (resident.pendingRest) {
                followers.delete(resident);
                resident.pendingRest = false;
                resident.returning = true;
                resident.returnTarget = safeGroundPosition(resident.x, resident.z, resident.safeGroundPosition);
                resident.followState = "returning";
            }
        });
        if (!attached.length) {
            activeRide = null;
            return;
        }
        activeRide = null;
        notice((reason ? reason + "，" : "") + "家人会继续跟随。", 3.4);
    }
    // Long transfers (map travel, returning from a ride or joining the group)
    // must never interpolate a person across a lake or through a building.
    function moveResidentTo(actor, x, z, speed, dt) {
        if (!pavementClear(x,z)) return false;
        const p = actor.position;
        const amount = 1 - Math.exp(-speed*dt);
        const dx = x-p.x, dz = z-p.z;
        const travel = Math.hypot(dx,dz);
        const nx = p.x + dx*amount, nz = p.z + dz*amount;
        if (travel > 5 || !pavementClear(nx,nz)) p.set(x,walkHeight(x,z),z);
        else p.set(nx,walkHeight(nx,nz),nz);
        return travel > .42;
    }
    function requestResidentRest(resident) {
        if (!resident) return;
        companion = resident;
        if (resident.attached) {
            resident.pendingRest = !resident.pendingRest;
            resident.followState = resident.pendingRest ? "pendingRest" : "riding";
            updateCompanionButton();
            updateFamilyButtons();
            notice(resident.pendingRest ? "结束后让" + resident.name + "在出口休息。" : resident.name + "会继续跟着你。", 3.5);
            return;
        }
        if (followers.has(resident)) {
            followers.delete(resident);
            resident.returning = true;
            resident.returnTarget = safeGroundPosition(resident.x, resident.z, resident.safeGroundPosition);
            resident.followState = "returning";
            resident.pendingRest = false;
            notice(resident.name + "会走回自己的位置休息。", 3.5);
        } else {
            followers.add(resident);
            resident.returning = false;
            resident.followState = "following";
            resident.pendingRest = false;
            notice(resident.name + "会跟着你走啦！", 3.5);
        }
        updateCompanionButton();
        updateFamilyButtons();
    }
    function setCompanion(resident) {
        requestResidentRest(resident);
    }
    function openPanel(panel, trigger) {
        if(panel)get("pets").hidden=true;
        clearInput();
        mapPanel.hidden = panel !== mapPanel;
        guide.hidden = panel !== guide;
        get("map").setAttribute("aria-expanded", String(panel === mapPanel));
        get("book").setAttribute("aria-expanded", String(panel === guide));
        if (panel) {
            focusAfterPanel = trigger;
            panel.querySelector(".zoo-dismiss").focus();
            if (panel === mapPanel) {
                drawMap();
                // Fetch the optional stage graph while the map is open.
                warmTravel().catch(()=>{});
            }
        } else {
            focusAfterPanel?.focus();
            focusAfterPanel = null;
        }
        updateInterface();
    }
    function togglePanel(panel, trigger) {
        openPanel(panel.hidden ? panel : null, trigger);
    }
    let trip, loadingTrip=false, preparing, wildlife;
    let visit=null;
    const avenue=world.outside.getObjectByName("风铃商街");
    const visitUI={
        say(message){get("visit-tip").textContent=message;},
        buttons(labels,fn){
            const row=get("visit-tools");row.replaceChildren();
            labels.forEach((text,i)=>{
                const b=document.createElement("button");b.textContent=text;
                b.onclick=()=>{if(visit){clearInput();fn(i);}};row.append(b);
            });
        }
    };
    for(const [id,name] of [...placesToVisit.map(q=>[q.id,q.name]),...fields]){
        const button=document.createElement("button");
        button.dataset.visit=id;button.textContent=name;button.onclick=()=>enterVisit(id);
        get(fields.some(q=>q[0]===id)?"fields":"shops").append(button);
    }
    async function enterVisit(id){
        if(startButton.disabled||loadingTrip||visit)return;
        if(mode==="intro")start();
        if(mode!=="walk"||room||jump.progress<1||treehouse?.active){
            openPanel(null);notice("先回到小镇地面再出发。");return;
        }
        loadingTrip=true;
        clearInput();openPanel(null);
        notice("准备出发…",5);
        try{
            const {openVisit}=await import("./zootopia-workshops.js?v=5");
            if(mode!=="walk"||room||treehouse?.active)return;
            const guests=[{id:"boy",actor:world.player},...followedResidents()];
            const outing=await openVisit(id,guests,visitUI);
            if(mode!=="walk"||room||treehouse?.active){outing.leave();return;}
            clearInput();openPanel(null);
            visit=outing;visit.id=id;
            mode="visit";park.classList.add("visiting");
            watchingStreet=waiting=castlePortrait=false;
            cameraYaw=0;tilt=.105;zoom=1;
            get("status").hidden=true;get("visit-name").textContent=visit.name;
            get("visit").hidden=false;joystick.hidden=!!visit.activity.seated;
            boardingTransition();
        }catch(e){console.error(e);notice("加载没有完成，请再试一次。");}
        finally{loadingTrip=false;}
    }
    function leaveVisit(){
        if(!visit)return;
        const door=placesToVisit.find(q=>q.id===visit.id);
        visit.leave();visit=null;mode="walk";get("visit").hidden=true;
        park.classList.remove("visiting");clearInput();
        if(door){
            const x=door.x,z=-11.49;
            if(pavementClear(x,z))player.position.set(x,walkHeight(x,z),z);
        }
        orientCamera();cameraYaw=door?Math.PI:0;tilt=.29;walkYaw=door?0:Math.PI;
        player.rotation.set(0,walkYaw,0);regroup();
        resize();updateCamera(1,true);updateInterface();boardingTransition();canvas.focus({preventScroll:true});
    }
    get("visit-exit").onclick=leaveVisit;
    const warmTravel=()=>import("./zootopia-trip.js?v=20");
    function prepareRoads(){
        return preparing??=Promise.all([warmTravel(),prepareParade()]).then(([{createTrip}])=>{
            trip=createTrip({scene,camera,world,parade,notice,stamp,reset:tripView,exit:returnFromTrip,townWalk:canWalk,height:walkHeight});
            return trip;
        }).catch(e=>{preparing=null;throw e;});
    }
    function animalContext(){
        const away=mode==="trip";
        const allowed=!treehouse?.active&&!loadingTrip&&!room&&mapPanel.hidden&&guide.hidden&&
            (mode==="walk"&&jump.progress===1&&player.position.y<.65||
             away&&trip.phase==="foot"&&!trip.paused);
        return {allowed,away,trip,p:player.position,yaw:player.rotation.y,
            others:world.residents.filter(r=>!away||followers.has(r)).map(r=>r.actor.root.position)};
    }
    function animals(dt,p){
        const visible=!room && (mode==="walk"||mode==="trip"&&!trip.onRiver);
        if(wildlife)wildlife(visible,dt,p,mode==="trip"&&trip.phase==="drive",trip);
    }
    const tripView=()=>{ clearInput();cameraYaw=0;tilt=.33;zoom=1; };
    function returnFromTrip(here=false,stop=null) {
        trip.leave(here);boardingTransition();
        world.outside.visible=true;
        walkYaw=player.rotation.y;
        jump.height=perch=sway=turning=0;
        mode="walk";park.classList.remove("on-trip","in-adventure");
        parade?.route(trip.parkedAt);
        get("map").textContent="地图";
        get("travel").textContent="家庭汽车";
        clearInput();orientCamera();
        if(here){
            const p=trip.car.position;
            cameraYaw=Math.atan2(player.position.x-p.x,player.position.z-p.z);
            tilt=.54;
        }
        // The road planner and walking planner own separate follower slots.
        // Preserve the platform constraint across the handoff until the boy moves.
        kerb=null;
        if(stop){
            const safe=(x,z)=>stop.sign*(z-stop.z)>.13&&pavementClear(x,z);
            kerb={anchor:player.position.clone(),group:createFormation(safe,walkHeight,[],
                [[-.99,-.08],[1.92,-.08],[.93,-.04]])};
        }
        regroup();resize();updateCamera(1,true);updateInterface();
        if(stop){notice("已到"+stop.name+"站，全家都下车啦。");return;}
        notice(here?"已回到步行模式，点「家庭汽车」继续开车。":"回到小镇啦！");
    }
    async function enterTrip(id) {
        if(loadingTrip)return;
        if(mode==="intro")start();
        if(mode!=="walk"||room||jump.progress<1||treehouse?.active){
            openPanel(null);notice("请先回到小镇地面再出发。");return;
        }
        loadingTrip=true;
        openPanel(null);
        if(!trip)notice("正在准备旅行…",12);
        try {
            await prepareRoads();
            if(mode!=="walk"||room||jump.progress<1||treehouse?.active)return;
            openPanel(null);

            castlePortrait=false;
            for(const {mesh} of scenery)mesh.visible=true;
            for(const {mesh} of details)mesh.visible=true;
            endMoment();boardingTransition();
            mode="trip";park.classList.add("on-trip");
            get("map").textContent="旅行地图";
            get("travel").textContent="开回树屋";
            get("status").hidden=true;
            if(!trip.enter(id,followedResidents())){returnFromTrip();return;}
            watchingStreet=waiting=false;
            parade.root.visible=true;
            updateInterface();resize();
        } catch(error) {
            console.error(error);
            if(mode==="trip")returnFromTrip();
            notice("旅行地图加载遇到问题，请再点一次自驾。",4);
        } finally {loadingTrip=false;}
    }
    for(const b of mapPanel.querySelectorAll("[data-trip]"))b.onclick=()=>enterTrip(b.dataset.trip);
    get("travel").onclick=()=>mode==="trip"?trip.routeTo("home"):enterTrip("garage");
    get("map").addEventListener("click", () => mode==="trip"?trip.panel():togglePanel(mapPanel, get("map")));
    get("book").addEventListener("click", () => togglePanel(guide, get("book")));
    for (const button of document.querySelectorAll(".zoo-dismiss")) button.addEventListener("click", () => openPanel(null));

    const arrivalYaw = { jungle: Math.PI, fishing: -1.18, dive: -1.16, treehouse: -.53, carousel: 1.41, airfield: 1.88, dock: -.93, tower: Math.PI };
    function prepareParade(){
        return paradeLoad??=Promise.all([import("./zootopia-festival.js?v=7"),import("./zootopia-streets.js?v=6")]).then(([{festival},{streets}])=>{
            parade=festival(world.outside);
            parade.streets=streets(scene,parade);
            parade.route(trip?.parkedAt);
            parade.root.visible=true;
            return parade;
        }).catch(error=>{paradeLoad=null;paradeRetry=activeTime+12;throw error;});
    }
    function paradeStop(q){
        clearInput();
        mode="walk";
        park.classList.remove("on-float");
        for(const r of world.residents)if(r.attachedRide==="parade"){
            r.attached=false;r.attachedRide=null;r.seatIndex=null;r.followState="following";
        }
        jump.progress=1;
        treeJump=null;
        jump.height=jump.landing=perch=sway=turning=0;
        player.position.set(q.x,walkHeight(q.x,q.z),q.z);
        orientCamera();
        cameraYaw=q.z<-19.5?Math.PI-.045:0;
        walkYaw=q.z<-19.5?0:Math.PI;
        player.rotation.set(0,walkYaw,0);
        tilt=.235;watchingStreet=true;
        regroup();
        for(const r of followedResidents())r.actor.root.rotation.y=walkYaw;
        updateFieldOfView();updateCamera(1,true);updateInterface();
    }
    get("parade").onclick=async()=>{
        if(startButton.disabled||loadingTrip)return;
        if(mode==="intro")start();
        if(mode!=="walk"||room){notice("先回到小镇再去看花车吧。");return;}
        const button=get("parade");
        button.disabled=true;
        try{
            await prepareParade();
            if(mapPanel.hidden||mode!=="walk"||room)return;
            openPanel(null);
            parade.root.visible=true;
            paradeStop(parade.watch());
            notice("可以在路边看，也可以上车一起巡游。",2.2);
        }catch(e){console.error(e);openPanel(null);notice("花车加载失败，请再试一次。");}
        finally{button.disabled=false;}
    };
    function boardFloat(f){
        const guests=followedResidents();
        if(!parade.board(f,[{id:"boy",actor:world.player},...guests]))return;
        guests.forEach((r,i)=>{
            r.attached=true;r.attachedRide="parade";r.followState="riding";r.seatIndex=i+1;
        });
        clearInput();mode="parade";park.classList.add("on-float");
        orientCamera();cameraYaw=0;tilt=.31;familyCamera=false;
        sway=turning=0;
        get("status").hidden=true;
        updateFieldOfView();updateCamera(1,true);updateInterface();
    }
    function streetTick(dt){
        if(!parade)return;
        const town=parade.streets;
        town.root.visible=!room&&world.outside.visible;
        if(!town.root.visible)return;
        const p=player.position;
        const walkers=mode==="walk"?[p,...world.residents.map(r=>r.actor.root.position)]:[];
        const car=trip?.parkedHull();
        town.focus(p);
        const count=Math.ceil(dt/.05);
        for(let i=0;i<count;i++)town.tick(dt/count,walkers,car);
        town.paint(p,weatherIndex===2);
        parade.root.visible=mode!=="walk"||Math.abs(p.x)<68&&Math.abs(p.z+19.5)<56;
        if(!parade.root.visible)return;
        const step=watchingStreet&&!waiting?Math.min(.32,dt):dt;
        const q=parade.tick(step,walkers,pavementClear,trip?.parkedHull());
        if(q){
            paradeStop(q);
            notice("花车停稳了，继续逛小镇吧！");
        }else if(waiting){
            if(mode!=="walk"||!parade.curb(p)||jump.progress<1)waiting=false;
            else {
                const f=parade.nearby(p);
                if(f&&Math.abs(f.position.x-p.x)<1.28)boardFloat(f);
            }
        }
    }
    function orientCamera(destination) {
        watchingStreet=waiting=false;
        castlePortrait=false;
        cameraYaw = mode === "wheel" ? wheelCameraYaw : mode === "carousel" ? carouselCameraYaw :
            mode === "boat" ? boatYaw + Math.PI : mode === "flight" ? 0 : mode === "tower" ? Math.PI : room ? (outing.guests.length ? 0 : -.19) : arrivalYaw[destination] ?? .045;
        if (mode === "dive" || mode === "fishing" || mode==="glide" || mode==="towerDeck") cameraYaw = 0;
        tilt = mode === "dive" ? .37 : mode === "intro" ? .285 : mode === "tower" ? .22 : mode === "glide" ? .41 : mode === "towerDeck" ? .37 : room ? .26 : destination === "dock" ? .29 : destination === "airfield" ? .275 : .094;
        zoom = 1;
        passenger = false;
        player.visible = mode !== "tower";
    }
    function start() {
        if (startButton.disabled) return;
        mode = "walk";
        resize();
        clearInput();
        startButton.closest("section").hidden = true;
        get("landmarks").hidden = true;
        get("actions").hidden = false;
        enableSound();
        companion = null;
        followers.clear();
        world.residents.forEach(resident => {
            resident.attached = false;
            resident.attachedRide = null;
            resident.seatIndex = null;
            resident.pendingRest = false;
            resident.returning = false;
            resident.returnTarget = { x: resident.x, z: resident.z };
            resident.followState = "resting";
            resident.previousParent = world.outside;
            resident.safeGroundPosition = { x: resident.actor.root.position.x, z: resident.actor.root.position.z };
            restoreResidentScale(resident);
        });
        activeRide = null;
        updateCompanionButton();
        canvas.focus({ preventScroll: true });
        orientCamera();
        notice("点家庭汽车，可以带家人开车去露营和恐龙岛。", 4);
        if(!navigator.connection?.saveData){
            const warm=()=>Promise.all([warmTravel(),prepareParade()]).catch(()=>{});
            if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:4000});
            else setTimeout(warm,1800);
        }
        import("./zootopia-wildlife.js?v=4").then(({createWildlife})=>{
            wildlife=createWildlife(scene,canWalk,walkHeight,{
                canvas,camera,park,environment:animalContext,notice,clear:clearInput
            });
        }).catch(e=>console.warn("小动物暂时没来",e));
        updateInterface();
    }
    startButton.addEventListener("click", start);
    get("overview").addEventListener("click", () => {
        wideOverview = !wideOverview;
        get("overview").textContent = wideOverview ? "拉近小镇" : "俯瞰全岛";
        cameraYaw = .015;
        tilt = .285;
        zoom = 1;
        if (wideOverview && !trip) {
            get("overview").disabled = true;
            prepareRoads().then(() => {
                get("overview").disabled = false;
                updateCamera(1, true);
                updateInterface();
            }).catch(error => {
                console.warn("整岛场景准备失败", error);
                get("overview").disabled = false;
                notice("整岛场景还在加载，请再点一次俯瞰全岛。", 3.5);
            });
        }
    });
    for (const label of labels) label.addEventListener("click", () => {
        const id = label.dataset.place;
        if (wideOverview && overviewDestinations[id]) enterTrip(id);
    });
    companionButton.addEventListener("click", () => {
        if (!companion) return;
        requestResidentRest(companion);
    });
    familyButtons.forEach(button => button.addEventListener("click", () => toggleFamilyResident(button.dataset.resident)));
    get("center").addEventListener("click", () => {
        if(mode==="parade"){cameraYaw=0;tilt=.31;zoom=1;return;}
        if(watchingStreet){cameraYaw=player.position.z<-19.5?Math.PI-.045:0;tilt=.235;zoom=1;return;}
        if (mode==="towerDeck") setPlan(false);
        if (mode==="glide") frontView=false;
        orientCamera();
        if (mode !== "walk") updateCamera(1, true);
    });
    let cycling=false,solarClock=0,lastBand=0,nextSeason=50;
    const band=[0,0,1,2,2,1];
    const dawn={...weather[1],sky:0xffd6bd,zenith:0x769acb,sunHeight:.19,color:0xffde98};
    function preset(){
        if(cycling&&lastBand===5)return dawn;
        return weatherIndex===0?daylight[seasonEffects.index]:weather[weatherIndex];
    }
    function automatic(on){
        cycling=on;
        get("cycle").textContent="自动昼夜和天气 · "+(on?"开":"关");
        get("cycle").setAttribute("aria-pressed",String(on));
        solarClock=band.indexOf(weatherIndex)*30;lastBand=solarClock/30;nextSeason=50;
        if(!on){sun.position.set(-23,28,14);get("weather").textContent=weather[weatherIndex].name;}
    }
    get("cycle").onclick=()=>automatic(!cycling);
    function climate(dt){
        if(cycling){
            solarClock=(solarClock+dt)%180;
            const part=Math.floor(solarClock/30);
            if(part!==lastBand){
                lastBand=part;setWeather(band[part],true);
                if(part===5)get("weather").textContent="晨曦";
            }
            if((nextSeason-=dt)<=0){nextSeason=50;advanceSeason();}
            const a=solarClock*Math.PI/90;
            sun.position.set(-26*Math.cos(a),16+15*Math.sin(a),14);
        }
        const u=world.water.uniforms;
        u.rain.value=T.MathUtils.damp(u.rain.value,seasonEffects.index===1?1:0,1.8,dt);
        if(mode==="trip"){
            const p=trip.onRiver||trip.rideScene?null:trip.position;
            surfaceEffects(elapsed,seasonEffects.index,p,null,trip.phase==="drive"?trip.car:null);
        }else{
            const walking=mode==="walk"&&!room&&jump.progress===1&&!bond.current?.benchCenter;
            const team=walking&&seasonEffects.index===3?[player,...followedResidents().map(r=>r.actor.root)]:null;
            surfaceEffects(elapsed,seasonEffects.index,walking?player.position:null,team,null);
        }
    }
    function setWeather(index,auto=false) {
        if(!auto)automatic(false);
        weatherIndex=index;
        get("weather").textContent=weather[index].name;
        get("night-castle").textContent=index===2?"去城堡看烟花":"切到星夜看烟花";
        if(index!==2)get("burst").hidden=true;
    }
    get("weather").addEventListener("click",()=>setWeather((weatherIndex+1)%weather.length));
    get("night-castle").onclick=()=>{
        if(mode!=="walk"&&mode!=="intro"){notice("先结束乘坐再去看烟花吧。");return;}
        if(startButton.disabled)return;
        navigateToPlace("castle");
        setWeather(2);
        castlePortrait=true;cameraYaw=0;tilt=.26;zoom=1;
        updateCamera(1,true);updateInterface();
        notice("走动就能回到六一身边，点“放烟花”送一颗心愿。",3);
    };
    get("burst").onclick=()=>{if(weatherIndex===2&&!room&&mode==="walk")fireworks.burst();};
    function advanceSeason(){
        const next = (seasonEffects.index + 1) % seasons.length;
        seasonEffects.setSeason(next);
        music.setContext(mode === "intro" ? "walk" : mode, next, mode === "park" ? activeParkId : mode);
        get("season").textContent = seasons[next].name;
        get("season").style.background = seasons[next].accent;
        if (mode !== "intro") notice(room ? "窗外已是" + seasons[next].name + "。" : seasons[next].hint);
    }
    get("season").onclick=()=>{automatic(false);advanceSeason();};

    // The park stays paused while its player and WebGL renderer visit the apartment.
    function enterTreehouse() {
        if (treehouse?.active || room || mode !== "walk") return;
        clearInput();
        treehouse ??= createTreehouse(renderer, world.player, returnToPark, world.residents, world.rooms.castle.interactive,()=>wildlife);
        treehouse.enter(followedResidents());
        music.setContext("room", seasonEffects.index);
        stamp("treehouse");
    }

    function returnToPark() {
        treehouse.leave();
        clearInput();
        const { x, z } = places.treehouse;
        player.position.set(x, walkHeight(x, z + .42), z + .42);
        walkYaw = sway = turning = perch = 0;
        player.rotation.set(0, walkYaw, 0);
        regroup();
        orientCamera("treehouse");
        updateFieldOfView();
        updateCamera(1, true);
        updateInterface();
        music.setContext("walk", seasonEffects.index);
        canvas.focus({ preventScroll: true });
        notice("回到风铃树屋门口了。");
    }

    function enterRoom(id) {
        castlePortrait=false;
        outing.begin(followedResidents());
        room = id;
        roomSeated = false;
        roomSeatReturn = null;
        world.outside.visible = false;
        if(parade)parade.streets.root.visible=false;
        world.rooms[id].room.visible = true;
        const origin = world.rooms[id].room.position.x;
        player.position.set(origin, .045, 3.32);
        roomLight.position.set(origin - 1.18, 1.3, -4.8);
        roomLight.visible = true;
        if (id === "castle" && world.rooms[id].interactive.video) {
            world.rooms[id].interactive.tvOn = true;
            world.rooms[id].interactive.tvScreen.color.set(0xffffff);
            world.rooms[id].interactive.startVideo();
            world.rooms[id].interactive.tvScreen.emissiveIntensity = .72;
            world.rooms[id].interactive.tvGlow.material.emissiveIntensity = 1.2;
        }
        music.setContext("room", seasonEffects.index);
        clearInput();
        orientCamera();
        walkYaw = Math.PI;
        player.rotation.y = walkYaw;
        updateFieldOfView();
        updateCamera(1, true);
        stamp(id);
        outing.indoors(true,false,walkYaw,elapsed,0,true);
        if (outing.guests.length) notice("一起探索城堡吧！点「一起坐沙发」就能全家入座。", 3.8);
    }
    function leaveRoom() {
        outing.end();
        const place = places[room];
        world.rooms[room].interactive.stopVideo?.();
        world.rooms[room].interactive.tvOn = false;
        world.rooms[room].room.visible = false;
        world.outside.visible = true;
        roomLight.visible = false;
        const destination = room;
        room = null;
        roomSeated = false;
        roomSeatReturn = null;
        player.position.set(place.x, walkHeight(place.x, place.z + .42), place.z + .42);
        walkYaw = 0;
        player.rotation.y = walkYaw;
        clearInput();
        orientCamera(destination);
        regroup();
        updateFieldOfView();
        updateCamera(1, true);
        music.setContext("walk", seasonEffects.index);
    }
    function enterTower() {
        if (mode !== "walk" || jump.progress < 1 || !world.tower) return;
        outing.begin(followedResidents());
        towerReturn = { position: player.position.clone(), walkYaw, cameraYaw, tilt, zoom };
        towerProgress = 0;
        towerStart = activeNow();
        towerArrived = false;
        mode = "tower";
        setAmbientMode("tower");
        clearInput();
        orientCamera("tower");
        world.tower.update(elapsed, towerProgress);
        if (outing.guests.length) outing.lift();
        updateFieldOfView();
        updateCamera(1, true);
        notice(outing.guests.length ? "一起乘玻璃电梯去 98 层吧！可以切换视角看小镇。" :
            "外置玻璃电梯开始上升，沿途可以看见整座游乐园。", 4);
        canvas.focus({ preventScroll: true });
    }
    function enterTowerDeck() {
        if (mode !== "tower" || towerProgress < 1) return;
        mode = "towerDeck";
        scene.add(player);
        for (const r of outing.guests) scene.add(r.actor.root);
        player.visible = true;
        player.position.set(skyTower.x, world.tower.deckY + .255, skyTower.z+6.5);
        walkYaw = Math.PI;
        player.rotation.set(0, walkYaw, 0);
        clearInput();
        world.tower.update(elapsed, 1);
        orientCamera("tower");
        cameraYaw = 0;
        outing.indoors(false,false,walkYaw,elapsed,0,true);
        updateFieldOfView();
        updateCamera(1, true);
        stamp("tower");
        notice("到家啦！点「户型全景」选房间，或沿长廊走到露台。", 5);
        canvas.focus({ preventScroll: true });
    }
    const plan = get("plan");
    const markers = destinations.map(([name,x,z,px,pz,yaw]) => {
        const button = document.createElement("button");
        button.textContent = name;
        button.type = "button";
        button.onclick = () => {
            if (mode!=="towerDeck" || !overview) return;
            // Don't put the child on a passing guest when using the floor plan.
            let safe=false;
            for (let n=0;n<=24;n++) {
                const d=Math.ceil(n/8)*.62;
                const x=skyTower.x+px+d*Math.cos(n*Math.PI/4), z=skyTower.z+pz+d*Math.sin(n*Math.PI/4);
                if (!world.tower.clearDeck(x,z) || !household.clear(x,z)) continue;
                player.position.set(x,world.tower.deckY+.255,z);
                safe=true;
                break;
            }
            if (!safe) return;
            cameraYaw = yaw;
            tilt = .37;
            zoom = 1;
            walkYaw = yaw+Math.PI;
            player.rotation.y = walkYaw;
            if (!household.active) outing.indoors(false,false,walkYaw,elapsed,0,true);
            setPlan(false);
        };
        plan.append(button);
        return {button, point:new T.Vector3(skyTower.x+x,world.tower.deckY+.7,skyTower.z+z)};
    });
    function setPlan(value) {
        overview = value;
        plan.hidden = !value;
        get("life").style.bottom = value ? "48%" : "24%";
        world.outside.visible = !value;
        get("status").hidden = true;
        clearInput();
        updateCamera(1,true);
        updateInterface();
        canvas.focus({preventScroll:true});
    }
    get("free").onclick = () => {
        if (mode!=="towerDeck") return;
        if (household.active) {
            household.stop();
            outing.indoors(false,false,walkYaw,elapsed,0,true);
            notice("大家又跟上六一啦！");
        } else {
            household.start(outing.guests);
            notice("家人各忙各的，六一可以自己逛啦。");
        }
        updateInterface();
        canvas.focus({preventScroll:true});
    };
    function startTowerGlide() {
        if (mode !== "towerDeck" || towerProgress < 1) return;
        household.stop();
        if (overview) setPlan(false);
        glideStart = activeNow();
        frontView = false;
        mode = "glide";
        clearInput();
        orientCamera();
        glide.begin(player,outing.guests);
        updateFieldOfView();
        updateCamera(1,true);
        notice("左右转向，上下调高度，穿过星环吧！",3);
        canvas.focus({preventScroll:true});
    }
    function updateGlide(dt,horizontal,forward) {
        glideProgress = T.MathUtils.clamp((activeTime-glideStart)/glide.duration,0,1);
        glide.update(glideProgress,dt,frontView ? -horizontal:horizontal,forward);
        if (glideProgress>.125 && suite.lounge.visible) world.tower.update(elapsed,null);
        if (glideProgress<1) return;
        const family = outing.guests.length;
        glide.end();
        outing.end();
        mode = "walk";
        towerReturn = null;
        towerProgress = 0;
        towerArrived = false;
        setAmbientMode("walk");
        clearInput();
        orientCamera();
        cameraYaw = Math.PI;
        tilt = .32;
        walkYaw = player.rotation.y;
        regroup();
        updateFieldOfView();
        updateCamera(1,true);
        notice((family===3 ? "全家" : family ? "大家":"六一")+"安全着陆，穿过了 "+glide.score+" 个星环！",3.5);
    }

    function leaveTower() {
        if (mode === "towerDeck") {
            startTowerGlide();
            return;
        }
        if (mode !== "tower" || towerProgress < 1) return;
        world.tower.update(elapsed, null);
        player.visible = true;
        mode = "walk";
        setAmbientMode("walk");
        scene.add(player);
        outing.end();
        const restore = towerReturn || { position: new T.Vector3(places.tower.x, 0, places.tower.z), walkYaw: 0 };
        player.position.copy(restore.position);
        walkYaw = restore.walkYaw;
        player.rotation.set(0, walkYaw, 0);
        towerReturn = null;
        towerProgress = 0;
        towerArrived = false;
        clearInput();
        orientCamera("tower");
        regroup();
        updateFieldOfView();
        updateCamera(1, true);
        notice("回到中央广场啦。", 3);
        canvas.focus({ preventScroll: true });
    }
    function stepOff(id) {
        boardingTransition();
        world.wheel.entrance.visible=true;
        scene.add(player);
        const place = places[id];
        const z = place.z + (id === "wheel" ? .36 : 0);
        const exit=safeGroundPosition(place.x,z,place);
        player.position.set(exit.x,walkHeight(exit.x,exit.z),exit.z);
        player.scale.setScalar(player.userData.baseScale ?? 1);
        mode = "walk";
        setAmbientMode("walk");
        setFlightControls(false);
        clearInput();
        orientCamera(id);
        walkYaw = Math.PI + cameraYaw;
        player.rotation.set(0, walkYaw, 0);
        regroup();
        updateFieldOfView();
        updateCamera(1, true);
    }
    function setFlightControls(active, type = "flight") {
        const balloon = active && type === "balloon";
        get("keys").textContent = active ? balloon ? "W / ↑ 前进　S / ↓ 后退　A D / ← → 转向" : "W / ↑ 爬升　S / ↓ 下降　A D / ← → 转向" : walkKeys;
        const controls = {
            up: [balloon ? "前" : "升", "↑", balloon ? "向前飞" : "爬升", "前进"],
            down: [balloon ? "后" : "降", "↓", balloon ? "向后飞" : "下降", "后退"],
            left: ["←", "←", "左转", "向左"], right: ["→", "→", "右转", "向右"]
        };
        for (const button of get("pad").children) {
            const [flightText, walkText, flightLabel, walkLabel] = controls[button.dataset.move];
            button.textContent = active ? flightText : walkText;
            button.setAttribute("aria-label", active ? flightLabel : walkLabel);
        }
    }
    function distanceToDock() {
        const point = world.boat.position;
        return Math.hypot(point.x - dockPoint.x, point.z - dockPoint.z);
    }
    function canMoor(distance) {
        return distance <= .23 && Math.abs(boatSpeed) <= 1.25;
    }
    function setAmbientMode(nextMode) {
        music.setContext(nextMode, seasonEffects.index, nextMode === "park" ? activeParkId : mode);
        if (!ambience || ambienceMode === nextMode) return;
        ambienceMode = nextMode;
        const settings = {
            walk: [0.018, 920], boat: [0.028, 620], fishing: [0.036, 1280],
            dive: [0.062, 520], flight: [0.010, 760], park: [0.014, 840], tower: [0.022, 590]
        }[nextMode] || [0, 800];
        const now = chimeAudio.currentTime;
        ambience.gain.gain.cancelScheduledValues(now);
        ambience.gain.gain.linearRampToValueAtTime(settings[0], now + .24);
        ambience.filter.frequency.cancelScheduledValues(now);
        ambience.filter.frequency.linearRampToValueAtTime(settings[1], now + .24);
    }
    function enableSound() {
        music.unlock();
        music.setContext(mode === "intro" ? "walk" : mode, seasonEffects.index, mode === "park" ? activeParkId : mode);
        if (!window.AudioContext) return;
        try {
            chimeAudio ??= new window.AudioContext();
            chimeAudio.resume().catch(() => {});
            if (!ambience) {
                const length = Math.max(1, Math.floor(chimeAudio.sampleRate * 2.4));
                const buffer = chimeAudio.createBuffer(1, length, chimeAudio.sampleRate);
                const data = buffer.getChannelData(0);
                let last = 0;
                for (let i = 0; i < length; i++) {
                    last = last * .985 + (Math.random() * 2 - 1) * .15;
                    data[i] = last;
                }
                const source = chimeAudio.createBufferSource();
                source.buffer = buffer;
                source.loop = true;
                const filter = chimeAudio.createBiquadFilter();
                filter.type = "lowpass";
                filter.frequency.value = 900;
                filter.Q.value = .35;
                const gain = chimeAudio.createGain();
                gain.gain.value = 0;
                source.connect(filter).connect(gain).connect(chimeAudio.destination);
                source.start();
                ambience = { filter, gain };
            }
            setAmbientMode(mode);
        } catch {}
    }
    function playNotes(pitches, interval = .14, volumeLevel = .09) {
        if (!chimeAudio) return;
        try {
            const output = chimeAudio.destination;
            for (const [i, pitch] of pitches.entries()) {
                const start = chimeAudio.currentTime + .04 + i * interval;
                const bell = chimeAudio.createOscillator();
                const volume = chimeAudio.createGain();
                bell.type = "sine";
                bell.frequency.value = pitch;
                volume.gain.setValueAtTime(.0001, start);
                volume.gain.exponentialRampToValueAtTime(volumeLevel / (1 + i * .38), start + .022);
                volume.gain.exponentialRampToValueAtTime(.0001, start + .97);
                bell.connect(volume).connect(output);
                bell.start(start);
                bell.stop(start + 1);
            }
        } catch {
            // The interaction still has a visual response if sound is unavailable.
        }
    }
    function ringChime() {
        chimeAt = elapsed;
        notice("风吹过树梢，响起一串铃声。");
        enableSound();
        playNotes([783.99, 1046.5, 1174.66, 1567.98]);
    }
    function leaveLake() {
        const kind = mode;
        if (kind !== "fishing" && kind !== "dive") return;
        if (kind === "fishing") fishing.hide();
        else dive.leave();
        outing.end();
        delete park.dataset.lake;
        get("keys").textContent = walkKeys;
        scene.add(player);
        player.position.copy(shoreReturn.position);
        walkYaw = shoreReturn.walkYaw;
        player.rotation.set(0, walkYaw, 0);
        cameraYaw = shoreReturn.cameraYaw;
        tilt = shoreReturn.tilt;
        zoom = shoreReturn.zoom;
        passenger = false;
        shoreReturn = null;
        mode = "walk";
        regroup();
        updateFieldOfView();
        setAmbientMode("walk");
        clearInput();
        updateCamera(1, true);
        updateInterface();
        notice(kind === "dive" ? "回到岸边啦。" : "鱼竿收好啦。");
        canvas.focus({preventScroll:true});
    }
    get("pack").addEventListener("click", leaveLake);

    function canPlayAtLake() {
        return mode === "walk" && !room && jump.progress === 1 && player.position.y < .65 &&
            mapPanel.hidden && guide.hidden && byLake(player.position.x, player.position.z);
    }
    get("fish").addEventListener("click", () => enterLake("fishing"));
    get("dive").addEventListener("click", () => enterLake("dive"));
    shore.addEventListener("contextmenu", event => event.preventDefault());

    function enterLake(kind) {
        if (!canPlayAtLake()) return;
        endMoment();
        shoreReturn = { position: player.position.clone(), walkYaw, cameraYaw, tilt, zoom };
        clearInput();
        enableSound();
        mode = kind;
        setAmbientMode(kind);
        park.dataset.lake = mode;
        outing.begin(followedResidents());
        messageUntil = 0;
        get("status").hidden = true;
        sway = 0;
        if (kind === "fishing") {
            fishing ??= createFishing(scene, player, playNotes, quality);
            const spot = fishingSpot(player.position.x, player.position.z);
            fishing.cast(spot,outing.guests);
            get("keys").textContent = "浮漂动了就按 E 收线　·　再按 E 放生　·　Esc 收竿";
        } else {
            try {
                // Build the underwater scene only once.  Use the existing
                // mobile/low quality flag so entering the lake stays
                // responsive on phones and lower-power laptops.
                dive ??= createDive(player, playNotes, quality);
                dive.enter(outing.guests);
            } catch (error) {
                console.error("水下探险场景加载失败", error);
                dive?.leave();
                outing.end();
                delete park.dataset.lake;
                mode = "walk";
                setAmbientMode("walk");
                scene.add(player);
                player.position.copy(shoreReturn.position);
                walkYaw = shoreReturn.walkYaw;
                player.rotation.set(0, walkYaw, 0);
                cameraYaw = shoreReturn.cameraYaw;
                tilt = shoreReturn.tilt;
                zoom = shoreReturn.zoom;
                shoreReturn = null;
                clearInput();
                updateCamera(1, true);
                updateInterface();
                notice("水下世界暂时没有准备好，请稍后再试。", 4);
                return;
            }
            get("keys").textContent = "WASD 游动　·　空格上浮　·　C 下潜　·　拖动观察　·　E 回岸";
            playNotes([523,392,330],.12,.045);
        }
        if (outing.guests.length) notice(kind==="dive" ? "和家人一起找珍珠，谁找到都算！" : "一起钓鱼吧！浮漂动了就一起收线。", 3.8);
        orientCamera();
        updateFieldOfView();
        updateCamera(1, true);
        canvas.focus({preventScroll:true});
    }

    const gather = get("gather");
    gather.addEventListener("click", () => {
        if (!room || roomSeated || jump.progress < 1) return;
        toggleSofa();
        updateInterface();
        canvas.focus({preventScroll:true});
    });
    function toggleSofa() {
        clearInput();
        const roomOrigin = world.rooms[room].room.position.x;
        if (!roomSeated) {
            roomSeatReturn = { x: player.position.x, z: player.position.z, yaw: walkYaw, cameraYaw, tilt, zoom };
            // The shared seating layout assigns each actor a cushion.
            walkYaw = -Math.PI / 2;
            player.rotation.y = walkYaw;
            roomSeated = true;
            cameraYaw = -1.04;
            tilt = .26;
            zoom = 1;
        } else {
            const returnPosition = roomSeatReturn || { x: roomOrigin + 3.62, z: .10, yaw: -Math.PI / 2 };
            player.position.set(returnPosition.x, .045, returnPosition.z);
            walkYaw = returnPosition.yaw;
            cameraYaw = returnPosition.cameraYaw ?? 0;
            tilt = returnPosition.tilt ?? .26;
            zoom = returnPosition.zoom ?? 1;
            player.rotation.y = walkYaw;
            roomSeatReturn = null;
            roomSeated = false;
        }
        outing.indoors(true,roomSeated,walkYaw,elapsed,0,true);
        updateCamera(1,true);
        world.rooms[room].interactive.sofaPulse = roomSeated ? 1 : 0;
        notice(roomSeated ? "坐到沙发上歇一会儿。移动或再按 E 就会站起来。" : "站起来啦。", 3.5);
    }

    function approach(id){
        const p=player.position,q=places[id];
        if(!q||jump.progress<1||p.y>1||room)return;
        if(Math.hypot(p.x-q.x,p.z-q.z)<.45&&(id!=="dock"||atBerth(p.x,p.z))){
            interact(id);return;
        }
        clearInput();
        watchingStreet=waiting=castlePortrait=false;
        route.start(p,q,id);
        updateInterface();
    }
    function interact(arrival) {
        endMoment();
        if(visit){visit.activity.action();return;}
        if(mode==="trip"){trip.action();return;}
        if(mode==="walk"&&!room&&!route.goal&&jump.progress===1){
            const q=atDoor(player.position);
            if(q){enterVisit(q.id);return;}
            if(Math.hypot(player.position.x-59,player.position.z+13.76)<1.98){enterTrip("bus");return;}
        }
        if (mode === "intro" || !mapPanel.hidden || !guide.hidden) return;
        if(mode==="parade"){parade.requestExit();updateInterface();return;}
        if(mode==="walk"&&!room&&jump.progress===1){
            if(route.goal){route.stop();updateInterface();return;}
            if(typeof arrival==="string")hint=arrival;
            else if(sites.some(s=>s.id===hint)){approach(hint);return;}
        }
        if(mode==="walk"&&!room&&jump.progress===1&&hint==="parade"&&parade?.curb(player.position)){
            const f=parade.nearby(player.position);
            if(waiting){waiting=false;updateInterface();}
            else if(f)boardFloat(f);
            else{waiting=true;updateInterface();}
            return;
        }
        if (mode === "fishing") { fishing.action(); return; }
        if (mode === "dive") { leaveLake(); return; }
        if (mode === "tower") {
            if (towerProgress < 1) notice("电梯仍在上行，再等一会儿就到 98 层了。", 2.2);
            else enterTowerDeck();
            return;
        }
        if (mode === "towerDeck") { leaveTower(); return; }
        if (mode === "glide") return;
        if (mode === "walk" && jump.progress < 1) return;
        if (mode === "wheel") {
            if (wheelReturn) return;
            const delta = Math.atan2(-Math.sin(wheelPhase), Math.cos(wheelPhase));
            const duration = Math.max(.58, Math.abs(delta) / .82);
            wheelReturn = { phase: wheelPhase, delta, duration, start: rideTime };
            notice("吊舱正返回站台…", duration + .1);
        } else if (mode === "carousel") {
            if (world.carousel.returning) return;
            world.carousel.stopAtEntrance();
            notice("木马正返回登乘口。", 3);
        } else if (mode === "park") {
            if (activeParkId === "balloon") {
                const balloon = world.park.current;
                if (balloon?.phase === "cruise" && balloon.returnHome?.()) {
                    clearInput();
                    notice("热气球正在自动返回花田，准备平稳降落。", 4);
                }
                updateInterface();
                return;
            }
            const parkPlace = places[activeParkId];
            disembarkAllAttachedFollowers("游乐项目结束", parkPlace || player.position);
            world.park.leave();
            stepOff(activeParkId);
            activeParkId = null;
            notice("到站啦，可以继续探索。");
        } else if (mode === "flight") {
            if (flight.phase !== "cruise") return;
            flight.returnHome();
            notice("飞机将自动对准跑道，减速降落。", 4);
        } else if (mode === "boat") {
            if (!canMoor(distanceToDock())) {
                returningToDock = !returningToDock;
                clearInput();
                notice(returningToDock ? "正在自动返航，靠岸后全家一起下船。" : "已切换为手动驾驶。");
                return;
            }
            returningToDock = false;
            world.boat.position.set(dockPoint.x, -.06, dockPoint.z);
            boatYaw = Math.PI / 2;
            boatSpeed = 0;
            boatTravel = 0;
            world.wake.clear();
            world.mooring.visible = true;
            disembarkAllAttachedFollowers("船已靠岸", places.dock);
            stepOff("dock");
            stamp("dock");
        } else if (room && hint === "exit") {
            leaveRoom();
        } else if (room && hint === "hearth") {
            notice("炉火把房间照暖了。");
        } else if (room && hint === "tv") {
            const interactive = world.rooms[room].interactive;
            interactive.tvOn = !interactive.tvOn;
            if (interactive.tvOn) interactive.startVideo();
            else interactive.stopVideo();
            interactive.tvScreen.color.set(interactive.tvOn ? 0xffffff : 0x080c10);
            notice(interactive.tvOn ? "电视已打开，静音播放中。" : "电视已关闭。", 3);
        } else if (room && hint === "sofa") {
            toggleSofa();
        } else if (hint === "resident") {
            notice("请使用右侧的家庭按钮安排跟随或休息。", 3.2);
        } else if (hint === "chime") {
            if (elapsed - chimeAt > 1.4) ringChime();
        } else if (hint === "castle") {
            enterRoom(hint);
        } else if (hint === "treehouse") {
            enterTreehouse();
        } else if (hint === "wheel") {
            mode = "wheel";
            world.wheel.entrance.visible=false;
            setAmbientMode("park");
            const cabin = world.wheel.cabins[0];
            mountPassenger(player, cabin.seats[0], "boy");
            boardFollowersToRide({ rideId: "wheel", rideName: "星愿摩天轮" }, cabin.seats.slice(1));
            clearInput();
            orientCamera();
            updateCamera(1, true);
            stamp("wheel");
        } else if (hint === "carousel") {
            mode = "carousel";
            setAmbientMode("park");
            const carouselSeats = world.carousel.seats || [world.carousel.rider.seat];
            mountPassenger(player, carouselSeats[0], "boy");
            boardFollowersToRide({ rideId: "carousel", rideName: "云朵木马" }, carouselSeats.slice(1));
            clearInput();
            orientCamera();
            enableSound();
            carouselPhrase = 0;
            nextCarouselPhrase = elapsed;
            updateCamera(1, true);
        } else if (hint === "airfield") {
            mode = "flight";
            setAmbientMode("flight");
            const aircraftSeats = world.aircraft.seats || [world.aircraft.seat];
            mountPassenger(player, aircraftSeats[0], "boy");
            boardFollowersToRide({ rideId: "flight", rideName: "风铃飞行站" }, aircraftSeats.slice(1));
            clearInput();
            orientCamera();
            setFlightControls(true);
            flight.depart();
            updateCamera(1, true);
        } else if (hint === "dock" && atBerth(player.position.x, player.position.z)) {
            mode = "boat";
            world.mooring.visible = false;
            const boatSeats = world.boatSeats || world.seats || [world.boatSeat || world.seat];
            mountPassenger(player, boatSeats[0], "boy");
            boardFollowersToRide({ rideId: "boat", rideName: "云湾小船" }, boatSeats.slice(1));
            clearInput();
            orientCamera();
            updateCamera(1, true);
            notice("先向前驶出码头，再左右转向。");
        } else if (hint === "fishing" || hint === "dive") {
            enterLake(hint);
        } else if (hint === "tower") {
            enterTower();
        } else if (places[hint]?.ride) {
            activeParkId = hint;
            mode = "park";
            setAmbientMode("park");
            orientCamera();
            cameraYaw = 0;
            const seat = world.park.board(hint);
            const parkSeats = world.park.current?.seats || [seat];
            mountPassenger(player, parkSeats[0], "boy");
            boardFollowersToRide({ rideId: hint, rideName: places[hint].name }, parkSeats.slice(1));
            clearInput();
            if (hint === "balloon") setFlightControls(true, "balloon");
            updateCamera(1, true);
            notice(hint === "balloon" ? "热气球正在升空，前后移动、左右转向。" : "出发啦，沿途看看风景。");
        }
        updateInterface();
    }
    get("next").onclick=()=>{choices.cycle();updateInterface();};
    actionButton.addEventListener("click", interact);
    viewButton.addEventListener("click", () => {
        if(mode==="parade"){
            familyCamera=!familyCamera;tilt=.31;cameraYaw=0;zoom=1;updateInterface();return;
        }
        if(mode==="walk" && hint==="castle") {
            castlePortrait=!castlePortrait;
            zoom=1;cameraYaw=castlePortrait?(weatherIndex===2?0:.22):.045;tilt=castlePortrait?.26:.094;
            updateCamera(1,true);updateInterface();return;
        }
        if (mode==="towerDeck") { setPlan(!overview); return; }
        if (mode==="glide") {
            frontView = !frontView;
            cameraYaw = 0;
            updateCamera(1,true);
            updateInterface();
            return;
        }
        passenger = !passenger;
        if (passenger) {
            rideViewYaw = cameraYaw;
            rideViewTilt = tilt;
            if (mode !== "dive") tilt = .094;
        } else if (mode !== "dive") {
            cameraYaw = rideViewYaw;
            tilt = rideViewTilt;
        }
        updateFieldOfView();
        player.visible = !passenger;
        updateCamera(1, true);
        updateInterface();
    });

    function navigateToPlace(id) {
        const place = places[id];
        if (!place) return;
        if (mode !== "walk" && mode !== "intro") {
            openPanel(null);
            notice("结束当前乘坐，再前往其他地点。");
            return;
        }
        if (mode === "intro") start();
        if (room) leaveRoom();
        jump.progress = 1;
        jump.height = jump.landing = perch = 0;
        treeJump = null;
        choices.reset();
        player.position.set(place.x, walkHeight(place.x, place.z), place.z);
        orientCamera(id);
        walkYaw = Math.PI + cameraYaw;
        player.rotation.y = walkYaw;
        regroup();
        updateCamera(1, true);
        updateInterface();
        openPanel(null);
        canvas.focus({preventScroll:true});
    }

    function nearestPlace() {
        nearbyResident = null;
        if (room) {
            const x = player.position.x - world.rooms[room].room.position.x;
            const z = player.position.z;
            if (roomSeated) return "sofa";
            if (Math.hypot(x, z - 5.18) < 1.95) return "exit";
            if (Math.hypot(x + 1.15, z + 4.62) < 1.35) return "hearth";
            if (Math.hypot(x + 4.52, z - 1.72) < 1.42) return "tv";
            if (Math.hypot(x - 3.78, z - .10) < 1.48) return "sofa";
            return null;
        }
        if (player.position.y > 1.0) {
            const nearChime = Math.abs(player.position.y - treehouseChime.y) < .19 &&
                Math.hypot(player.position.x - treehouseChime.x, player.position.z - treehouseChime.z) < 1.21;
            return nearChime ? "chime" : null;
        }
        const { x, z } = player.position;
        const id=choices.update(player.position,cameraYaw);
        if((watchingStreet||waiting)&&parade?.curb(player.position))return "parade";
        if(id)return id;
        if(parade?.curb(player.position))return "parade";
        nearbyResident = nearestResidentAt(x, z);
        return nearbyResident ? "resident" : null;
    }
    function updateInterface() {
        updateMoments();
        get("travel").hidden=mode!=="trip" && (mode!=="walk"||!!room||!guide.hidden||!mapPanel.hidden);
        if(mode==="trip") {
            targetRing(null);
            joystick.hidden=false;
            get("keys").hidden=false;
            return;
        }
        hint = mode === "walk" && jump.progress === 1 ? nearestPlace() : null;
        // Keep the companion control bound to the character currently under
        // the player, instead of leaving the previous father/mother/sister
        // selected after that resident has gone to rest.
        if (mode === "walk") {
            const activeFollower = world.residents.find(resident => followers.has(resident) && !resident.pendingRest);
            // The closest NPC gets priority while nearby. Once the player
            // leaves that radius, fall back to the first followed NPC so the
            // rest button remains predictable in follow order.
            companion = nearbyResident || activeFollower || null;
        }
        updateCompanionButton();
        updateFamilyButtons();
        const guiding=!!route.goal,nearLake=!guiding&&canPlayAtLake();
        const outdoor=mode==="walk"&&!room&&jump.progress===1&&player.position.y<=1;
        get("next").hidden=!outdoor||guiding||!choices.multiple||hint==="parade";
        targetRing(outdoor&&hint===choices.current?.id?choices.current:null,route.goal);
        shore.hidden = !nearLake;
        if (nearLake && !hint) hint = "fishing";
        const distance = mode === "boat" ? distanceToDock() : 0;
        const moored = canMoor(distance);
        const door=outdoor&&atDoor(player.position);
        const byStop=outdoor&&Math.hypot(player.position.x-59,player.position.z+13.76)<1.98;
        const action = !guiding&&door?"进入"+door.name:!guiding&&byStop?"等公交":guiding?"停止前往":mode==="parade" ? (parade.leaving?"正在靠边…":"停车下车") :
            hint==="parade" ? (waiting?"取消候车":parade.nearby(player.position)?(followers.size?"一起上花车":"上花车"):"招手上车") :
            mode === "glide" ? "★ 星环 "+glide.score+" / "+glide.total : mode === "tower" ? (towerProgress < 1 ?
            "电梯上行 · 第 " + Math.min(98, Math.max(1, Math.ceil(towerProgress * 98))) + " 层" : "离开 98 层观景台") :
            mode === "towerDeck" ? (outing.guests.length ? "一起滑翔" : "展开滑翔翼") : mode === "flight" ? flightActions[flight.phase] :
            mode === "park" ? (activeParkId === "balloon" ?
                (world.park.current?.phase === "return" ? "正在自动返航" : "自动返回花田") : "返回入口") : mode === "fishing" ? fishing.button : mode === "dive" ? "回到岸边" :
            mode === "carousel" ? (world.carousel.returning ? "正在停靠" : "下木马") :
            mode === "wheel" ? (wheelReturn ? "正在返回站台" : "返回站台") : mode === "boat" ? (returningToDock ? "取消返航" : moored ? "系缆上岸" : "返回码头") :
            hint === "exit" ? "回到小镇" : hint === "hearth" ? "看看壁炉" : hint === "tv" ?
                (world.rooms[room]?.interactive?.tvOn ? "关闭电视" : "打开电视") : hint === "sofa" ?
                (roomSeated ? "站起来" : outing.guests.length ? "一起坐沙发" : "坐到沙发上") : hint === "chime" ? "听风铃" :
                hint === "resident" ? (followers.has(nearbyResident) ?
                    "让" + nearbyResident.name + "休息" : "让" + nearbyResident.name + "跟着我") : places[hint]?.action || "";
        if (action !== lastAction) {
            actionButton.textContent = action;
            actionButton.hidden = !door&&!byStop&&!guiding&&(!action || hint === "fishing" || hint === "dive" || hint === "resident");
            actionButton.disabled = mode==="parade"&&parade.leaving || mode === "glide" || (mode === "tower" && towerProgress < 1) || (mode === "fishing" && !fishing.ready) || (mode === "wheel" && !!wheelReturn) || (mode === "flight" && flight.phase !== "cruise") ||
                (mode === "carousel" && world.carousel.returning) || (mode === "park" && activeParkId === "balloon" && world.park.current?.phase !== "cruise");
            lastAction = action;
        }
        get("burst").hidden=mode!=="walk"||!!room||weatherIndex!==2||hint!=="castle"||sky.night<.65;
        viewButton.hidden = (mode === "intro" || (mode === "walk" && hint!=="castle") || mode === "fishing" || (mode === "tower" && !outing.guests.length));
        get("pack").hidden = mode !== "fishing";
        const viewText = mode==="parade" ? (familyCamera?"看街景":"看家人") : mode==="walk" && hint==="castle" ? (castlePortrait?"回到六一":weatherIndex===2?"看烟花":"城堡全景") : mode==="towerDeck" ? (overview ? "回到六一" : "户型全景") :
            mode==="glide" ? (frontView ? "看前方" : outing.guests.length ? "看家人" : "看六一") : mode === "tower" ? (passenger ? "看家人" : "看风景") : mode === "dive" ? (passenger ? "看自己" : "看小鱼") : passenger ? "外景视角" : mode === "flight" ? "驾驶舱视角" : "乘客视角";
        if (viewButton.textContent !== viewText) viewButton.textContent = viewText;
        const panelOpen = !mapPanel.hidden || !guide.hidden;
        get("pad").hidden = true;
        get("free").hidden = mode!=="towerDeck" || !outing.guests.length || overview || panelOpen;
        const life = get("life");
        life.hidden = !household.active || panelOpen;
        if (!life.hidden && life.textContent!==household.summary) life.textContent=household.summary;
        const freeText = household.active ? "叫回家人" : "家人自由活动";
        if (get("free").textContent!==freeText) get("free").textContent=freeText;
        plan.hidden = panelOpen || !overview;
        joystick.hidden = panelOpen || overview || !( ["walk", "boat", "flight", "dive", "towerDeck", "glide"].includes(mode) ||
            mode === "park" && activeParkId === "balloon" );
        depthButtons.hidden = pearl.hidden = panelOpen || mode !== "dive";
        if (!pearl.hidden) {
            const clue = dive.clue(cameraYaw);
            if (pearl.textContent !== clue) pearl.textContent = clue;
        }
        gather.hidden = panelOpen || !room || !outing.guests.length || roomSeated || hint==="sofa" || jump.progress<1;
        jumpButton.hidden = panelOpen || mode !== "walk" || roomSeated;
        get("keys").hidden = mode === "intro";
        if (mode === "walk") {
            const text = hint==="parade" ? "E 上花车　·　走动继续逛小镇" : nearLake ? "F 钓鱼　·　V 水下探险　·　E 互动　·　拖动观察" : walkKeys;
            if (get("keys").textContent !== text) get("keys").textContent = text;
        } else if(mode==="parade"){
            get("keys").textContent="拖动观察街景　·　E 靠边下车";
        } else if (mode === "tower") {
            get("keys").textContent = "电梯上行中　·　拖动观察园区　·　到达后可自由行走";
        } else if (mode === "towerDeck") {
            get("keys").textContent = "WASD 移动　·　拖动观察　·　户型全景可直达各房间　·　E 滑翔";
        } else if (mode === "glide") {
            get("keys").textContent = "左右转向　·　上下调高度　·　自动降落";
        }
        const outdoorsOnTree = mode === "walk" && !room && (treeJump || player.position.y - jump.height - perch > 1.0);
        const name = outdoorsOnTree ? "风铃树屋 · " + (hint === "chime" ? "观景露台" : "旋梯") :
            mode === "tower" || mode === "towerDeck" ? places.tower.name : mode === "glide" ? "中央天际塔 · 滑翔下降" :
            places[room || hint || activeParkId || mode]?.name ?? (mode === "boat" ? places.dock.name : "石桥小镇");
        const location = guiding?"前往"+(places[route.goal.id]?.name||"选中地点"):mode==="parade"?parade.riding.name+" · "+(followers.size+1)+" 人巡游":
            hint==="parade"?(waiting?"花车巡游 · 等候下一辆":"花车巡游 · 观赏区"):mode === "dive" ? "水深 " + dive.depth + " 米" : mode === "fishing" ? fishing.status :
            mode === "intro" && wideOverview ? "游乐岛全景" :
            mode === "flight" ? flightLabels[flight.phase] + " · 高度 " + Math.round(world.aircraft.plane.position.y) + " m" :
            mode === "tower" ? "电梯高度 " + Math.min(98, Math.max(1, Math.ceil(towerProgress * 98))) + " 层" :
            mode === "towerDeck" ? "98 层 · "+(overview ? "点房间直达" : roomName(player.position.x-skyTower.x,player.position.z-skyTower.z)) : mode === "glide" ? "滑翔高度 " + Math.max(0, Math.round(player.position.y)) + " m" :
            mode === "boat" ? "距码头 " + distance.toFixed(1) + " m · " + Math.abs(boatSpeed).toFixed(1) + " m/s" : name;
        const locationLabel = get("place");
        if (locationLabel.textContent !== location) locationLabel.textContent = location;
    }

    function startJump() {
        endMoment();
        route.stop();
        if (mode !== "walk" || roomSeated || jump.progress < 1 || !mapPanel.hidden || !guide.hidden) return;
        const { x, y, z } = player.position;
        if (!room && y - perch > .60) {
            treeJump = { startHeight: y, velocity: 6.6, clearedRail: false };
            jump.progress = jump.landing = 0;
            return;
        }
        const inHangar = Math.abs(x - airfield.hangarX) < airfield.hangarWidth / 2 &&
            Math.abs(z - airfield.hangarZ) < airfield.hangarDepth / 2;
        jump.peak = room || inHangar ? .74 : .99;
        jump.progress = jump.landing = 0;
        jump.from = perch;
        jump.height = perch;
        perch = 0;
        if (chimeAudio?.state !== "running") enableSound();
    }
    jumpButton.addEventListener("pointerdown", event => {
        if (event.button !== 0) return;
        event.preventDefault();
        startJump();
    });
    jumpButton.addEventListener("click", event => {
        if (event.detail === 0) startJump();
    });

    window.addEventListener("keydown", event => {
        if (treehouse?.active) return;
        if(visit&&event.key==="Escape"){leaveVisit();return;}
        if (event.key === "Escape") {
            if(bond.current||!moments.hidden){endMoment();return;}
            if(route.goal){route.stop();updateInterface();return;}
            if(mode==="trip"){trip.panel();return;}
            if (mapPanel.hidden && guide.hidden) {
                if(mode==="parade")parade.requestExit();
                else if (overview) setPlan(false);
                else if (mode === "towerDeck") leaveTower();
                else if (mode === "glide") notice("滑翔翼正在下降，请先安全落地。", 2.4);
                else if (mode === "tower") notice("电梯正在上行，到达 98 层后按 E 滑翔。", 3);
                else leaveLake();
            }
            else openPanel(null);
            return;
        }
        if (event.altKey || event.ctrlKey || event.metaKey || !mapPanel.hidden || !guide.hidden || mode === "intro") return;
        if ((event.code === "Space" || event.key === " ") && mode === "walk") {
            const target = event.target;
            if (target?.closest?.("input, textarea, select, [contenteditable]") ||
                target?.matches?.("button:focus-visible, a:focus-visible")) return;
            event.preventDefault();
            if (!event.repeat) startJump();
            return;
        }
        if (["Space","KeyC"].includes(event.code)) {
            if (mode !== "dive" || event.target.closest?.("button:focus-visible, a:focus-visible")) return;
        }
        if (event.code === "KeyE" && !event.repeat) interact();
        if (!visit&&!event.repeat && (event.code === "KeyF" || event.code === "KeyV")) {
            enterLake(event.code === "KeyF" ? "fishing" : "dive");
        }
        if (event.code === "ShiftLeft" || event.code === "ShiftRight") playerKeys.add(event.code);
        if (bindings[event.code]) {
            event.preventDefault();
            playerKeys.add(event.code);
        }
    });
    window.addEventListener("keyup", event => playerKeys.delete(event.code));
    window.addEventListener("blur", clearInput);
    for (const button of [...get("pad").children, ...depthButtons.children]) {
        button.addEventListener("contextmenu", event => event.preventDefault());
        button.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;
            event.preventDefault();
            button.setPointerCapture(event.pointerId);
            touchKeys.set(event.pointerId, button.dataset.move);
        });
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
            button.addEventListener(type, event => touchKeys.delete(event.pointerId));
        }
    }
    function releaseStick() {
        const id = stick.id;
        stick.id = null;
        stick.horizontal = stick.forward = 0;
        joystick.style.setProperty("--stick-x", "0px");
        joystick.style.setProperty("--stick-y", "0px");
        if (id !== null && joystick.hasPointerCapture(id)) joystick.releasePointerCapture(id);
    }
    function moveStick(event) {
        if (event.pointerId !== stick.id) return;
        const x = (event.clientX - stick.x) / stick.reach;
        const y = (event.clientY - stick.y) / stick.reach;
        const length = Math.hypot(x, y);
        const strength = T.MathUtils.clamp((length - .14) / .86, 0, 1);
        const factor = strength / Math.max(length, .001);
        stick.horizontal = x * factor;
        stick.forward = -y * factor;
        joystick.style.setProperty("--stick-x", stick.horizontal * stick.reach + "px");
        joystick.style.setProperty("--stick-y", -stick.forward * stick.reach + "px");
    }
    joystick.addEventListener("contextmenu", event => event.preventDefault());
    joystick.addEventListener("pointerdown", event => {
        event.preventDefault();
        event.stopPropagation();
        if (event.button !== 0 || stick.id !== null || joystick.hidden) return;
        const box = joystick.getBoundingClientRect();
        stick.id = event.pointerId;
        stick.x = box.left + box.width / 2;
        stick.y = box.top + box.height / 2;
        stick.reach = box.width * .34;
        joystick.setPointerCapture(event.pointerId);
        moveStick(event);
    });
    joystick.addEventListener("pointermove", event => { event.preventDefault(); event.stopPropagation(); moveStick(event); });
    canvas.addEventListener("contextmenu", event => event.preventDefault());
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        joystick.addEventListener(type, event => {
            event.preventDefault();
            if (event.pointerId === stick.id) releaseStick();
        });
    }
    canvas.addEventListener("pointerdown", event => {
        // The full-island intro uses the same orbit camera as the playable
        // scene.  `overview` belongs to the 98-floor interior plan and can be
        // left set while returning to the intro, so it must never lock this
        // camera.  Keep the mobile pointer path explicit as well, otherwise
        // a touch that starts over the intro copy never reaches the canvas.
        const introOverview = mode === "intro" && wideOverview;
        // `overview` is the penthouse floor-plan flag. It must lock input
        // only while that floor plan is actually on screen. A stale value
        // must never disable orbiting in the island intro or family car.
        const planOverview = mode === "towerDeck" && overview;
        if (event.button !== 0 || drag || planOverview) return;
        event.preventDefault();
        canvas.setPointerCapture(event.pointerId);
        drag = { id:event.pointerId,x:event.clientX,y:event.clientY,sx:event.clientX,sy:event.clientY,time:performance.now(),moved:false };
    });
    canvas.addEventListener("pointermove", event => {
        if (drag?.id !== event.pointerId) return;
        event.preventDefault();
        if(!drag.moved&&Math.hypot(drag.sx-event.clientX,drag.sy-event.clientY)<7)return;
        drag.moved=true;
        cameraYaw -= (event.clientX - drag.x) * .006;
        if (mode === "fishing") cameraYaw = T.MathUtils.clamp(cameraYaw, -.48, .38);
        const minTilt = mode === "dive" ? -.55 : mode === "wheel" && passenger ? -.46 : .10;
        tilt = T.MathUtils.clamp(tilt + (event.clientY - drag.y) * .005, minTilt, .91);
        drag.x = event.clientX;
        drag.y = event.clientY;
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        canvas.addEventListener(type,event=>{
            if(drag?.id!==event.pointerId)return;
            const tap=type==="pointerup"&&!drag.moved&&performance.now()-drag.time<450&&
                Math.hypot(drag.sx-event.clientX,drag.sy-event.clientY)<8;
            drag=null;
            if(!tap||!mapPanel.hidden||!guide.hidden||room||treehouse?.active||loadingTrip)return;
            const box=canvas.getBoundingClientRect();
            const ndc={x:(event.clientX-box.left)*2/box.width-1,y:1-(event.clientY-box.top)*2/box.height};
            if(mode==="intro"&&wideOverview){
                let nearest=null,best=.11;
                for(const [id,place] of Object.entries(overviewDestinations)){
                    projected.set(place.x,1.5,place.z).project(camera);
                    const distance=Math.hypot(projected.x-ndc.x,projected.y-ndc.y);
                    if(projected.z>-1&&projected.z<1&&distance<best){best=distance;nearest=id;}
                }
                if(nearest){enterTrip(nearest);return;}
            }
            if(mode==="trip"){trip.tap(ndc);return;}
            if(mode!=="walk"||player.position.y>1||jump.progress<1)return;
            const hit=pickSurface(scene,camera,ndc,sites);
            if(hit?.id)approach(hit.id);
            else if(hit&&hit.x<96){
                clearInput();waiting=watchingStreet=castlePortrait=false;
                route.start(player.position,hit);updateInterface();
            }
        });
    }
    canvas.addEventListener("wheel", event => {
        event.preventDefault();
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
        zoom = T.MathUtils.clamp(zoom * Math.exp(T.MathUtils.clamp(delta, -150, 150) * .0014), .62, 1.69);
    }, { passive: false });

    function walk(dt, horizontal, forward) {
        const length = Math.hypot(horizontal, forward);
        if (!length) {
            sway = T.MathUtils.damp(sway, 0, 13, dt);
            turning = T.MathUtils.damp(turning, 0, 11, dt);
            return;
        }
        if (room && roomSeated) {
            // Move to the clear space in front of the sofa before applying
            // movement, since the sofa collision volume blocks its cushion.
            player.position.x = world.rooms[room].room.position.x + 3.36;
            player.position.z = .10;
            roomSeated = false;
            roomSeatReturn = null;
            player.position.y = .045;
            world.rooms[room].interactive.sofaPulse = 0;
        }
        const dx = (Math.cos(cameraYaw) * horizontal - Math.sin(cameraYaw) * forward) / Math.max(1, length);
        const dz = (-Math.sin(cameraYaw) * horizontal - Math.cos(cameraYaw) * forward) / Math.max(1, length);
        const p = player.position;
        const climbing = !room && p.y > .6;
        const running = playerKeys.has("ShiftLeft") || playerKeys.has("ShiftRight");
        const speed = bond.current ? 2.55 : treeJump ? 3.6 : climbing ? 2.65 : room ? 2.9 : running ? 6.9 : 4.8;
        const oldX = p.x, oldZ = p.z;
        const avoidFamily=!room&&!bond.current&&!treeJump&&jump.progress===1&&followers.size>0;
        const surface = room ? (x, z) => {
            const roomData = world.rooms[room];
            const local = x - roomData.room.position.x;
            return castleClear(local,z) ? .045 : null;
        } : (x, z, height) => {
            if(avoidFamily){
                for(const r of followers){
                    const q=r.actor.root.position;
                    if(Math.abs(q.y-height)>.52||r.attached)continue;
                    const d=(x-q.x)**2+(z-q.z)**2;
                    if(d<.64**2&&d<(p.x-q.x)**2+(p.z-q.z)**2)return null;
                }
            }
            if(!treeClear(x,z,.26)||trip?.aroundCar(x,z)||parade?.blocked(x,z)||parade?.streets?.blocked(x,z))return null;
            if (treeJump) {
                if (!canWalk(x, z)) return null;
                if (treeJump.clearedRail || height >= treeJump.startHeight + .91) return height;
                const takeoff = treeJump.startHeight;
                return walkingSurface(x, z, takeoff) === null ? null : height;
            }
            const stump = stumpAt(x, z);
            if (stump && jump.height + perch < stump.height - .025) return null;
            return walkingSurface(x, z, height);
        };
        // Check the complete path during a slow frame. Sliding along a wall
        // must use the last valid height, including the steps on the pier.
        const steps=Math.max(1,Math.ceil(speed*dt/.14));
        const stride=speed*dt/steps;
        for(let i=0;i<steps;i++){
            const x=p.x+dx*stride,z=p.z+dz*stride;
            const height=surface(x,z,p.y);
            if(height!==null)p.set(x,height,z);
            else {
                const side=surface(x,p.z,p.y);
                if(side!==null)p.set(x,side,p.z);
                const straight=surface(p.x,z,p.y);
                if(straight!==null)p.set(p.x,straight,z);
            }
        }
        const traveled = Math.hypot(p.x - oldX, p.z - oldZ);
        sway = T.MathUtils.damp(sway, dt > 0 ? traveled / (dt * 4.8) : 0, 14, dt);
        const turn = Math.atan2(dx, dz) - walkYaw;
        const turnAngle = Math.atan2(Math.sin(turn), Math.cos(turn));
        turning = T.MathUtils.damp(turning, T.MathUtils.clamp(turnAngle, -.82, .82), 12, dt);
        const change=turnAngle*(1-Math.exp(-dt*10));
        walkYaw+=bond.current?T.MathUtils.clamp(change,-dt*3.85,dt*3.85):change;
        player.rotation.y = walkYaw;
    }
    function updateTowerDeck(dt, horizontal, forward) {
        if (overview) return;
        const length = Math.hypot(horizontal, forward);
        if (!length) {
            sway = T.MathUtils.damp(sway, 0, 13, dt);
            turning = T.MathUtils.damp(turning, 0, 11, dt);
            return;
        }
        const dx = (Math.cos(cameraYaw) * horizontal - Math.sin(cameraYaw) * forward) / Math.max(1, length);
        const dz = (-Math.sin(cameraYaw) * horizontal - Math.cos(cameraYaw) * forward) / Math.max(1, length);
        const oldX = player.position.x, oldZ = player.position.z;
        const speed = 4.85;
        const bounds = world.tower.deckBounds;
        const nextX = T.MathUtils.clamp(player.position.x + dx * speed * dt,
            skyTower.x + bounds.minX, skyTower.x + bounds.maxX);
        const nextZ = T.MathUtils.clamp(player.position.z + dz * speed * dt,
            skyTower.z + bounds.minZ, skyTower.z + bounds.maxZ);
        if (world.tower.clearDeck(nextX, oldZ) && household.clear(nextX,oldZ)) player.position.x = nextX;
        if (world.tower.clearDeck(player.position.x, nextZ) && household.clear(player.position.x,nextZ)) player.position.z = nextZ;
        player.position.y = world.tower.deckY + .255;
        const traveled = Math.hypot(player.position.x - oldX, player.position.z - oldZ);
        sway = T.MathUtils.damp(sway, dt > 0 ? traveled / (dt * speed) : 0, 14, dt);
        const turn = Math.atan2(dx, dz) - walkYaw;
        const turnAngle = Math.atan2(Math.sin(turn), Math.cos(turn));
        turning = T.MathUtils.damp(turning, T.MathUtils.clamp(turnAngle, -.82, .82), 12, dt);
        walkYaw += turnAngle * (1 - Math.exp(-dt * 10));
        player.rotation.y = walkYaw;
    }
    function cruise(dt, horizontal, forward) {
        // Keep the player attached to the boat's real driver seat. This
        // self-heal also covers a stale parent after a previous interaction.
        const driverSeat = world.boatSeats?.[0] || world.seats?.[0] || world.boatSeat || world.seat;
        if (driverSeat && player.parent !== driverSeat) {
            mountPassenger(player, driverSeat, "boy");
        }
        const result = sail(world.boat.position, boatYaw, boatSpeed, dt, horizontal, forward,
            returningToDock, dockPoint, inLake);
        boatYaw += result.turn;
        cameraYaw += result.turn;
        boatTravel = boatSpeed = result.speed;
        if (result.arrived) interact();
    }

    function updateWalking(dt, horizontal, forward) {
        const p = player.position;
        const previousLift = jump.height;
        p.y -= previousLift + perch;
        walk(dt, horizontal, forward);
        const stump = room ? null : stumpAt(p.x, p.z);
        if (jump.progress < 1) {
            jump.progress = Math.min(1, jump.progress + dt / .68);
            const t = jump.progress;
            jump.height = (jump.from + 4 * jump.peak * t) * (1 - t);
            if (stump && t > .48 && previousLift >= stump.height - .025 && jump.height <= stump.height) {
                perch = stump.height;
                jump.progress = 1;
            }
            if (jump.progress === 1) {
                jump.height = 0;
                jump.landing = 1;
            }
        } else {
            perch = stump?.height ?? 0;
            jump.landing = Math.max(0, jump.landing - dt / .21);
        }
        p.y += jump.height + perch;
    }

    function updateTreeJump(dt, horizontal, forward) {
        const p = player.position;
        const flight = treeJump;
        walk(dt, horizontal, forward);
        if (walkingSurface(p.x, p.z, flight.startHeight) === null) flight.clearedRail = true;

        const gravity = 18;
        const height = p.y + (flight.velocity - gravity * dt / 2) * dt;
        flight.velocity -= gravity * dt;
        const landing = flight.velocity < 0 ? treeJumpLanding(p.x, p.z, height, p.y) : null;
        if (landing !== null) {
            p.y = landing;
            treeJump = null;
            jump.progress = jump.landing = 1;
            jump.height = 0;
            return;
        }
        p.y = height;
        jump.progress = T.MathUtils.clamp(.5 - flight.velocity / 13.2, 0, .89);
        const below = treeJumpLanding(p.x, p.z, -.5, height) ?? 0;
        jump.height = Math.max(0, height - below);
    }

    let walkFraming=1,groupX=0,groupZ=0;
    const ridePoint = new T.Vector3();
    function rideCamera(ride, seat, aspect, yaw, pitch, scale, inside, initialYaw, eye, aim) {
        ride.showSupports?.(null);
        if (inside) {
            // All offsets are in cushion coordinates. Look out over the rim,
            // through a side window or down the track, not into the next row.
            const angle = yaw - initialYaw + (ride.id === "balloon" ? -1.5 :
                ride.id === "pirate" ? -.94 : ride.id === "cups" ? .73 : 0);
            const height = ride.id === "balloon" ? .71 : ride.rail ? .55 : .495;
            const slope = (ride.id === "balloon" ? -.04 : ride.id === "rocket" ? -.12 : .065) - pitch;
            eye.set(0, height, .07);
            aim.set(Math.sin(angle)*5, height+slope*5, .07+Math.cos(angle)*5);
            seat.localToWorld(eye);
            seat.localToWorld(aim);
            return;
        }
        const {seats, id} = ride;
        const fit = Math.max(1, .79/aspect);
        let distance, azimuth = yaw, lift = .32;
        if (ride.rail || id === "pirate") {
            // Keep the whole occupied span in view, including the last car.
            const last = activeRide?.activePassengers.length || 0;
            seats[0].getWorldPosition(aim);
            seats[last].getWorldPosition(ridePoint);
            aim.lerp(ridePoint,.5);
            aim.y += .31;
            distance = (4.65 + last * .78) * fit;
            if (ride.rail) {
                seats[0].getWorldDirection(ridePoint);
                // Stay outside the loop: the waterfall and volcano fill its centre.
                azimuth += id==="jungle"?
                    Math.atan2(aim.x-ride.root.position.x,aim.z-ride.root.position.z)+.14:
                    Math.atan2(ridePoint.x,ridePoint.z)-1.19;
                lift = id==="jungle" ? .29 : .55;
            } else {
                azimuth += .18;
                lift = .39;
            }
        } else if (id === "rocket") {
            aim.copy(ride.root.position);
            seat.getWorldPosition(ridePoint);
            aim.lerp(ridePoint,.37);
            aim.y = ridePoint.y + .15;
            azimuth += Math.atan2(ridePoint.x-aim.x,ridePoint.z-aim.z) + .34;
            distance = 10.4 * fit;
            lift = .49;
        } else {
            aim.set(0, id === "cups" ? .26 : .46, id === "cups" ? .708 : .647);
            if (id==="balloon") aim.x = -.442;
            seat.localToWorld(aim);
            distance = (id==="cups" ? 4.24 : 4.84) * fit;
            lift = .49;
            if (id==="cups") {
                // View from outside the turntable, clear of the central pot.
                azimuth += Math.atan2(aim.x-ride.root.position.x,aim.z-ride.root.position.z);
            } else azimuth -= .54;
        }
        distance *= scale;
        eye.set(Math.sin(azimuth)*distance, (lift+Math.sin(pitch))*distance,
            Math.cos(azimuth)*distance).add(aim);
        ride.showSupports?.(eye);
    }

    function updateCamera(dt, snap = false) {
        if (mode === "dive") {
            dive.cameraPose(camera, cameraYaw, tilt, zoom, passenger);
            return;
        }
        player.getWorldPosition(anchor);
        if (mode === "walk") anchor.y -= Math.min(jump.height, 1.25) * .52 * Math.min(zoom, 1);
        if(mode==="parade"){
            parade.camera(wanted,look,camera.aspect,cameraYaw,tilt,zoom,familyCamera);
        }else if(watchingStreet&&mode==="walk"&&!room){
            const d=(camera.aspect<.85?11.45:10.85)*zoom;
            const side=anchor.z<-19.5?-1:1;
            const mid=followers.size>1?.465:followers.size?-.505:0;
            look.set(anchor.x-side*mid,camera.aspect<.85?1.67:1.04,anchor.z-side*2.38);
            wanted.set(look.x+d*Math.sin(cameraYaw),look.y+d*(Math.sin(tilt)+.15),look.z+d*Math.cos(cameraYaw));
            if(side>0&&wanted.z>-9.85){
                wanted.y+=.62*(wanted.z+9.85);
                wanted.z=-9.85;
            }
        }else if(castlePortrait && mode==="walk" && !room && hint==="castle") {
            const night=weatherIndex===2;
            const d=Math.max(21,(night?camera.aspect<.85?40:46:34)*zoom);
            look.set(-5,night?13.85:9.42,-8);
            wanted.set(Math.sin(cameraYaw)*d*Math.cos(tilt),d*Math.sin(tilt),
                Math.cos(cameraYaw)*d*Math.cos(tilt)).add(look);
            if(night)wanted.y=Math.max(2.25,13.4+d*Math.sin(tilt-.26));
        } else if (mode === "intro") {
            // Fit the actual landmarks in the narrower dimension. Give the
            // central park its own frame instead of shrinking it to island scale.
            const angle = cameraYaw + (wideOverview ? .065 : .20);
            const elevation = Math.min(1.38, tilt + (wideOverview ? .61 : .33));
            const halfHeight = wideOverview ? Math.max(85, 119 / camera.aspect) : Math.max(19.5, 21 / camera.aspect);
            const distance = Math.min(665, halfHeight * zoom / Math.tan(camera.fov * Math.PI / 360));
            const span = Math.cos(elevation) * distance;
            // Leave room below the railway for the start buttons on wide screens.
            const islandCenter = 7 + 14 * T.MathUtils.smoothstep(camera.aspect, .72, 1.4);
            // Intro overview must frame the same merged mainland used by the
            // family-car route.  The old target stayed over the town at x=0,
            // so the eastern camp and dinosaur district were never reachable.
            const overviewX = 218, overviewZ = 0;
            const overviewDistance = wideOverview ? Math.max(470, 360 / Math.max(.25, Math.tan(camera.fov * Math.PI / 360) * camera.aspect)) : 0;
            look.set(wideOverview ? overviewX : -1, wideOverview ? 2 : 5.75, wideOverview ? overviewZ : 4.5);
            if (wideOverview) {
                wanted.set(Math.sin(angle) * Math.cos(elevation) * overviewDistance,
                    Math.sin(elevation) * overviewDistance,
                    Math.cos(angle) * Math.cos(elevation) * overviewDistance).add(look);
                return;
            }
            wanted.set(Math.sin(angle) * span, Math.sin(elevation) * distance, Math.cos(angle) * span).add(look);
        } else if (mode === "tower") {
            if (outing.guests.length && !passenger) {
                world.tower.elevator.getWorldPosition(look);
                look.y += 1.11;
                const distance = Math.max(4.45,4.15/camera.aspect)*Math.max(.91,zoom);
                wanted.set(look.x+Math.sin(cameraYaw)*1.67,look.y+.36,look.z-distance);
            } else world.tower.camera(towerProgress, true, wanted, look, camera.up, cameraYaw, tilt, zoom);
        } else if (mode === "glide") {
            glide.camera(wanted,look,camera.aspect,cameraYaw,tilt,zoom,frontView);
        } else if (mode==="towerDeck") {
            if (overview) {
                const distance = Math.max(21,25/camera.aspect)/Math.tan(camera.fov*Math.PI/360)+4;
                look.set(skyTower.x,world.tower.deckY,skyTower.z+.8);
                wanted.set(0,.965,.262).multiplyScalar(distance).add(look);
            } else {
                const distance = Math.max(6.5,4.25/camera.aspect)*zoom;
                look.copy(anchor);
                look.y+=1.04;
                wanted.set(Math.sin(cameraYaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(cameraYaw)*Math.cos(tilt))
                    .multiplyScalar(distance).add(look);
                wanted.y+=.41;
            }
        } else if (mode === "flight") {
            const { plane, view } = world.aircraft;
            if (passenger) {
                view.getWorldPosition(wanted);
                look.set(Math.sin(cameraYaw) * 6, (.23 - tilt) * 5 - .53, Math.cos(cameraYaw) * 6);
                look.applyQuaternion(plane.quaternion).add(wanted);
            } else {
                const height = plane.position.y;
                const chase = T.MathUtils.smoothstep(height, 1, 10);
                const azimuth = flight.heading + T.MathUtils.lerp(-1.28, -2.77, chase) + cameraYaw;
                const distance = (7.65 + chase * .8) * zoom;
                look.copy(plane.position);
                look.y += 1.97 + chase * sky.night * .36;
                wanted.set(look.x + Math.sin(azimuth) * distance, look.y + 1.15 + Math.sin(tilt) * distance - chase * sky.night * 1.25,
                    look.z + Math.cos(azimuth) * distance);
            }
        } else if (mode === "carousel") {
            const ride = world.carousel;
            if (passenger) {
                ride.rider.view.getWorldPosition(wanted);
                const yaw = ride.angle + cameraYaw - rideViewYaw + .19;
                look.set(wanted.x + Math.sin(yaw) * 6, wanted.y - (.10 + tilt) * 4, wanted.z + Math.cos(yaw) * 6);
            } else {
                look.copy(ride.root.position).lerp(anchor, .23);
                look.y = 2.26;
                const distance = Math.min(15, 9.1 * Math.max(1, .68 / camera.aspect)) * zoom;
                wanted.set(look.x + Math.sin(cameraYaw) * distance, look.y + .31 + Math.sin(tilt) * distance,
                    look.z + Math.cos(cameraYaw) * Math.cos(tilt) * distance);
            }
        } else if (mode === "wheel" && passenger) {
            world.wheel.cabins[0].view.getWorldPosition(wanted);
            // Look through the open side between the uprights, past the other bench.
            const azimuth = cameraYaw - rideViewYaw - Math.PI/2 + .20;
            const fall = Math.min(.56, wanted.y / 19);
            look.set(wanted.x + Math.sin(azimuth) * 6, wanted.y + (.08 - tilt - fall) * 6, wanted.z + Math.cos(azimuth) * 6);
        } else if (mode==="wheel"){
            // Track the cabin, not the off-centre seat. Keep both benches
            // inside the narrow dimension even on tall screens.
            world.wheel.cabins[0].seat.parent.getWorldPosition(look);
            look.y-=.18;
            const radius=Math.max(4.05,2.94/camera.aspect)*Math.max(.84,zoom);
            const pitch=T.MathUtils.clamp(tilt+.094,.12,.44);
            wanted.set(Math.sin(cameraYaw)*Math.cos(pitch),Math.sin(pitch),
                Math.cos(cameraYaw)*Math.cos(pitch)).multiplyScalar(radius).add(look);
        } else if (mode === "fishing" && outing.guests.length) {
            const angle = 1.14 + cameraYaw;
            const distance = Math.max(5.72,4.23/camera.aspect)*zoom;
            look.set(12.65,1.03,12.05);
            wanted.set(look.x+Math.sin(angle)*distance,look.y+(.38+Math.sin(tilt))*distance,
                look.z+Math.cos(angle)*distance);
        } else if (mode === "fishing") {
            const narrow = T.MathUtils.smoothstep(1 - camera.aspect, .06, .57);
            const portrait = fishing.portrait;
            const azimuth = fishing.yaw + .39 + .50 * narrow - .21 * portrait * narrow + T.MathUtils.clamp(cameraYaw, -.55, .51);
            const extra = (fishing.length - 3.95) * (1 - portrait);
            const halfWidth = 2.85 + .63 * extra - .59 * narrow - (.57 + .12 * narrow) * portrait;
            const fit = Math.max(2.16 - .31 * portrait + extra * .38, halfWidth / camera.aspect);
            const distance = fit * T.MathUtils.clamp(zoom, .92, 1.23) / Math.tan(camera.fov * Math.PI / 360);
            look.copy(anchor);
            const focus = 1.86 - .95 * portrait + .53 * extra;
            look.x += focus * Math.cos(fishing.yaw);
            look.z -= focus * Math.sin(fishing.yaw);
            look.y += .89 + .43 * portrait;
            const pitch = .125 + .19 * narrow - .08 * portrait + T.MathUtils.clamp(tilt, .08, .36);
            wanted.set(Math.sin(azimuth) * Math.cos(pitch), Math.sin(pitch),
                Math.cos(azimuth) * Math.cos(pitch)).multiplyScalar(distance).add(look);
        } else if (mode === "park") {
            rideCamera(world.park.current, player.parent, camera.aspect, cameraYaw, tilt, zoom,
                passenger, rideViewYaw, wanted, look);
        } else if (mode === "boat") {
            const boat = world.boat;
            if (passenger) {
                // Sit behind the wheel, clear of the bow light and front passenger.
                boat.localToWorld(wanted.set(-.32,1.32,.817));
                const yaw = cameraYaw - boatYaw - Math.PI;
                boat.localToWorld(look.set(-.32+Math.sin(yaw)*5,1.32-tilt*5,.817+Math.cos(yaw)*5));
            } else {
                const yaw = cameraYaw+.48;
                const distance = Math.max(5.5, 3.98 / camera.aspect) * zoom;
                look.copy(boat.position);
                look.y += .99;
                wanted.set(look.x + Math.sin(yaw)*distance, look.y + (Math.sin(tilt)+.47)*distance,
                    look.z + Math.cos(yaw)*distance);
            }
        } else {
            const familyWalk = mode === "walk" && !room && followers.size;
            const nearby=mode==="walk"&&!room&&choices.current;
            const pull=nearby&&(nearby.r>6||nearby.w>4)?1.17:1;
            walkFraming=T.MathUtils.damp(walkFraming,pull,4,dt);
            const distance = (room ? 3.4 : familyWalk ?
                Math.min(9, Math.max(5.95,3.68/camera.aspect)) : 5.15) * zoom*(mode==="walk"&&!room?walkFraming:1);
            look.copy(anchor);
            look.y += mode === "walk" && !room ? 1.32 : .92;
            wanted.set(look.x + Math.sin(cameraYaw) * distance, look.y + Math.sin(tilt) * distance + .25,
                look.z + Math.cos(cameraYaw) * Math.cos(tilt) * distance);
            if (familyWalk) wanted.y += 1.38;
            const moment=bond.current;
            // Smooth the center independently of camera yaw, excluding distant stragglers.
            let dx=0,dz=0,count=1;
            if(familyWalk&&(!moment||moment.kind==="hand")){
                for(const member of followers){
                    const p=member.actor.root.position;
                    const weight=(1-T.MathUtils.smoothstep(p.distanceTo(anchor),3.15,4.25))*
                        (!moment?.pair&&moment?.person===member?2:1);
                    dx+=(p.x-anchor.x)*weight;dz+=(p.z-anchor.z)*weight;count+=weight;
                }
            }
            const factor=Math.min(1,1.07/Math.max(.001,Math.hypot(dx,dz)/count))/count;
            // Dampen the target itself when a post cuts across the group
            // centre. Switching the final camera offset on/off made it jump.
            const center=familyWalk&&(!moment||moment.kind==="hand")&&
                pavementClear(look.x+dx*factor,look.z+dz*factor)?factor:0;
            groupX=T.MathUtils.damp(groupX,dx*center,5,dt);
            groupZ=T.MathUtils.damp(groupZ,dz*center,5,dt);
            if(familyWalk&&(!moment||moment.kind==="hand")){
                look.x+=groupX;look.z+=groupZ;wanted.x+=groupX;wanted.z+=groupZ;
            }
            if(familyWalk&&moment?.kind==="carry"){
                let a=cameraYaw+moment.side*.535;
                const d=Math.max(4.05,3.02/camera.aspect)*Math.max(.88,zoom);
                look.lerp(moment.other.body.position,.5);
                look.y=anchor.y+1;
                // Try an open sightline before resorting to an overhead view.
                for(const delta of [0,-.36,.36,-.72,.72]){
                    const b=a+delta;
                    let clear=true;
                    for(let i=.44;i<d;i+=.29){
                        if(!treeClear(look.x+Math.sin(b)*i,look.z+Math.cos(b)*i,.55)){clear=false;break;}
                    }
                    if(clear){a=b;break;}
                }
                wanted.set(look.x+Math.sin(a)*d,look.y+(.354+Math.sin(tilt))*d,look.z+Math.cos(a)*d);
            }
            if(familyWalk&&moment&&!["hand","carry"].includes(moment.kind)){
                const bench=moment.kind==="rest",d=Math.max(bench?3.78:2.48,(bench?2.24:1.23)/camera.aspect)*Math.max(.86,zoom);
                if(!bench)look.lerp(moment.other.body.position,.48);
                else look.copy(moment.benchCenter);
                look.y=walkHeight(look.x,look.z)+.91;
                const az=bench?cameraYaw+moment.benchTurn:cameraYaw;
                wanted.set(look.x+Math.sin(az)*d,look.y+(.15+Math.sin(tilt))*d,look.z+Math.cos(az)*d);
            }
            if (room && outing.guests.length) {
                wanted.y += camera.aspect < .85 ? 1.76 : 1.11;
                if (room) look.z += .38;
            }
            if (roomSeated) {
                look.set(world.rooms[room].room.position.x+4.02,1.06,.1);
                const radius = Math.min(7.4,Math.max(4.15,2.89/camera.aspect))*zoom;
                wanted.set(look.x+Math.sin(cameraYaw)*radius,look.y+.4+Math.sin(tilt)*radius,
                    look.z+Math.cos(cameraYaw)*radius);
            }
            if (room) {
                const origin = world.rooms[room].room.position.x;
                wanted.x = T.MathUtils.clamp(wanted.x, origin - 5.2, origin + 5.2);
                wanted.z = T.MathUtils.clamp(wanted.z, -5.6, 5.6);
                wanted.y = Math.min(3.99, wanted.y);
                if (!roomSeated && !outing.guests.length) {
                    look.x -= Math.sin(cameraYaw) * .65;
                    look.z -= Math.cos(cameraYaw) * .65;
                }
            } else if (mode === "walk") {
                keepBuildingsOutsideCamera(look, wanted);
                // Lift the chase camera when a wall, tree or station lies
                // behind the party. Preserve distance for the back row.
                for(let i=1;i<=16;i++){
                    const t=i/16,x=look.x+(wanted.x-look.x)*t,z=look.z+(wanted.z-look.z)*t;
                    const wall=x>-10.3&&x<.3&&z>-13&&z< -3.1||
                        Math.abs(x)<9.35&&z>28.8&&z<38.3||
                        Math.abs(x-12)<7.32&&z> -2.86&&z<1.3||
                        !treeClear(x,z,.55);
                    if(wall){
                        const f=Math.max(.08,t-.07);
                        wanted.x=look.x+(wanted.x-look.x)*f;
                        wanted.z=look.z+(wanted.z-look.z)*f;
                        wanted.y=Math.max(wanted.y,look.y+(familyWalk?5.9:3.6)*(1-f)+1.65);
                        break;
                    }
                }
                if(trip){
                    for(let i=1;i<=14;i++){
                        const f=i/14;
                        if(trip.aroundCar(look.x+(wanted.x-look.x)*f,look.z+(wanted.z-look.z)*f)){
                            wanted.y=Math.max(wanted.y,look.y+Math.min(7,1.8/f));
                            break;
                        }
                    }
                }
            }
        }
        const blend = snap || mode==="wheel" || mode==="parade" || mode==="tower" || mode==="glide" || overview || passenger || mode==="park" ? 1 : 1-Math.exp(-dt*12);
        camera.position.lerp(wanted, blend);
        // During a fast orbit, interpolation can cut through a building even
        // when the endpoint is clear. Check the actual camera as well.
        if(mode==="walk"&&!room&&!castlePortrait&&!watchingStreet&&!snap)
            keepBuildingsOutsideCamera(look,camera.position);
        lastLook.lerp(look, blend);
        if(mode==="walk"&&!room&&followers.size&&!watchingStreet&&!castlePortrait&&!bond.current){
            // A clipped orbit can end inside the back row. Lift over heads
            // instead of making a parent invisible as the camera sweeps past.
            const gap=Math.hypot(camera.position.x-lastLook.x,camera.position.z-lastLook.z);
            const lift=1-T.MathUtils.smoothstep(gap,1.2,3.65);
            camera.position.y=Math.max(camera.position.y,lastLook.y+lift*3.6);
        }
        const range = camera.position.distanceTo(lastLook);
        // Scale both haze and depth precision with the actual camera distance,
        // including the flight from the island view down to the player.
        const near = range > 30 ? 1 : .08;
        if (near !== camera.near) {
            camera.near = near;
            camera.updateProjectionMatrix();
        }
        if (!room) scene.fog.density = Math.min(weather[weatherIndex].fog, .28 / Math.max(range, 1));
        camera.lookAt(lastLook);
        camera.updateMatrixWorld();
        sky.centerOn(camera);
        if (suite.lounge.visible) suite.cutaway(camera.position,anchor,overview);
        if (overview) for (const {button,point} of markers) {
            projected.copy(point).project(camera);
            button.style.left = (50+50*projected.x)+"%";
            button.style.top = (50-50*projected.y)+"%";
        }
    }

    const mapState = { scale: 1, panX: 0, panY: 0, pointers: new Map(), moved: false, lastX: 0, lastY: 0, pinch: null, facilities: true };
    // The merged mainland spans roughly x=-116..552 and z=-151..146.
    // Keep the whole diorama inside the 840x600 canvas at the default zoom,
    // so the eastern camp and dinosaur island are reachable by a normal drag.
    const mapProjection = { cx: 218, cz: 0, sx: 1.05, sz: 1.67 };
    const mapBase = (x, z) => [420 + (x - mapProjection.cx) * mapProjection.sx, 300 + (z - mapProjection.cz) * mapProjection.sz];
    const mapPlaces = {
        ...places,
        camp: { name: "森林露营谷", x: 268.57, z: -61.81 },
        dino: { name: "远古恐龙岛", x: 465.75, z: -26.23 },
        cove: { name: "海盗岛", x: 444.99, z: 52.09 },
        range: { name: "野生动物园", x: 246.84, z: 44.31 },
        frost: { name: "冰雪山谷", x: 299.41, z: 75.53 },
        future: { name: "星际未来城", x: 410.54, z: -72.06 },
    };
    function mapPoint(x, z) {
        const [u, v] = mapBase(x, z);
        return [420 + (u - 420) * mapState.scale + mapState.panX, 300 + (v - 300) * mapState.scale + mapState.panY];
    }
    function drawMap() {
        const map = get("map-art");
        const context = map.getContext("2d");
        const project = (x, z) => [(x - mapProjection.cx) * mapProjection.sx, (z - mapProjection.cz) * mapProjection.sz];
        const scale = mapState.scale;
        const names = {castle:"城堡",treehouse:"树屋",wheel:"摩天轮",carousel:"木马",dock:"码头",airfield:"飞行站",coaster:"过山车",cups:"茶杯",rocket:"飞船",pirate:"海盗船",balloon:"风车花田",jungle:"小火车",tower:"天际塔",fishing:"钓鱼",dive:"潜水",camp:"露营谷",dino:"恐龙岛",cove:"海盗岛",range:"动物园",frost:"冰雪山谷",future:"未来城"};
        const tones = {castle:"#d85d75",treehouse:"#6a9b54",wheel:"#d8874f",carousel:"#d9a03c",dock:"#368ea4",airfield:"#6274b7",coaster:"#cf654d",cups:"#df7fa1",rocket:"#6677b7",pirate:"#5b708d",balloon:"#c77a3f",jungle:"#4d9b72",tower:"#7c68a8",fishing:"#378a9b",dive:"#277f8c",camp:"#e17b35",dino:"#228761",cove:"#c2583e",range:"#6b9b45",frost:"#6da9cf",future:"#6575b9"};
        const drawShadow = (x,y,w,h=7,alpha="#21433842") => { context.fillStyle=alpha; context.beginPath(); context.ellipse(x+4,y+6,w,h,0,0,Math.PI*2); context.fill(); };
        const prism = (x,y,w,h,color,roof=0) => {
            drawShadow(x,y,w*.7,5);
            context.fillStyle=color;
            context.beginPath(); context.moveTo(x-w/2,y); context.lineTo(x+w/2,y); context.lineTo(x+w/2-5,y-h); context.lineTo(x-w/2-5,y-h); context.closePath(); context.fill();
            context.fillStyle="#ffffff55";
            context.beginPath(); context.moveTo(x-w/2-5,y-h); context.lineTo(x+w/2-5,y-h); context.lineTo(x+w/2+4,y-h-6); context.lineTo(x-w/2+4,y-h-6); context.closePath(); context.fill();
            if(roof){ context.fillStyle=roof; context.beginPath(); context.moveTo(x-w*.62,y-h-6); context.lineTo(x,y-h-16); context.lineTo(x+w*.62,y-h-6); context.closePath(); context.fill(); }
        };
        const tree = (x,y,s=1) => {
            drawShadow(x,y,8*s,3*s,"#21433835");
            context.fillStyle="#8a5d3d"; context.fillRect(x-2*s,y-17*s,4*s,17*s);
            context.fillStyle="#4f9560";
            context.beginPath(); context.moveTo(x,y-52*s); context.lineTo(x-19*s,y-20*s); context.lineTo(x+19*s,y-20*s); context.closePath(); context.fill();
            context.fillStyle="#6dae63";
            context.beginPath(); context.moveTo(x,y-42*s); context.lineTo(x-15*s,y-13*s); context.lineTo(x+15*s,y-13*s); context.closePath(); context.fill();
        };
        const facility = (id,x,y) => {
            const tone=tones[id]||"#4b7c68";
            drawShadow(x,y,13,5);
            if(id==="castle"){
                prism(x,y,34,27,"#f3c58e","#d85d75");
                for(const dx of [-12,12]){ context.fillStyle="#efb276"; context.fillRect(x+dx-5,y-43,10,43); context.fillStyle="#d85d75"; context.beginPath(); context.moveTo(x+dx-8,y-43);context.lineTo(x+dx,y-55);context.lineTo(x+dx+8,y-43);context.closePath();context.fill(); }
            }else if(id==="treehouse"){
                context.fillStyle="#8a5d3d";context.fillRect(x-3,y-36,6,36);context.fillStyle="#9d7048";context.fillRect(x-18,y-40,36,9);context.fillStyle="#6a9b54";context.beginPath();context.arc(x,y-50,19,0,Math.PI*2);context.fill();context.fillStyle="#9fd17d";context.beginPath();context.arc(x-8,y-57,8,0,Math.PI*2);context.fill();
            }else if(id==="wheel"){
                context.strokeStyle="#d8874f";context.lineWidth=5;context.beginPath();context.arc(x,y-29,24,0,Math.PI*2);context.stroke();context.strokeStyle="#efbb77";context.lineWidth=2;for(let i=0;i<8;i++){const a=i*Math.PI/4;context.beginPath();context.moveTo(x,y-29);context.lineTo(x+24*Math.cos(a),y-29+24*Math.sin(a));context.stroke();}context.fillStyle="#a56b4e";context.fillRect(x-4,y-7,8,7);
            }else if(id==="airfield"){
                context.fillStyle="#c9d5dc";context.fillRect(x-29,y-6,58,8);context.fillStyle="#6274b7";context.fillRect(x-8,y-38,16,32);context.fillStyle="#8ba2ca";context.beginPath();context.moveTo(x-8,y-26);context.lineTo(x-30,y-18);context.lineTo(x-30,y-13);context.lineTo(x-8,y-17);context.moveTo(x+8,y-26);context.lineTo(x+30,y-18);context.lineTo(x+30,y-13);context.lineTo(x+8,y-17);context.fill();
            }else if(id==="dock"||id==="fishing"||id==="dive"){
                context.fillStyle="#73c1c5";context.beginPath();context.ellipse(x,y-4,24,12,0,0,Math.PI*2);context.fill();context.strokeStyle="#d6f1d2";context.lineWidth=2;context.stroke();context.fillStyle=tone;context.fillRect(x-16,y-14,32,5);
            }else if(id==="tower"){
                prism(x,y,23,58,tone,"#d9b1e4");context.fillStyle="#dcecff99";for(let i=0;i<4;i++)context.fillRect(x-7,y-14-i*11,14,4);context.fillStyle="#e4b9f0";context.beginPath();context.moveTo(x,y-75);context.lineTo(x-8,y-58);context.lineTo(x+8,y-58);context.closePath();context.fill();
            }else if(id==="balloon"){
                context.fillStyle="#f4b177";context.beginPath();context.ellipse(x,y-36,13,18,0,0,Math.PI*2);context.fill();context.strokeStyle="#c77a3f";context.lineWidth=2;context.stroke();context.fillStyle="#8a5d3d";context.fillRect(x-7,y-15,14,8);context.strokeStyle="#8a5d3d";context.beginPath();context.moveTo(x-7,y-15);context.lineTo(x-10,y-28);context.moveTo(x+7,y-15);context.lineTo(x+10,y-28);context.stroke();
            }else if(id==="carousel"){
                context.fillStyle="#d9a03c";context.fillRect(x-3,y-37,6,37);context.fillStyle="#f5c86b";context.beginPath();context.moveTo(x-23,y-35);context.quadraticCurveTo(x,y-51,x+23,y-35);context.lineTo(x+17,y-30);context.quadraticCurveTo(x,y-42,x-17,y-30);context.closePath();context.fill();
            }else if(id==="coaster"){
                context.strokeStyle="#cf654d";context.lineWidth=4;context.beginPath();context.moveTo(x-28,y-4);context.quadraticCurveTo(x-13,y-45,x,y-12);context.quadraticCurveTo(x+13,y+13,x+29,y-34);context.stroke();context.strokeStyle="#f4d19a";context.lineWidth=2;context.stroke();
            }else if(id==="pirate"){
                prism(x,y,29,18,tone,"#7e4d55");context.fillStyle="#e9c07d";context.fillRect(x-2,y-40,4,22);context.fillStyle="#f3d49a";context.beginPath();context.moveTo(x+2,y-39);context.lineTo(x+18,y-31);context.lineTo(x+2,y-23);context.closePath();context.fill();
            }else if(id==="jungle"){
                context.strokeStyle="#4d9b72";context.lineWidth=5;context.beginPath();context.moveTo(x-28,y-5);context.lineTo(x-10,y-29);context.lineTo(x+9,y-10);context.lineTo(x+28,y-39);context.stroke();context.fillStyle="#e7b768";context.beginPath();context.arc(x+4,y-14,7,0,Math.PI*2);context.fill();
            }else if(id==="rocket"){
                context.fillStyle="#6677b7";context.beginPath();context.moveTo(x,y-54);context.quadraticCurveTo(x+14,y-38,x+10,y-12);context.lineTo(x-10,y-12);context.quadraticCurveTo(x-14,y-38,x,y-54);context.closePath();context.fill();context.fillStyle="#f5c86b";context.beginPath();context.moveTo(x-7,y-10);context.lineTo(x,y+7);context.lineTo(x+7,y-10);context.closePath();context.fill();
            }else if(id==="cups"){
                prism(x,y,28,16,"#df7fa1","#f6c0ce");for(const dx of [-9,0,9]){context.fillStyle="#fff0d8";context.beginPath();context.arc(x+dx,y-20,5,0,Math.PI*2);context.fill();}
            }else prism(x,y,25,19,tone,"#f4d19a");
            context.fillStyle="#fff8e9e8";context.font=`bold ${scale>1.5?12:10}px sans-serif`;context.textAlign="center";context.textBaseline="middle";
            const label=names[id]||id,width=Math.max(38,context.measureText(label).width+14);context.fillRect(x-width/2,y-71,width,18);context.fillStyle="#244638";context.fillText(label,x,y-62);
        };
        context.clearRect(0,0,map.width,map.height);
        context.save();
        context.translate(420+mapState.panX,300+mapState.panY); context.scale(scale,scale);
        const backdrop=context.createLinearGradient(-420,-300,420,300);backdrop.addColorStop(0,"#dff2cf");backdrop.addColorStop(.52,"#bfe3b0");backdrop.addColorStop(1,"#9ecb9f");context.fillStyle=backdrop;context.fillRect(-420,-300,840,600);
        // A warm miniature-island base gives the map a diorama feel.
        context.fillStyle="#a8d391";context.strokeStyle="#f2dfb3";context.lineWidth=8;context.beginPath();
        coast.forEach(([x,z],i)=>{const [px,py]=project(x,z);if(i)context.lineTo(px,py);else context.moveTo(px,py);});
        context.closePath();context.fill();context.stroke();
        const [lx,ly]=project(lake.x,lake.z);context.fillStyle="#6fbcc2";context.beginPath();context.ellipse(lx,ly,lake.rx*mapProjection.sx,lake.rz*mapProjection.sz,0,0,Math.PI*2);context.fill();context.strokeStyle="#c7ead2";context.lineWidth=4;context.stroke();
        // Roads are raised ribbons with a dashed center, like a tiny park model.
        context.lineCap="round";context.lineJoin="round";
        for(const path of world.paths){context.beginPath();for(const [i,[x,z]] of path.entries())i?context.lineTo(...project(x,z)):context.moveTo(...project(x,z));context.strokeStyle="#6d6a57";context.lineWidth=17;context.stroke();context.strokeStyle="#f7e7c3";context.lineWidth=11;context.stroke();context.strokeStyle="#d1b783";context.lineWidth=1.5;context.setLineDash([7,8]);context.stroke();context.setLineDash([]);}
        // The merged island's ring road connects every outer district.
        context.beginPath();
        for(let i=0;i<=160;i++){const a=i*Math.PI*2/160,x=350-122*Math.cos(a),z=-83*Math.sin(a),[px,py]=project(x,z);i?context.lineTo(px,py):context.moveTo(px,py);}
        context.strokeStyle="#6d6a57";context.lineWidth=13;context.stroke();context.strokeStyle="#f7e7c3";context.lineWidth=8;context.stroke();context.strokeStyle="#d1b783";context.lineWidth=1.4;context.setLineDash([6,7]);context.stroke();context.setLineDash([]);
        const treeGroups=[[-19,-12,11],[-14,-14,9],[18,-8,10],[-19,11,12],[-10,11,9],[28,29,12],[14,27,9],[36,11,8],[17,28,10]];
        for(const [gx,gz,count] of treeGroups)for(let i=0;i<count;i++){const ang=i*2.399+gx*.1,r=1.1+(i%4)*.55,[x,y]=project(gx+Math.cos(ang)*r,gz+Math.sin(ang)*r);tree(x,y,.72+(i%3)*.12);}
        if(mapState.facilities)for(const [id,place] of Object.entries(mapPlaces)){const [x,y]=project(place.x,place.z);facility(id,x,y);}
        const actor=shoreReturn?.position??(room?places[room]:player.getWorldPosition(anchor));const [px,py]=project(actor.x,actor.z);context.fillStyle="#fff7df";context.strokeStyle="#244638";context.lineWidth=2.5;context.beginPath();context.moveTo(px,py-23);context.lineTo(px+11,py+7);context.lineTo(px,py+2);context.lineTo(px-11,py+7);context.closePath();context.fill();context.stroke();context.fillStyle="#d85d75";context.beginPath();context.arc(px,py-3,4,0,Math.PI*2);context.fill();
        context.fillStyle="#244638";context.font="bold 18px sans-serif";context.textAlign="left";context.textBaseline="top";context.fillText("风铃小镇",-386,-278);context.font="11px sans-serif";context.fillStyle="#527464";context.fillText("微缩景观地图 · 点击设施前往",-386,-256);
        context.restore();
        const scaleLabel=get("map-scale");if(scaleLabel)scaleLabel.textContent=Math.round(scale*100)+"%";
    }
    function setMapScale(next, anchorX = 420, anchorY = 300) {
        const beforeX = (anchorX - 420 - mapState.panX) / mapState.scale;
        const beforeY = (anchorY - 300 - mapState.panY) / mapState.scale;
        mapState.scale = T.MathUtils.clamp(next, .82, 3.2);
        mapState.panX = anchorX - 420 - beforeX * mapState.scale;
        mapState.panY = anchorY - 300 - beforeY * mapState.scale;
        drawMap();
    }
    function resetMapView() { mapState.scale = 1; mapState.panX = mapState.panY = 0; drawMap(); }
    const mapCanvas = get("map-art");
    mapCanvas.addEventListener("wheel", event => { event.preventDefault(); const r = mapCanvas.getBoundingClientRect(); setMapScale(mapState.scale * (event.deltaY < 0 ? 1.14 : .88), (event.clientX - r.left) * mapCanvas.width / r.width, (event.clientY - r.top) * mapCanvas.height / r.height); }, { passive: false });
    mapCanvas.addEventListener("pointerdown", event => { mapCanvas.setPointerCapture(event.pointerId); mapState.pointers.set(event.pointerId, [event.clientX, event.clientY]); mapState.moved = false; mapState.lastX = event.clientX; mapState.lastY = event.clientY; mapCanvas.classList.add("is-dragging"); });
    mapCanvas.addEventListener("pointermove", event => { if (!mapState.pointers.has(event.pointerId)) return; const previous = mapState.pointers.get(event.pointerId); mapState.pointers.set(event.pointerId, [event.clientX, event.clientY]); const dx = event.clientX - previous[0], dy = event.clientY - previous[1]; if (Math.abs(dx) + Math.abs(dy) > 1) mapState.moved = true; if (mapState.pointers.size === 1) { mapState.panX += dx * mapCanvas.width / mapCanvas.clientWidth; mapState.panY += dy * mapCanvas.height / mapCanvas.clientHeight; drawMap(); } else if (mapState.pointers.size === 2) { const points = [...mapState.pointers.values()]; const distance = Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1]); if (!mapState.pinch) mapState.pinch = { distance, scale: mapState.scale }; else setMapScale(mapState.pinch.scale * distance / mapState.pinch.distance); } });
    function finishMapPointer(event) { const wasMoved = mapState.moved; mapState.pointers.delete(event.pointerId); if (!mapState.pointers.size) { mapState.pinch = null; mapCanvas.classList.remove("is-dragging"); } if (wasMoved) return; const r = mapCanvas.getBoundingClientRect(); const px = (event.clientX - r.left) * mapCanvas.width / r.width, py = (event.clientY - r.top) * mapCanvas.height / r.height; const worldX = ((px - 420 - mapState.panX) / mapState.scale) / mapProjection.sx + mapProjection.cx, worldZ = ((py - 300 - mapState.panY) / mapState.scale) / mapProjection.sz + mapProjection.cz; let nearest = null, distance = 5.8; for (const [id, place] of Object.entries(mapPlaces)) { const d = Math.hypot(worldX - place.x, worldZ - place.z); if (d < distance) { nearest = id; distance = d; } } if (nearest) ["camp","dino","cove","range","frost","future"].includes(nearest) ? enterTrip(nearest) : navigateToPlace(nearest); }
    mapCanvas.addEventListener("pointerup", finishMapPointer); mapCanvas.addEventListener("pointercancel", finishMapPointer);
    get("map-plus").onclick = () => setMapScale(mapState.scale * 1.25);
    get("map-minus").onclick = () => setMapScale(mapState.scale * .8);
    get("map-home").onclick = resetMapView;
    get("map-layer").onclick = event => { mapState.facilities = !mapState.facilities; event.currentTarget.setAttribute("aria-pressed", String(mapState.facilities)); event.currentTarget.textContent = mapState.facilities ? "设施" : "自然"; drawMap(); };

    function updateFieldOfView() {
        const portrait = camera.aspect < .85;
        const rideView = passenger && ["park", "wheel", "flight", "carousel"].includes(mode);
        const groupView = mode==="walk"&&!room&&followers.size>0 || outing.guests.length && (mode==="glide" || mode==="towerDeck" || mode==="dive" || mode==="fishing" || room);
        camera.fov = mode==="trip"||mode==="parade" ? (portrait?72:55) : groupView ? (portrait ? 75 : 59) : rideView ? (portrait ? 82 : 69) : portrait ? (room ? 71 : 58) : (room ? 61 : 47);
        camera.updateProjectionMatrix();
    }
    let introControls = [];
    function resize() {
        const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
        camera.aspect = width / height;
        updateFieldOfView();
        const pixelCap = mode === "intro" ? 1 : quality.low ? 1.05 : quality.mobile ? 1.3 : 1.55;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pixelCap, Math.sqrt((mode === "intro" ? Math.min(mobileDevice?290000:470000,pixelBudget) : pixelBudget) / (width * height))));
        renderer.setSize(width, height, false);
        if (mode === "intro") {
            introControls = [get("weather").parentElement, startButton, get("overview"), get("hint")]
                .map(element => element.getBoundingClientRect());
        }
    }
    new ResizeObserver(resize).observe(canvas);

    // Reduce detail after sustained pressure, including the very slow frames
    // produced by software WebGL. A single compilation stall cannot change tiers.
    const budgets = [2300000,1250000,730000,410000,240000,155000];
    let level = limitedDevice ? 2 : mobileDevice ? 1 : 0;
    let pixelBudget = budgets[level], slowTime = 0, fastTime = 0, slowFrames = 0;
    let lastShadow = -Infinity;
    const details = [], scenery=[];
    // Instanced scenery has batch-local bounds. Cull only the static tiles
    // (never doors, actors, cabins or the moving parts of rides).
    world.outside.updateMatrixWorld(true);
    const cutDepth={value:0},faded=new Set();
    function soften(material){
        if(!material?.isMeshStandardMaterial||faded.has(material))return;
        faded.add(material);
        const before=material.onBeforeCompile;
        material.onBeforeCompile=function(shader,renderer){
            before.call(this,shader,renderer);
            shader.uniforms.familyDepth=cutDepth;
            shader.fragmentShader="uniform float familyDepth;\n"+shader.fragmentShader.replace(
                "#include <clipping_planes_fragment>",`
                #include <clipping_planes_fragment>
                if(familyDepth>0.0 && vViewPosition.z < familyDepth-.68){
                    float r=dot(vViewPosition.xy,vViewPosition.xy);
                    float cone=max(.14, vViewPosition.z/familyDepth);
                    if(r<3.3*cone*cone){
                        float keep=smoothstep(1.1,3.3,r/(cone*cone));
                        if(fract(dot(floor(gl_FragCoord.xy),vec2(.25,.5)))>=keep)discard;
                    }
                }`);
        };
    }
    const smallBud = new T.IcosahedronGeometry(1,0);
    world.outside.traverse(mesh => {
        if(mesh.isInstancedMesh&&mesh.geometry.boundingSphere){
            const b=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
            if(mesh.userData.detail||mesh.parent===world.outside)soften(mesh.material);
            if(mesh.parent===world.outside&&b.radius<32)scenery.push({mesh,b});
        }
        if (!mesh.userData.detail) return;
        const full = mesh.geometry;
        let coarse = full;
        if (mesh.userData.detail === "bud") {
            coarse = new T.BufferGeometry();
            coarse.attributes = smallBud.attributes;
            coarse.boundingSphere = full.boundingSphere;
            coarse.boundingBox = full.boundingBox;
        }
        details.push({mesh,full,coarse});
    });
    function setLevel(next) {
        if(next!==level&&next===5&&slowTime<.95)return;
        level = next;
        pixelBudget = budgets[level];
        renderer.shadowMap.enabled = !limitedDevice && level < 2;
        for (const item of details) item.mesh.geometry = level ? item.coarse : item.full;
        lastShadow = -Infinity;
        fastTime = slowTime = slowFrames = 0;
        resize();
    }
    function adjustResolution(frameTime) {
        const target = mode === "intro" ? .064 : .038;
        // Reserve the emergency tier for sustained sub-10 fps rendering.
        if(level===4&&frameTime<.10&&frameTime>=.025){
            slowFrames=slowTime=fastTime=0;return;
        }
        if (frameTime > target) {
            slowTime += Math.min(frameTime,.32);
            slowFrames++;
            fastTime = 0;
            if (slowFrames === 2 && slowTime >= .63 && level < 4) {
                setLevel(Math.min(4,level+2));
            } else if (slowTime > 1.15 && slowFrames >= 4 && level < budgets.length-1)
                setLevel(Math.min(budgets.length-1,level+(slowTime/slowFrames>.18 ? 2 : 1)));
        } else {
            slowTime = Math.max(0,slowTime-frameTime*2);
            if (!slowTime) slowFrames=0;
            if (frameTime < (level===5?.038:.025) && mode !== "intro") fastTime += frameTime;
            else fastTime=0;
            if (fastTime > (level===5?3:level===2?2.5:10) && level > (limitedDevice?2:mobileDevice?1:0)) setLevel(level-1);
        }
    }
    const frustum = new T.Frustum(), viewProjection = new T.Matrix4(), rigBounds = new T.Sphere();
    // Only shorten the ground camera while drawing. At two fog lengths
    // less than 2% of the scenery remains visible. Restore the long lens
    // before projecting labels, flying, entering a ride or testing a ray.
    function renderTown() {
        const ground = mode==="trip" && !trip.onRiver ||
            mode==="walk" && !room && !castlePortrait && !watchingStreet;
        if (!ground || level<2 || camera.position.y>15) {
            renderer.render(scene,camera);
            return;
        }
        const far=camera.far;
        camera.far=Math.min(far,Math.max(46,2/scene.fog.density));
        camera.updateProjectionMatrix();
        try { renderer.render(scene,camera); }
        finally { camera.far=far;camera.updateProjectionMatrix(); }
    }
    function cullOutside() {
        if (mode === "dive" || room) return;
        // The intro camera looks across the tower from behind. Show the
        // skyline in island overview, keep the town portrait unobstructed.
        world.tower.root.visible=(mode!=="intro"||wideOverview)&&!castlePortrait;
        const distant = mode === "flight" || mode === "tower" || mode === "towerDeck" ||
            mode === "glide" || (mode === "intro" && wideOverview);
        const reduced = level >= 2 && !distant;
        for(const {mesh,b} of scenery){
            const radius=(level>=5?29:level>=3?43:65)+b.radius;
            mesh.visible=!reduced||(camera.position.x-b.center.x)**2+(camera.position.z-b.center.z)**2<radius*radius;
        }
        const range = reduced ? (mode==="intro" ? 37 : level>=5?32:level >= 3 ? 42 : 62) : Infinity;
        world.park.setRange(camera.position,range);
        if (reduced && !castlePortrait && mode !== "intro" && mode!=="park") scene.fog.density = Math.max(scene.fog.density,1.42/range);
        for (const {mesh} of details) {
            // Only static ground decoration. Never cull a moving seat or its children.
            const b = mesh.geometry.boundingSphere;
            const maxRange = (level>=3 ? 16 : 27) + b.radius;
            mesh.visible = !reduced || mesh.parent !== world.outside ||
                (b.center.x-camera.position.x)**2 + (b.center.z-camera.position.z)**2 < maxRange**2;
        }
        frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        for (const r of world.residents) {
            const root = r.actor.root;
            if (mode==="tower" && outing.guests.includes(r)) {root.visible=!passenger;continue;}
            if (mode==="walk"&&followers.has(r) || r.attached || household.active && outing.guests.includes(r)) {root.visible=true;continue}
            rigBounds.radius = r.targetHeight*.7;
            rigBounds.center.copy(root.position);
            rigBounds.center.y += r.targetHeight*.5;
            root.visible = frustum.intersectsSphere(rigBounds);
        }
    }
    function frame(now) {
        const hand=bond.current?.kind==="hand";
        try {
            if(hand&&!bond.current.locked&&now>bond.current.deadline){
                endMoment();notice("没有牵到手，换个空一点的地方吧。");
            }
            advanceFrame(now);
        } catch(error) {
            if(!hand)throw error;
            console.error("牵手中断",error);
            clearInput();updateMoments();
            notice("已松手，可以继续走动。");
            schedule();
        }
    }
    function advanceFrame(now) {
        social.restore();
        bond.restore();
        if(treehouse?.active||wildlife?.ui?.selected)dress(false,player,world.residents);
        const frameTime = Math.max(0, (now - clock) * .001);
        // A menu owns input. Freeze both the ride and the GPU until it closes.
        if (!mapPanel.hidden || !guide.hidden) {
            clock = now;
            frameRequested = requestAnimationFrame(frame);
            return;
        }
        if (mode === "intro" && frameTime < .066 && !startButton.disabled) {
            frameRequested = requestAnimationFrame(frame);
            return;
        }
        const dt = Math.min(.08, Math.max(.0001, frameTime));
        clock = now;
        adjustResolution(frameTime);
        cutDepth.value=0;
        get("pets").hidden=!wildlife||!animalContext().allowed;
        if(wildlife?.ui.selected&&!treehouse?.active){
            const eye=wildlife.focus(Math.min(.5,frameTime));
            sky.centerOn(eye);renderer.render(scene,eye);
            frameRequested=requestAnimationFrame(frame);
            return;
        }
        if (treehouse?.active) {
            treehouse.tick(Math.min(.12, frameTime), Math.min(2, frameTime));
            frameRequested = requestAnimationFrame(frame);
            return;
        }
        dress(mode==="walk"&&!room&&!visit&&seasonEffects.index===1,player,world.residents);
        activeTime += frameTime;
        elapsed += dt;
        // Timed rides and returns are not walk physics. Catch up after a
        // slow render, pausing with menus and hidden tabs just like the game.
        const rideDt = Math.max(.0001, Math.min(frameTime, 1));
        rideTime += rideDt;
        if(mode!=="intro"&&!visit)climate(rideDt);
        const keyboardHorizontal = Number(isDown("right")) - Number(isDown("left"));
        const keyboardForward = Number(isDown("up")) - Number(isDown("down"));
        const horizontal = keyboardHorizontal || (mode !== "walk" ? stick.horizontal : 0);
        const forward = keyboardForward || (mode !== "walk" ? stick.forward : 0);
        if(visit){
            const {activity,lens,scene:stage}=visit;
            if(lens.aspect!==camera.aspect){
                lens.aspect=camera.aspect;lens.fov=lens.aspect<.84?70:53;lens.updateProjectionMatrix();
            }
            activity.tick(dt,horizontal,forward,cameraYaw,tilt,zoom,lens);
            renderer.render(stage,lens);frameRequested=requestAnimationFrame(frame);return;
        }
        avenue?.userData.lamps?.(sky.night,elapsed,mode==="trip"?trip.position:player.position);
        if(mode==="trip") {
            if(!trip.paused) {
                trip.tick(Math.min(trip.auto ? .85 : .36,frameTime),horizontal,forward,cameraYaw,tilt,zoom,weatherIndex);
                if(messageUntil && activeTime>messageUntil)get("status").hidden=true;
                park.classList.toggle("in-adventure",mode==="trip"&&!!trip.rideScene);
                if(mode==="trip"&&trip.rideScene){
                    get("status").hidden=true;
                    renderer.render(trip.rideScene,camera);
                    frameRequested=requestAnimationFrame(frame);
                    return;
                }
                if(mode==="trip"){
                    const p=trip.position;
                    world.outside.visible=!trip.onRiver&&p.x<195;
                    if(world.outside.visible){
                        world.park.setRange(camera.position,level>=2?45:88);
                        if(trip.phase==="foot")cutDepth.value=camera.position.distanceTo(p)-.6;
                    }
                    scene.fog.density=level>=4?.034:level>=2?.024:.016;
                    seasonEffects.update(camera,elapsed,sky.night,!trip.onRiver&&p.x<112,renderer.getPixelRatio());
                    const light=preset();
                    sky.update(light,.19,elapsed,true,renderer.getPixelRatio());
                    fireworks.update(weatherIndex===2&&sky.night>.65,world.outside.visible&&!trip.onRiver,frameTime,camera.aspect<.85);
                    sky.centerOn(camera);
                    scene.background.copy(sky.horizon);
                    scene.fog.color.copy(sky.horizon);
                    fill.intensity=light.ambient;sun.intensity=light.sun;
                    world.water.uniforms.time.value=elapsed;
                    animals(Math.min(.2,frameTime),p);
                }else{
                    // A town stop can disembark during trip.tick. Reapply the
                    // walking visibility ranges before that very first draw.
                    cullOutside();
                    trip.outside(true,player.position,sky.night>.48);
                }
                renderTown();
            }
            frameRequested=requestAnimationFrame(frame);
            return;
        }
        if (mode === "dive") {
            // Limit swimming steps so a stall cannot skip an obstacle.
            const activeDt = Math.min(frameTime,.11);
            const rise = Number(isDown("rise")) - Number(isDown("sink"));
            const pace = dive.update(activeDt, horizontal, forward, rise, cameraYaw);
            world.player.animate(elapsed, activeDt, pace, false, 0, null, 0, mode);
            finishFrame(activeDt);
            return;
        }
        if(!parade&&!paradeLoad&&!room&&mode==="walk"&&Math.abs(player.position.z+19.5)<19&&activeTime>paradeRetry)
            prepareParade().catch(()=>{});
        streetTick(rideDt);
        if (mode === "walk") {
            // A moving target can drag the rear pair onto the bridge before
            // either hand is connected. Retain live input while assembling.
            const gathering=bond.current?.pair&&!bond.current.locked;
            const moveX = gathering?0:horizontal || (moments.hidden?stick.horizontal:0);
            const moveZ = gathering?0:forward || (moments.hidden?stick.forward:0);
            if(castlePortrait && (moveX||moveZ||jump.progress<1))orientCamera("castle");
            if(watchingStreet&&(moveX||moveZ||jump.progress<1))watchingStreet=false;
            if(moveX||moveZ){
                route.stop();
                if((bond.current&&!["hand","carry"].includes(bond.current.kind))||!moments.hidden)endMoment();
            }
            if(route.goal){
                const p=player.position;
                const result=route.advance(p,dt,followedResidents());
                p.y=walkHeight(p.x,p.z);
                perch=0;
                sway=T.MathUtils.damp(sway,result?.yaw!=null?1:0,14,dt);
                if(result?.yaw!=null){
                    const turn=result.yaw-walkYaw;
                    walkYaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*11));
                    player.rotation.y=walkYaw;
                }
                if(result?.arrived?.id){
                    regroup();
                    interact(result.arrived.id);
                    if(treehouse?.active){frameRequested=requestAnimationFrame(frame);return;}
                }
            }else if(bond.current?.kind==="rest"){
                sway=turning=0;
            }else if (treeJump) updateTreeJump(dt, moveX, moveZ);
            else updateWalking(dt, moveX, moveZ);
            if(!room && player.position.x>45&&!preparing)prepareRoads().catch(()=>{});
            if(!room && player.position.x>96 && !loadingTrip && jump.progress===1)
                enterTrip("walk");
        } else if (mode === "tower") {
            towerProgress = T.MathUtils.clamp((activeTime - towerStart) / world.tower.duration,0,1);
            world.tower.update(elapsed, towerProgress);
            if (towerProgress >= 1) {
                if (!towerArrived) {
                    towerArrived = true;
                    enterTowerDeck();
                }
            }
        } else if (mode === "towerDeck") {
            updateTowerDeck(dt, horizontal || stick.horizontal, forward || stick.forward);
            world.tower.update(elapsed, 1);
        } else if (mode === "glide") {
            updateGlide(dt, horizontal || stick.horizontal, forward || stick.forward);
        } else if (mode === "boat") {
            const steps = returningToDock ? Math.max(1, Math.ceil(rideDt / .06)) : 1;
            const step = returningToDock ? rideDt / steps : dt;
            for (let i=0; i<steps && mode === "boat"; i++) cruise(step, horizontal, forward);
        }
        if (!room) {
            let event;
            const flyingRoute = mode === "flight" && flight.phase !== "cruise";
            const travel = flyingRoute ? rideDt : dt;
            const steps = Math.max(1, Math.ceil(travel / .06));
            for (let i = 0; i < steps && !event; i++)
                event = flight.update(travel / steps, elapsed, horizontal, forward);
            if (event === "cruise") {
                clearInput();
                notice("前后键升降，左右键转向。", 4);
            } else if (event === "parked") {
                disembarkAllAttachedFollowers("飞机已降落", places.airfield);
                stepOff("airfield");
                setFlightControls(false);
                notice("降落完成。");
                stamp("airfield");
            }
        }
        if (mode === "park") {
            if (world.park.update(rideDt, elapsed, horizontal, forward)) {
                const parkPlace = places[activeParkId];
                disembarkAllAttachedFollowers("游乐项目结束", parkPlace || player.position);
                world.park.leave();
                stepOff(activeParkId);
                activeParkId = null;
                notice("到站啦，可以继续探索。");
            }
        }
        if (mode === "carousel") {
            const carousel = world.carousel;
            if (carousel.update(rideDt)) {
                const drop = new T.Vector3();
                world.carousel.rider.horse.getWorldPosition(drop);
                disembarkAllAttachedFollowers("木马已停稳", drop);
                stepOff("carousel");
                notice("到站啦，可以继续逛小镇。");
                stamp("carousel");
            } else if (!carousel.returning && elapsed >= nextCarouselPhrase) {
                playNotes(carouselMelody[carouselPhrase], .29, .042);
                carouselPhrase = (carouselPhrase + 1) % carouselMelody.length;
                nextCarouselPhrase = elapsed + 2.22;
            }
        }
        if (mode === "wheel") {
            let arrived = false;
            if (wheelReturn) {
                const progress = Math.min(1, (rideTime - wheelReturn.start) / wheelReturn.duration);
                wheelPhase = wheelReturn.phase + wheelReturn.delta * T.MathUtils.smoothstep(progress, 0, 1);
                arrived = progress === 1;
                if (arrived) wheelPhase = 0;
            } else {
                wheelPhase = (wheelPhase + rideDt * .215) % (Math.PI * 2);
            }
            world.wheel.rotor.rotation.z = wheelPhase;
            for (const { pivot } of world.wheel.cabins) pivot.rotation.z = -wheelPhase;
            if (arrived) {
                wheelReturn = null;
                disembarkAllAttachedFollowers("摩天轮已到站", { x: 12, z: 3.4 });
                stepOff("wheel");
                notice("到站了，可以继续逛小镇。");
            }
        }
        const steering = mode === "boat" ? horizontal : 0;
        const speed = Math.min(1, Math.abs(boatTravel) / 4.7);
        boatRoll = T.MathUtils.damp(boatRoll, steering * (.028 + speed * .11), 4.9, dt);
        boatPitch = T.MathUtils.damp(boatPitch, -boatTravel * .012, 3.9, dt);
        world.boat.rotation.set(boatPitch + Math.sin(elapsed * 2.1) * .020, boatYaw, boatRoll + Math.cos(elapsed * 1.72) * .025, "YXZ");
        world.boat.position.y = -.06 + speed * .032 + Math.sin(elapsed * 1.73) * .043;
        world.tiller.rotation.z = T.MathUtils.damp(world.tiller.rotation.z, -.76 * steering, 9.0, dt);
        if (!room) world.wake.update(dt, world.boat.position, boatYaw, boatTravel);
        world.player.animate(elapsed, dt, sway,
            bond.current?.kind==="rest" || (room ? roomSeated : mode !== "walk" && mode !== "tower" && mode !== "towerDeck" && mode !== "glide" && mode !== "intro" && mode !== "fishing" && mode !== "dive"),
            mode === "walk" || mode === "towerDeck" ? turning : 0,
            mode === "walk" ? jump : null, 0, bond.current?.kind==="rest"?{outing:true,look:.12*Math.sin(elapsed)}:room ? "indoors" :
                mode==="parade"?parade.pose(0,elapsed):watchingStreet||castlePortrait&&weatherIndex===2?{outing:true,still:true}:mode);
        if (household.active) household.tick(Math.min(2,frameTime),elapsed);
        else if (room || mode==="towerDeck") outing.indoors(!!room,roomSeated,walkYaw,elapsed,dt);
        if (!room) {
            const sinceChime = elapsed - chimeAt;
            const ring = Math.max(0, 1 - sinceChime / 2.2);
            world.chime.rotation.z = Math.sin(elapsed * 1.65) * .10;
            for (const [i, tube] of world.chimeTubes.entries()) {
                tube.rotation.x = Math.cos(elapsed * 2.1 + i * .86) * .09;
                tube.rotation.z = Math.sin(elapsed * 2.4 + i) * .075 +
                    (ring > 0 ? Math.sin(sinceChime * 11 + i * .78) * ring * .36 : 0);
            }
        }
        if (!room) {
            const party = mode === "walk" ? followedResidents() : [];
            if (party.length&&!bond.current?.pair) {
                // Moving crowds can change a stationary group’s clearance.
                const p=player.position,members=party.map(r=>r.id).join();
                if(members!==layoutMembers||p.x!==layoutX||p.z!==layoutZ||layoutYaw!==walkYaw||elapsed-lastLayout>.12){
                    currentFormation().arrange(party,p,walkYaw);
                    lastLayout=elapsed;layoutX=p.x;layoutZ=p.z;layoutYaw=walkYaw;layoutMembers=members;
                }
            }else layoutMembers="";
            const freeWalk=mode==="walk"&&!bond.current&&!watchingStreet&&!castlePortrait&&!perch&&jump.progress===1;
            if(!party.some(r=>r.id==="sister")||bond.current?.kind==="carry"||bond.current?.kind==="rest")sisterWalk=0;
            else if(sway>.28)sisterWalk+=dt;
            const rain=(freeWalk||bond.current?.kind==="hand")&&seasonEffects.index===1;
            social.plan(party,dt,!rain&&freeWalk&&sway<.08&&!route.goal&&moments.hidden&&!offer);
            if(freeWalk)social.animate(player,"boy",elapsed,sway,turning);
            if(bond.current)bond.move(dt,walkYaw,party);
            for (const [i, resident] of world.residents.entries()) {
                const actor = resident.actor.root;
                if (outing.guests.includes(resident)) {
                    if (mode!=="towerDeck") resident.actor.animate(elapsed+i*.31,dt,0,false,0,null,0,mode);
                    continue;
                }
                if (mode !== "walk") {
                    if(!resident.attached&&!actor.visible)continue;
                    resident.actor.animate(elapsed,dt,0,resident.attached,0,null,0,
                        resident.attachedRide==="parade"?parade.pose(i+1,elapsed):resident.attachedRide);
                    continue;
                }
                if (!resident.attached) resident.safeGroundPosition = { x: actor.position.x, z: actor.position.z };
                if (followers.has(resident)) {
                    resident.returning = false;
                    resident.followState = "following";
                    const s=bond.current;
                    if(s&&(s.pair||s.kind==="rest"||s.person===resident||s.child===resident)){
                        const rest=s.kind==="rest",carried=s.child===resident&&s.lifting;
                        const speed=s.person===resident?s.speed:s.pair?(resident===s.pair.mom?s.pair.momSpeed:s.pair.sisSpeed):2.38;
                        const pace=rest||carried?0:Math.min(1.35,speed/4.1);
                        resident.actor.animate(elapsed+i*.18,dt,pace,rest,0,null,0,rest?{outing:true,look:.27*Math.sin(elapsed+i)}:"walk");
                        continue;
                    }
                    const beforeX=actor.position.x,beforeZ=actor.position.z;
                    const moved = currentFormation().follow(resident,party,player.position,dt);
                    const watching=watchingStreet||castlePortrait&&weatherIndex===2;
                    const friend=social.partner(resident);
                    const curious=freeWalk&&!rain&&!moved&&!friend&&sway<.1&&Math.sin(elapsed*.65+i*1.7)>.28;
                    const interest=curious&&interestOf(resident,actor.position);
                    const sight=friend?.actor.root.position||interest||(curious?choices.current:null);
                    const face=moved&&resident.motionYaw!=null?resident.motionYaw:watchingStreet?walkYaw:watching?Math.PI:
                        sight?Math.atan2(sight.x-actor.position.x,sight.z-actor.position.z):
                        Math.atan2(player.position.x-actor.position.x,player.position.z-actor.position.z);
                    const turn = face - actor.rotation.y;
                    actor.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 7));
                    const pace=Math.min(1.39,Math.hypot(actor.position.x-beforeX,actor.position.z-beforeZ)/(4.5*dt));
                    resident.stride=T.MathUtils.damp(resident.stride||0,moved?Math.max(.41,pace):0,14,dt);
                    resident.actor.animate(elapsed,dt,resident.stride,false,0,null,0,
                        (watching||sight&&!friend&&!interest)&&!moved?{outing:true,still:true,look:.07*Math.sin(elapsed+i)}:"walk");
                    if((freeWalk||rain)&&(!sight||friend||interest))social.animate(actor,resident.id,elapsed,resident.stride,
                        T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.86,.86),resident,rain);
                    continue;
                }
                if (resident.returning) {
                    const target = resident.returnTarget || { x: resident.x, z: resident.z };
                    const gap = Math.hypot(target.x - actor.position.x, target.z - actor.position.z);
                    const face = Math.atan2(target.x - actor.position.x, target.z - actor.position.z);
                    const turn = face - actor.rotation.y;
                    actor.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 7));
                    if (gap > .10) {
                        moveResidentTo(actor,target.x,target.z,3.4,dt);
                        resident.actor.animate(elapsed, dt, .52, false, 0, null, 0);
                    } else {
                        actor.position.set(target.x, walkHeight(target.x, target.z), target.z);
                        resident.safeGroundPosition = { x: target.x, z: target.z };
                        resident.returning = false;
                        resident.followState = "resting";
                        resident.actor.animate(elapsed, dt, .08, false, 0, null, 0);
                    }
                    continue;
                }
                // Offscreen resting rigs have no navigation or interaction work.
                if(!actor.visible&&actor.position.distanceToSquared(player.position)>144)continue;
                resident.followState = followers.has(resident) ? "following" : "resting";
                const dx = player.position.x - actor.position.x;
                const dz = player.position.z - actor.position.z;
                const close = mode === "walk" && player.position.y < 2.1 && Math.hypot(dx, dz) < 3.1;
                const pace = elapsed * .44 + i * 2.7;
                const yaw = close ? Math.atan2(dx, dz) : Math.atan2(Math.cos(pace), -.68 * Math.sin(pace));
                const turn = yaw - actor.rotation.y;
                actor.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 6));
                if (!close) {
                    moveResidentTo(actor, resident.x + Math.sin(pace) * .46, resident.z + Math.cos(pace) * .31, 1.9, dt);
                }
                resident.wave = T.MathUtils.damp(resident.wave, close ? 1 : 0, 7, dt);
                resident.actor.animate(elapsed, dt, .28 * (1 - resident.wave), false, 0, null, resident.wave);
            }
        }
        if (room) {
            for (const [i, flame] of world.rooms[room].flames.entries()) {
                flame.scale.y = .76 + Math.sin(elapsed * 7 + i * 3) * .25 + Math.sin(elapsed * 10.2 + i) * .07;
                flame.rotation.z = Math.sin(elapsed * 4.8 + i) * .18;
            }
            roomLight.intensity = 2.65 + Math.sin(elapsed * 7) * .29;
            const interactive = world.rooms[room].interactive;
            if (interactive) {
                if (interactive.video && interactive.tvOn) interactive.ensureVideoPlaying?.();
                interactive.tvScreen.emissiveIntensity = interactive.tvOn ?
                    .70 + Math.sin(elapsed * 3.8) * .12 : 0;
                interactive.tvGlow.material.emissiveIntensity = interactive.tvOn ?
                    1.15 + Math.sin(elapsed * 4.4) * .18 : 0;
                interactive.sofaPulse = T.MathUtils.damp(interactive.sofaPulse, 0, 4.6, dt);
                interactive.sofa.position.y = Math.sin(elapsed * 7.2) * .025 * interactive.sofaPulse;
                interactive.bookPulse = Math.max(0, interactive.bookPulse - dt * .72);
                interactive.bookGlow.visible = interactive.bookPulse > 0;
                interactive.bookGlow.scale.setScalar(.72 + interactive.bookPulse * .7);
            }
        }
        const light = preset();
        const fade = 1 - Math.exp(-dt * 2.7);
        sky.update(light, fade, elapsed, !room, renderer.getPixelRatio());
        fireworks.update(weatherIndex===2&&sky.night>.65,!room&&world.outside.visible&&mode!=="dive",frameTime,camera.aspect<.85);
        scene.background.copy(sky.horizon);
        scene.fog.color.copy(sky.horizon);
        if (room) scene.fog.density = 0;
        fill.intensity = T.MathUtils.lerp(fill.intensity, room ? 1.06 : mode==="towerDeck" ? Math.max(.95,light.ambient) : light.ambient, fade);
        fill.color.lerp(desiredColor.setHex(room || mode==="towerDeck" ? weather[0].fill : light.fill), fade);
        sun.intensity = T.MathUtils.lerp(sun.intensity, room ? .22 : light.sun, fade);
        sun.color.lerp(desiredColor.setHex(room ? weather[0].color : light.color), fade);
        sun.shadow.autoUpdate = false;
        if (renderer.shadowMap.enabled && !room && now - lastShadow >= (mode === "intro" ? 120 : mobileDevice ? 66 : 40)) {
            lastShadow = now;
            sun.shadow.needsUpdate = true;
        }
        for (const lantern of lanterns) {
            lantern.intensity = T.MathUtils.lerp(lantern.intensity, room ? 0 : light.lamps, fade);
            lantern.visible = !room && level < 3 && lantern.intensity > .025;
        }
        world.glowing.emissiveIntensity = T.MathUtils.lerp(world.glowing.emissiveIntensity, room ? .73 : light.glass, fade);
        for (const [i, lamp] of world.wheel.rideLamps.entries()) {
            const shimmer = .92 + .08 * Math.cos(elapsed * 2.4 - i * 2.1);
            lamp.emissiveIntensity = T.MathUtils.lerp(lamp.emissiveIntensity, .24 + weatherIndex ** 2 * .51 * shimmer, fade);
        }
        const halos = world.wheel.halos;
        halos.material.opacity = T.MathUtils.lerp(halos.material.opacity, weatherIndex ** 2 * .18, fade);
        halos.visible = halos.material.opacity > .01;
        world.water.uniforms.time.value = elapsed;
        world.water.uniforms.light.value = T.MathUtils.lerp(world.water.uniforms.light.value, light.water, fade);
        world.water.uniforms.sky.value.copy(sky.horizon);
        world.water.uniforms.zenith.value.copy(sky.zenith);
        world.water.uniforms.skyLight.value.copy(sun.color);
        world.water.uniforms.lamp.value = T.MathUtils.lerp(world.water.uniforms.lamp.value, light.lamps * .59, fade);
        world.water.uniforms.night.value = sky.night;
        if(bond.current){
            bond.pose();
            const s=bond.current;
            if(s.locked&&s.pair&&seasonEffects.index===1){
                social.holdCover(s.other,s.person,s.side);
                social.holdCover(s.pair.mother,s.pair.mom,-s.side);
            }
        }
        if (mode === "fishing") fishing.update(frameTime, activeTime);
        finishFrame(dt);
    }

    function finishFrame(dt) {
        updateCamera(dt);
        if(mode==="walk"&&!room&&!castlePortrait&&!watchingStreet)
            cutDepth.value=camera.position.distanceTo(lastLook);
        cullOutside();
        trip?.outside(!room&&mode!=="dive"&&mode!=="intro" || mode==="intro"&&wideOverview,player.position,sky.night>.48,mode==="intro"&&wideOverview);
        animals(dt,player.position);
        seasonEffects.update(camera, elapsed, sky.night, !room && mode !== "dive" && mode !== "towerDeck", renderer.getPixelRatio());
        updateInterface();
        if (mode === "intro") {
            const occupied = [];
            const labelWidth = innerWidth <= 650 ? 68 : 86;
            const margin = labelWidth / 2 + 4;
            for (const label of labels) {
                const place = places[label.dataset.place] || overviewDestinations[label.dataset.place];
                if (!place || label.dataset.place==="tower" || !!place.ride !== wideOverview) { label.hidden = true; continue; }
                if (wideOverview) projected.set(place.cx ?? place.x, 14, place.cz ?? place.z);
                else projected.fromArray(place.label);
                projected.project(camera);
                const x = T.MathUtils.clamp((projected.x + 1) * .5 * innerWidth, margin, innerWidth - margin);
                const y = Math.max(36, (1 - projected.y) * .5 * innerHeight);
                label.hidden = Math.abs(projected.x) > .95 || Math.abs(projected.y) > .96 || Math.abs(projected.z) > 1 ||
                    introControls.some(r => x > r.left - margin && x < r.right + margin && y > r.top - 4 && y < r.bottom + 32) ||
                    occupied.some(pos => Math.abs(x - pos.x) < labelWidth && Math.abs(y - pos.y) < 30);
                if (!label.hidden) {
                    occupied.push({ x, y });
                    label.style.left = x + "px";
                    label.style.top = y + "px";
                }
            }
        }
        if (messageUntil && activeTime > messageUntil) { get("status").hidden = true; messageUntil = 0; }
        if(mode==="dive")renderer.render(dive.scene,camera);else renderTown();
        frameRequested = requestAnimationFrame(frame);
    }
    function schedule() {
        cancelAnimationFrame(frameRequested);
        clock = performance.now();
        if (!document.hidden && !contextLost) frameRequested = requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", () => { clearInput(); schedule(); });
    canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        contextLost = true;
        clearInput();
        schedule();
        notice("正在恢复 3D 场景…", 60);
    });
    canvas.addEventListener("webglcontextrestored", () => {
        contextLost = false;
        notice("画面已恢复");
        resize();
        schedule();
    });
    for(const pending of companions)pending.then(({id,model})=>
        model?familyReady(id,model):familyFailed(id));
    setLevel(Math.max(level,2));
    updateCamera(1, true);
    schedule();
    requestAnimationFrame(() => {
        performance.mark("park-first-frame");
        performance.measure("park-build", "park-start", "park-built");
        performance.measure("park-ready", "park-start", "park-first-frame");
        startButton.textContent = "从石桥出发";
        startButton.disabled = false;
    });
}

begin().catch(error => {
    const detail = String(error?.message || error || "未知初始化错误").replace(/\s+/g, " ").slice(0, 120);
    startButton.textContent = "场景加载失败，点击重试";
    startButton.disabled = false;
    get("hint").textContent = `初始化失败：${detail}`;
    startButton.onclick = () => location.reload();
    console.error("动物乌托邦初始化失败", { error, detail });
});
