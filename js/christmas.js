(() => {
    const canvas = document.getElementById("christmas-view");
    const playback = document.getElementById("christmas-playback");
    const status = document.getElementById("christmas-status");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const THREE = window.THREE;
    let renderer;

    try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, powerPreference: "low-power" });
    } catch {
        status.textContent = "当前浏览器无法启动 WebGL，正在显示圣诞树预览。";
        status.hidden = false;
        return;
    }

    const TAU = Math.PI * 2;
    const TREE_HEIGHT = 219;
    const TURNS = 4.85;
    const ROSE = [0xfbe6ef, 0xf5d0e8, 0xeccaeb, 0xffffff, 0xc88caa];
    const GOLD = [0xdfab7b, 0xb88858, 0xf8d79d, 0xa97654, 0xe7c4a6];
    const SNOW = [0xcac3c5, 0xdcd0d3, 0xbda9b3, 0xba9c87];
    const { clamp } = THREE.MathUtils;
    const scene = new THREE.Scene();
    const tree = new THREE.Group();
    const camera = new THREE.PerspectiveCamera(45, 1, 1, 2500);
    const target = new THREE.Vector3(-17, 84, 0);
    const uniforms = {
        elapsed: { value: 0 },
        pointScale: { value: 1 }
    };
    let seed = 41598;
    let time = 0;
    let running = !motion.matches;
    let contextLost = false;
    let elapsedFrame = null;
    let request = null;
    let cameraAngle = 0;
    let pitch = .30;
    let distance = 855;

    renderer.setClearColor(0x060505, 1);
    scene.add(tree);

    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    function scatter() {
        return random() + random() + random() - 1.5;
    }

    function particles(parent, count, kind, palette, sample) {
        const position = new Float32Array(3 * count);
        const tint = new Float32Array(3 * count);
        const details = new Float32Array(4 * count);
        const colors = palette.map(hex => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]);
        for (let i = 0; i < count; i++) {
            const { x, y, z, size, opacity, phase = random() * TAU, speed = .7 + random() * 3 } = sample();
            position.set([x, y, z], i * 3);
            tint.set(colors[i % colors.length], i * 3);
            details.set([size, opacity, phase, speed], i * 4);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
        geometry.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
        geometry.setAttribute("details", new THREE.BufferAttribute(details, 4));
        const material = new THREE.ShaderMaterial({
            uniforms,
            defines: { [kind]: 1 },
            vertexShader: `
                attribute vec3 tint;
                attribute vec4 details;
                uniform float elapsed;
                uniform float pointScale;
                varying vec3 shade;
                varying float opacity;
                void main() {
                    vec3 p = position;
                    #ifdef SNOW
                        p.y = mod(p.y - elapsed * details.w + 240.0, 930.0) - 240.0;
                        p.x += sin(elapsed * .63 + details.z) * 13.0;
                        p.z += cos(elapsed * .43 + details.z) * 8.0;
                    #endif
                    vec4 eye = modelViewMatrix * vec4(p, 1.0);
                    float depth = -eye.z;
                    float sparkle = .69 + .31 * sin(elapsed * details.w + details.z);
                    gl_Position = projectionMatrix * eye;
                    gl_PointSize = clamp(details.x * pointScale / max(1.0, depth), 1.0, 54.0);
                    shade = tint;
                    opacity = details.y * sparkle;
                    #ifdef RIBBON
                        vec4 center = modelViewMatrix * vec4(0.0, p.y, 0.0, 1.0);
                        opacity *= mix(.42, 1.0, smoothstep(-55.0, 48.0, eye.z - center.z));
                    #endif
                    #ifdef SNOW
                        opacity = details.y * (.78 + .22 * sin(elapsed * 1.6 + details.z));
                        opacity *= smoothstep(70.0, 260.0, depth) * (1.0 - smoothstep(1090.0, 1900.0, depth));
                        gl_PointSize *= mix(1.42, 1.0, smoothstep(120.0, 680.0, depth));
                    #endif
                }
            `,
            fragmentShader: `
                varying vec3 shade;
                varying float opacity;
                void main() {
                    vec2 uv = gl_PointCoord * 2.0 - 1.0;
                    float radius = dot(uv, uv);
                    float halo = exp(-4.5 * radius) * (1.0 - smoothstep(.65, 1.0, radius));
                    float core = exp(-16.0 * radius);
                    #ifdef GLOW
                        gl_FragColor = vec4(shade, opacity * halo);
                    #else
                        gl_FragColor = vec4(shade, opacity * (.68 * halo + .5 * core));
                    #endif
                }
            `,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });
        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        parent.add(points);
        return points;
    }

    const ground = particles(scene, 50600, "GROUND", GOLD, () => {
        const angle = random() * TAU;
        const radius = Math.sqrt(random()) * 575;
        const rings = .72 + .22 * Math.sin(radius * .108 - angle * 5) + .15 * Math.sin(radius * .039 + angle * 3);
        const edge = 1 - Math.pow(radius / 575, 2.5);
        const fade = clamp((radius - 39) / 68, .075, 1) * edge;
        return {
            x: Math.cos(angle) * radius, y: -52 + scatter() * 11, z: Math.sin(angle) * radius,
            size: 1.7 + random() ** 2.7 * 3.15,
            opacity: (.15 + .83 * random() ** 1.4) * fade * rings
        };
    });
    ground.renderOrder = 1;

    function makeTreePoint(ribbon) {
        const level = random() ** 1.33;
        const spread = (1 - level) ** .87;
        const angle = ribbon ? Math.PI + .42 - level * TAU * TURNS + scatter() * .32 : random() * TAU;
        const radius = ribbon ? 2 + 86 * spread + scatter() * (2 + spread * 13) :
            (2 + 84 * spread) * (.20 + .80 * Math.sqrt(random()));
        const size = random();
        return {
            x: Math.cos(angle) * radius, z: Math.sin(angle) * radius,
            y: level * TREE_HEIGHT + scatter() * (ribbon ? 2 + spread * 9 : 15),
            size: 2.0 + size ** 3.3 * (ribbon ? 4.7 : 4.9),
            opacity: (ribbon ? .22 : .18) + random() ** 2.3 * (ribbon ? .64 : .43)
        };
    }

    const filling = particles(tree, 5900, "FILLING", ROSE, () => makeTreePoint(false));
    const ribbon = particles(tree, 12400, "RIBBON", ROSE, () => makeTreePoint(true));
    filling.renderOrder = ribbon.renderOrder = 2;

    const snow = particles(scene, 5300, "SNOW", SNOW, () => {
        const size = random();
        return {
            x: (random() - .5) * 2300, y: random() * 930 - 240, z: (random() - .5) * 1830,
            size: 1.5 + size ** 4.2 * 7.4, opacity: .08 + random() ** 1.55 * .39, speed: 15 + random() * 55
        };
    });
    snow.renderOrder = 3;

    const starLight = particles(scene, 2, "GLOW", [0xffda78], (() => {
        let index = 0;
        return () => index++ === 0
            ? { x: 0, y: 233, z: 0, size: 57, opacity: .78, phase: 1.8, speed: 1.75 }
            : { x: 0, y: -11, z: 26, size: 30, opacity: .8, phase: 2.8, speed: 2.3 };
    })());
    starLight.renderOrder = 4;

    const outline = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
        const angle = Math.PI / 2 - i * Math.PI / 5;
        const radius = i % 2 ? 5.1 : 12.8;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) outline.moveTo(x, y);
        else outline.lineTo(x, y);
    }
    outline.closePath();
    const star = new THREE.Mesh(
        new THREE.ShapeGeometry(outline),
        new THREE.MeshBasicMaterial({ color: 0xfff4cc, depthWrite: false, depthTest: false, transparent: true, side: THREE.DoubleSide })
    );
    star.position.y = 233;
    star.renderOrder = 5;
    scene.add(star);

    const finial = particles(tree, 158, "GLOW", [0xffe5a1], (() => {
        let index = 0;
        return () => {
            const level = index++ / 157;
            const angle = level * TAU * 1.2;
            const radius = 6.9 * (1 - level);
            return {
                x: Math.cos(angle) * radius, y: 212 + level * 18, z: Math.sin(angle) * radius,
                size: 3.8, opacity: .26, speed: 1.4
            };
        };
    })());
    finial.renderOrder = 4;

    function draw() {
        if (contextLost) return;
        const horizontal = distance * Math.cos(pitch);
        camera.position.set(Math.sin(cameraAngle) * horizontal, target.y + distance * Math.sin(pitch), Math.cos(cameraAngle) * horizontal);
        camera.lookAt(target);
        star.quaternion.copy(camera.quaternion);
        star.scale.setScalar(1 + .06 * Math.sin(time * 1.75));
        tree.rotation.y = -time * .54;
        ground.rotation.y = time * .105;
        uniforms.elapsed.value = time;
        renderer.render(scene, camera);
    }

    function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2700000 / (width * height)));
        const composition = Math.min(height / 720, width / (width < height ? 570 : 900));
        camera.aspect = width / height;
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * 855 * composition)));
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, height, false);
        uniforms.pointScale.value = composition * ratio * 855;
        draw();
    }

    function frame(now) {
        const dt = elapsedFrame === null ? 0 : Math.min(.08, (now - elapsedFrame) * .001);
        elapsedFrame = now;
        time += dt;
        draw();
        request = requestAnimationFrame(frame);
    }

    function syncPlayback() {
        cancelAnimationFrame(request);
        request = null;
        elapsedFrame = null;
        playback.textContent = running ? "暂停动画" : "播放动画";
        if (running && !document.hidden && !contextLost) request = requestAnimationFrame(frame);
    }

    function orbit(dx, dy) {
        cameraAngle = (cameraAngle + dx * .008) % TAU;
        pitch = clamp(pitch + dy * .005, -.03, .80);
        if (!running) draw();
    }

    let drag = null;
    canvas.addEventListener("pointerdown", event => {
        if (event.button !== 0 || drag) return;
        canvas.setPointerCapture(event.pointerId);
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener("pointermove", event => {
        if (drag?.id !== event.pointerId) return;
        orbit(drag.x - event.clientX, event.clientY - drag.y);
        drag.x = event.clientX;
        drag.y = event.clientY;
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        canvas.addEventListener(type, event => {
            if (drag?.id === event.pointerId) drag = null;
        });
    }
    canvas.addEventListener("wheel", event => {
        event.preventDefault();
        const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
        distance = clamp(distance * Math.exp(clamp(event.deltaY * multiplier, -120, 120) * .0016), 530, 1250);
        if (!running) draw();
    }, { passive: false });
    canvas.addEventListener("keydown", event => {
        const delta = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[event.key];
        if (!delta) return;
        event.preventDefault();
        orbit(...delta);
    });
    canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        contextLost = true;
        canvas.classList.remove("is-ready");
        playback.hidden = true;
        status.textContent = "正在恢复 3D 画面…";
        status.hidden = false;
        syncPlayback();
    });
    canvas.addEventListener("webglcontextrestored", () => {
        contextLost = false;
        resize();
        canvas.classList.add("is-ready");
        status.hidden = true;
        playback.hidden = false;
        syncPlayback();
    });
    playback.addEventListener("click", () => {
        running = !running;
        syncPlayback();
    });
    motion.addEventListener("change", event => {
        running = !event.matches;
        syncPlayback();
    });
    document.addEventListener("visibilitychange", syncPlayback);
    window.addEventListener("resize", resize);

    resize();
    canvas.classList.add("is-ready");
    playback.hidden = false;
    syncPlayback();
})();
