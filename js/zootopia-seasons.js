const T = window.THREE;

// Keep the warm colours of the village, rides and characters independent of the landscape.
export const seasons = [
    {
        name: "春季", hint: "嫩叶长出来了，花瓣在风里打转。", accent: "#d7f3aa",
        meadow: 0x7dcd50, trees: [0x359351, 0x74c935, 0xa3e24d], pine: [0x227958, 0x5aac52, 0x94d450],
        sky: 0xc9efff, zenith: 0x459fdc, sun: 0xffedcf, fill: 0xeafaff,
        fall: 0xffb4cc, speed: .95, count: 440
    },
    {
        name: "夏季", hint: "夏雨落在深绿的树叶上。", accent: "#a9e6df",
        meadow: 0x46a569, trees: [0x09604d, 0x149055, 0x64bd45], pine: [0x104e4b, 0x12725c, 0x46aa79],
        sky: 0xa5d2e5, zenith: 0x3577aa, sun: 0xfff6e4, fill: 0xd3eaff,
        fall: 0xc5eeff, speed: 10, count: 1050
    },
    {
        name: "秋季", hint: "树冠变成了金黄色，快接住一片落叶！", accent: "#ffcf68",
        meadow: 0xefbd45, trees: [0xe87513, 0xffba0d, 0xffe345], pine: [0xaa651b, 0xe79616, 0xffcf32],
        sky: 0xffe7bf, zenith: 0x689dcc, sun: 0xffd69b, fill: 0xffeed0,
        fall: 0xffac13, speed: 1.4, count: 580
    },
    {
        name: "冬季", hint: "下雪啦！屋顶和树梢都戴上了白帽子。", accent: "#d9efff",
        meadow: 0xf3fbff, trees: [0xc5ddf5, 0xe0efff, 0xffffff], pine: [0xb8d8ec, 0xe3efff, 0xffffff],
        sky: 0xe3f4ff, zenith: 0x789ec5, sun: 0xfff9f3, fill: 0xd7e9ff,
        fall: 0xffffff, speed: 1.65, count: 1600
    }
];

// The original tint determines the shade within each season. Always sample from
// the model's initial colours so cycling back to spring is exactly repeatable.
function shades(source, kind) {
    const light = T.MathUtils.clamp((Math.max(source.r, source.g) - .1) * 2.45, 0, 1);
    return seasons.map((season, i) => {
        if (kind === "stone" || kind === "roof") {
            if (i !== 3) return source;
            return source.clone().lerp(new T.Color(0xecf6ff), kind === "roof" ? .91 : .63);
        }
        const ramp = kind === "pine" ? season.pine : season.trees;
        const from = light < .5 ? 0 : 1;
        return new T.Color(ramp[from]).lerp(new T.Color(ramp[from + 1]), light * 2 - from);
    });
}

export function createSeasons(scene) {
    const changes = [];
    const materials = new Set();
    const particles = fallingParticles(scene);
    let index = 0;

    function surface(material, kind) {
        if (materials.has(material)) return material;
        materials.add(material);
        const colors = kind === "meadow" ? seasons.map(s => new T.Color(s.meadow)) : shades(material.color.clone(), kind);
        changes.push(i => material.color.copy(colors[i]));
        return material;
    }
    const breeze={value:0},leaves=new Map();
    function batch(mesh, shape, transforms) {
        if(["crown","pine","tuft","leaf","shrub","grass"].includes(shape)){
            const src=mesh.material;
            if(!leaves.has(src)){
                const m=src.clone();
                m.customProgramCacheKey=()=>"park-wind-v1";
                m.onBeforeCompile=shader=>{
                    shader.uniforms.parkWind=breeze;
                    shader.vertexShader="uniform float parkWind;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
                        #include <begin_vertex>
                        #ifdef USE_INSTANCING
                        float phase = dot(instanceMatrix[3].xz,vec2(.61,.32));
                        transformed.x += .045 * clamp(position.y+.83,0.,1.7) * sin(parkWind*1.84+phase);
                        #endif`);
                };
                leaves.set(src,m);
            }
            mesh.material=leaves.get(src);
        }
        const kind = {
            crown: "tree", shrub: "tree", grass: "tree", tuft: "tree", leaf: "tree", pine: "pine",
            cobble: "stone", cobbleWide: "stone", shingle: "roof", roofBoard: "roof"
        }[shape];
        if (!kind) return;
        if (!mesh.instanceColor) {
            surface(mesh.material, kind);
            return;
        }
        const palette = new Map();
        const colors = transforms.map(({ color }) => {
            if (!palette.has(color)) palette.set(color, shades(new T.Color(color), kind));
            return palette.get(color);
        });
        changes.push(i => {
            for (let j = 0; j < colors.length; j++) mesh.setColorAt(j, colors[j][i]);
            mesh.instanceColor.needsUpdate = true;
        });
    }
    function canopy(geometry) {
        // The crown buffers are shared across every patch of trees. Keep the lower
        // branches blue in shadow and let the upper lobes catch bright snow.
        const { position, color } = geometry.attributes;
        const original = color.array.slice();
        const snow = original.slice();
        const shade = new T.Color(0x3f6f88), white = new T.Color(0xffffff), tint = new T.Color();
        for (let i = 0; i < color.count; i++) {
            const y = position.getY(i) + .08 * Math.sin(position.getX(i) * 9 + position.getZ(i) * 4);
            tint.copy(shade).lerp(white, T.MathUtils.smoothstep(y, -.44, .22)).toArray(snow, i * 3);
        }
        changes.push(i => {
            color.array.set(i === 3 ? snow : original);
            color.needsUpdate = true;
        });
    }
    function setSeason(next) {
        index = next;
        for (const change of changes) change(index);
        const season = seasons[index];
        particles.geometry.setDrawRange(0, season.count);
        const u = particles.material.uniforms;
        u.tint.value.setHex(season.fall);
        u.season.value = index;
        u.speed.value = season.speed;
    }
    function update(camera, time, night, visible, pixelRatio) {
        breeze.value=time;
        particles.visible = visible;
        if (!visible) return;
        const u = particles.material.uniforms;
        u.time.value = time;
        u.night.value = night;
        u.pixelRatio.value = pixelRatio;
        particles.position.copy(camera.position);
    }
    return { surface, batch, canopy, setSeason, update, get index() { return index; } };
}

