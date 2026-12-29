const T = window.THREE;

// CharacterKit uses ordinary glTF 2.0 files with several skinned primitives.
// This small loader keeps the project self-contained and works with the
// existing global Three.js build, without bundling the CharacterKit preview.
const componentTypes = {
    5120: { Array: Int8Array, read: (view, offset) => view.getInt8(offset), size: 1 },
    5121: { Array: Uint8Array, read: (view, offset) => view.getUint8(offset), size: 1 },
    5122: { Array: Int16Array, read: (view, offset) => view.getInt16(offset, true), size: 2 },
    5123: { Array: Uint16Array, read: (view, offset) => view.getUint16(offset, true), size: 2 },
    5125: { Array: Uint32Array, read: (view, offset) => view.getUint32(offset, true), size: 4 },
    5126: { Array: Float32Array, read: (view, offset) => view.getFloat32(offset, true), size: 4 }
};
const accessorSizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const clipNames = {
    Idle: "idle",
    Walk: "walk",
    // Newer CharacterKit boy files include a closer-to-body arm-swing walk.
    // Keep the old Walk name as a fallback for the family files and old caches.
    WalkArmSwing: "walkArmSwing",
    Jump: "jump",
    Sit: "sit"
};

function decodeGLB(buffer) {
    const header = new DataView(buffer);
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2) {
        throw Error("Invalid glTF 2.0 GLB");
    }
    const jsonLength = header.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
    const binHeader = 20 + jsonLength;
    const binLength = header.getUint32(binHeader, true);
    const binStart = binHeader + 8;
    return { json, view: new DataView(buffer, binStart, binLength) };
}

// Preserve the skin, bind pose, linear base colour and PBR response. Only
// collapse rigidly coincident mesh nodes that have no animation tracks.
function batchSkin(nodes, gltf) {
    const animated = new Set((gltf.animations || []).flatMap(a => a.channels.map(c => c.target.node)));
    const groups = new Map();
    gltf.nodes.forEach((node, i) => {
        if (animated.has(i) || node.skin == null || node.mesh == null) return;
        const parent = nodes[i];
        parent.updateMatrix();
        if (!parent.matrix.equals(new T.Matrix4())) return;
        for (const mesh of parent.children) {
            const { geometry: g, material: m } = mesh;
            if (!mesh.isSkinnedMesh || !g.index || g.attributes.color || m.transparent || m.alphaTest) continue;
            const layout = Object.entries(g.attributes).map(([name,a]) =>
                [name,a.itemSize,a.normalized,a.array.constructor.name].join(":")).join("/");
            const key = [parent.parent?.uuid,node.skin,m.side,m.roughness,m.metalness,layout].join("|");
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(mesh);
        }
    });
    for (const list of groups.values()) {
        if (list.length < 2) continue;
        const first = list[0], g = new T.BufferGeometry();
        const count = list.reduce((n,m) => n + m.geometry.attributes.position.count, 0);
        const colors = new Float32Array(count * 3);
        const indices = new (count < 65535 ? Uint16Array : Uint32Array)(list.reduce((n,m) => n + m.geometry.index.count, 0));
        for (const [name,a] of Object.entries(first.geometry.attributes)) {
            const array = new a.array.constructor(count * a.itemSize);
            let offset = 0;
            for (const m of list) {
                const data = m.geometry.attributes[name].array;
                array.set(data,offset);
                offset += data.length;
            }
            g.setAttribute(name,new T.BufferAttribute(array,a.itemSize,a.normalized));
        }
        let v = 0, j = 0;
        for (const mesh of list) {
            const src = mesh.geometry.index.array;
            for (let i = 0; i < src.length; ++i) indices[j++] = v + src[i];
            const end = v + mesh.geometry.attributes.position.count;
            for (; v < end; ++v) mesh.material.color.toArray(colors,3*v);
            if (mesh !== first) mesh.parent.remove(mesh);
        }
        g.setIndex(new T.BufferAttribute(indices,1));
        g.setAttribute("color",new T.BufferAttribute(colors,3));
        first.geometry = g;
        first.material = first.material.clone();
        first.material.color.set(0xffffff);
        first.material.vertexColors = true;
    }
}

