const T = window.THREE;

// Only the GLB layout emitted by tools/build-zootopia-boy.cjs is needed here.
// All accessors are packed, with a single skin and vertex-coloured primitive.
export function parseBoy(buffer) {
    const data = new DataView(buffer);
    if (data.getUint32(0, true) !== 0x46546c67 || data.getUint32(4, true) !== 2 ||
        data.getUint32(8, true) !== buffer.byteLength) throw Error("Invalid boy GLB");
    const length = data.getUint32(12, true);
    const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
    const types = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array };
    function read(i) {
        const a = gltf.accessors[i], view = gltf.bufferViews[a.bufferView];
        const size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
        const start = 28 + length + (view.byteOffset || 0) + (a.byteOffset || 0);
        return new types[a.componentType](buffer, start, a.count * size);
    }
    const root = new T.Group();
    const skin = gltf.skins[0];
    const bones = skin.joints.map(id => {
        const node = gltf.nodes[id], bone = new T.Bone();
        bone.name = node.name;
        bone.position.fromArray(node.translation);
        bone.quaternion.fromArray(node.rotation);
        return bone;
    });
    const joint = id => bones[skin.joints.indexOf(id)];
    for (const id of skin.joints) {
        for (const child of gltf.nodes[id].children || []) joint(id).add(joint(child));
    }
    root.add(joint(skin.skeleton));
    const primitive = gltf.meshes[0].primitives[0];
    const positionAccessor = gltf.accessors[primitive.attributes.POSITION];
    const geometry = new T.BufferGeometry();
    for (const [key, name] of Object.entries({ POSITION: "position", NORMAL: "normal",
        COLOR_0: "color", JOINTS_0: "skinIndex", WEIGHTS_0: "skinWeight" })) {
        const index = primitive.attributes[key], a = gltf.accessors[index];
        const values = read(index);
        geometry.setAttribute(name, new T.BufferAttribute(values, values.length / a.count, !!a.normalized));
    }
    geometry.setIndex(new T.BufferAttribute(read(primitive.indices), 1));
    const material = gltf.materials[primitive.material].pbrMetallicRoughness;
    const mesh = new T.SkinnedMesh(geometry, new T.MeshStandardMaterial({
        vertexColors: true, roughness: material.roughnessFactor, metalness: material.metallicFactor
    }));
    const bind = read(skin.inverseBindMatrices);
    mesh.bind(new T.Skeleton(bones, bones.map((_, i) => new T.Matrix4().fromArray(bind, 16 * i))), new T.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    const clips = gltf.animations.map(({ name, channels, samplers }) => {
        const tracks = channels.map(({ target, sampler }) => {
            const { input, output } = samplers[sampler];
            const rotation = target.path === "rotation";
            const Track = rotation ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
            const property = rotation ? "quaternion" : target.path === "translation" ? "position" : "scale";
            return new Track(joint(target.node).name + "." + property, read(input), read(output));
        });
        return new T.AnimationClip(name, -1, tracks);
    });
    return { root, clips,
        height: Math.max(.001, (positionAccessor.max?.[1] ?? 1) - (positionAccessor.min?.[1] ?? 0)) };
}

export async function loadCharacter(id = "boy") {
    const file = id === "boy" ? "zootopia-boy.glb?v=5" : "zootopia-" + id + ".glb?v=4";
    const url = new URL("../models/" + file, import.meta.url);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw Error(id + " GLB HTTP " + response.status);
        return parseBoy(await response.arrayBuffer());
    } finally {
        clearTimeout(timeout);
    }
}

export async function loadBoy() {
    return loadCharacter("boy");
}

export async function loadFamilyNPCs() {
    const models = {};
    const failures = [];
    await Promise.all(["father", "mother", "sister"].map(async id => {
        try { models[id] = await loadCharacter(id); }
        catch (error) {
            failures.push({ id, error });
            console.error("家庭 NPC 模型加载失败", id, error);
        }
    }));
    return { models, failures };
}

export function boyAnimator({ root, clips }) {
    const mixer = new T.AnimationMixer(root);
    const actions = {};
    for (const clip of clips) {
        actions[clip.name] = mixer.clipAction(clip).setEffectiveWeight(clip.name === "idle" ? 1 : 0).play();
    }
    actions.jump.paused = true;
    let waveDelay = 1.4, waveLeft = 0;
    // The parent Object3D owns world movement, collision, jumping and seat attachments.
    // Only the local pose is animated, so a jump never gains a second vertical offset.
    return function animate(time, dt, pace, seated, turning, jump, mode) {
        const airborne = jump && jump.progress < 1;
        const waterPose = mode === "fishing" ? "fish" : mode === "dive" ? "swim" : null;
        if (waterPose || seated || airborne || pace > .08) {
            waveLeft = 0;
            waveDelay = 8;
        } else if (jump) {
            waveDelay -= dt;
            if (waveDelay <= 0) {
                actions.wave.time = 0;
                waveLeft = actions.wave.getClip().duration;
                waveDelay = 12;
            }
        }
        waveLeft = Math.max(0, waveLeft - dt);
        actions.swim.timeScale = .55 + Math.min(pace, 1);
        const next = waterPose ? waterPose : seated ? "sit" : airborne ? "jump" : pace > .08 ? "walk" : waveLeft > 0 ? "wave" : "idle";
        actions.walk.timeScale = T.MathUtils.clamp(pace, .36, 1.48);
        if (airborne) actions.jump.time = jump.progress * actions.jump.getClip().duration;
        for (const name in actions) {
            const action = actions[name];
            const weight = T.MathUtils.damp(action.weight, Number(next === name), 22, dt);
            action.setEffectiveWeight(weight < .001 ? 0 : weight);
        }
        mixer.update(dt);
        // Layer very small secondary motion over the authored clips. The
        // mixer writes the base pose every frame, so these offsets never
        // accumulate and remain safe when actions blend between states.
        if (!waterPose && !seated && !airborne) {
            const idle = actions.idle?.weight || 0;
            const moving = Math.max(idle, actions.walk?.weight || 0);
            const head = root.getObjectByName("Head");
            const chest = root.getObjectByName("Chest");
            if (head) {
                head.rotation.y += Math.sin(time * .57) * .014 * idle;
                head.rotation.z += Math.sin(time * 1.13 + .7) * .009 * moving;
            }
            if (chest) chest.rotation.x += Math.sin(time * 1.65) * .006 * moving;
        }
        const land = (jump?.landing || 0) ** 2;
        // Align the boy to the existing bench heights without moving the game anchor.
        const sit = actions.sit.weight;
        const offset = mode === "boat" ? -.055 : mode === "wheel" ? .105 : 0;
        root.position.y = offset * sit;
        const size = 1 - (mode === "wheel" ? .065 * sit : 0);
        root.scale.set(size, size - land * .09, size);
        root.rotation.z = -.075 * turning;
    };
}
