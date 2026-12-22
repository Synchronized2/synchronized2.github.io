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
