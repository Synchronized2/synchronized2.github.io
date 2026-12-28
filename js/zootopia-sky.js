const T = window.THREE;

export const moonDirection = new T.Vector3(-.45, .32, -.83).normalize();
export const sunDirection = new T.Vector3(-.70, .61, -.37).normalize();

export function createSky(scene, initial) {
    const horizon = new T.Color(initial.sky);
    const zenith = new T.Color(initial.zenith);
    const tint = new T.Color(initial.cloud);
    const target = new T.Color();
    const sky = new T.Group();
    scene.add(sky);

    const atmosphere = new T.ShaderMaterial({
        uniforms: {
            horizon: { value: horizon }, zenith: { value: zenith }, cloudColor: { value: tint },
            lunar: { value: moonDirection }, solar: { value: sunDirection.clone() },
            night: { value: 0 }, time: { value: 0 }
        },
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT
    });
    const dome = new T.Mesh(new T.SphereGeometry(209, 36, 22), atmosphere);
    dome.renderOrder = 100;
    sky.add(dome);

    const positions = [], magnitudes = [];
    let seed = 284342;
    function random() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    for (let i = 0; i < 720; i++) {
        const height = .075 + random() * .925;
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(1 - height ** 2);
        positions.push(Math.cos(angle) * radius * 202, height * 202, Math.sin(angle) * radius * 202);
        magnitudes.push(random() ** 2.8);
    }
    const starGeometry = new T.BufferGeometry();
    starGeometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    starGeometry.setAttribute("magnitude", new T.Float32BufferAttribute(magnitudes, 1));
    const starMaterial = new T.ShaderMaterial({
        uniforms: { night: atmosphere.uniforms.night, time: atmosphere.uniforms.time, pixelRatio: { value: 1 } },
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
        vertexShader: /* glsl */ `
            attribute float magnitude;
            uniform float pixelRatio, time;
            varying float radiance;
            void main() {
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                gl_Position.z = gl_Position.w;
                gl_PointSize = (1.65 + magnitude * 2.9) * pixelRatio;
                float glow = .84 + .16 * sin(time * (1.2 + magnitude * 2.7) + position.x * .27);
                radiance = (.18 + magnitude * .72) * glow * smoothstep(12.0, 47.0, position.y);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float night;
            varying float radiance;
            void main() {
                float radius = length(gl_PointCoord - .5);
                float halo = (1.0 - smoothstep(.025, .48, radius)) * .46;
                float core = 1.0 - smoothstep(.035, .22, radius);
                gl_FragColor = vec4(.57, .76, 1.0, (halo + core * .54) * radiance * night);
                #include <encodings_fragment>
            }
        `
    });
    const stars = new T.Points(starGeometry, starMaterial);
    stars.visible = false;
    sky.add(stars);

    return {
        horizon, zenith,
        get night() { return atmosphere.uniforms.night.value; },
        update(preset, fade, elapsed, outdoors, pixelRatio) {
            horizon.lerp(target.setHex(preset.sky), fade);
            zenith.lerp(target.setHex(preset.zenith), fade);
            tint.lerp(target.setHex(preset.cloud), fade);
            const uniforms = atmosphere.uniforms;
            uniforms.solar.value.y = T.MathUtils.lerp(uniforms.solar.value.y, preset.sunHeight, fade);
            uniforms.night.value = T.MathUtils.lerp(uniforms.night.value, preset.night, fade);
            uniforms.time.value = elapsed;
            starMaterial.uniforms.pixelRatio.value = pixelRatio;
            stars.visible = uniforms.night.value > .025;
            sky.visible = outdoors;
        },
        centerOn(camera) {
            sky.position.copy(camera.position);
        }
    };
}

const SKY_VERTEX = /* glsl */ `
    varying vec3 direction;
    void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        // Always behind the island, even when a portrait overview is farther
        // away than the physical radius of the sky sphere.
        gl_Position.z = gl_Position.w;
    }
`;