function parseCharacterGLB(buffer) {
    const { json: gltf, view: binary } = decodeGLB(buffer);
    const cache = new Map();
    function readAccessor(index) {
        if (cache.has(index)) return cache.get(index);
        const accessor = gltf.accessors[index];
        const view = gltf.bufferViews[accessor.bufferView];
        const component = componentTypes[accessor.componentType];
        const itemSize = accessorSizes[accessor.type];
        if (!component || !itemSize) throw Error("Unsupported glTF accessor " + index);
        const count = accessor.count, stride = view.byteStride || component.size * itemSize;
        const base = (view.byteOffset || 0) + (accessor.byteOffset || 0);
        // CharacterKit stores tightly packed, little-endian accessors. Reuse
        // that buffer directly instead of calling DataView once per scalar.
        // The old loop made four 2–3 MB characters block the main thread on
        // mobile and made a scene appear frozen while it was loading.
        if (stride === component.size * itemSize && base % component.size === 0) {
            const result = new component.Array(binary.buffer, binary.byteOffset + base, count * itemSize);
            const output = { array: result, count, itemSize, normalized: !!accessor.normalized,
                componentType: accessor.componentType, type: accessor.type, min: accessor.min, max: accessor.max };
            cache.set(index, output);
            return output;
        }
        const result = new component.Array(count * itemSize);
        for (let i = 0; i < count; i++) for (let j = 0; j < itemSize; j++) {
            result[i * itemSize + j] = component.read(binary, base + i * stride + j * component.size);
        }
        const output = { array: result, count, itemSize, normalized: !!accessor.normalized,
            componentType: accessor.componentType, type: accessor.type, min: accessor.min, max: accessor.max };
        cache.set(index, output);
        return output;
    }
    function transform(node, object) {
        if (node.matrix) {
            object.matrix.fromArray(node.matrix);
            object.matrix.decompose(object.position, object.quaternion, object.scale);
        } else {
            if (node.translation) object.position.fromArray(node.translation);
            if (node.rotation) object.quaternion.fromArray(node.rotation);
            if (node.scale) object.scale.fromArray(node.scale);
        }
    }
    const skinDefs = gltf.skins || [];
    const jointIds = new Set(skinDefs.flatMap(skin => skin.joints || []));
    const objects = gltf.nodes.map((node, index) => {
        const object = jointIds.has(index) ? new T.Bone() : new T.Group();
        object.name = node.name || "node_" + index;
        transform(node, object);
        return object;
    });
    gltf.nodes.forEach((node, index) => {
        for (const child of node.children || []) objects[index].add(objects[child]);
    });
    const root = new T.Group();
    root.name = gltf.scenes?.[gltf.scene || 0]?.name || "CharacterKit";
    for (const node of gltf.scenes?.[gltf.scene || 0]?.nodes || []) root.add(objects[node]);

    const materials = (gltf.materials || []).map(material => {
        const pbr = material.pbrMetallicRoughness || {};
        const rgba = pbr.baseColorFactor || [1, 1, 1, 1];
        const output = new T.MeshStandardMaterial({
            color: new T.Color(rgba[0], rgba[1], rgba[2]),
            roughness: pbr.roughnessFactor ?? .82,
            metalness: pbr.metallicFactor ?? 0,
            side: material.doubleSided ? T.DoubleSide : T.FrontSide,
            transparent: material.alphaMode === "BLEND" || rgba[3] < .999,
            opacity: rgba[3]
        });
        if (material.alphaMode === "MASK") output.alphaTest = material.alphaCutoff ?? .5;
        return output;
    });
    const skinInstances = skinDefs.map(skin => {
        const bones = (skin.joints || []).map(id => objects[id]);
        const matrices = readAccessor(skin.inverseBindMatrices).array;
        const inverses = bones.map((_, index) => new T.Matrix4().fromArray(matrices, index * 16));
        return { bones, skeleton: new T.Skeleton(bones, inverses) };
    });
    let minY = Infinity, maxY = -Infinity;
    function addPrimitive(parent, primitive, skinIndex) {
        const geometry = new T.BufferGeometry();
        for (const [source, target] of Object.entries({
            POSITION: "position", NORMAL: "normal", TANGENT: "tangent", TEXCOORD_0: "uv",
            COLOR_0: "color", JOINTS_0: "skinIndex", WEIGHTS_0: "skinWeight"
        })) {
            const index = primitive.attributes?.[source];
            if (index === undefined) continue;
            const attribute = readAccessor(index);
            geometry.setAttribute(target, new T.BufferAttribute(attribute.array, attribute.itemSize, attribute.normalized));
            if (source === "POSITION" && attribute.min && attribute.max) {
                minY = Math.min(minY, attribute.min[1]);
                maxY = Math.max(maxY, attribute.max[1]);
            }
        }
        if (primitive.indices !== undefined) {
            const indices = readAccessor(primitive.indices);
            geometry.setIndex(new T.BufferAttribute(indices.array, 1));
        }
        if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
        const material = materials[primitive.material] || new T.MeshStandardMaterial({ color: 0xffffff, roughness: .82 });
        if (geometry.getAttribute("color")) material.vertexColors = true;
        const mesh = skinIndex !== undefined || geometry.getAttribute("skinIndex") ?
            new T.SkinnedMesh(geometry, material) : new T.Mesh(geometry, material);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        parent.add(mesh);
        if (mesh.isSkinnedMesh) mesh.bind(skinInstances[skinIndex ?? 0].skeleton, new T.Matrix4());
    }
    gltf.nodes.forEach((node, index) => {
        if (node.mesh === undefined) return;
        for (const primitive of gltf.meshes[node.mesh].primitives || []) addPrimitive(objects[index], primitive, node.skin);
    });
    batchSkin(objects, gltf);
    root.updateMatrixWorld(true);

    const clips = (gltf.animations || []).map(animation => {
        const tracks = [];
        for (const channel of animation.channels || []) {
            if (channel.target.path === "weights") continue;
            const sampler = animation.samplers[channel.sampler];
            const input = readAccessor(sampler.input), output = readAccessor(sampler.output);
            const target = objects[channel.target.node];
            if (!target) continue;
            const path = channel.target.path === "rotation" ? "quaternion" : channel.target.path === "translation" ? "position" : "scale";
            const Track = path === "quaternion" ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
            const track = new Track(target.name + "." + path, input.array, output.array);
            if (sampler.interpolation === "STEP") track.setInterpolation(T.InterpolateDiscrete);
            tracks.push(track);
        }
        return new T.AnimationClip(clipNames[animation.name] || animation.name.toLowerCase(), -1, tracks);
    });
    return { root, clips, height: Math.max(.001, maxY - minY) };
}

