(function () {
    "use strict";
    const canvas = document.getElementById("island");
    const notice = document.getElementById("island-fallback");
    const { THREE } = window;
    if (!THREE || !window.PenglaiBuildings || !window.PenglaiLand || !window.PenglaiLife || !window.PenglaiSound) {
        notice.textContent = "场景资源加载失败，请刷新重试。";
        return;
    }
    const lowPower = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowPower });
    } catch {
        notice.textContent = "此浏览器无法启动 WebGL。";
        return;
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1 : 1.5));
    let seed = 341;
    const rand = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const scene = new THREE.Scene();
    const world = new THREE.Group();
    scene.add(world);
    scene.fog = new THREE.FogExp2(0x334d56, .016);
    const camera = new THREE.PerspectiveCamera(39, 1, .15, 150);
    const target = new THREE.Vector3(0, 1.15, 0);
    const destination = target.clone();
    const hemi = new THREE.HemisphereLight(0xa7cbe1, 0x8c674c, 1.69);
    const key = new THREE.DirectionalLight(0xa9d8e2, 1.55);
    key.position.set(4, 9, 7);
    const rim = new THREE.DirectionalLight(0xead7a8, .55);
    rim.position.set(-6, 2, -5);
    scene.add(hemi, key, rim);
    const meshes = {
        cube: new THREE.BoxGeometry(1, 1, 1),
        sphere: new THREE.IcosahedronGeometry(1, 1),
        shaft: new THREE.CylinderGeometry(1, 1, 1, 7)
    };
    function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
        const item = new THREE.Mesh(geometry, material);
        item.position.set(x, y, z);
        parent.add(item);
        return item;
    }
    function box(parent, material, x, y, z, w, h, d) {
        const item = mesh(parent, meshes.cube, material, x, y, z);
        item.scale.set(w, h, d);
        return item;
    }
    function sphere(parent, material, x, y, z, rx, ry, rz) {
        const item = mesh(parent, meshes.sphere, material, x, y, z);
        item.scale.set(rx, ry, rz);
        return item;
    }
    const up = new THREE.Vector3(0, 1, 0);
    function beam(parent, material, from, to, radius) {
        const start = new THREE.Vector3().fromArray(from);
        const end = new THREE.Vector3().fromArray(to);
        const heading = end.clone().sub(start);
        const item = mesh(parent, meshes.shaft, material);
        item.position.copy(start).lerp(end,.5);
        item.scale.set(radius, heading.length(), radius);
        item.quaternion.setFromUnitVectors(up, heading.normalize());
        return item;
    }
    const riverCenter = z => .29 * Math.sin(z*.48) + .12 * Math.sin(z*1.05);
    const riverWidth = z => Math.min(1.85,1.28 + .23*Math.cos(z*.62) + .37*(z/8)**2);
    const mat = color => new THREE.MeshStandardMaterial({color, roughness:.85, flatShading:true});
    const featureTargets = [];
    const labels = [];
    function feature(object, title, text, kind = "story") {
        const data = {object, title, text, kind};
        object.userData.penglai = data;
        object.traverse(node => {
            if (node.isMesh && node.visible && !node.userData.penglaiHit) {
                node.userData.penglaiHit = data;
                featureTargets.push(node);
            }
        });
        if (object.userData.labelHeight) {
            const label = document.createElement("span");
            label.textContent = title;
            document.getElementById("place-labels").appendChild(label);
            labels.push({ object,label });
        }
    }

    // Combine rigid parts by parent and material while retaining each clickable object's hit area.
    function mergeStaticDetails(objects) {
        const batch = new Map();
        const vector = new THREE.Vector3();
        const normalMatrix = new THREE.Matrix3();
        for (const parent of objects) {
            batch.clear();
            for (const part of parent.children) {
                if (!part.isMesh || part.isInstancedMesh || part.children.length || !part.visible ||
                    Array.isArray(part.material) || part.material.transparent) continue;
                const hit = part.userData.penglaiHit;
                if (!batch.has(part.material)) batch.set(part.material, new Map());
                const materialGroups = batch.get(part.material);
                if (!materialGroups.has(hit)) materialGroups.set(hit, []);
                materialGroups.get(hit).push(part);
            }
            for (const [material, groups] of batch) {
                for (const [hit, parts] of groups) {
                    if (parts.length < 3) continue;
                    const positions = [];
                    const normals = [];
                    for (const part of parts) {
                        part.updateMatrix();
                        normalMatrix.getNormalMatrix(part.matrix);
                        const { index, attributes: { position, normal } } = part.geometry;
                        const count = index ? index.count : position.count;
                        for (let i = 0; i < count; i++) {
                            const vertex = index ? index.getX(i) : i;
                            vector.fromBufferAttribute(position, vertex).applyMatrix4(part.matrix);
                            positions.push(vector.x, vector.y, vector.z);
                            vector.fromBufferAttribute(normal, vertex).applyNormalMatrix(normalMatrix);
                            normals.push(vector.x, vector.y, vector.z);
                        }
                        part.removeFromParent();
                        if (hit) featureTargets.splice(featureTargets.indexOf(part), 1);
                    }
                    const geometry = new THREE.BufferGeometry();
                    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
                    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
                    const merged = mesh(parent, geometry, material);
                    if (hit) {
                        merged.userData.penglaiHit = hit;
                        featureTargets.push(merged);
                    }
                }
            }
        }
    }

    let elapsed = 0;
    let rippleIndex = 0;
    const ripples = Array.from({length:10},()=>new THREE.Vector3(0,0,-100));
    const waterLevel = .149;
    const reflectedView = new THREE.PerspectiveCamera();
    const reflection = new THREE.WebGLRenderTarget(384, 384, { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter });
    const reflectionMatrix = new THREE.Matrix4();
    const reflectionClip = new THREE.Plane(new THREE.Vector3(0,1,0), -waterLevel);
    const reflectedTarget = new THREE.Vector3();
    const waterUniforms = {
        clock:{value:0}, day:{value:0}, rings:{value:ripples},
        reflection:{value:reflection.texture}, reflectionMatrix:{value:reflectionMatrix}
    };
    const waterMaterial = new THREE.ShaderMaterial({
        uniforms:waterUniforms, side:THREE.DoubleSide, transparent:true, depthWrite:false,
        vertexShader:`
            uniform mat4 reflectionMatrix;
            varying vec2 w;
            varying vec4 reflectionPosition;
            void main() {
                w = position.xz;
                reflectionPosition = reflectionMatrix * modelMatrix * vec4(position,1.);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
            }`,
        fragmentShader:`
            uniform float clock;
            uniform float day;
            uniform sampler2D reflection;
            uniform vec3 rings[10];
            varying vec2 w;
            varying vec4 reflectionPosition;
            void main() {
                vec3 color = mix(vec3(.078,.28,.28),vec3(.25,.57,.48),day);
                float wave = sin(w.y*8. + w.x*11. + clock*3. + 1.3*sin(w.y*2.6-clock*1.4));
                float fine = sin(w.y*24.-w.x*13.+clock*5.);
                vec2 reflectedUV = reflectionPosition.xy / reflectionPosition.w * .5 + .5;
                reflectedUV += vec2(wave*.007, fine*.005);
                vec4 mirror = texture2D(reflection, clamp(reflectedUV, .002, .998));
                color = mix(color, mirror.rgb, mirror.a * (.48 - day*.09));
                color += vec3(.15,.29,.26)*pow(max(0.,wave*.74+fine*.26),4.);
                float gold = 0.;
                float bankA = (w.x+1.15)*4.4;
                float bankB = (w.x-1.24)*4.3;
                gold += exp(-bankA*bankA)*exp(-abs(w.y+2.1)*.57);
                gold += exp(-bankB*bankB)*exp(-abs(w.y-1.8)*.65);
                color += (.21 + .70*pow(max(0.,fine),3.))*gold*(1.-day*.8)*vec3(.82,.43,.13);
                for (int i=0; i<10; i++) {
                    float age = clock-rings[i].z;
                    float band = abs(length(w-rings[i].xy)-age*.97);
                    color += vec3(.37,.54,.45)*exp(-band*59.)*max(0.,1.-age*.82);
                }
                gl_FragColor = vec4(color,.81);
            }`
    });
    const channel = [];
    const channelIndices = [];
    for (let i=0;i<=96;i++){
        const z=-8+16*i/96;
        for (const side of [-1,1]) channel.push(riverCenter(z)+side*riverWidth(z),waterLevel,z);
        if(i<96){
            const j=i*2;
            channelIndices.push(j,j+2,j+1,j+1,j+2,j+3);
        }
    }
    const outerStart = channel.length / 3;
    for (let i = 0; i <= 96; i++) {
        const angle = i * Math.PI / 48;
        const width = 1.08 + .32 * Math.cos(angle * 3) + .23 * Math.sin(angle * 5);
        const x = Math.cos(angle);
        const z = Math.sin(angle);
        channel.push(x * 7.47, waterLevel, z * 8.02, x * (7.47 + width), waterLevel, z * (8.02 + width));
        if (i < 96) {
            const j = outerStart + i * 2;
            channelIndices.push(j, j+2, j+1, j+1, j+2, j+3);
        }
    }
    const riverGeometry=new THREE.BufferGeometry();
    riverGeometry.setAttribute("position",new THREE.Float32BufferAttribute(channel,3));
    riverGeometry.setIndex(channelIndices);
    const water=mesh(world,riverGeometry,waterMaterial);
    water.renderOrder=3;
    function renderReflection() {
        reflectedView.projectionMatrix.copy(camera.projectionMatrix);
        reflectedView.position.copy(camera.position);
        reflectedView.position.y = 2*waterLevel-camera.position.y;
        reflectedTarget.copy(target);
        reflectedTarget.y = 2*waterLevel-target.y;
        reflectedView.up.set(0,-1,0);
        reflectedView.lookAt(reflectedTarget);
        reflectedView.updateMatrixWorld();
        reflectionMatrix.multiplyMatrices(reflectedView.projectionMatrix, reflectedView.matrixWorldInverse);
        water.visible=false;
        const precipitation=[rain.visible,flakes.visible,insects.visible];
        rain.visible=flakes.visible=insects.visible=false;
        renderer.clippingPlanes=[reflectionClip];
        renderer.setRenderTarget(reflection);
        renderer.render(scene,reflectedView);
        renderer.setRenderTarget(null);
        renderer.clippingPlanes=[];
        [rain.visible,flakes.visible,insects.visible]=precipitation;
        water.visible=true;
    }
    function wake(x,z) {
        ripples[rippleIndex].set(x,z,elapsed);
        rippleIndex=(rippleIndex+1)%ripples.length;
    }
    const lamps = [];
    const snowCaps = [];
    const kit = { THREE, scene, world, feature, mesh, box, sphere, beam, mat, rand, lowPower, riverCenter, riverWidth, wake, lamps, snowCaps };
    const land = window.PenglaiLand(kit);
    const buildings = window.PenglaiBuildings(kit);
    const staticGroups = [];
    world.traverse(object => { if (object.isGroup) staticGroups.push(object); });
    mergeStaticDetails(staticGroups);
    const animateLife = window.PenglaiLife(kit);
    const lanternLights = [[-3.45,1.34,-.98],[3.25,1.32,-.65],[-2.78,1.42,4.05]].map(([x,y,z])=>{
        const light = new THREE.PointLight(0xff9a4b, .7, 4, 2);
        light.position.set(x,y,z);
        world.add(light);
        return light;
    });
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 64;
    const glowInk = glowCanvas.getContext("2d");
    const halo = glowInk.createRadialGradient(32,32,0,32,32,32);
    halo.addColorStop(0,"rgba(255,204,116,.52)");
    halo.addColorStop(.34,"rgba(249,148,71,.22)");
    halo.addColorStop(1,"rgba(249,148,71,0)");
    glowInk.fillStyle=halo;
    glowInk.fillRect(0,0,64,64);
    const glowMap=new THREE.CanvasTexture(glowCanvas);
    const glows=lanternLights.map(light=>{
        const glow=new THREE.Sprite(new THREE.SpriteMaterial({
            map:glowMap, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending
        }));
        glow.position.copy(light.position);
        glow.scale.set(2.6,1.66,1);
        world.add(glow);
        return glow;
    });

    const mountainCanvas = document.getElementById("mountains");
    const ink = mountainCanvas.getContext("2d");
    let isDay = false;
    function paintSky() {
        if (!ink) return;
        const w = mountainCanvas.width = innerWidth;
        const h = mountainCanvas.height = innerHeight;
        const palette = isDay
            ? ["#e9dabb","#bec6a8","#d1c9ab","#a5b29b","#779983","#6c9582","#6e9a91"]
            : ["#112934","#41616a","#577780","#4c7179","#3b626a","#31545f","#274a58"];
        const sky = ink.createLinearGradient(0,0,0,h);
        sky.addColorStop(0,palette[0]);
        sky.addColorStop(.59,palette[1]);
        sky.addColorStop(1,palette[2]);
        ink.fillStyle=sky;
        ink.fillRect(0,0,w,h);
        for(let layer=0;layer<4;layer++){
            const horizon=(.52+layer*.119)*h;
            const ridgeX=[];
            const ridgeY=[];
            const horizonInk=ink.createLinearGradient(0,horizon-h*.34,0,horizon+h*.09);
            horizonInk.addColorStop(0,palette[3+layer]);
            horizonInk.addColorStop(1,palette[2]);
            ink.beginPath();
            ink.moveTo(0,h);
            for(let i=0;i<=120;i++){
                const x=i/120;
                const slope=Math.abs(Math.sin(x*(24-layer*2)+layer*2.34))**4;
                const roll=Math.abs(Math.sin(x*12+layer*1.7))**3;
                const tooth=Math.sin(i*.91+layer*4)*.014+Math.sin(i*.291-layer)*.023;
                const y=horizon-h*(.116*slope+.10*roll+tooth+.045);
                ridgeX.push(x*w);ridgeY.push(y);
                ink.lineTo(x*w,y);
            }
            ink.lineTo(w,h);
            ink.fillStyle=horizonInk;
            ink.fill();
            ink.strokeStyle=isDay?"rgba(37,79,64,.09)":"rgba(180,209,198,.07)";
            for(let i=1;i<119;i+=2){
                ink.beginPath();
                ink.moveTo(ridgeX[i],ridgeY[i]+1);
                ink.quadraticCurveTo(ridgeX[i]+w*.02,ridgeY[i]+h*.07,ridgeX[i]+w*.031,horizon+h*.012);
                ink.stroke();
            }
        }
        const veil=ink.createLinearGradient(0,h*.45,0,h);
        veil.addColorStop(0,"transparent");
        veil.addColorStop(1,palette[0]);
        ink.fillStyle=veil;
        ink.fillRect(0,h*.45,w,h*.55);
        // Fine flecks make the daylight background read like tinted paper.
        for(let fleck=0;fleck<3400;fleck++){
            const x=((fleck*14387)%65521)/65521*w;
            const y=((fleck*11069)%65519)/65519*h;
            ink.fillStyle=fleck%2===0?"rgba(21,50,49,.066)":"rgba(241,227,195,.083)";
            ink.fillRect(x,y,1+fleck%3,1);
        }
    }

    const precipitationCount = lowPower ? 290 : 625;
    const weatherPositions = new Float32Array(precipitationCount*6);
    const flakesPositions = new Float32Array(precipitationCount*3);
    const drops = Array.from({length:precipitationCount},()=>[rand(),rand(),rand()]);
    const dropGeometry = new THREE.BufferGeometry();
    dropGeometry.setAttribute("position",new THREE.BufferAttribute(weatherPositions,3));
    const rain = new THREE.LineSegments(dropGeometry,new THREE.LineBasicMaterial({
        color:0xc4e4e4,opacity:.28,transparent:true,depthWrite:false
    }));
    rain.frustumCulled=false;
    const flakeGeometry = new THREE.BufferGeometry();
    flakeGeometry.setAttribute("position",new THREE.BufferAttribute(flakesPositions,3));
    const flakes = new THREE.Points(flakeGeometry,new THREE.PointsMaterial({ color:0xf2fae9,size:.089,transparent:true,opacity:.8,depthWrite:false }));
    flakes.frustumCulled=false;
    scene.add(rain,flakes);
    const insectGeometry = new THREE.BufferGeometry();
    const insectPositions = new Float32Array(33*3);
    insectGeometry.setAttribute("position",new THREE.BufferAttribute(insectPositions,3));
    const insects=new THREE.Points(insectGeometry,new THREE.PointsMaterial({color:0xffe383,size:.095,opacity:.73,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    insects.frustumCulled=false;
    scene.add(insects);

    const poems = {
        spring:["春晓","春眠不觉晓","处处闻啼鸟","夜来风雨声","花落知多少"],
        summer:["小池","泉眼无声惜细流","树阴照水爱晴柔","小荷才露尖尖角","早有蜻蜓立上头"],
        autumn:["山行","远上寒山石径斜","白云生处有人家","停车坐爱枫林晚","霜叶红于二月花"],
        winter:["江雪","千山鸟飞绝","万径人踪灭","孤舟蓑笠翁","独钓寒江雪"]
    };
    const seasonNames={spring:"春",summer:"夏",autumn:"秋",winter:"冬"};
    let season="summer";
    let weather="rain";
    let nextFlash=12;
    let hidePoem, scatterPoem;
    const poem=document.getElementById("poem");
    function showPoem() {
        clearTimeout(hidePoem);
        clearTimeout(scatterPoem);
        poem.replaceChildren();
        poem.hidden=false;
        poem.classList.remove("scatter");
        poems[season].forEach((words,index)=>{
            const line=document.createElement(index?"em":"strong");
            for (const letter of words){
                const char=document.createElement("i");
                char.textContent=letter;
                char.style.setProperty("--x",((rand()-.35)*130)+"px");
                char.style.setProperty("--y",((rand()-.5)*171)+"px");
                char.style.setProperty("--delay",(rand()*.22)+"s");
                line.appendChild(char);
            }
            poem.appendChild(line);
        });
        scatterPoem=setTimeout(()=>poem.classList.add("scatter"),4000);
        hidePoem=setTimeout(()=>{poem.hidden=true;},5100);
    }

    // A few world-space note sprites can be reused for the entire tune.
    const notes=[];
    const noteCanvas=document.createElement("canvas");
    noteCanvas.width=noteCanvas.height=64;
    const noteInk=noteCanvas.getContext("2d");
    noteInk.fillStyle="#ffdc8f";
    noteInk.font="46px serif";
    noteInk.fillText("♪",13,48);
    const noteTexture=new THREE.CanvasTexture(noteCanvas);
    for(let i=0;i<6;i++){
        const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:noteTexture,transparent:true,depthWrite:false}));
        sprite.visible=false;
        sprite.scale.set(.45,.45,1);
        scene.add(sprite);
        notes.push({sprite, age:99});
    }
    let noteIndex = 0;
    let vibrating = -1;
    let startedAt = -10;
    const audio=window.PenglaiSound(index=>{
        vibrating=index%buildings.strings.length;
        startedAt=elapsed;
        const note=notes[noteIndex++%notes.length];
        buildings.musicAnchor.getWorldPosition(note.sprite.position);
        note.sprite.position.y+=.88;
        note.age=0;
        note.sprite.visible=true;
    });
    const dayButton=document.getElementById("day-toggle");
    const rainButton=document.getElementById("rain-toggle");
    const musicButton=document.getElementById("music-toggle");
    const ambienceButton=document.getElementById("ambience-toggle");
    const seasonButtons=[...document.querySelectorAll("[data-season]")];
    function updateConditions(){
        const winter=season==="winter";
        document.body.dataset.light=isDay?"day":"night";
        dayButton.textContent=isDay?"入夜":"白昼";
        rainButton.disabled=winter;
        rainButton.textContent=winter?"雪":season==="spring"?"细雨":"雨";
        rainButton.setAttribute("aria-pressed",String(weather!=="clear"));
        const weatherName={rain:"雨",drizzle:"细雨",clear:"晴",snow:"雪"}[weather];
        document.getElementById("conditions").textContent=seasonNames[season]+" · "+weatherName+(isDay?"昼":"夜");
        rain.visible=weather==="rain"||weather==="drizzle";
        flakes.visible=weather==="snow";
        insects.visible=!isDay && (weather==="clear"||winter);
        rain.material.opacity=weather==="drizzle"?.17:.31;
        hemi.color.set(isDay?0xffecd0:0xb3d8e8);
        hemi.intensity=isDay?2.03:1.55;
        key.color.set(isDay?0xffefd6:0xaed4e9);
        scene.fog.color.set(isDay?0xc8c6a8:0x365962);
        waterUniforms.day.value=Number(isDay);
        lamps.forEach(light=>{light.emissiveIntensity=isDay?.09:1.24;});
        lanternLights.forEach(light=>{light.intensity=isDay?0:1.32;});
        glows.forEach(glow=>{glow.visible=!isDay;});
        land.setDay(isDay);
        audio.setWeather(weather);
        paintSky();
    }
    function setSeason(name, poemOn){
        season=name;
        weather={spring:"clear",summer:"rain",autumn:"clear",winter:"snow"}[name];
        nextFlash=elapsed+8;
        seasonButtons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.season===name)));
        land.setSeason(name);
        snowCaps.forEach(cap=>{cap.visible=name==="winter";});
        updateConditions();
        if(poemOn) showPoem();
    }
    seasonButtons.forEach(button=>button.addEventListener("click",()=>setSeason(button.dataset.season,true)));
    dayButton.addEventListener("click",()=>{isDay=!isDay;updateConditions();});
    rainButton.addEventListener("click",()=>{
        weather=weather==="clear"?(season==="spring"?"drizzle":"rain"):"clear";
        updateConditions();
    });
    async function toggleMusic(){
        const playing=await audio.toggleMusic();
        musicButton.setAttribute("aria-pressed",String(playing));
        if(!playing) startedAt=-10;
    }
    musicButton.addEventListener("click",toggleMusic);
    ambienceButton.addEventListener("click",async()=>ambienceButton.setAttribute("aria-pressed",String(await audio.toggleAmbience())));
    setSeason("summer",false);

    const ray=new THREE.Raycaster();
    const pointer=new THREE.Vector2();
    const story=document.getElementById("story");
    const storyTitle=story.querySelector("strong");
    const storyText=story.querySelector("p");
    const waterPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-waterLevel);
    const scratch=new THREE.Vector3();
    let yaw=.28, tilt=.45, zoom=34;
    let desiredYaw=yaw, desiredTilt=tilt, desiredZoom=zoom;
    const points=new Map();
    let dragging=false;
    let currentFeature;
    let holdStoryUntil=0;
    let lastHover=0;
    let lastRipple=0;
    function reset(){
        desiredYaw=.28;
        desiredTilt=.45;
        desiredZoom=innerWidth<700?39:34;
        destination.set(0,1.15,0);
        holdStoryUntil=0;
        showStory(null);
    }
    function showStory(data){
        if(data===currentFeature) return;
        currentFeature=data;
        story.hidden=!data || !data.text || data.kind==="frame";
        if(!story.hidden){
            storyTitle.textContent=data.title;
            storyText.textContent=data.text;
        }
    }
    function pointRay(x,y){
        const bounds=canvas.getBoundingClientRect();
        pointer.set((x-bounds.left)/bounds.width*2-1,1-(y-bounds.top)/bounds.height*2);
        ray.setFromCamera(pointer,camera);
    }
    function pick(){
        return ray.intersectObjects(featureTargets,false)[0];
    }
    function focus(hit){
        if(!hit){
            const surface=ray.intersectObject(water,false)[0];
            if(surface){
                destination.copy(surface.point);
                wake(surface.point.x,surface.point.z);
                showStory(null);
            }
            return;
        }
        const data=hit.object.userData.penglaiHit;
        destination.copy(hit.point);
        if(data.kind==="cat" || data.kind==="music") {
            data.object.getWorldPosition(destination);
            destination.y+=.45;
            desiredZoom=Math.min(desiredZoom,12);
        }
        showStory(data);
        holdStoryUntil=elapsed+2.5;
        if(data.kind==="cat") audio.meow();
        if(data.kind==="music") toggleMusic();
    }
    function zoomBy(scale){
        desiredZoom=THREE.MathUtils.clamp(desiredZoom*scale,7,63);
    }
    canvas.addEventListener("pointerdown",event=>{
        if(event.button!==0) return;
        if(points.size===0) dragging=false;
        else dragging=true;
        canvas.setPointerCapture(event.pointerId);
        points.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});
    });
    canvas.addEventListener("pointermove",event=>{
        const previous=points.get(event.pointerId);
        if(previous){
            const dx=event.clientX-previous.x;
            const dy=event.clientY-previous.y;
            const companion=[...points.entries()].find(([id])=>id!==event.pointerId)?.[1];
            if(companion){
                const after=Math.hypot(event.clientX-companion.x,event.clientY-companion.y);
                if(after>6) zoomBy(Math.hypot(previous.x-companion.x,previous.y-companion.y)/after);
            } else if(dragging || Math.hypot(event.clientX-previous.startX,event.clientY-previous.startY)>4){
                dragging=true;
                desiredYaw-=dx*.008;
                desiredTilt=THREE.MathUtils.clamp(desiredTilt+dy*.006,.05,1.42);
            }
            previous.x=event.clientX;
            previous.y=event.clientY;
            return;
        }
        if(elapsed-lastHover<.08) return;
        lastHover=elapsed;
        pointRay(event.clientX,event.clientY);
        const hovered=pick();
        if(elapsed>holdStoryUntil) showStory(hovered?.object.userData.penglaiHit || null);
        if(elapsed-lastRipple>.13 && ray.ray.intersectPlane(waterPlane,scratch)){
            const surface=ray.intersectObject(water,false)[0];
            if(surface && (!hovered || hovered.distance>surface.distance)){
                wake(surface.point.x,surface.point.z);
                lastRipple=elapsed;
            }
        }
    });
    canvas.addEventListener("pointerup",event=>{
        if(points.delete(event.pointerId) && !dragging && points.size===0){
            pointRay(event.clientX,event.clientY);
            focus(pick());
        }
    });
    canvas.addEventListener("pointercancel",event=>points.delete(event.pointerId));
    canvas.addEventListener("pointerleave",()=>{if(!points.size) showStory(null);});
    canvas.addEventListener("wheel",event=>{event.preventDefault();zoomBy(Math.exp(event.deltaY*.0012));},{ passive:false });
    canvas.addEventListener("keydown",event=>{
        const actions={ArrowLeft:()=>desiredYaw+=.17,ArrowRight:()=>desiredYaw-=.17,
            ArrowUp:()=>desiredTilt=Math.min(1.42,desiredTilt+.12),ArrowDown:()=>desiredTilt=Math.max(.05,desiredTilt-.12),
            "+":()=>zoomBy(.87),"-":()=>zoomBy(1.15),Escape:reset,Home:reset};
        const action=actions[event.key];
        if(action){event.preventDefault();action();}
    });
    document.getElementById("reset-island").addEventListener("click",reset);
    function resize(){
        camera.aspect=innerWidth/innerHeight;
        camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39/2))/Math.min(1,camera.aspect))),39,83);
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth,innerHeight);
        const reflectionWidth=lowPower?240:480;
        reflection.setSize(reflectionWidth,Math.round(reflectionWidth/Math.max(.45,camera.aspect)));
        paintSky();
    }
    window.addEventListener("resize",resize);
    resize();
    reset();
    zoom=desiredZoom;

    function animateWeather(){
        const snow=weather==="snow";
        const speed=snow?.075:weather==="drizzle"?.42:.73;
        if(rain.visible || snow){
            drops.forEach(([a,b,c],i)=>{
                const phase=1-((b+elapsed*speed*(.75+c*.34))%1);
                const x=(a-.5)*35 + (1-phase)*(snow?2.8:.9);
                const y=phase*16-3.4;
                const z=(c-.5)*28;
                if(snow){
                    flakesPositions.set([x+Math.sin(elapsed*.8+i)*.31,y,z],i*3);
                } else {
                    const length=weather==="drizzle"?.23:.51;
                    weatherPositions.set([x,y,z,x+.08,y-length,z+.027],i*6);
                }
            });
            (snow?flakeGeometry:dropGeometry).attributes.position.needsUpdate=true;
        }
        if(insects.visible){
            for(let i=0;i<33;i++){
                const z=Math.sin(i*1.52+elapsed*.19)*7;
                const x=riverCenter(z)+(i%2?1:-1)*(riverWidth(z)+.62+Math.cos(i+elapsed)*.81);
                insectPositions.set([x,.74+Math.sin(i*.47+elapsed*.83)*.49,z],i*3);
            }
            insectGeometry.attributes.position.needsUpdate=true;
            insects.material.opacity=.55+.22*Math.sin(elapsed*1.8);
        }
        let lightning=0;
        if(season==="summer" && weather==="rain" && elapsed>nextFlash){
            const age=elapsed-nextFlash;
            lightning=2.14*Math.exp(-age*18)+1.16*Math.exp(-Math.abs(age-.16)*59);
            if(age>.55) nextFlash=elapsed+9+rand()*12;
        }
        key.intensity=(isDay?1.52:1.15)+lightning;
    }
    let previous=0;
    let frameNumber=0;
    function frame(ms){
        requestAnimationFrame(frame);
        if(document.hidden || (lowPower && ms-previous<31)) return;
        const dt=Math.min(.06,(ms-previous)*.001);
        previous=ms;
        elapsed+=dt;
        const blend=1-Math.exp(-dt*9);
        yaw=THREE.MathUtils.lerp(yaw,desiredYaw,blend);
        tilt=THREE.MathUtils.lerp(tilt,desiredTilt,blend);
        zoom=THREE.MathUtils.lerp(zoom,desiredZoom,blend);
        target.lerp(destination,blend);
        camera.position.set(target.x+Math.sin(yaw)*Math.cos(tilt)*zoom,target.y+Math.sin(tilt)*zoom,target.z+Math.cos(yaw)*Math.cos(tilt)*zoom);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        waterUniforms.clock.value=elapsed;
        land.update(elapsed,dt);
        animateLife(elapsed,dt);
        animateWeather();
        const fraction=Math.max(0,1-(elapsed-startedAt)*3);
        buildings.strings.forEach((line,i)=>{
            const position=line.geometry.attributes.position;
            const next=.65+(i===vibrating?Math.sin(elapsed*71)*.033*fraction:0);
            if (Math.abs(position.getY(1)-next)>.00001){
                position.setY(1,next);
                position.needsUpdate=true;
            }
        });
        notes.forEach(note=>{
            if(!note.sprite.visible) return;
            note.age+=dt;
            note.sprite.position.y+=dt*.65;
            note.sprite.position.x+=dt*.18;
            note.sprite.material.opacity=Math.max(0,1-note.age*.62);
            note.sprite.visible=note.age<1.62;
        });
        if(frameNumber++ % (lowPower?6:4)===0) renderReflection();
        renderer.render(scene,camera);
        labels.forEach(({object,label})=>{
            object.getWorldPosition(scratch);
            scratch.y+=object.userData.labelHeight;
            scratch.project(camera);
            label.hidden=zoom<15||Math.abs(scratch.x)>.93||Math.abs(scratch.y)>.77||Math.abs(scratch.z)>1;
            if(!label.hidden){
                label.style.left=((scratch.x+1)*50)+"%";
                label.style.top=((1-scratch.y)*50)+"%";
            }
        });
        notice.hidden=true;
    }
    requestAnimationFrame(frame);
})();