const SKY_FRAGMENT = /* glsl */ `
    uniform vec3 horizon, zenith, cloudColor, lunar, solar;
    uniform float night, time;
    varying vec3 direction;

    float noise(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        // Integer lattice steps keep both sides of every cloud cell in sync.
        vec4 r = vec4(dot(cell, vec2(83.0, 271.0))) + vec4(0.0, 83.0, 271.0, 354.0);
        vec4 hash = fract(sin(r) * 17638.314);
        return mix(mix(hash.x, hash.y, f.x), mix(hash.z, hash.w, f.x), f.y);
    }

    vec3 aurora(float angle, float height) {
        float drift = time * .105;
        float wave = sin(angle * 2.0 - drift) * .052 + cos(angle * 5.0 + drift * .7) * .030;
        float pleats = .5 + .5 * sin(angle * 31.0 + sin(angle * 7.0 - drift) * 3.1 + drift);
        float filaments = .5 + .5 * sin(angle * 92.0 + sin(angle * 13.0 + drift) * 2.0);
        float distance = height - (.135 + wave + pleats * .012);
        float curtain = smoothstep(-.023, .014, distance) * exp(-max(0.0, distance) * (7.8 + pleats * 7.6));
        float strength = .36 + .64 * smoothstep(-.72, .72, cos(angle + 1.92) + .25 * sin(angle * 3.0));
        vec3 mint = vec3(.032, .29, .177);
        vec3 lilac = vec3(.112, .051, .181);
        vec3 ribbon = mix(mint, lilac, smoothstep(.05, .245, distance) * .86);
        float echo = height - (.269 - wave * .55 + cos(angle * 7.0 + drift) * .027);
        float upper = smoothstep(-.021, .046, echo) * exp(-max(0.0, echo) * 11.0);
        return (ribbon * curtain * (.55 + pleats * .29 + filaments * .16) + lilac * upper * .60) * strength;
    }

    void main() {
        vec3 ray = normalize(direction);
        float gradient = smoothstep(-.11, .65, ray.y);
        vec3 color = mix(horizon, zenith, gradient);
        if (night < .995 && ray.y > .028) {
            vec2 wind = vec2(time * .014, time * .005);
            vec2 drift = ray.xz * 3.7 / (ray.y + .46) + wind;
            drift += .18 * sin(drift.yx * 1.7 + wind);
            float air = noise(drift) * .61 + noise(drift * 2.2 + 4.0) * .27 + noise(drift * 4.7) * .12;
            float clouds = smoothstep(.49, .77, air) * smoothstep(.025, .22, ray.y);
            color = mix(color, cloudColor, clouds * (1.0 - night) * .78);
            float sun = max(0.0, dot(ray, normalize(solar)));
            color += cloudColor * (pow(sun, 28.0) * .094 + pow(sun, 390.0) * .35) * (1.0 - night);
        }
        if (night > .018 && ray.y > .034) {
            float heading = atan(ray.z, ray.x);
            color += aurora(heading, ray.y) * night;
            float separation = length(ray - lunar);
            float moon = 1.0 - smoothstep(.022, .024, separation);
            float moonShade = .84 + .16 * noise(ray.xz * 193.0);
            float glow = exp(-separation * 16.0) * .11 + exp(-separation * 62.0) * .24;
            color += vec3(.73, .81, 1.0) * (moon * moonShade + glow) * night;
        }
        gl_FragColor = vec4(color, 1.0);
        #include <encodings_fragment>
    }
`;


