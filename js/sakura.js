(function () {
    "use strict";

    const byId = id => document.getElementById(id);
    const canvas = byId("station-scene");
    const loading = byId("station-loading");
    const { THREE, SakuraStreet, SakuraProps, SakuraWalkers } = window;
    if (!THREE || !SakuraStreet || !SakuraProps || !SakuraWalkers) {
        loading.textContent = "场景资源加载失败，请刷新重试。";
        return;
    }
    const lowPower = innerWidth < 680 || (navigator.hardwareConcurrency || 8) <= 4;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({canvas, antialias: true});
    } catch {
        loading.textContent = "需要 WebGL 才能打开三维站台。";
        return;
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const pixelRatio = Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.45);
    renderer.setPixelRatio(pixelRatio);

    const scene = new THREE.Scene();
    const world = new THREE.Group();
    scene.add(world);
    const skyArt = document.createElement("canvas");
    skyArt.width = 768;
    skyArt.height = 512;
    const sky = skyArt.getContext("2d");
    const skyGradient = sky.createLinearGradient(0,0,0,skyArt.height);
    skyGradient.addColorStop(0,"#b8d5f1");
    skyGradient.addColorStop(.51,"#e8eff8");
    skyGradient.addColorStop(1,"#f3e3ee");
    sky.fillStyle = skyGradient;
    sky.fillRect(0,0,skyArt.width,skyArt.height);
    for (const [x,y,width,height] of [[.19,.22,140,30],[.47,.12,100,25],[.83,.21,123,26],[.62,.29,142,21]]) {
        sky.save();
        sky.translate(x*skyArt.width,y*skyArt.height);
        sky.scale(width,height);
        const cloud = sky.createRadialGradient(0,0,0,0,0,1);
        cloud.addColorStop(0,"rgba(255,251,249,.66)");
        cloud.addColorStop(.58,"rgba(255,251,249,.27)");
        cloud.addColorStop(1,"rgba(255,251,249,0)");
        sky.fillStyle = cloud;
        sky.fillRect(-1,-1,2,2);
        sky.restore();
    }
    scene.background = new THREE.CanvasTexture(skyArt);
    scene.background.encoding = THREE.sRGBEncoding;
    scene.fog = new THREE.Fog(0xe5eafa, 42, 76);
    const camera = new THREE.OrthographicCamera(-17,17,10,-10,.1,125);
    const home = new THREE.Vector3(-.6,2.2,-2.2);
    const target = home.clone();
    const desiredTarget = home.clone();
    scene.add(new THREE.HemisphereLight(0xfff7f7,0x9fa4cf,1.22));
    scene.add(new THREE.AmbientLight(0xffe6e6,.29));
    const sunlight = new THREE.DirectionalLight(0xffebc8,1.85);
    sunlight.position.set(-5.5,15,9);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.setScalar(lowPower ? 1024 : 2048);
    Object.assign(sunlight.shadow.camera,{left:-17,right:17,top:12,bottom:-12,near:1,far:40});
    sunlight.shadow.normalBias = .04;
    sunlight.shadow.bias = -.00028;
    scene.add(sunlight);

    let seed = 5723;
    const rand = () => {
        seed = (Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    };
    const clamp = THREE.MathUtils.clamp;
    const sphere = new THREE.SphereGeometry(1,14,10);
    const beamGeometry = new THREE.CylinderGeometry(1,1,1,10);
    const roundBoxes = new Map();
    const up = new THREE.Vector3(0,1,0);
    function mat(color, options = {}) {
        return new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.065,...options});
    }
    function add(parent, geometry, material, x = 0, y = 0, z = 0) {
        const mesh = new THREE.Mesh(geometry,material);
        mesh.position.set(x,y,z);
        parent.add(mesh);
        return mesh;
    }
    function roundedGeometry(w,h,d,r) {
        r = clamp(r,0,Math.min(w,h,d)*.49);
        if (r < .006) return new THREE.BoxGeometry(w,h,d);
        const name = [w,h,d,r].join(",");
        if (roundBoxes.has(name)) return roundBoxes.get(name);
        const shape = new THREE.Shape();
        const x = w/2-r;
        const y = h/2-r;
        shape.moveTo(-x,-y);
        shape.lineTo(x,-y);
        shape.lineTo(x,y);
        shape.lineTo(-x,y);
        shape.closePath();
        const geometry = new THREE.ExtrudeGeometry(shape,{
            steps:1,depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:2,curveSegments:2
        });
        geometry.translate(0,0,-d/2+r);
        roundBoxes.set(name,geometry);
        return geometry;
    }
    function box(parent, material, x, y, z, w, h, d, r = .08) {
        return add(parent,roundedGeometry(w,h,d,r),material,x,y,z);
    }
    function ball(parent, material, x, y, z, rx, ry, rz) {
        const item = add(parent,sphere,material,x,y,z);
        item.scale.set(rx,ry,rz);
        return item;
    }
    function beam(parent, material, from, to, radius) {
        const start = new THREE.Vector3().fromArray(from);
        const end = new THREE.Vector3().fromArray(to);
        const middle = start.clone().lerp(end,.5);
        const direction = end.sub(start);
        const item = add(parent,beamGeometry,material,...middle.toArray());
        item.scale.set(radius,direction.length(),radius);
        item.quaternion.setFromUnitVectors(up,direction.normalize());
        return item;
    }
    function decal(parent, w, h, x, y, z, image, options = {}) {
        const texture = image.isTexture ? image : new THREE.CanvasTexture(image);
        texture.encoding = THREE.sRGBEncoding;
        const material = new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,...options});
        return add(parent,new THREE.PlaneGeometry(w,h),material,x,y,z);
    }

    function batchStreet() {
        const batches = new Map();
        const point = new THREE.Vector3();
        const direction = new THREE.Vector3();
        const normalMatrix = new THREE.Matrix3();
        world.updateMatrixWorld(true);
        world.traverse(part => {
            if (!part.isMesh || part.isInstancedMesh || part.children.length ||
                Array.isArray(part.material) || part.material.map || part.material.transparent) return;
            if (!batches.has(part.material)) batches.set(part.material, new Map());
            const groups = batches.get(part.material);
            const key = Number(part.castShadow) * 2 + Number(part.receiveShadow);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(part);
        });
        for (const [material, groups] of batches) {
            for (const [key, parts] of groups) {
                if (parts.length < 3) continue;
                const vertices = [];
                const normals = [];
                for (const part of parts) {
                    const {index, attributes: {position, normal}} = part.geometry;
                    normalMatrix.getNormalMatrix(part.matrixWorld);
                    const count = index ? index.count : position.count;
                    for (let i = 0; i < count; i++) {
                        const vertex = index ? index.getX(i) : i;
                        point.fromBufferAttribute(position, vertex).applyMatrix4(part.matrixWorld);
                        direction.fromBufferAttribute(normal, vertex).applyNormalMatrix(normalMatrix);
                        vertices.push(point.x, point.y, point.z);
                        normals.push(direction.x, direction.y, direction.z);
                    }
                    part.removeFromParent();
                }
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
                geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
                const part = add(world, geometry, material);
                part.castShadow = (key & 2) !== 0;
                part.receiveShadow = (key & 1) !== 0;
            }
        }
    }

    const kit = {THREE,scene,world,add,box,ball,beam,mat,decal,rand,lowPower};
    const street = SakuraStreet(kit);
    street.blank.traverse(part=>{if(part.isMesh) part.receiveShadow = true;});
    batchStreet();
    const props = SakuraProps(kit);
    const walkers = SakuraWalkers(kit);
    const {train,wheels,sign,signFace,machine,screen,bottle,bottleBase,noteAnchor} = props;
    for (const object of [train, machine, sign, walkers.boy, walkers.dog]) {
        object.traverse(part=>{
            if (!part.isMesh || part.material.transparent || part.geometry.type === "PlaneGeometry") return;
            part.receiveShadow = true;
            part.castShadow = part.geometry.type !== "ShapeGeometry";
        });
    }
    const trainHome = train.position.x;
    const bottleRotation = bottle.rotation.clone();

    const tree = new THREE.Group();
    tree.position.set(8.6,-.12,-4.65);
    world.add(tree);
    const bark = mat(0x90626d,{roughness:.82});
    const trunk = [[.32,0,0],[.18,1.1,.12],[.2,2.25,0],[-.22,3.63,.12],[-.86,5.12,.3],[-2.06,6.38,.66]];
    const trunkCurve = new THREE.CatmullRomCurve3(trunk.map(p=>new THREE.Vector3(...p)));
    const trunkMesh = add(tree,new THREE.TubeGeometry(trunkCurve,22,.29,10,false),bark);
    trunkMesh.castShadow = true;
    for(let i=0;i<4;i++){
        const a = i*Math.PI/2+.55;
        const root = beam(tree,bark,[.32,.29,0],[.32+Math.cos(a)*.92,.05,Math.sin(a)*.65],.16);
        root.castShadow = true;
    }
    const crowns = [
        [-4.0,6.65,1.6,1.64],[-2.28,7.13,1.39,1.83],[-.85,7.95,.08,1.90],
        [.87,7.21,-1.06,1.84],[2.42,6.81,.08,1.75],[1.30,6.02,1.65,1.66],
        [-.91,6.62,2.37,1.66],[-3.16,6.22,-.81,1.41],[-.63,7.05,-2.24,1.66],[3.04,6.08,1.3,1.37]
    ];
    for(const [x,y,z] of crowns){
        const fork = new THREE.CatmullRomCurve3([
            new THREE.Vector3(.06,2.32,.08), new THREE.Vector3(x*.22,y*.61,z*.18),
            new THREE.Vector3(x*.68,y*.82,z*.61), new THREE.Vector3(x,y,z)
        ]);
        const branch = add(tree,new THREE.TubeGeometry(fork,12,.117+rand()*.036,7,false),bark);
        branch.castShadow = true;
    }
    const canopyMaterial = mat(0xffffff,{roughness:.86,metalness:0,flatShading:true});
    const canopyCount = lowPower ? 18 : 30;
    const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),canopyMaterial,crowns.length*canopyCount);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const bloomColors = [0xffb6cb,0xffd0da,0xf699b8,0xf9b1cc,0xf7d5e3,0xf48eaf,0xffe3d9];
    const tint = new THREE.Color();
    crowns.forEach(([x,y,z,r],i)=>{
        for(let j=0;j<canopyCount;j++){
            const angle = rand()*Math.PI*2;
            const spread = Math.sqrt(rand())*r;
            const size = .29+rand()*.5;
            dummy.position.set(x+Math.cos(angle)*spread,y+(rand()-.5)*r*.85,z+Math.sin(angle)*spread*.77);
            dummy.scale.set(size*1.18,size*.88,size);
            dummy.rotation.set(rand()*3,rand()*3,rand()*3);
            dummy.updateMatrix();
            const index = i*canopyCount+j;
            canopy.setMatrixAt(index,dummy.matrix);
            tint.setHex(bloomColors[Math.floor(rand()*bloomColors.length)]);
            canopy.setColorAt(index,tint);
        }
    });
    tree.add(canopy);
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0,-.54);
    petalShape.bezierCurveTo(-.49,-.18,-.61,.62,-.08,.51);
    petalShape.lineTo(0,.39);
    petalShape.lineTo(.14,.53);
    petalShape.bezierCurveTo(.61,.57,.49,-.2,0,-.54);
    const petalGeometry = new THREE.ShapeGeometry(petalShape,5);
    const petalMaterial = new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
    const petals = new THREE.InstancedMesh(petalGeometry,petalMaterial,lowPower ? 120 : 235);
    petals.frustumCulled = false;
    world.add(petals);
    const particles = Array.from({length:petals.count},(_,i)=>{
        const item = {x:rand()*30-16,y:.5+rand()*10,z:rand()*18-10,v:.54+rand()*.75,p:rand()*6.28,s:.065+rand()*.17};
        petals.setColorAt(i,tint.setHex(bloomColors[i%bloomColors.length]));
        return item;
    });
    const fallen = new THREE.InstancedMesh(petalGeometry,petalMaterial,lowPower ? 68 : 122);
    for (let i=0;i<fallen.count;i++){
        dummy.position.set(rand()*24-11,.417,.56+rand()*4.49);
        dummy.rotation.set(-Math.PI/2,0,rand()*6.28);
        dummy.scale.setScalar(.04+rand()*.11);
        dummy.updateMatrix();
        fallen.setMatrixAt(i,dummy.matrix);
        fallen.setColorAt(i,tint.setHex(bloomColors[i%bloomColors.length]));
    }
    world.add(fallen);

    // A low-radius screen-space blur leaves the train and figures in the focus band.
    const picture = new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    if (!lowPower && renderer.capabilities?.isWebGL2) picture.samples = 2;
    const compositor = new THREE.Scene();
    const screenCamera = new THREE.Camera();
    const blur = new THREE.ShaderMaterial({
        depthTest:false, depthWrite:false,
        uniforms:{frame:{value:picture.texture},pixel:{value:new THREE.Vector2()},strength:{value:1}},
        vertexShader:`
            varying vec2 point;
            void main() {
                point = uv;
                gl_Position = vec4(position.xy, 0., 1.);
            }`,
        fragmentShader:`
            varying vec2 point;
            uniform sampler2D frame;
            uniform vec2 pixel;
            uniform float strength;
            void main() {
                float edge = smoothstep(.16,.52,abs(point.y-.46)) * strength;
                vec2 d = pixel * (1. + edge * 4.);
                vec3 c = texture2D(frame,point).rgb * .30;
                c += .13 * texture2D(frame,point+vec2(-d.x,-d.y)).rgb;
                c += .13 * texture2D(frame,point+vec2(d.x,d.y)).rgb;
                c += .11 * texture2D(frame,point+vec2(-d.x,d.y)).rgb;
                c += .11 * texture2D(frame,point+vec2(d.x,-d.y)).rgb;
                c += .11 * texture2D(frame,point+vec2(0.,d.y*1.8)).rgb;
                c += .11 * texture2D(frame,point-vec2(0.,d.y*1.8)).rgb;
                gl_FragColor = vec4(mix(texture2D(frame,point).rgb,c,edge),1.);
                #include <encodings_fragment>
            }`
    });
    compositor.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),blur));

    const notes = [];
    const noteArt = document.createElement("canvas");
    noteArt.width = noteArt.height = 96;
    const ink = noteArt.getContext("2d");
    ink.font = "bold 64px serif";
    ink.strokeStyle = "#fff8e6";
    ink.lineWidth = 5;
    ink.fillStyle = "#a5558b";
    ink.strokeText("♫",18,72);
    ink.fillText("♫",18,72);
    const noteTexture = new THREE.CanvasTexture(noteArt);
    for(let i=0;i<6;i++){
        const item = new THREE.Sprite(new THREE.SpriteMaterial({map:noteTexture,depthWrite:false,transparent:true}));
        item.scale.set(.59,.59,1);
        item.visible = false;
        scene.add(item);
        notes.push({item,age:2});
    }
    let noteIndex = 0;
    let nextNote = 0;
    function musicalNote(){
        const note = notes[noteIndex++%notes.length];
        noteAnchor.getWorldPosition(note.item.position);
        note.age = 0;
        note.item.visible = true;
    }

    const message = byId("station-message");
    let messageUntil = 0;
    function announce(words){
        message.textContent = words;
        messageUntil = time+4.5;
    }

    const selectable = [
        {name:"train",object:train}, {name:"machine",object:machine}, {name:"sign",object:sign},
        {name:"boy",object:walkers.boy}, {name:"dog",object:walkers.dog}, {name:"tree",object:tree}
    ];
    const highlight = new THREE.MeshBasicMaterial({color:0xc479a4,side:THREE.BackSide});
    const outline = new THREE.Group();
    outline.visible = false;
    scene.add(outline);
    let hovered = null;
    const bounds = new THREE.Box3();
    const center = new THREE.Vector3();
    const strokeShells = [];
    function selectHover(entry){
        if (entry === hovered) return;
        hovered = entry;
        outline.clear();
        strokeShells.length = 0;
        outline.visible = !!entry;
        canvas.classList.toggle("is-hovered",!!entry);
        if(!entry) return;
        entry.object.traverse(part=>{
            if (!part.isMesh || part.isInstancedMesh || !part.visible ||
                part.geometry.type === "PlaneGeometry" || part.geometry.type === "ShapeGeometry") return;
            const shell = new THREE.Mesh(part.geometry,highlight);
            shell.matrixAutoUpdate = false;
            outline.add(shell);
            strokeShells.push({part,shell});
        });
    }
    const shellPosition = new THREE.Vector3();
    const shellRotation = new THREE.Quaternion();
    const shellScale = new THREE.Vector3();
    function updateOutline(){
        for(const {part,shell} of strokeShells){
            part.matrixWorld.decompose(shellPosition,shellRotation,shellScale);
            shellScale.multiplyScalar(1.029);
            shell.matrix.compose(shellPosition,shellRotation,shellScale);
            shell.matrixWorldNeedsUpdate = true;
        }
    }

    let time = 0;
    let wind = false;
    let windAmount = 0;
    let departure = -Infinity;
    let trainAway = false;
    let trainFocus = false;
    let dispensed = -Infinity;
    let signLitUntil = 0;
    let soundOn = true;
    let audio;
    let rumble;
    let singleClick;
    const duration = 8;
    const weatherButton = byId("station-wind");
    const soundButton = byId("station-sound");
    function audioContext(){
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!soundOn || !Audio) return null;
        audio ||= new Audio();
        if(audio.state !== "running") audio.resume().catch(()=>{});
        return audio;
    }
    function startRumble(){
        const audio = audioContext();
        if(!audio || rumble) return;
        const loop = audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const data = loop.getChannelData(0);
        let smooth = 0;
        for(let i=0;i<data.length;i++){
            smooth = smooth*.91+(Math.random()*2-1)*.09;
            data[i] = smooth*(.57+.23*Math.cos(i/audio.sampleRate*Math.PI*16));
        }
        const noise = audio.createBufferSource();
        noise.buffer = loop;
        noise.loop = true;
        const filter = audio.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 510;
        const gain = audio.createGain();
        gain.gain.value = 0;
        noise.connect(filter).connect(gain).connect(audio.destination);
        noise.start();
        rumble = {noise,gain};
    }
    function stopRumble(){
        if(!rumble) return;
        rumble.gain.gain.setTargetAtTime(0,audio.currentTime,.09);
        rumble.noise.stop(audio.currentTime+.35);
        rumble = null;
    }
    function chime(){
        const audio = audioContext();
        if(!audio) return;
        const start = audio.currentTime;
        for (const [frequency,delay] of [[523,0],[659,.12],[784,.25]]){
            const tone = audio.createOscillator();
            const envelope = audio.createGain();
            tone.type = "sine";
            tone.frequency.value = frequency;
            envelope.gain.setValueAtTime(.0001,start+delay);
            envelope.gain.exponentialRampToValueAtTime(.047,start+delay+.036);
            envelope.gain.exponentialRampToValueAtTime(.0001,start+delay+.53);
            tone.connect(envelope).connect(audio.destination);
            tone.start(start+delay);
            tone.stop(start+delay+.55);
        }
    }

    let yaw = .24;
    let pitch = .29;
    let zoom = 1;
    let desiredYaw = yaw;
    let desiredPitch = pitch;
    let desiredZoom = zoom;
    function defaultView(){
        trainFocus = false;
        desiredTarget.copy(home);
        desiredYaw = .24;
        desiredPitch = .29;
        desiredZoom = 1;
    }
    function stationReset(){
        clearTimeout(singleClick);
        stopRumble();
        train.position.x = trainHome;
        wheels.forEach(wheel=>{wheel.rotation.y = 0;});
        train.visible = true;
        trainAway = false;
        departure = -Infinity;
        byId("station-train").textContent = "发车";
        defaultView();
        announce("列车已停靠站台");
    }
    function frameObject(object, closer = false){
        trainFocus = object === train && closer;
        bounds.setFromObject(object).getCenter(center);
        desiredTarget.copy(center);
        if(closer) desiredZoom = Math.max(desiredZoom,innerWidth<680 ? 1.6 : 2.0);
    }
    function depart(){
        if (trainAway){
            stationReset();
            return;
        }
        if (Number.isFinite(departure)) return;
        departure = time;
        trainFocus = false;
        defaultView();
        announce("樱花号发车了");
        startRumble();
    }
    function vend(){
        bottle.visible = true;
        bottle.position.copy(bottleBase);
        bottle.rotation.copy(bottleRotation);
        dispensed = time;
        announce("一瓶樱花汽水");
        chime();
    }
    function illuminate(){
        signLitUntil = time+3.1;
        chime();
        announce("SAKURA SHINKANSEN · HAPPINESS STARTING");
    }
    weatherButton.addEventListener("click",()=>{
        wind = !wind;
        weatherButton.setAttribute("aria-pressed",String(wind));
        byId("station-weather").textContent = wind ? "樱吹雪 · 强风" : "春日晴空";
    });
    soundButton.addEventListener("click",()=>{
        soundOn = !soundOn;
        soundButton.setAttribute("aria-pressed",String(soundOn));
        if (!soundOn) stopRumble();
        else if (Number.isFinite(departure) && !trainAway) startRumble();
    });
    byId("station-view").addEventListener("click",stationReset);
    byId("station-train").addEventListener("click",depart);
    byId("station-closeup").addEventListener("click",()=>{
        if(trainAway) stationReset();
        frameObject(train,true);
    });
    byId("station-vend").addEventListener("click",()=>{frameObject(machine,true);vend();});
    byId("station-sign").addEventListener("click",()=>{frameObject(sign,true);illuminate();});

    const ray = new THREE.Raycaster();
    const cursor = new THREE.Vector2();
    const targets = selectable.map(entry=>entry.object);
    const hitMap = new Map(selectable.map(entry=>[entry.object,entry]));
    const points = new Map();
    let dragged = false;
    let hoverAt = -1;
    let lastTrainTap = -Infinity;
    function pick(x,y){
        const rect = canvas.getBoundingClientRect();
        cursor.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
        ray.setFromCamera(cursor,camera);
        const hit = ray.intersectObjects(targets.filter(object=>object.visible),true).find(hit=>hit.object.visible);
        let parent = hit?.object;
        while(parent && !hitMap.has(parent)) parent = parent.parent;
        return hitMap.get(parent);
    }
    function changeZoom(factor){
        desiredZoom = clamp(desiredZoom*factor,.72,3.1);
    }
    canvas.addEventListener("pointerdown",event=>{
        if(event.button!==0) return;
        if(points.size===0) dragged = false;
        else dragged = true;
        canvas.setPointerCapture(event.pointerId);
        points.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});
    });
    canvas.addEventListener("pointermove",event=>{
        const last = points.get(event.pointerId);
        if(!last){
            if(time-hoverAt>.07){
                selectHover(pick(event.clientX,event.clientY) || null);
                hoverAt = time;
            }
            return;
        }
        const companion = [...points.values()].find(item=>item!==last);
        if(companion){
            const previous = Math.hypot(last.x-companion.x,last.y-companion.y);
            const next = Math.hypot(event.clientX-companion.x,event.clientY-companion.y);
            if(previous>7 && next>7) changeZoom(next/previous);
        } else if(dragged || Math.hypot(event.clientX-last.startX,event.clientY-last.startY)>5){
            dragged = true;
            desiredYaw -= (event.clientX-last.x)*.008;
            desiredPitch = clamp(desiredPitch+(event.clientY-last.y)*.006,.04,1.28);
            selectHover(null);
        }
        last.x = event.clientX;
        last.y = event.clientY;
    });
    canvas.addEventListener("pointerup",event=>{
        if(!points.delete(event.pointerId) || dragged || points.size) return;
        const entry = pick(event.clientX,event.clientY);
        if(!entry){
            clearTimeout(singleClick);
            defaultView();
            return;
        }
        if(entry.name === "train"){
            audioContext();
            if (performance.now()-lastTrainTap < 375){
                lastTrainTap = -Infinity;
                clearTimeout(singleClick);
                frameObject(train,true);
                announce("樱花号 · 列车特写");
            } else {
                lastTrainTap = performance.now();
                clearTimeout(singleClick);
                singleClick = setTimeout(depart,380);
            }
            return;
        }
        clearTimeout(singleClick);
        frameObject(entry.object,entry.name==="machine"||entry.name==="sign");
        if(entry.name==="machine") vend();
        if(entry.name==="sign") illuminate();
    });
    canvas.addEventListener("pointercancel",event=>points.delete(event.pointerId));
    canvas.addEventListener("pointerleave",()=>selectHover(null));
    canvas.addEventListener("wheel",event=>{
        event.preventDefault();
        changeZoom(Math.exp(-event.deltaY*.0013));
    },{passive:false});
    canvas.addEventListener("keydown",event=>{
        const keys = {
            ArrowLeft:()=>desiredYaw+=.17, ArrowRight:()=>desiredYaw-=.17,
            ArrowUp:()=>desiredPitch=clamp(desiredPitch+.11,.04,1.28),
            ArrowDown:()=>desiredPitch=clamp(desiredPitch-.11,.04,1.28),
            "+":()=>changeZoom(1.17), "=":()=>changeZoom(1.17), "-":()=>changeZoom(.85), Home:stationReset, Escape:defaultView
        };
        if(!Object.hasOwn(keys,event.key)) return;
        event.preventDefault();
        keys[event.key]();
    });

    function resize(){
        const aspect = innerWidth/Math.max(1,innerHeight);
        const halfWidth = Math.max(9.7, Math.min(13, 7.85 + aspect * 4.25), 10.45 * aspect);
        const halfHeight = halfWidth/aspect;
        Object.assign(camera,{left:-halfWidth,right:halfWidth,top:halfHeight,bottom:-halfHeight});
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth,innerHeight);
        const resolution = Math.min(pixelRatio, Math.sqrt(3000000/(innerWidth*innerHeight)));
        const w = Math.max(1,Math.round(innerWidth*resolution));
        const h = Math.max(1,Math.round(innerHeight*resolution));
        picture.setSize(w,h);
        blur.uniforms.pixel.value.set(1/w,1/h);
    }
    window.addEventListener("resize",resize);
    resize();
    const viewOffset = new THREE.Vector3();
    function updateCamera(dt){
        const blend = reducedMotion ? 1 : 1-Math.exp(-dt*8.7);
        if (trainFocus && train.visible) {
            bounds.setFromObject(train).getCenter(desiredTarget);
            desiredTarget.x += 2.9;
        }
        yaw += (desiredYaw-yaw)*blend;
        pitch += (desiredPitch-pitch)*blend;
        zoom += (desiredZoom-zoom)*blend;
        target.lerp(desiredTarget,blend);
        viewOffset.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
        camera.position.copy(target).addScaledVector(viewOffset,37);
        camera.zoom = zoom;
        camera.lookAt(target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
    }
    function updateTrain(){
        if (!Number.isFinite(departure) || trainAway) return;
        const progress = clamp((time-departure)/duration,0,1);
        const previous = train.position.x;
        train.position.x = trainHome+52*progress*progress;
        wheels.forEach(wheel=>{wheel.rotation.y -= (train.position.x-previous)/.212;});
        if(rumble) rumble.gain.gain.setTargetAtTime(Math.sin(Math.PI*progress)*.25,audio.currentTime,.1);
        if(progress===1){
            train.visible = false;
            trainAway = true;
            if(hovered?.object===train) selectHover(null);
            stopRumble();
            byId("station-train").textContent = "列车回站";
            announce("樱花号已离站");
        }
    }
    function updateBottle(){
        if (!bottle.visible) return;
        const age = time-dispensed;
        const drop = Math.min(.145,age*age*4.6);
        const rebound = age>.178 ? Math.abs(Math.sin((age-.178)*17))*.039*Math.exp(-(age-.178)*6) : 0;
        bottle.position.y = bottleBase.y-drop+rebound;
        bottle.position.z = bottleBase.z+Math.min(.075,age*.32);
        bottle.rotation.z = bottleRotation.z-Math.min(.45,age*.79);
        screen.emissiveIntensity = .17+.95*Math.max(0,1-age*.4);
    }
    function updatePetals(dt){
        const gust = windAmount*(1.2+.69*Math.sin(time*1.1));
        particles.forEach((petal,i)=>{
            const speed = reducedMotion ? .35 : 1;
            petal.x += dt*speed*(.21+gust*2.5);
            petal.y -= dt*speed*(petal.v+gust*.73);
            if(petal.y<.39 || petal.x>18){
                petal.x = -13+rand()*26;
                petal.y = 8+rand()*4.4;
                petal.z = -10+rand()*16;
            }
            dummy.position.set(petal.x+.45*Math.sin(petal.p+time*1.4),petal.y,petal.z+.39*Math.cos(petal.p+time*.97));
            dummy.rotation.set(petal.p+time*1.95+gust,petal.p-time*.99,time*.85-petal.p);
            dummy.scale.set(petal.s,petal.s*.91,petal.s);
            dummy.updateMatrix();
            petals.setMatrixAt(i,dummy.matrix);
        });
        petals.instanceMatrix.needsUpdate = true;
    }
    function updateNotes(dt){
        const glowing = hovered?.name==="sign" || signLitUntil>time;
        signFace.emissiveIntensity += ((glowing ? .71+Math.sin(time*3.5)*.38 : .06)-signFace.emissiveIntensity)*.2;
        if(glowing && time>nextNote){
            musicalNote();
            nextNote = time+.45;
        }
        for(const note of notes){
            if(!note.item.visible) continue;
            note.age += dt;
            note.item.position.y += dt*.88;
            note.item.position.x += dt*.32;
            note.item.material.opacity = Math.min(note.age*13,1)*Math.max(0,1-note.age*.7);
            note.item.visible = note.age<1.45;
        }
    }
    let previous = 0;
    function frame(ms){
        requestAnimationFrame(frame);
        const delta = ms-previous;
        if(document.hidden || (lowPower && delta<29)) return;
        previous = ms;
        const dt = Math.min(.065,delta*.001);
        time += dt;
        windAmount += ((wind?1:0)-windAmount)*Math.min(1,dt*3.5);
        updateTrain();
        updateBottle();
        walkers.update(time,dt,windAmount);
        canopy.rotation.z = Math.sin(time*1.55)*(.002+windAmount*.011);
        updatePetals(dt);
        updateCamera(dt);
        world.updateMatrixWorld(true);
        updateNotes(dt);
        updateOutline();
        blur.uniforms.strength.value = zoom>1.35 ? .44 : 1;
        renderer.setRenderTarget(picture);
        renderer.render(scene,camera);
        renderer.setRenderTarget(null);
        renderer.render(compositor,screenCamera);
        if(messageUntil && time>messageUntil){
            message.textContent = "点击列车、售货机或站牌，探索站台";
            messageUntil = 0;
        }
        loading.hidden = true;
    }
    requestAnimationFrame(frame);
})();
