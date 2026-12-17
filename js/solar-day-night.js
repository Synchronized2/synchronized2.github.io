(function () {
    "use strict";
    const get = id => document.getElementById(id);
    const app = get("solarApp"), view = get("earthView"), stage = get("earthStage");
    const book = get("fieldBook"), card = get("observation"), house = get("house");
    const diagram = get("earthDiagram"), track = get("houseTrack");
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const rad = Math.PI / 180, east = 120 * rad, homeLat = 48 * rad, homeLon = 90 * rad;
    const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
    const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
    const observations = [
        { id: "bamboo", lat: 30.5, lon: 119.6, name: "竹林", place: "亚洲 · 江南", text: "竹子长得像树，却和小草是一家人。" },
        { id: "acacia", lat: -2.3, lon: 35, name: "金合欢", place: "非洲 · 东非草原", text: "树冠像一把大伞，长颈鹿能伸长脖子吃到嫩叶。" },
        { id: "canopy", lat: -3, lon: -62, name: "雨林树冠", place: "南美洲 · 亚马孙", text: "大树的枝叶连成绿色的屋顶，挡住了大半阳光。" }
    ];
    const found = new Set();
    const pointers = new Map();
    let globe, planet, restore, origin, inSun, transition, frame, dimensions;
    let yaw, pitch, spin, zoom, flight, lightMix;
    let lastControl, tapTarget;
    const renderSoon = () => {
        if (!frame && !view.hidden) frame = requestAnimationFrame(render);
    };

    // Draw the distant sky once per viewport, even on low-power devices.
    function stars() {
        const sky = get("starField"), ctx = sky.getContext("2d");
        const w = sky.width = app.clientWidth, h = sky.height = app.clientHeight;
        let seed = 703;
        const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < w * h / 560; i++) {
            const x = rnd() * w, y = rnd() * h, r = .34 + Math.pow(rnd(), 6) * .96;
            ctx.fillStyle = rnd() > .87 ? "#ffe2ab" : "#cce5ff";
            ctx.globalAlpha = rnd() * .74 + .2;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            if (r > 1.24) {
                ctx.globalAlpha *= .4;
                ctx.fillRect(x - 4, y - .45, 8, .9);
                ctx.fillRect(x - .45, y - 4, .9, 8);
            }
        }
    }
    stars();
    window.addEventListener("resize", stars);
    new ResizeObserver(renderSoon).observe(stage);

    function dismiss(focus = false) {
        if (card.hidden) return;
        card.hidden = true;
        renderSoon();
        if (focus) (lastControl?.offsetWidth ? lastControl : stage).focus({ preventScroll: true });
    }

    function showCard(item, source) {
        lastControl = source;
        get("plantTitle").textContent = item.name;
        get("region").textContent = item.place;
        get("plantText").textContent = item.text;
        get("illustration").src = item.image;
        card.hidden = false;
        renderSoon();
        if (source.matches(":focus-visible")) get("foldCard").focus({ preventScroll: true });
    }

    observations.forEach(item => {
        item.image = "images/" + item.id + ".svg";
        const pin = item.pin = document.createElement("button");
        pin.type = "button";
        pin.className = "plant";
        pin.dataset.plant = item.id;
        pin.setAttribute("aria-label", item.name);
        pin.innerHTML = '<img alt="" draggable="false" src="' + item.image + '"><span>' + item.name + '</span>';
        stage.append(pin);
        const badge = item.badge = document.createElement("button");
        badge.type = "button";
        badge.setAttribute("aria-label", "飞到" + item.place);
        badge.title = item.place;
        badge.innerHTML = '<img alt="" src="' + item.image + '">';
        book.append(badge);
        badge.addEventListener("click", () => {
            dismiss();
            moveTo(yaw + wrap(item.lon * rad - east + spin - yaw), item.lat * rad, spin, 1, 650);
        });
        pin.addEventListener("click", event => {
            if (event.detail && tapTarget !== pin) return;
            found.add(item.id);
            badge.classList.add("found");
            pin.classList.add("found");
            get("findCount").textContent = found.size === 3 ? "全部找到啦！" : "已发现 " + found.size + " / 3";
            showCard(item, pin);
        });
    });
    get("foldCard").onclick = () => dismiss(true);
    get("earthInfo").onclick = event => {
        showCard({ name: "地球", place: "离太阳第三近的行星", image: globe.maps.day.image.src,
            text: "地球自转一圈约一天，绕太阳一圈约一年。直径 " + planet.diameter + "，有一颗月亮。" }, event.currentTarget);
    };

    // On a unit sphere longitude increases eastwards. World +Y is the north pole.
    // The camera can orbit independently. Only spin changes a place's sunlight.
    function point(lat, lon) {
        const a = lon - east + spin;
        const y = Math.sin(lat), x = Math.cos(lat) * Math.sin(a), z = Math.cos(lat) * Math.cos(a);
        const depth = z * Math.cos(yaw) + x * Math.sin(yaw);
        return {
            light: -x,
            x: x * Math.cos(yaw) - z * Math.sin(yaw),
            y: depth * Math.sin(pitch) - y * Math.cos(pitch),
            visible: depth * Math.cos(pitch) + y * Math.sin(pitch) > .16
        };
    }

    function place(node, x, y) {
        node.style.left = x + "px";
        node.style.top = y + "px";
    }
    function showTime(p) {
        const dusk = Math.cos(homeLon - east + spin) > 0;
        const [phase, icon, title, text] = p.light > .065
            ? ["day", "☀", "白天", "阳光照到了小屋。"]
            : p.light < -.065
                ? ["night", "☾", "黑夜", "小屋转到了背光的一面。"]
                : ["twilight", "◒", "晨昏", dusk ? "太阳快落山了。" : "太阳快升起来了。"];
        if (get("explanation").textContent === text) return;
        view.dataset.phase = phase;
        get("phase").textContent = "小屋 · " + title;
        get("phaseIcon").textContent = icon;
        get("explanation").textContent = text;
    }
    // Keep the exits available while the first usable map is on its way.
    function refresh() {
        if (view.hidden) return;
        const { ready, complete, failed } = globe?.maps.status() ?? { ready: true, complete: true };
        get("earthLoad").hidden = complete;
        get("retryEarth").hidden = !failed;
        get("useDiagram").hidden = ready;
        get("earthLoadText").textContent = complete ? "" : !ready
            ? (failed ? "地球图片没能加载" : "正在加载海洋和陆地…")
            : (failed ? "部分细节未加载" : "正在加载地球细节…");
        view.classList.toggle("waiting-map", !ready);
        get("spaceCanvas").hidden = !ready || !globe;
        if (ready && stage.inert) {
            stage.inert = false;
            stage.focus({ preventScroll: true });
        }
        stage.inert = !ready;
        renderSoon();
    }
    get("retryEarth").onclick = () => globe.maps.retry();
    get("useDiagram").onclick = showDiagram;

    function render(now) {
        frame = 0;
        if (view.hidden || stage.inert) return;
        if (transition) {
            const { start, duration, from, to } = transition;
            const t = clamp((now - start) / duration, 0, 1);
            const k = t*t*(3-2*t);
            [yaw, pitch, spin, zoom, flight, lightMix] = from.map((v, i) => v + (to[i]-v)*k);
            if (t < 1) renderSoon();
            else {
                yaw = wrap(yaw);
                spin = wrap(spin);
                transition = null;
            }
        }
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        const compact = h <= 540 && w > h;
        const wide = w > 1000 && w/h > 1.5;
        const bottomCard = !compact && !wide && !card.hidden;
        const room = bottomCard ? Math.max(320, card.offsetHeight + 228) : wide ? 240 : 268;
        const base = compact ? Math.min(h-122, w*.46) : Math.min(w*.86, h-room, h*.72);
        const diameter = Math.max(60, base) * zoom * (.08 + .92 * flight);
        const cx = w/2 * (1 + origin.x * (1-flight));
        const offset = compact ? 9 : bottomCard && h < w*.86 + room + 50 ? 44 : 22;
        const cy = h/2 * (1 - origin.y * (1-flight)) - offset * flight;
        dimensions = { diameter };
        if (globe) globe.draw({ w, h, cx, cy, diameter, yaw, pitch, spin, lightMix });
        else {
            place(diagram, cx, cy);
            diagram.style.width = diameter + "px";
        }
        view.classList.toggle("far", zoom < .79);
        for (const item of observations) {
            const p = point(item.lat*rad, item.lon*rad);
            const x = cx + p.x*diameter/2, y = cy + p.y*diameter/2;
            item.pin.hidden = inSun || !p.visible || flight < .85 || x < 0 || x > w || y < 0 || y > h;
            if (!item.pin.hidden) {
                place(item.pin, x, y);
                item.pin.classList.toggle("edge", x > w - 116);
            }
        }
        if (!inSun) return;
        const home = point(homeLat, homeLon);
        const radius = diameter/2;
        // Draw the projected latitude parallel on which the house travels.
        const y0 = cy - Math.sin(homeLat)*Math.cos(pitch)*radius;
        const rx = radius*Math.cos(homeLat), ry = rx*Math.sin(pitch);
        place(track, cx, y0);
        track.style.width = 2*rx + "px";
        track.style.height = 2*ry + "px";
        place(house, cx + home.x*radius, cy + home.y*radius);
        house.hidden = !home.visible;
        showTime(home);
    }

    function moveTo(nextYaw, nextPitch, nextSpin, nextZoom, duration) {
        transition = {
            from: [yaw, pitch, spin, zoom, flight, lightMix],
            to: [nextYaw, nextPitch, nextSpin, nextZoom, 1, +inSun],
            start: performance.now(), duration: reduceMotion.matches ? 1 : duration
        };
        renderSoon();
    }
    function finishMove() {
        if (!transition) return;
        [yaw, pitch, spin, zoom, flight, lightMix] = transition.to;
        transition = null;
        renderSoon();
    }
    function setMode(sun, entering = false) {
        if (!entering && sun === inSun) return;
        if (!entering) finishMove();
        inSun = sun;
        dismiss();
        cancel();
        view.classList.toggle("sun-mode", sun);
        book.hidden = sun;
        get("explore").setAttribute("aria-pressed", String(!sun));
        get("dayNight").setAttribute("aria-pressed", String(sun));
        get("dayGuides").hidden = get("dayPanel").hidden = house.hidden = !sun;
        get("earthHint").textContent = sun ? "左右拖动，让小屋转过晨昏线" : "拖动地球，点一点发光的植物";
        if (sun) {
            // A high northern view keeps the same house visible for an entire rotation.
            moveTo(yaw + wrap(-yaw), globe ? 54*rad : Math.PI/2, spin, clamp(zoom,.75,1), 620);
        } else {
            moveTo(yaw, pitch, spin, zoom, entering ? 880 : 400);
        }
    }
    function showDiagram() {
        globe = null;
        get("spaceCanvas").hidden = true;
        diagram.hidden = false;
        get("explore").hidden = get("earthInfo").hidden = true;
        get("exitName").textContent = "返回";
        view.querySelector("h1").innerHTML = "地球 <small>二维图解</small>";
        yaw = 0;
        pitch = Math.PI/2;
        setMode(true, true);
        refresh();
    }
    function open(body, scene, source, onClose) {
        if (!view.hidden) return;
        planet = body;
        globe = scene;
        restore = onClose;
        origin = source || { x:0, y:0 };
        yaw = spin = lightMix = 0;
        pitch = 23*rad;
        flight = globe ? 0 : 1;
        zoom = 1;
        view.hidden = false;
        app.classList.add("on-earth");
        diagram.hidden = !!globe;
        get("earthInfo").hidden = get("explore").hidden = !globe;
        view.querySelector("h1").innerHTML = "地球 <small>EARTH</small>";
        get("exitName").textContent = "太阳系";
        if (globe) {
            setMode(false, true);
            refresh();
        } else showDiagram();
        (stage.inert ? get("earthExit") : stage).focus({ preventScroll:true });
    }
    function close() {
        cancel();
        dismiss();
        view.hidden = true;
        transition = null;
        app.classList.remove("on-earth");
        get("spaceCanvas").hidden = false;
        restore?.();
        (get("webglFallback").hidden ? planet?.indexButton : get("dayNightFallbackEntry"))?.focus({ preventScroll:true });
    }
    get("dayNightFallbackEntry").onclick = () => open();
    get("earthExit").onclick = close;
    get("explore").onclick = () => setMode(false);
    get("dayNight").onclick = () => setMode(true);
    get("stepEarth").onclick = () => {
        const next = (transition?.to[2] ?? spin) + Math.PI/6;
        moveTo(yaw + wrap(-yaw), globe ? 54*rad : Math.PI/2, next, transition?.to[3] ?? zoom, 380);
    };
    get("resetEarth").onclick = () => {
        dismiss();
        cancel();
        moveTo(yaw + wrap(-yaw), !globe ? Math.PI/2 : (inSun ? 54 : 23)*rad, spin + wrap(-spin), 1, 500);
    };

    function scale(factor) {
        finishMove();
        dismiss();
        zoom = clamp(zoom*factor, .62, inSun ? 1.1 : 2.65);
        renderSoon();
    }
    function turn(dx, dy) {
        finishMove();
        dismiss();
        if (inSun) spin = wrap(spin + dx);
        else {
            yaw = wrap(yaw - dx);
            pitch = clamp(pitch + dy, -1.52, 1.52);
        }
        renderSoon();
    }
    get("zoomIn").onclick = () => scale(1.23);
    get("zoomOut").onclick = () => scale(1/1.23);
    stage.addEventListener("wheel", e => {
        e.preventDefault();
        scale(Math.exp(-clamp(e.deltaY, -160, 160)*.002));
    }, { passive:false });
    function cancel() {
        tapTarget = null;
        for (const [id, p] of pointers) {
            if (p.target.hasPointerCapture(id)) p.target.releasePointerCapture(id);
        }
        pointers.clear();
    }
    stage.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        const target = e.target.closest("button") || stage;
        tapTarget = pointers.size ? null : target;
        pointers.set(e.pointerId, { target, x:e.clientX, y:e.clientY });
        target.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", e => {
        const p = pointers.get(e.pointerId);
        if (!p || !dimensions) return;
        const x = e.clientX, y = e.clientY, dx = x-p.x, dy = y-p.y;
        if (tapTarget && Math.hypot(dx,dy) < 5) return;
        tapTarget = null;
        if (pointers.size === 2) {
            const other = [...pointers.values()].find(item => item !== p);
            const distance = Math.hypot(p.x-other.x,p.y-other.y);
            if (distance > 8) scale(Math.hypot(x-other.x,y-other.y)/distance);
        } else if (pointers.size === 1) {
            const speed = (inSun ? 4.2 : 3) / dimensions.diameter;
            turn(dx*speed, dy*speed);
        }
        p.x = x;
        p.y = y;
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        stage.addEventListener(type, e => {
            if (type === "pointercancel") tapTarget = null;
            pointers.delete(e.pointerId);
        });
    }
    window.addEventListener("blur", cancel);
    view.addEventListener("keydown", e => {
        if (e.key === "Escape") {
            if (!card.hidden) dismiss(true);
            else if (inSun && globe) setMode(false);
            else close();
        } else if (e.key === "+" || e.key === "=") scale(1.2);
        else if (e.key === "-") scale(1/1.2);
        else if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            turn(({ArrowLeft:-1, ArrowRight:1}[e.key] || 0)*Math.PI/6,
                ({ArrowUp:-1, ArrowDown:1}[e.key] || 0)*Math.PI/12);
        }
    });

    function createGlobe(THREE, renderer, maps) {
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 12);
        const space = new THREE.Scene();
        const sphere = new THREE.SphereGeometry(1, 128, 80);
        const material = new THREE.ShaderMaterial({
            uniforms: {
                surface: { value: maps.day },
                clouds: { value: maps.clouds },
                cities: { value: maps.night },
                experiment: { value: 0 }
            },
            vertexShader: /* glsl */ `
                varying vec2 vUv;
                varying vec3 eye;
                varying vec3 world;
                void main() {
                    vUv = uv;
                    world = mat3(modelMatrix) * normal;
                    eye = normalMatrix * normal;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
            fragmentShader: /* glsl */ `
                uniform sampler2D surface, clouds, cities;
                uniform float experiment;
                varying vec2 vUv;
                varying vec3 eye;
                varying vec3 world;
                void main() {
                    vec3 n = normalize(eye);
                    float rim = 1.0 - max(0., n.z);
                    vec3 land = texture2D(surface, vUv).rgb;
                    float ocean = smoothstep(.005,.055, land.b-land.g);
                    vec3 water = land * vec3(.42,1.42,1.94) + vec3(.002,.036,.12);
                    vec3 base = mix(land * vec3(1.04,1.18,1.10), water, ocean);
                    float cloud = pow(texture2D(clouds,vUv).r,.62);
                    float shadow = texture2D(clouds,vUv+vec2(-.0016,.002)).r;
                    base = mix(base*(1.0-shadow*.36),vec3(.93,.98,1.),cloud*.75);
                    float key = dot(n,normalize(vec3(-.55,.38,.76)));
                    // A softer fill for browsing, physically fixed parallel rays for the experiment.
                    float light = mix(key,-normalize(world).x,experiment);
                    float daylight = mix(smoothstep(-.62,.34,light),smoothstep(-.075,.075,light),experiment);
                    vec3 day = base*(.58+.62*max(0.,light)) + vec3(.002,.006,.012);
                    float spec = pow(max(0.,dot(n,normalize(vec3(-.3,.24,.94)))),32.);
                    day += ocean*spec*vec3(.08,.15,.19)*(1.-cloud)*(1.-experiment);
                    vec3 night = base*vec3(.032,.042,.099)+vec3(.002,.005,.022);
                    night += texture2D(cities,vUv).rgb*vec3(1.6,1.08,.64);
                    vec3 color = mix(night,day,daylight);
                    color += vec3(.08,.42,.88)*pow(rim,2.7)*(.25+.75*daylight);
                    color += vec3(.45,.83,1.)*pow(rim,9.)*(.18+.82*daylight);
                    float line = 1. - smoothstep(.001,.008,abs(light));
                    color += experiment * line * vec3(.87,.52,.13);
                    gl_FragColor = vec4(color,1.);
                    #include <encodings_fragment>
                }`
        });
        const ball = new THREE.Mesh(sphere, material);
        space.add(ball);
        const halo = new THREE.Mesh(sphere, new THREE.ShaderMaterial({
            transparent: true, side: THREE.BackSide, depthWrite: false,
            vertexShader: /* glsl */ `
                varying vec3 eye;
                void main() {
                    eye = normalMatrix * normal;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
            fragmentShader: /* glsl */ `
                varying vec3 eye;
                void main() {
                    float d = max(0.,length(normalize(eye).xy)*1.15-1.);
                    float haze = .55*exp(-d*96.)+.22*exp(-d*25.);
                    gl_FragColor = vec4(.23,.64,1.,haze);
                }`
        }));
        halo.scale.setScalar(1.15);
        space.add(halo);
        let width, height;
        return {
            maps,
            draw({ w, h, cx, cy, diameter, yaw, pitch, spin, lightMix }) {
                const ratio = Math.min(devicePixelRatio, w < 760 ? 2 : 1.5);
                if (width !== w || height !== h || renderer.getPixelRatio() !== ratio) {
                    width = w;
                    height = h;
                    renderer.setPixelRatio(ratio);
                    renderer.setSize(w, h, false);
                }
                const units = 2/diameter;
                camera.left = -cx*units;
                camera.right = (w-cx)*units;
                camera.top = cy*units;
                camera.bottom = (cy-h)*units;
                camera.position.setFromSphericalCoords(4, Math.PI/2-pitch, yaw);
                camera.lookAt(0,0,0);
                camera.updateProjectionMatrix();
                ball.rotation.y = spin-east-Math.PI/2;
                material.uniforms.experiment.value = lightMix;
                renderer.render(space, camera);
            }
        };
    }
    window.solarEarth = { get active() { return !view.hidden; }, open, createGlobe, showDiagram, refresh };
}());