// One local emitter. No copy of the building, ride scene or seat changes.
export function castleNight(castle) {
    let show=null,t=0,next=0;
    return {
        update(night,outside,dt,portrait) {
            if(!night||!outside) {
                if(show)show.sparks.visible=false;
                if(!night){t=next=0;show?.reset();}
                return;
            }
            show??=skyFlowers(castle);
            show.sparks.visible=true;
            t+=Math.min(.36,dt);
            if(t>=38){t-=38;show.reset();}
            show.tick(t,portrait);
        },
        burst(){
            if(show?.sparks.visible)show.burst(t,[0,-8,8][next++%3]);
        }
    };
}
// Fixed pool: rockets, spherical shells, hearts and the falling tails all
// share a single draw. The material handles soft glow without a bloom pass.
function skyFlowers(castle) {
    const {sin,cos}=Math,tau=Math.PI*2;
    const geo = new T.BufferGeometry(),
        limit = 7200;
    const positions = new T.BufferAttribute(new Float32Array(limit * 3), 3);
    const colors = new T.BufferAttribute(new Float32Array(limit * 3), 3);
    const sizes = new T.BufferAttribute(new Float32Array(limit), 1);
    geo.setAttribute("position", positions);
    geo.setAttribute("tint", colors);
    geo.setAttribute("size", sizes);
    const mat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec3 tint; attribute float size; varying vec3 glow;
        void main(){glow=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=size;}`,
        fragmentShader: `varying vec3 glow;void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float k=max(0.,1.-r);
        gl_FragColor=vec4(glow*k*k*1.65+vec3(pow(k,10.)*.55)*glow,1.);
        }`,
    });
    const sparks = new T.Points(geo, mat);
    sparks.frustumCulled = false;
    sparks.name="城堡夜空";
    // Parent to the actual castle. All trails and shells stay behind its roof.
    sparks.position.z=-4;
    castle.add(sparks);
    const tones = [0xff406b, 0x53caff, 0xffb624, 0xba77ff, 0x5cffbe, 0xff8acc].map((c) => new T.Color(c));
    const events = [];
    for (let i = 0; i < 24; i++) {
        const a = 0.42 + 1.31 * i;
        events.push([a, [-11, 9, 0, -6, 11, 0][i % 6], 21 + ((i * 7) % 8), i % 6]);
        if (i % 3 === 0 || i > 17)
            for (const b of [-1, 1]) events.push([a + 0.36, b * 15, 18 + (i % 3) * 2, (i + 2) % 5]);
    }
    let n;
    function dot(x, y, z, c, p, w) {
        if (n >= limit) return;
        positions.setXYZ(n, x, y, z);
        colors.setXYZ(n, c.r * p, c.g * p, c.b * p);
        sizes.setX(n++, w);
    }
    let extra = [];
    return {
        sparks,
        reset() {
            extra = [];
        },
        burst(t, x) {
            extra.push([t + 0.65, x, 23 + (extra.length % 3) * 2, extra.length % 6]);
            if (extra.length > 5) extra.shift();
        },
        tick(t, portrait) {
            n = 0;
            for (const [start, cx, cy, k] of events.concat(extra)) {
                const age = t - start;
                if (age < -1.07 || age > 2.57) continue;
                const x = cx * (portrait ? 0.6 : 1),
                    c = tones[k],
                    count = 128;
                if (age < 0) {
                    for (let j = 0; j < 23; j++) {
                        const f = Math.max(0, 1 + age * 0.93 - j * 0.009);
                        dot(x * (0.4 + 0.6 * f), cy * f * (1.45 - 0.45 * f), -10, c, 1.3 - j * 0.05, 10 - j * 0.23);
                    }
                    continue;
                }
                for (let i = 0; i < count; i++) {
                    const a = i * 2.39996,
                        b = (i * tau) / count,
                        v = (2 * i) / count - 1,
                        r = Math.sqrt(1 - v * v);
                    let dx = r * sin(a),
                        dy = v,
                        dz = r * cos(a);
                    if (k === 5) {
                        dx = sin(b) ** 3;
                        dy = (13 * cos(b) - 5 * cos(b * 2) - 2 * cos(b * 3) - cos(b * 4)) / 16;
                        dz = 0;
                    } else if (k === 2) {
                        dx = sin(b);
                        dy = cos(b);
                        dz = sin(3 * b) * 0.29;
                    }
                    for (let j = 0; j < 5; j++) {
                        const u = age - 0.032 * j;
                        if (u < 0) break;
                        const d = (1 - Math.exp(-2 * u)) * (k === 5 ? 7.5 : 6.3);
                        const p = 1.3 * (1 - u / 2.58) ** 1.15 * (1 - 0.17 * j) * (1 + 0.23 * sin(17 * u + i));
                        dot(x + dx * d, cy + dy * d - 1.5 * u * u, -10 + dz * d, c, p, j ? 4.75 : 8.47);
                    }
                }
            }
            geo.setDrawRange(0, n);
            positions.needsUpdate = colors.needsUpdate = sizes.needsUpdate = true;
        },
    };
}
