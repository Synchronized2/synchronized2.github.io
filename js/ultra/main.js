import { chapters, heroes } from "./chapters.js";
import { createBook } from "./book.js";
import { createPopUp } from "./popup.js";

const id = name => document.getElementById(name);
const canvas = id("book");
const archive = id("archive");
const startup = id("startup");
const modelControls = id("model-controls");
const contents = id("contents");
const toc = id("toc");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const state = { scale: 1, yaw: 0, pose: 1, paused: false, special: -1 };
let book, popup, renderer, scene, camera, ray, pointer, stars;
let current = -1;
let cover = 0;
let turn;
let queued = null;
let elapsed = 0;
let previousTime = 0;
let specialStart = -1;
let poseTime = 0;
let reveal = 0;
let auto = false;
let autoAt = Infinity;
let sound = false;
let audio;
let cameraYaw = .20, cameraTilt = .87, cameraZoom = 1;
let viewYaw = cameraYaw, viewTilt = cameraTilt, viewZoom = cameraZoom;
let aspect = 1;
let focusX = 0;
let pointerTilt = 0;
let drag;
let pageTap;
let failed3D = false;

function playSound(type) {
    if (!sound || !window.AudioContext) return;
    try {
        audio ||= new AudioContext();
        if (audio.state === "suspended") audio.resume().catch(() => {});
        if (audio.state !== "running") return;
        const at = audio.currentTime;
        const seconds = type === "energy" ? .62 : type === "open" ? .27 : .17;
        const envelope = audio.createGain();
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(type === "energy" ? .12 : .16, at + .037);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + seconds);
        envelope.connect(audio.destination);
        if (type === "energy") {
            const tone = audio.createOscillator();
            tone.type = "triangle";
            tone.frequency.setValueAtTime(166, at);
            tone.frequency.exponentialRampToValueAtTime(770, at + .45);
            tone.connect(envelope);
            tone.start(at);
            tone.stop(at + seconds);
        } else {
            const noise = audio.createBuffer(1, Math.ceil(seconds * audio.sampleRate), audio.sampleRate);
            const data = noise.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = (2 * Math.random() - 1) * Math.sin(Math.PI * i / data.length);
            const source = audio.createBufferSource();
            const filter = audio.createBiquadFilter();
            source.buffer = noise;
            filter.type = "bandpass";
            filter.frequency.value = type === "open" ? 470 : 1350;
            source.connect(filter).connect(envelope);
            source.start(at);
        }
    } catch {
        // Reading remains available on devices without Web Audio.
    }
}

function updateNavigation() {
    id("previous").disabled = current < 0 && !turn;
    id("next").disabled = current === chapters.length - 1 && !turn;
    id("page-number").textContent = current < 0 ? "封面" : (current + 1) + " / " + chapters.length;
    for (const button of toc.querySelectorAll("button")) {
        button.setAttribute("aria-current", Number(button.dataset.chapter) === current ? "page" : "false");
    }
}

function feedback(message) {
    id("feedback").textContent = message;
}

function addButton(parent, label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onClick);
    parent.appendChild(button);
    return button;
}

function updatePage() {
    const opened = current >= 0;
    id("reading").hidden = !opened;
    id("intro").hidden = opened;
    updateNavigation();
    if (!opened) return;
    const chapter = chapters[current];
    const hero = heroes[chapter.hero];
    id("chapter-title").textContent = hero ? hero.name + " · " + chapter.title : chapter.title;
    id("chapter-copy").textContent = chapter.text;
    id("source").hidden = !hero;
    if (hero) id("source").href = hero.source;
    const stats = id("hero-stats");
    stats.replaceChildren();
    const values = hero ? [...hero.stats, ["代表招式",hero.skill]] :
        chapter.theme === "compare" ? Object.values(heroes).map(person=>[person.name,person.stats[0][1]]) : [];
    values.forEach(([key,value])=>{
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const desc = document.createElement("dd");
        term.textContent = key;
        desc.textContent = value;
        row.append(term,desc);
        stats.appendChild(row);
    });
    modelControls.hidden = !hero || failed3D;
    const forms = id("forms");
    forms.replaceChildren();
    forms.hidden = !chapter.forms;
    if (chapter.forms) {
        hero.forms.forEach(([name,,,description],index)=>{
            const button = addButton(forms,name,()=>{
                popup?.form(index);
                state.pose = [1,3,2][index];
                updatePoseLabel();
                for (const item of forms.querySelectorAll("button")) item.setAttribute("aria-pressed",String(item===button));
                feedback((failed3D ? "" : "展示配色 · ") + name + "。" + description);
            });
            button.setAttribute("aria-pressed",String(index===0));
        });
    }
    const quiz = id("quiz");
    quiz.replaceChildren();
    quiz.hidden = chapter.theme !== "quiz";
    if (!quiz.hidden) {
        Object.entries(heroes).forEach(([key,heroData])=>addButton(quiz,heroData.name,()=>{
            feedback(key==="ginga" ? "答对了。银河的身高是 micro～∞。" : "再翻一翻人物档案，留意身高栏。");
        }));
    }
    feedback(!failed3D && chapter.forms ? "当前为原创展示体配色。选择形态查看说明。" : "");
}

