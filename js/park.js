import { buildPark, rides } from "./park-models.js";
import { buildEnvironment } from "./park-environment.js";

const byId = id => document.getElementById(id);
const canvas = byId("park-view");
const status = byId("park-status");
const message = byId("park-status-text");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
byId("park-reload").addEventListener("click", () => location.reload());

function showFailure(error) {
    console.warn("Park rendering", error);
    status.classList.add("failed");
    status.hidden = false;
    message.textContent = "游乐岛暂时无法加载。请检查网络连接和浏览器的 WebGL 支持后重试。";
    byId("park-reload").hidden = false;
}

function start(THREE) {
    if (!THREE) throw new Error("Three.js unavailable");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.19;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(43, 1, .12, 1200);
    const environment = buildEnvironment(THREE, scene);
    const park = buildPark(THREE, scene);
    const labels = byId("park-labels");
    const dock = byId("park-dock");
    const home = byId("park-home");
    const ticket = byId("park-ticket");
    const ridingBar = byId("park-riding");
    const cameraButton = byId("park-camera");
    const drivingPad = byId("park-drive");
    const hint = byId("park-hint");
    const { clamp } = THREE.MathUtils;
    const pointers = new Map();
    const keys = new Set();
    const touchDrive = new Map();
    const controls = {};
    const projection = new THREE.Vector3();
    const ray = new THREE.Raycaster();
    const cursor = new THREE.Vector2();
    const focus = new THREE.Vector3(0, 8, 3);
    const target = new THREE.Vector3();
    const eye = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const orientation = new THREE.Quaternion();
    let selected = null;
    let riding = false;
    let outside = false;
    let yaw = .37;
    let incline = .51;
    let zoom = 1;
    let width = 1;
    let height = 1;
    let elapsed = 0;
    let previous = 0;
    let firstFrame = true;

    function addControl(parent, label, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", action);
        parent.append(button);
        return button;
    }

    function resetCamera() {
        yaw = .37;
        incline = .51;
        zoom = 1;
    }

    function updateControls() {
        const data = rides[selected];
        home.setAttribute("aria-pressed", String(!selected));
        for (const [key, buttons] of Object.entries(controls)) {
            buttons.dockButton.setAttribute("aria-pressed", String(key === selected));
            buttons.marker.setAttribute("aria-pressed", String(key === selected));
        }
        labels.hidden = riding;
        dock.hidden = riding;
        ticket.hidden = riding || !data;
        ridingBar.hidden = !riding;
        cameraButton.textContent = outside ? "乘坐视角" : "外景视角";
        cameraButton.setAttribute("aria-pressed", String(outside));
        drivingPad.hidden = !riding || selected !== "bumper";
        hint.textContent = hint.dataset.base;
        if (data) {
            ticket.style.setProperty("--ride-color", data.color);
            byId("park-ride-kind").textContent = data.kind;
            byId("park-ride-title").textContent = data.title;
            byId("park-ride-copy").textContent = data.copy;
            byId("park-riding-title").textContent = data.title;
        }
    }

    function choose(key) {
        if (riding) return;
        if (key !== selected) {
            zoom = 1;
            incline = key ? .37 : .51;
        }
        selected = key;
        if (!key) resetCamera();
        updateControls();
    }

    function board() {
        if (!selected || riding) return;
        riding = true;
        outside = reduced;
        controls[selected].dockButton.dataset.visited = "";
        updateControls();
        byId("park-leave").focus({ preventScroll: true });
    }

    function leave() {
        if (!riding) return;
        riding = false;
        keys.clear();
        touchDrive.clear();
        updateControls();
        byId("park-board").focus({ preventScroll: true });
    }

    for (const [key, data] of Object.entries(rides)) {
        const dockButton = addControl(dock, data.short, () => choose(key));
        const marker = addControl(labels, data.short, () => choose(key));
        marker.className = "park-marker";
        controls[key] = { marker, dockButton };
    }
    hint.dataset.base = hint.textContent;
    home.addEventListener("click", () => choose(null));
    byId("park-close").addEventListener("click", () => {
        choose(null);
        home.focus({ preventScroll: true });
    });
    byId("park-board").addEventListener("click", board);
    byId("park-leave").addEventListener("click", leave);
    cameraButton.addEventListener("click", () => {
        outside = !outside;
        updateControls();
    });
    const weatherButtons = document.querySelectorAll("[data-weather]");
    for (const button of weatherButtons) {
        button.addEventListener("click", () => {
            environment.weather(button.dataset.weather);
            weatherButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        });
    }

    const keyActions = {
        ArrowUp: "forward", KeyW: "forward", ArrowDown: "back", KeyS: "back",
        ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right"
    };
    function driveInput() {
        const held = [...Array.from(keys, code => keyActions[code]), ...touchDrive.values()];
        return { forward: held.includes("forward"), back: held.includes("back"), left: held.includes("left"), right: held.includes("right") };
    }
    window.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (riding) leave();
            else choose(null);
            return;
        }
        const action = keyActions[event.code];
        if (riding && selected === "bumper" && action && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            keys.add(event.code);
        }
    });
    window.addEventListener("keyup", event => keys.delete(event.code));
    window.addEventListener("blur", () => {
        keys.clear();
        touchDrive.clear();
        pointers.clear();
    });
    for (const button of drivingPad.querySelectorAll("button")) {
        button.addEventListener("pointerdown", event => {
            button.setPointerCapture(event.pointerId);
            touchDrive.set(event.pointerId, button.dataset.drive);
        });
        for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
            button.addEventListener(name, event => touchDrive.delete(event.pointerId));
        }
    }

    function clickScene(event) {
        const bounds = canvas.getBoundingClientRect();
        cursor.set((event.clientX - bounds.left) / width * 2 - 1, 1 - (event.clientY - bounds.top) / height * 2);
        ray.setFromCamera(cursor, camera);
        const hit = ray.intersectObjects(park.pickables, true)[0];
        let object = hit?.object;
        while (object && !object.userData.ride) object = object.parent;
        if (object) choose(object.userData.ride);
    }

    canvas.addEventListener("pointerdown", event => {
        if ((riding && !outside) || event.button !== 0) return;
        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, distance: 0, tap: pointers.size === 0 });
        if (pointers.size > 1) pointers.forEach(pointer => { pointer.tap = false; });
    });
    canvas.addEventListener("pointermove", event => {
        const pointer = pointers.get(event.pointerId);
        if (!pointer) return;
        const { clientX: x, clientY: y } = event;
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
        pointer.distance += Math.hypot(dx, dy);
        if (other) {
            const oldGap = Math.hypot(pointer.x - other.x, pointer.y - other.y);
            const newGap = Math.hypot(x - other.x, y - other.y);
            if (oldGap > 8 && newGap > 8) zoom = clamp(zoom * oldGap / newGap, .55, 2.05);
        } else if (pointer.distance > 4) {
            yaw -= dx * .006;
            incline = clamp(incline + dy * .005, .12, 1.34);
        }
        pointer.x = x;
        pointer.y = y;
    });
    canvas.addEventListener("pointerup", event => {
        const pointer = pointers.get(event.pointerId);
        pointers.delete(event.pointerId);
        if (!riding && pointer?.tap && pointer.distance <= 4) clickScene(event);
    });
    for (const type of ["pointercancel", "lostpointercapture"]) {
        canvas.addEventListener(type, event => pointers.delete(event.pointerId));
    }
    canvas.addEventListener("wheel", event => {
        if (riding && !outside) return;
        event.preventDefault();
        const magnitude = event.deltaMode === 1 ? 15 : event.deltaMode === 2 ? height : 1;
        zoom = clamp(zoom * Math.exp(clamp(event.deltaY * magnitude, -130, 130) * .0019), .55, 2.05);
    }, { passive: false });

    function resize() {
        width = Math.max(1, canvas.clientWidth);
        height = Math.max(1, canvas.clientHeight);
        camera.aspect = width / height;
        camera.fov = camera.aspect < .85 ? 52 : 43;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 700 ? 1.35 : 1.55));
        renderer.setSize(width, height, false);
    }
    new ResizeObserver(resize).observe(canvas);
    resize();
    updateControls();

    function updateCamera(dt) {
        const ride = park.attractions[selected];
        const data = rides[selected];
        if (ride && riding && !outside) {
            ride.view.getWorldPosition(eye);
            ride.view.getWorldQuaternion(orientation);
            direction.set(0, selected === "coast" ? -.03 : -.16, 1).applyQuaternion(orientation);
            ahead.copy(eye).addScaledVector(direction, 22);
        } else {
            const radius = (data ? data.size * 1.39 : 164) * Math.max(1, 1 / (camera.aspect * 1.14)) * zoom;
            target.set(data?.x ?? 0, data ? data.height * .45 + .65 : 8, data?.z ?? 3);
            eye.set(
                target.x + Math.sin(yaw) * Math.cos(incline) * radius,
                target.y + Math.sin(incline) * radius,
                target.z + Math.cos(yaw) * Math.cos(incline) * radius
            );
            ahead.copy(target);
        }
        const blend = firstFrame || reduced ? 1 : 1 - Math.exp(-dt * (riding && !outside ? 16 : 8));
        camera.position.lerp(eye, blend);
        focus.lerp(ahead, blend);
        camera.lookAt(focus);
        camera.updateMatrixWorld();
    }

    function updateMarkers() {
        if (riding) return;
        const placed = [];
        for (const [key, ride] of Object.entries(park.attractions)) {
            const { marker } = controls[key];
            projection.copy(ride.label).project(camera);
            const x = (projection.x + 1) * width * .5;
            const y = (1 - projection.y) * height * .5;
            const overlaps = placed.some(p => Math.abs(p.x - x) < 63 && Math.abs(p.y - y) < 25);
            marker.hidden = Boolean((selected && selected !== key) || overlaps ||
                projection.z < -1 || projection.z > 1 || x < 38 || x > width - 38 ||
                y < 88 || y > height - 78);
            if (!marker.hidden) {
                marker.style.left = x + "px";
                marker.style.top = y + "px";
                placed.push({ x, y });
            }
        }
    }

    function frame(now) {
        try {
            const dt = Math.min(.045, previous ? (now - previous) * .001 : .016);
            previous = now;
            if (!document.hidden && !renderer.getContext().isContextLost()) {
                if (!reduced || riding) elapsed += dt;
                const { night, snow } = environment.update(elapsed, dt, reduced);
                park.light(night, snow);
                park.update(elapsed, reduced && !riding ? 0 : dt, riding ? selected : null,
                    riding && selected === "bumper" ? driveInput() : null);
                updateCamera(dt);
                renderer.render(scene, camera);
                updateMarkers();
                firstFrame = false;
                status.hidden = true;
            }
            requestAnimationFrame(frame);
        } catch (error) {
            showFailure(error);
        }
    }

    canvas.addEventListener("webglcontextlost", () => {
        message.textContent = "正在恢复三维画面…";
        status.hidden = false;
    });
    requestAnimationFrame(frame);
}

try {
    start(window.THREE);
} catch (error) {
    showFailure(error);
}
