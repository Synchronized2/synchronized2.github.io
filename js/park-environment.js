const themes = {
    sunset: { zenith: "#45799f", horizon: "#f8bb89", deep: "#307e88", shallow: "#66c1ae", glint: "#ffd392", light: "#ffe1b0", level: 2.1, night: 0, snow: 0, sun: [-.62, .18, -.68] },
    day: { zenith: "#3c90c4", horizon: "#cce9df", deep: "#30849b", shallow: "#66d3c3", glint: "#f5fade", light: "#fff7df", level: 2.4, night: 0, snow: 0, sun: [-.59, .59, -.64] },
    night: { zenith: "#081b35", horizon: "#435a79", deep: "#102b47", shallow: "#25576a", glint: "#bccdff", light: "#9fb9ee", level: .50, night: 1, snow: 0, sun: [-.62, .26, -.68] },
    snow: { zenith: "#738da5", horizon: "#d9e2e5", deep: "#4c7289", shallow: "#93b6b9", glint: "#e0edf1", light: "#e0eaf5", level: 1.78, night: 0, snow: 1, sun: [-.59, .36, -.64] }
};

const vertex = [
    "varying vec3 vWorld;",
    "void main() {",
    "    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;",
    "    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);",
    "}"
].join("\n");

export function buildEnvironment(THREE, scene) {
    const colorKeys = ["zenith", "horizon", "deep", "shallow", "glint", "light"];
    const uniforms = Object.fromEntries(colorKeys.map(key => [key, { value: new THREE.Color(themes.sunset[key]) }]));
    Object.assign(uniforms, {
        time: { value: 0 },
        moon: { value: 0 },
        frost: { value: 0 },
        sun: { value: new THREE.Vector3(...themes.sunset.sun).normalize() }
    });

    const sky = new THREE.Mesh(new THREE.SphereGeometry(650, 36, 20), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, uniforms, vertexShader: vertex,
        fragmentShader: [
            "varying vec3 vWorld;",
            "uniform vec3 zenith, horizon, glint, sun;",
            "uniform float time, moon, frost;",
            "float hash(vec2 xy) { return fract(sin(dot(xy, vec2(127.1, 311.7))) * 43758.5453); }",
            "float cloud(vec2 xy) {",
            "    vec2 b = floor(xy), f = fract(xy);",
            "    f = f*f*(3.0-2.0*f);",
            "    return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.0),f.x),f.y);",
            "}",
            "void main() {",
            "    vec3 dir = normalize(vWorld-cameraPosition);",
            "    vec3 col = mix(horizon, zenith, smoothstep(-.04, .63, dir.y));",
            "    vec2 uv = vec2(atan(dir.z,dir.x), dir.y);",
            "    vec2 band = vec2(uv.x * 11.0 + time*.016, uv.y * 37.0);",
            "    float haze = smoothstep(.48,.84,cloud(band)*.72 + cloud(band*2.5)*.28);",
            "    haze *= smoothstep(.01,.11,dir.y)*(1.0-smoothstep(.2,.57,dir.y));",
            "    col = mix(col, horizon * (1.22 + frost*.12), haze * (.59-.37*moon));",
            "    float d = max(0.0,dot(dir,sun));",
            "    col += glint * (pow(d,18.0)*(.30-moon*.21)*(1.0-frost*.55) + smoothstep(.9984,.9993,d)*(.88-frost*.62));",
            "    vec2 starXY = uv * vec2(158.0,117.0);",
            "    float star = step(.982,hash(floor(starXY))) * (1.0-smoothstep(.04,.23,length(fract(starXY)-.5)));",
            "    col += glint * star * moon * smoothstep(.02,.30,dir.y)*.95;",
            "    gl_FragColor = vec4(col,1.0);",
            "    #include <tonemapping_fragment>",
            "    #include <encodings_fragment>",
            "}"
        ].join("\n")
    }));
    sky.renderOrder = -2;
    scene.add(sky);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.ShaderMaterial({
        uniforms, vertexShader: vertex,
        fragmentShader: [
            "varying vec3 vWorld;",
            "uniform vec3 horizon, deep, shallow, glint, sun;",
            "uniform float time, moon, frost;",
            "void main() {",
            "    vec2 p = vWorld.xz;",
            "    vec3 ray = normalize(vWorld-cameraPosition);",
            "    float angle = atan(p.y/47.0,p.x/62.0);",
            "    float cove = angle-.94;",
            "    float coast = length(p/vec2(62.0,47.0))-1.0-.037*cos(3.0*angle)-.031*sin(5.0*angle)+.15*exp(-cove*cove*23.0);",
            "    float pale = (1.0-smoothstep(.0,.46,max(0.0,coast)))*.75;",
            "    float waveA = sin(p.x*.41 + p.y*.66 + time*.71 + sin(p.x*.21 - time*.31));",
            "    float waveB = sin(p.x*.96 - p.y*.45 - time*.90);",
            "    float waveC = sin((p.x+p.y)*1.84 + time*1.31);",
            "    float ripple = waveA*.58 + waveB*.28 + waveC*.14;",
            "    vec3 col = mix(deep,shallow,pale) * (1.0+ripple*.105);",
            "    float shore = (coast-.014+waveA*.009)*47.0;",
            "    float foam = exp(-shore*shore);",
            "    float wash = smoothstep(.30,.88,sin(coast*148.0-time*1.5+waveA*.72))*exp(-abs(coast)*35.0);",
            "    col = mix(col,vec3(.59,.85,.82),clamp(foam*.47+wash*.15,0.0,1.0));",
            "    vec3 reflected = reflect(ray, normalize(vec3(waveB*.09,1.0,waveA*.13)));",
            "    float reflection = pow(max(0.0,dot(reflected,sun)),31.0) * (.23+.55*pow(max(0.0,ripple),2.0));",
            "    col += glint * reflection * (1.0-.64*frost);",
            "    col = mix(col,horizon,smoothstep(.0,.87,1.0-abs(ray.y))*.34);",
            "    gl_FragColor = vec4(col,1.0);",
            "    #include <tonemapping_fragment>",
            "    #include <encodings_fragment>",
            "}"
        ].join("\n")
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = -3.05;
    scene.add(water);

    const hemi = new THREE.HemisphereLight("#f0f6ff", "#657678", 1.12);
    const key = new THREE.DirectionalLight(themes.sunset.light, themes.sunset.level);
    scene.add(hemi, key);
    const glow = new THREE.PointLight("#ffd18c", 0, 86, 1.7);
    glow.position.set(1, 18, 17);
    scene.add(glow);
    const islandFog = new THREE.Fog(themes.sunset.horizon, 210, 540);
    scene.fog = islandFog;

    const flakeCount = 500;
    const flakes = new Float32Array(flakeCount * 3);
    const seeds = Float32Array.from({ length: flakeCount * 4 }, (_, i) => ((i * 653 + 221) % 1999) / 1999);
    const snowGeometry = new THREE.BufferGeometry();
    const attribute = new THREE.BufferAttribute(flakes, 3);
    attribute.setUsage(THREE.DynamicDrawUsage);
    snowGeometry.setAttribute("position", attribute);
    const snowMaterial = new THREE.PointsMaterial({ color: "#ffffff", size: .37, opacity: 0, transparent: true, depthWrite: false });
    const snowfall = new THREE.Points(snowGeometry, snowMaterial);
    snowfall.frustumCulled = false;
    snowfall.visible = false;
    scene.add(snowfall);

    let night = 0;
    let snow = 0;
    let target = themes.sunset;
    const targetColors = {};
    const sunPosition = new THREE.Vector3();
    function weather(name) {
        target = themes[name] ?? themes.sunset;
        colorKeys.forEach(key => { targetColors[key] = new THREE.Color(target[key]); });
        sunPosition.set(...target.sun).normalize();
    }
    weather("sunset");

    return { weather, update(time, dt, reduced) {
        const blend = reduced ? 1 : 1 - Math.exp(-dt * 3);
        colorKeys.forEach(key => uniforms[key].value.lerp(targetColors[key], blend));
        uniforms.sun.value.lerp(sunPosition, blend).normalize();
        uniforms.time.value = time;
        night = THREE.MathUtils.lerp(night, target.night, blend);
        snow = THREE.MathUtils.lerp(snow, target.snow, blend);
        uniforms.moon.value = night;
        uniforms.frost.value = snow;
        hemi.intensity = 1.12 - night * .61;
        key.intensity = THREE.MathUtils.lerp(key.intensity, target.level, blend);
        key.color.copy(uniforms.light.value);
        key.position.copy(uniforms.sun.value).multiplyScalar(120);
        glow.intensity = night * 6;
        islandFog.color.copy(uniforms.horizon.value);
        snowfall.visible = snow > .012;
        if (snowfall.visible) {
            for (let i = 0; i < flakeCount; i++) {
                const row = i * 4;
                const position = i * 3;
                flakes[position] = seeds[row] * 175 - 87 + Math.sin(time * .49 + i) * 4;
                flakes[position + 1] = (120 + seeds[row + 1] * 78 - (time * (3.0 + seeds[row + 3] * 2.4)) % 78) % 78;
                flakes[position + 2] = seeds[row + 2] * 130 - 65 + Math.sin(time * .26 + i) * 2;
            }
            attribute.needsUpdate = true;
            snowMaterial.opacity = snow * .87;
        }
        return { night, snow };
    } };
}