function updatePoseLabel() {
    id("pose").textContent = ["姿势 · 站立","姿势 · 待机","姿势 · 战斗","姿势 · 飞行","姿势 · 胜利"][state.pose];
    id("model-pause").setAttribute("aria-pressed",String(state.paused));
}

function setContents(open) {
    toc.hidden = !open;
    contents.setAttribute("aria-expanded",String(open));
}

function enterChapter(index) {
    current = index;
    state.yaw = 0;
    state.scale = 1;
    state.pose = 1;
    state.paused = false;
    state.special = -1;
    specialStart = -1;
    updatePoseLabel();
    if (index >= 0) {
        book?.spread(index);
        popup?.build(index);
    }
    updatePage();
}

function navigate(index) {
    clearTimeout(pageTap);
    index = clamp(index, -1, chapters.length - 1);
    setContents(false);
    if (turn) {
        queued = index;
        return;
    }
    if (index === current) return;
    if (!book || reduced) {
        enterChapter(index);
        cover = index < 0 ? 0 : 1;
        reveal = cover;
        book?.opening(cover);
        if (book) popup.animate(poseTime,reveal,state);
        autoAt = elapsed + 6;
        return;
    }
    turn = { from: current, to: index, progress: 0, corner: 0, start: elapsed, duration: .94, committed: false };
    playSound(current < 0 || index < 0 ? "open" : "page");
    if (current < 0) id("intro").hidden = true;
}

function step(direction) {
    const base = queued ?? turn?.to ?? current;
    navigate(base + direction);
}

function frameTurn() {
    if (!turn) return;
    if (!turn.dragging) {
        const fraction = clamp((elapsed-turn.start)/turn.duration,0,1);
        turn.progress = lerp(turn.startProgress ?? 0,turn.cancel ? 0 : 1,ease(fraction));
    }
    const p = turn.progress;
    if (turn.from < 0) {
        cover = ease(p/.78);
        if (p>.76 && !turn.committed) {
            enterChapter(turn.to);
            turn.committed = true;
        }
        reveal = ease((p-.76)/.24);
    } else if (turn.to < 0) {
        cover = 1-ease((p-.25)/.75);
        reveal = 1-ease(p/.24);
    } else if (p < .16) {
        if (turn.sheetActive) {
            book.spread(turn.from);
            turn.sheetActive = false;
        }
        reveal = 1-ease(p/.15);
    } else if (p < .77) {
        if (!turn.sheetActive) {
            book.start(turn.from,turn.to);
            turn.sheetActive = true;
        }
        const page = ease((p-.16)/.61);
        book.bend(turn.to > turn.from ? page : 1-page,turn.corner);
        reveal = 0;
    } else {
        if (!turn.committed) {
            enterChapter(turn.to);
            turn.committed = true;
        }
        reveal = ease((p-.77)/.23);
    }
    book.opening(cover);
    if (!turn.dragging && ((turn.cancel && p<=0) || (!turn.cancel && p>=1))) {
        const finished = turn;
        turn = null;
        if (finished.cancel) {
            reveal = 1;
        } else if (!finished.committed) {
            enterChapter(finished.to);
        }
        autoAt = elapsed + 6;
        if (queued !== null) {
            const index = queued;
            queued = null;
            navigate(index);
        }
    }
}

function resetView() {
    viewYaw = .20;
    viewTilt = .87;
    viewZoom = 1;
    state.yaw = 0;
    state.scale = 1;
}