export function parseBoy(buffer) {
    return parseCharacterGLB(buffer);
}

export async function loadCharacter(id = "boy") {
    const name = ({ boy: "boy", father: "father", mother: "mother", sister: "sister" }[id] || id);
    let lastError;
    const attempts = id === "boy" ? 2 : 3;
    // A single failed cached response should not permanently remove a family
    // member. Vary the retry URL so the service worker and browser cache both
    // get a fresh chance to fetch the GLB.
    for (let attempt = 0; attempt < attempts; attempt++) {
        const url = new URL("../models/characterkit-" + name + ".glb", import.meta.url);
        url.searchParams.set("v", id === "boy" ? "4" : "3");
        if (attempt) url.searchParams.set("characterRetry", String(attempt));
        const controller = new AbortController();
        // Watch for a stalled transfer, not the total time spent downloading
        // while Three.js is also compiling the first frame.
        let timeout;
        const wake = () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => controller.abort(), id === "boy" ? 10000 : 15000);
        };
        wake();
        try {
            const response = await fetch(url, { signal: controller.signal, cache: attempt ? "reload" : "default" });
            if (!response.ok) throw Error(id + " CharacterKit GLB HTTP " + response.status);
            wake();
            let buffer;
            if(response.body && typeof TransformStream === "function") {
                const watched = response.body.pipeThrough(new TransformStream({
                    transform(chunk, stream) {
                        wake();
                        stream.enqueue(chunk);
                    }
                }));
                buffer = await new Response(watched).arrayBuffer();
            } else buffer = await response.arrayBuffer();
            if (buffer.byteLength < 20) throw Error(id + " CharacterKit GLB is empty");
            return parseCharacterGLB(buffer);
        } catch (error) {
            lastError = error;
            if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 180 * (attempt + 1)));
        } finally {
            clearTimeout(timeout);
        }
    }
    throw lastError || Error(id + " CharacterKit GLB unavailable");
}

export async function loadBoy() {
    return loadCharacter("boy");
}

// Run independently so a slow download never delays another family member.
export async function loadFamilyNPCs(onLoaded, onError) {
    await Promise.all(["father", "mother", "sister"].map(async id => {
        try {
            const model = await loadCharacter(id);
            onLoaded(id, model);
        } catch (error) {
            console.warn("家庭角色加载失败", id, error);
            onError(id);
        }
    }));
}