// A single draw around the camera instead of a sparse cloud spread over the
// entire island. Wrap in world coordinates so walking does not drag the snow.
function fallingParticles(scene) {
    const positions = new Float32Array(Math.max(...seasons.map(s => s.count)) * 3);
    let seed = 73129;
    for (let i = 0; i < positions.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        positions[i] = seed / 4294967296;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    const material = new T.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: {
            tint: { value: new T.Color() }, time: { value: 0 }, season: { value: 0 },
            speed: { value: 1 }, night: { value: 0 }, pixelRatio: { value: 1 }
        },
        vertexShader: /* glsl */ `
            uniform float time, season, speed, pixelRatio;
            varying float alpha, phase;
            void main() {
                float seed = fract(position.x * 41.0 + position.z * 19.0);
                phase = seed * 40.0 + time * (.8 + seed);
                bool rain = season == 1.0;
                vec3 box = vec3(24., 17., 24.);
                vec3 p = position * box;
                p.y -= time * speed * (.68 + seed * .64);
                p.xz += vec2(time * (rain ? 1.3 : .34), 0.) +
                    vec2(sin(phase), cos(phase * .7)) * (rain ? .05 : .59);
                p = mod(p - cameraPosition + box * .5, box) - box * .5;
                vec4 eye = modelViewMatrix * vec4(p, 1.);
                gl_Position = projectionMatrix * eye;
                float d = length(p);
                alpha = smoothstep(.6, 2.4, d) * (1. - smoothstep(7., 12., d));
                alpha *= smoothstep(-.15, .18, p.y + cameraPosition.y);
                alpha *= 1. - smoothstep(7., 8.5, abs(p.y));
                float size = rain ? 100. : (season == 3. ? 38. : 48.);
                gl_PointSize = pixelRatio * clamp(size * (.6 + .8 * seed) / max(d, 1.), 2., rain ? 26. : 15.);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float season, night;
            uniform vec3 tint;
            varying float alpha, phase;
            void main() {
                vec2 p = gl_PointCoord * 2. - 1.;
                vec3 color = tint;
                float opacity = alpha;
                if (season == 3.) {
                    float radius = length(p);
                    color = mix(color, vec3(.46, .69, .94), smoothstep(.4, .9, radius));
                    opacity *= 1. - smoothstep(.55, 1., radius);
                } else if (season == 1.) {
                    opacity *= .68 * (1. - smoothstep(.02, .15, abs(p.x - .14 * p.y))) * (1. - p.y * p.y);
                } else {
                    float c = cos(phase), s = sin(phase);
                    p = mat2(c, -s, s, c) * p;
                    p.x /= .35 + .32 * abs(s);
                    opacity *= 1. - smoothstep(.76, .98, length(p) + .22 * abs(p.y));
                    color.g *= .84 + .44 * p.y;
                }
                gl_FragColor = vec4(color * (1. - .32 * night), opacity);
                #include <encodings_fragment>
            }
        `
    });
    const particles = new T.Points(geometry, material);
    particles.frustumCulled = false;
    scene.add(particles);
    return particles;
}