function interaction(x,y) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((x-bounds.left)/bounds.width*2-1,1-(y-bounds.top)/bounds.height*2);
    ray.setFromCamera(pointer,camera);
    if (current < 0) return ray.intersectObject(book.cover).length ? "cover" : "orbit";
    const figures = popup.targets().filter(item=>item.visible);
    if (ray.intersectObjects(figures,true).length) return "hero";
    const side = ray.intersectObjects([book.left,book.right]).at(0)?.object;
    return side === book.left ? "left" : side === book.right ? "right" : "orbit";
}

function readHotspot() {
    const hero = heroes[chapters[current]?.hero];
    if (hero) feedback(hero.hotspot+"。"+hero.detail);
}

function setupPointer() {
    const pointers = new Map();
    let pinchHero = false;
    canvas.addEventListener("pointerdown",event=>{
        if (event.button!==0 && event.button!==2) return;
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, [event.clientX,event.clientY]);
        if (pointers.size>1) {
            pinchHero = drag?.kind === "hero" && !turn;
            if (turn?.dragging) finishDrag(false);
            drag = null;
            return;
        }
        if (turn) return;
        const kind = event.button===2 ? "orbit" : interaction(event.clientX,event.clientY);
        drag = { kind, x:event.clientX, y:event.clientY, lastX:event.clientX, lastY:event.clientY, time:performance.now(), velocity:0, moved:false };
    });
    canvas.addEventListener("pointermove",event=>{
        const bounds=canvas.getBoundingClientRect();
        pointerTilt=clamp((event.clientX-bounds.left)/bounds.width-.5,-.5,.5);
        if (pointers.has(event.pointerId)) {
            const [x,y]=pointers.get(event.pointerId);
            pointers.set(event.pointerId,[event.clientX,event.clientY]);
            if (pointers.size>1) {
                const [otherX,otherY]=[...pointers.entries()].find(([key])=>key!==event.pointerId)[1];
                const before=Math.hypot(x-otherX,y-otherY);
                const next=Math.hypot(event.clientX-otherX,event.clientY-otherY);
                if(before>6 && next>6) {
                    if(pinchHero) state.scale=clamp(state.scale*next/before,.74,1.36);
                    else viewZoom=clamp(viewZoom*next/before,.78,1.9);
                }
                return;
            }
        }
        if (!drag || !pointers.has(event.pointerId)) return;
        const dx=event.clientX-drag.x;
        const dy=event.clientY-drag.y;
        if (!drag.moved && Math.hypot(dx,dy)<5) return;
        drag.moved = true;
        const deltaX=event.clientX-drag.lastX;
        const deltaY=event.clientY-drag.lastY;
        const now=performance.now();
        drag.velocity=lerp(drag.velocity,deltaX/Math.max(8,now-drag.time),.52);
        drag.time=now;
        drag.lastX=event.clientX;
        drag.lastY=event.clientY;
        if (drag.kind==="hero") {
            state.yaw += deltaX*.016;
        } else if (drag.kind==="orbit") {
            viewYaw=clamp(viewYaw-deltaX*.008,-.82,.82);
            viewTilt=clamp(viewTilt+deltaY*.006,.48,1.41);
        } else if (drag.kind==="cover") {
            if (Math.abs(dx)>20) navigate(0);
        } else {
            const direction=drag.kind==="right"?1:-1;
            const index=current+direction;
            if (index<0 || index>=chapters.length || reduced) return;
            if (!turn && -dx*direction>4) {
                turn={from:current,to:index,progress:0,corner:0,dragging:true,committed:false};
            }
            if (turn?.dragging) {
                turn.progress=clamp((-dx*direction)/(bounds.width*.52),0,.755);
                turn.corner=clamp((drag.y-bounds.top)/bounds.height*2-1,-1,1);
            }
        }
    });
    canvas.addEventListener("pointerup",event=>{
        pointers.delete(event.pointerId);
        if (!drag || pointers.size) return;
        if (turn?.dragging) {
            const direction = Math.sign(turn.to-turn.from);
            const fast=performance.now()-drag.time<90 && -drag.velocity*direction>.36;
            finishDrag(turn.progress>.28 || (turn.progress>.07 && fast));
        } else if (!turn && !drag.moved) {
            if (drag.kind==="cover") navigate(0);
            else if (drag.kind==="hero") readHotspot();
            else if (drag.kind==="left" || drag.kind==="right") {
                const direction=drag.kind==="left"?-1:1;
                clearTimeout(pageTap);
                pageTap=setTimeout(()=>step(direction),300);
            }
        } else if (!turn && reduced && drag.moved && Math.abs(event.clientX-drag.x)>32 &&
            (drag.kind==="left" || drag.kind==="right")) {
            step(event.clientX<drag.x ? 1 : -1);
        }
        drag=null;
    });
    function finishDrag(commit) {
        turn.dragging = false;
        turn.startProgress = turn.progress;
        turn.start = elapsed;
        turn.cancel = !commit;
        turn.duration = commit ? Math.max(.24,.75*(1-turn.progress)) : .26;
        if (commit) playSound("page");
    }
    canvas.addEventListener("pointercancel",event=>{
        pointers.delete(event.pointerId);
        if (turn?.dragging) finishDrag(false);
        drag=null;
    });
    canvas.addEventListener("pointerleave",()=>{pointerTilt=0;});
    canvas.addEventListener("contextmenu",event=>event.preventDefault());
    canvas.addEventListener("dblclick",()=>{
        clearTimeout(pageTap);
        resetView();
    });
    canvas.addEventListener("wheel",event=>{
        event.preventDefault();
        const factor=Math.exp(-clamp(event.deltaY,-150,150)*.0014);
        if (!turn && interaction(event.clientX,event.clientY)==="hero") state.scale=clamp(state.scale*factor,.74,1.36);
        else viewZoom=clamp(viewZoom*factor,.78,1.9);
    },{passive:false});
}