export function boyAnimator({ root, clips }) {
    const mixer = new T.AnimationMixer(root);
    const actions = {};
    for (const clip of clips) {
        const action = mixer.clipAction(clip).setEffectiveWeight(clip.name === "idle" ? 1 : 0).play();
        // CharacterKit's Sit clip is authored as a short transition into the
        // chair pose. The default AnimationMixer loop would replay that
        // transition forever, making riders stand up and sit down repeatedly.
        // Hold the final seated pose until the ride changes state.
        if (clip.name === "sit" || clip.name === "jump") {
            action.setLoop(T.LoopOnce, 1);
            action.clampWhenFinished = true;
        }
        actions[clip.name] = action;
    }
    if (actions.jump) actions.jump.paused = true;
    const has = name => !!actions[name];
    const walkingAction = has("walkArmSwing") ? "walkArmSwing" : "walk";
    // These GLBs only ship Idle/Walk/Sit/Jump. Layer the activity over
    // the mixer, restoring each edited joint before sampling the next frame.
    const limbs = ["UpperArm.R","UpperArm.L","Thigh.R","Thigh.L"].map(name=>({
        bone: root.getObjectByName(name), saved: new T.Quaternion()
    }));
    const turn = new T.Quaternion(), axis = new T.Vector3(1,0,0);
    // Trip poses use shoulder-local targets. Restore the mixer pose before every
    // sample, including the first frame back on foot after leaving a vehicle.
    const upper = ["Spine","Head","UpperArm.R","Forearm.R","UpperArm.L","Forearm.L"].map(name=>({
        bone:root.getObjectByName(name), saved:new T.Quaternion()
    }));
    const joint = (i,x,y,z) => upper[i].bone.quaternion.premultiply(
        turn.setFromEuler(angles.set(x,y,z,"YXZ")));
    const angles = new T.Euler(), delta = new T.Vector3(), aim = new T.Vector3();
    const local = new T.Quaternion(), inverse = new T.Quaternion();
    const arms = [-1,1].map((side,i)=>{
        const arm=upper[2+i*2].bone, elbow=upper[3+i*2].bone;
        const wrist=root.getObjectByName(i?"Hand.L":"Hand.R");
        return {arm,elbow,wrist,side};
    });
    const usable=upper.every(j=>j.bone)&&arms.every(a=>a.wrist);
    let styled=false;
    function align(bone,child,x,y,z) {
        // The two arms have mirrored bind axes. Solve in the parent frame.
        inverse.copy(bone.parent.quaternion).invert();
        aim.set(x,y,z).applyQuaternion(inverse).normalize();
        delta.copy(child.position).applyQuaternion(bone.quaternion).normalize();
        bone.quaternion.premultiply(local.setFromUnitVectors(delta,aim));
    }
    function ridePose(time,{turning=0,look=0,wave=false,driver=false,brace=0,still=false}) {
        for(const j of upper)j.saved.copy(j.bone.quaternion);
        const bob=Math.sin(time*2.71);
        joint(0,-.017+.013*bob+.078*brace,.038*turning,-.07*turning);
        joint(1,still?-.28+.047*bob:.021*bob-.044*brace,look+.105*Math.sin(time*1.41)-.17*turning,.03*bob);
        for(const {arm,elbow,wrist,side} of arms) {
            const high=wave && side<0;
            const steer=side*turning;
            if(still&&!high)continue;
            const reach=driver?.91:.52+brace*.19;
            align(arm,elbow,side*(high?.76:.17),high?.46:driver?-.44+.19*steer:-.91,high?.34:reach);
            // Transform the desired forearm direction through both parent joints.
            inverse.copy(arm.parent.quaternion).invert();
            aim.set(side*(high?.51*Math.sin(time*5.2):-.14),high?1:driver?.15+.19*steer:.01+brace*.16,
                high?.19:1).normalize().applyQuaternion(inverse);
            aim.applyQuaternion(local.copy(arm.quaternion).invert());
            delta.copy(wrist.position).applyQuaternion(elbow.quaternion).normalize();
            elbow.quaternion.premultiply(local.setFromUnitVectors(delta,aim));
        }
    }
    let layered = false;
    let waveDelay = 1.4, waveLeft = 0, activeAction = "idle";
    // The parent Object3D owns world movement, collision, jumping and seat
    // attachments. CharacterKit clips only pose the local rig.
    return function animate(time, dt, pace, seated, turning, jump, mode) {
        if(styled)for(const j of upper)j.bone.quaternion.copy(j.saved);
        styled=false;
        if (layered) for (const {bone,saved} of limbs) if (bone) bone.quaternion.copy(saved);
        const airborne = jump && jump.progress < 1;
        const waterPose = mode === "fishing" && has("fish") ? "fish" : mode === "dive" && has("swim") ? "swim" : null;
        if (waterPose || seated || airborne || pace > .08) {
            waveLeft = 0;
            waveDelay = 8;
        } else if (jump && has("wave")) {
            waveDelay -= dt;
            if (waveDelay <= 0) {
                actions.wave.reset().play();
                waveLeft = actions.wave.getClip().duration;
                waveDelay = 12;
            }
        }
        waveLeft = Math.max(0, waveLeft - dt);
        if (has("swim")) actions.swim.timeScale = .55 + Math.min(pace, 1);
        const layeredPose = !waterPose && (mode==="dive" || mode==="fishing" || mode==="glide" || mode==="cook" || mode==="play");
        const next = waterPose || (layeredPose && has("idle") ? "idle" : seated && has("sit") ? "sit" :
            airborne && has("jump") ? "jump" : pace > .08 && has(walkingAction) ? walkingAction :
            waveLeft > 0 && has("wave") ? "wave" : has("idle") ? "idle" : Object.keys(actions)[0]);
        // A seat reparent changes the rig's coordinates instantly. Don't play
        // the standing part of the clip through a cabin roof or through a bench.
        const switchSeat = (next === "sit") !== (activeAction === "sit");
        if (next !== activeAction && (next === "sit" || next === "jump")) {
            actions[next].reset().play();
            if (next === "sit") actions.sit.time = actions.sit.getClip().duration;
        }
        activeAction = next;
        if (has(walkingAction)) actions[walkingAction].timeScale = T.MathUtils.clamp(pace, .36, 1.48);
        if (airborne && has("jump")) actions.jump.time = jump.progress * actions.jump.getClip().duration;
        for (const name in actions) {
            const action = actions[name];
            const weight = switchSeat ? Number(next === name) : T.MathUtils.damp(action.weight, Number(next === name), 22, dt);
            action.setEffectiveWeight(weight < .001 ? 0 : weight);
        }
        mixer.update(dt);
        layered = layeredPose;
        if ((mode==="read" || mode==="eat") && seated) layered=true;
        if (layered) limbs.forEach(({bone,saved},i)=>{
            if (!bone) return;
            saved.copy(bone.quaternion);
            const sign = i%2===0 ? -1 : 1;
            if (mode==="dive") {
                const stroke = sign*Math.sin(time*(3.3+pace*1.3));
                turn.setFromAxisAngle(axis.set(1,0,0),i<2 ? -1.08+stroke*.48 : stroke*.29);
            } else if (mode==="read") {
                turn.setFromAxisAngle(axis.set(1,0,0),i<2 ? -.43 : 0);
            } else if (mode==="eat") {
                const bite = .5+.5*Math.cos(time*2.85);
                turn.setFromAxisAngle(axis.set(1,0,0),i===0 ? -.38-.97*bite : i===1 ? -.36:0);
            } else if (mode==="play") {
                turn.setFromAxisAngle(axis.set(1,0,0),i===0 ? -1.25+.45*Math.sin(time*3) : i===1 ? -.34:0);
            } else if (mode==="cook") {
                turn.setFromAxisAngle(axis.set(1,0,0),i===0 ? -1.61+.155*Math.sin(time*4) : i===1 ? -.48 : 0);
            } else if (mode==="glide") {
                turn.setFromAxisAngle(axis.set(0,0,1),i<2 ? sign*.78 : sign*.08);
            } else {
                turn.setFromAxisAngle(axis.set(1,0,0),i===0 ? -1.24 : i===1 ? -.48 : 0);
            }
            bone.quaternion.premultiply(turn);
        });
        if(usable && mode?.outing && (seated || mode.still)) {
            ridePose(time,mode);
            styled=true;
        }
        const land = (jump?.landing || 0) ** 2;
        root.scale.set(1, 1 - land * .09, 1);
        root.rotation.z = -.075 * turning;
    };
}