function init() {
    const THREE = window.THREE;
    if (!THREE) throw new Error("Three.js unavailable");
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.19;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35,1,.08,90);
    ray = new THREE.Raycaster();
    pointer = new THREE.Vector2();
    scene.add(new THREE.HemisphereLight(0xd6e8ff,0x303657,1.72));
    const key = new THREE.DirectionalLight(0xffe2c9,2.5);
    key.position.set(-4,10,7);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(1024);
    Object.assign(key.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.4,far:28});
    key.shadow.normalBias=.035;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x598aff,1.45);
    rim.position.set(8,5,-5);
    scene.add(rim);
    const pink = new THREE.PointLight(0xb73a6e,.82,25);
    pink.position.set(-7,3,-2);
    scene.add(pink);

    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(40,27),new THREE.ShadowMaterial({opacity:.24}));
    backdrop.rotation.x = -Math.PI / 2;
    backdrop.position.y = -.13;
    backdrop.receiveShadow = true;
    scene.add(backdrop);
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(630);
    for(let i=0;i<positions.length;i+=3){
        positions[i]=Math.sin(i*31.375)*22;
        positions[i+1]=.16+(i*23%311)*.043;
        positions[i+2]=-5-(i*47%220)*.13;
    }
    geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
    stars = new THREE.Points(geometry,new THREE.PointsMaterial({color:0xa6cbf8,size:.044,transparent:true,opacity:.67,depthWrite:false}));
    scene.add(stars);
    book=createBook(THREE,chapters,heroes);
    scene.add(book.root);
    popup=createPopUp(THREE,book.root,book.surface,chapters,heroes);
    popup.build(0);
    setupPointer();
    const resize = () => {
        const bounds=canvas.getBoundingClientRect();
        aspect=bounds.width/Math.max(1,bounds.height);
        camera.aspect=aspect;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1,aspect<1?1.10:1.55));
        renderer.setSize(bounds.width,bounds.height,false);
        camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(canvas);
    resize();
    canvas.addEventListener("webglcontextlost",event=>{
        event.preventDefault();
        startup.textContent="正在恢复 3D 渲染…";
        startup.hidden=false;
    });
    requestAnimationFrame(renderFrame);
}

function renderFrame(ms) {
    try {
        render(ms);
        requestAnimationFrame(renderFrame);
    } catch (error) {
        useTextMode(error);
    }
}

function render(ms) {
    if (document.hidden || renderer.getContext().isContextLost()) return;
    const dt=Math.min(.045,(ms-(previousTime || ms))*.001);
    previousTime=ms;
    elapsed+=dt;
    if (!state.paused && !reduced) poseTime+=dt;
    if (auto && !turn && elapsed>autoAt) navigate(current===chapters.length-1?-1:current+1);
    frameTurn();
    if (specialStart>=0) {
        state.special=clamp((elapsed-specialStart)/1.65,0,1);
        if(state.special===1){ state.special=-1; specialStart=-1; }
    }
    popup.animate(poseTime,reveal,state);
    if (!reduced) stars.rotation.y=elapsed*.008;
    book.root.rotation.z = reduced?0 : lerp(book.root.rotation.z,pointerTilt*.065*(1-cover),dt*6);
    book.coverMaterial.emissiveIntensity=.20 + (reduced?0:(1-cover)*Math.sin(elapsed*1.6)*.075);
    const blend=reduced?1:1-Math.exp(-dt*7);
    cameraYaw=lerp(cameraYaw,viewYaw,blend);
    cameraTilt=lerp(cameraTilt,viewTilt,blend);
    cameraZoom=lerp(cameraZoom,viewZoom,blend);
    const desktop=aspect>1.12;
    focusX=lerp(focusX,(1-cover)*(desktop?-1.85:1.8),blend);
    const radius=(Math.max(11.7,13.4 / Math.max(.55,aspect)) + (1-cover)*(desktop?2.6:-1.45))/cameraZoom;
    const lookY=desktop ? .50 : lerp(1.32,.85,cover);
    camera.position.set(focusX+Math.sin(cameraYaw)*Math.cos(cameraTilt)*radius,
        lookY+Math.sin(cameraTilt)*radius,Math.cos(cameraYaw)*Math.cos(cameraTilt)*radius);
    camera.lookAt(focusX,lookY,0);
    renderer.render(scene,camera);
    startup.hidden=true;
}

chapters.forEach((chapter,index)=>{
    const button=addButton(toc,String(index+1).padStart(2,"0")+" · "+chapter.title,()=>navigate(index));
    button.dataset.chapter=index;
});
addButton(toc,"返回封面",()=>navigate(-1)).dataset.chapter=-1;
contents.addEventListener("click",()=>setContents(toc.hidden));
id("open").addEventListener("click",()=>navigate(0));
id("previous").addEventListener("click",()=>step(-1));
id("next").addEventListener("click",()=>step(1));
id("reset-camera").addEventListener("click",resetView);
id("immersive").addEventListener("click",()=>{
    const enabled=archive.classList.toggle("immersive");
    id("immersive").setAttribute("aria-pressed",String(enabled));
});
id("auto").addEventListener("click",()=>{
    auto=!auto;
    id("auto").setAttribute("aria-pressed",String(auto));
    autoAt=elapsed+2;
    if (auto && current<0) navigate(0);
});
id("sound").addEventListener("click",()=>{
    sound=!sound;
    id("sound").setAttribute("aria-pressed",String(sound));
    if(sound) playSound("page");
});
id("pose").addEventListener("click",()=>{
    if(turn) return;
    state.pose=(state.pose+1)%5;
    updatePoseLabel();
});
id("model-pause").addEventListener("click",()=>{
    state.paused=!state.paused;
    updatePoseLabel();
});
id("hotspot").addEventListener("click",readHotspot);
id("special").addEventListener("click",()=>{
    if(turn || !chapters[current]?.hero) return;
    specialStart=elapsed;
    playSound("energy");
    feedback(heroes[chapters[current].hero].skill+" · 能量示意");
});
window.addEventListener("keydown",event=>{
    if(event.key==="Escape"){ setContents(false); resetView(); return; }
    if(event.altKey || event.metaKey || event.ctrlKey) return;
    if(event.key==="ArrowRight" || event.key==="ArrowLeft"){
        event.preventDefault();
        step(event.key==="ArrowRight"?1:-1);
    } else if(event.key==="Home" && event.target===canvas){
        event.preventDefault();
        resetView();
    }
});

function useTextMode(error) {
    console.warn("Ultra archive 3D",error);
    const chapter = turn?.to ?? current;
    turn = undefined;
    failed3D=true;
    book=undefined;
    popup=undefined;
    renderer?.dispose();
    archive.classList.add("no-webgl");
    startup.hidden=false;
    id("auto").disabled = id("immersive").disabled = id("reset-camera").disabled = true;
    startup.textContent="3D 场景暂时不可用。可从目录进入文字阅读。";
    enterChapter(chapter);
}

updatePage();
try {
    init();
} catch (error) {
    useTextMode(error);
}
