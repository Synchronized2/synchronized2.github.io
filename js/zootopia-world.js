import { boyAnimator } from "./zootopia-boy.js?v=6";
import { parks, buildParks } from "./zootopia-parks.js?v=5";
import { buildIsland, insidePark } from "./zootopia-island.js?v=4";
import { createSeasons } from "./zootopia-seasons.js?v=4";
import { crownGeometry, instanceParts, boundInstances, castleGarden, villageHouse, orchard, dressWheel, dressRabbit, treeLodge, roomDecor } from "./zootopia-art.js?v=3";
import { airfield, airfieldWalkHeight, buildAirfield, clearOfHangarWalls, keepHangarOutsideCamera } from "./zootopia-flight.js?v=5";
import { moonDirection } from "./zootopia-sky.js?v=4";
import { buildCarousel, carouselGround } from "./zootopia-carousel.js?v=4";

const T = window.THREE;
const TAU = Math.PI * 2;
const colors = {
    cream: 0xf9e0af, gold: 0xd5a75b, teal: 0x397c73, darkTeal: 0x254d47,
    pink: 0xe9ac9e, rose: 0xa55c60, wood: 0x91634a, bark: 0x6e5040,
    leaf: 0x638754, path: 0xbba788, milk: 0xfff5df, eye: 0x30241e
};
export const diveEntry = { x: 10.4, z: 18.18 };
// The central walk begins at the stone bridge and continues north toward this
// skyline landmark. The entry stays on the south apron so the tower never
// closes the main path.
// Keep the walk blocker aligned with the visible 18 m façade.
// The observation floor is the 98th floor. Keep the floor height in one
// place so the exterior bands, elevator stop and playable deck agree.
export const skyTower = { x: 0, z: 33.4, entryZ: 28.25, width: 18.4, depth: 9.2, deckY: 30.30 };

export const places = {
    ...parks,
    castle: { name: "六一城堡", x: -5, z: -2.6, label: [-5, 14.7, -8], action: "进入六一城堡" },
    treehouse: { name: "风铃树屋", x: -16, z: 5.2, label: [-16, 13.6, 2], action: "进入风铃树屋" },
    wheel: { name: "星愿摩天轮", x: 12, z: 2.75, label: [12, 15.4, -1], action: "登上摩天轮" },
    carousel: { name: "云朵木马", x: carouselGround.boardingX, z: carouselGround.z,
        label: [carouselGround.x, 5.7, carouselGround.z], action: "骑木马" },
    dock: { name: "云湾码头", x: 8.15, z: 15.4, label: [9.4, 1.8, 15.4], action: "开小船" },
    airfield: { name: "风铃飞行站", x: airfield.parkX + 1.64, z: airfield.runwayZ - 2.18, label: [-13.6, 5.35, 15.45], action: "登机起飞" },
    fishing: { name: "湖边钓鱼", x: 10.8, z: 13, label: [10.8, 2.5, 13], action: "抛下鱼线" },
    dive: { name: "水下探索", x: diveEntry.x, z: diveEntry.z, label: [diveEntry.x, 2.6, diveEntry.z], action: "戴上氧气罩" },
    tower: { name: "中央天际塔 · 98 层观景", x: skyTower.x, z: skyTower.entryZ,
        label: [skyTower.x, 32.6, skyTower.z - 4], action: "进入外置玻璃电梯" }
};

export const spawn = { x: 0, z: 16.7 };
export const lake = { x: 22, z: 16, rx: 14, rz: 12.5 };
export const dockPoint = { x: 10.05, z: 15.7 };
export const inLake = (x, z, margin = 0) => ((x - lake.x) / (lake.rx - margin)) ** 2 + ((z - lake.z) / (lake.rz - margin)) ** 2 < 1;
const onPier = (x, z) => (x >= 6.4 && x <= 8.66 && Math.abs(z - 15.4) <= 1.05) ||
    (x >= 7.72 && x <= 8.66 && z >= 13 && z <= 18.18) ||
    (x >= 8.25 && x <= 11.15 && (Math.abs(z - 13) <= .79 || Math.abs(z - 18.18) <= .79));
// Walkable shores use the same ellipse as the water and walking collision.
export function byLake(x, z) {
    return inLake(x, z, -2.15) && (!inLake(x, z) || onPier(x, z));
}
export function atBerth(x, z) {
    return x >= 6.4 && x <= 8.66 && Math.abs(z - 15.4) <= 1.05;
}
export function fishingSpot(x, z) {
    // Stand where the child stopped. Near the harbour cast past the planks and boat.
    const harbour = x < 11.3 && Math.abs(z - 16) < 6;
    const yaw = harbour ? 0 : Math.atan2(z - lake.z, lake.x - x);
    const reach = harbour && z > 11.45 && z < 19.65 ? Math.max(3.95, 12.78 - x) : 3.95;
    return { x, y: onPier(x, z) ? .032 : walkHeight(x, z), z, yaw, reach };
}
const wheelCenter = { x: 12, z: -1.1 };
const wheelDeck = { front: 4.63, back: 2.51, width: 2.63, stepDepth: .36, stepRise: .074, steps: 3 };
const treehouse = { x: -16, z: 2.25, radius: 3.17, width: 1.58, turn: TAU * 1.25, rise: 6.32, steps: 71 };
const wrapAngle = angle => (angle + TAU) % TAU;
const stairRise = treehouse.rise / treehouse.steps;
const stairAngle = treehouse.turn / treehouse.steps;
const terraceSweep = .87;
export const treehouseChime = {
    x: treehouse.x + Math.sin(treehouse.turn + .53) * 3,
    z: treehouse.z + Math.cos(treehouse.turn + .53) * 3,
    y: treehouse.rise
};

export const stumpCourse = [
    { x: 2.68, z: 12.73, height: .35, radius: .57 },
    { x: 4.25, z: 12.76, height: .46, radius: .57 },
    { x: 5.83, z: 12.54, height: .57, radius: .61 }
];

export function stumpAt(x, z) {
    return stumpCourse.find(stump => (x - stump.x) ** 2 + (z - stump.z) ** 2 < stump.radius ** 2);
}

function stairHeight(angle) {
    return T.MathUtils.clamp((Math.floor(angle / stairAngle + .5) + 1) * stairRise, 0, treehouse.rise);
}

function treeSurface(x, z, minimum, maximum, preferred = maximum) {
    let selected = null;
    let difference = Infinity;
    const dx = x - treehouse.x;
    const dz = z - treehouse.z;
    const radius = Math.hypot(dx, dz);
    const angle = wrapAngle(Math.atan2(dx, dz));
    if (radius >= treehouse.radius - treehouse.width / 2 + .13 &&
        radius <= treehouse.radius + treehouse.width / 2 - .13) {
        const first = angle > TAU - stairAngle / 2 ? angle - TAU : angle;
        for (let step = first; step < treehouse.turn - stairAngle / 2; step += TAU) {
            const height = stairHeight(step);
            const delta = Math.abs(preferred - height);
            if (height >= minimum && height <= maximum && delta <= difference) {
                selected = height;
                difference = delta;
            }
        }
    }
    const landingAngle = wrapAngle(angle - wrapAngle(treehouse.turn - stairAngle / 2));
    if (landingAngle <= terraceSweep && radius >= 2.10 && radius <= 4.08 &&
        treehouse.rise >= minimum && treehouse.rise <= maximum &&
        Math.abs(treehouse.rise - preferred) <= difference) {
        selected = treehouse.rise;
    }
    return selected;
}

export function walkingSurface(x, z, currentHeight) {
    const selected = treeSurface(x, z, currentHeight - .28, currentHeight + .28, currentHeight);
    if (selected !== null) return selected;
    const ground = walkHeight(x, z);
    return canWalk(x, z) && Math.abs(currentHeight - ground) <= .28 ? ground : null;
}

export function treeJumpLanding(x, z, minimum, maximum) {
    const steps = treeSurface(x, z, minimum, maximum);
    if (steps !== null) return steps;
    const ground = walkHeight(x, z);
    return canWalk(x, z) && ground >= minimum && ground <= maximum ? ground : null;
}

export function keepBuildingsOutsideCamera(aim, eye) {
    if (aim.y < 9.3) avoidCylinder(aim, eye, treehouse, 2.03);
    if (aim.y < 5.1) avoidCylinder(aim, eye, carouselGround, carouselGround.platform);
    if (aim.y < 8) avoidCylinder(aim, eye, skyTower, skyTower.width * .54);
    keepHangarOutsideCamera(aim, eye);
}

function avoidCylinder(aim, eye, center, radius) {
    const dx = eye.x - aim.x;
    const dz = eye.z - aim.z;
    const ox = aim.x - center.x;
    const oz = aim.z - center.z;
    const a = dx * dx + dz * dz;
    const b = ox * dx + oz * dz;
    const c = ox * ox + oz * oz - radius ** 2;
    const discriminant = b * b - a * c;
    if (a < .001 || c < 0 || discriminant < 0) return;
    const hit = (-b - Math.sqrt(discriminant)) / a;
    if (hit <= 0 || hit > 1) return;
    const safe = Math.max(.008, hit - .035);
    if (safe * Math.sqrt(a) > 1.45) {
        eye.lerp(aim, 1 - safe);
    } else {
        const radial = Math.hypot(ox, oz);
        const tangent = dz * ox - dx * oz >= 0 ? 1.58 : -1.58;
        eye.set(aim.x - tangent * oz / radial, Math.max(eye.y, aim.y + .68), aim.z + tangent * ox / radial);
    }
}

function cobbleGeometry(offset) {
    const outline = new T.Shape();
    for (const [i, [x, z]] of [[-.38,-.46],[.27,-.46],[.46,-.25],[.43,.29],[.31,.45],[-.31,.44],[-.46,.22],[-.45,-.29]].entries()) {
        const px = x + Math.sin(i * 2.4 + offset) * .035;
        const pz = z + Math.cos(i * 2.1 + offset) * .046;
        if (i === 0) outline.moveTo(px, pz);
        else outline.lineTo(px, pz);
    }
    outline.closePath();
    const stone = new T.ExtrudeGeometry(outline, { depth: .66, bevelSize: .053, bevelThickness: .14, bevelSegments: 1 });
    stone.rotateX(-Math.PI / 2);
    stone.translate(0, -.33, 0);
    return stone;
}

function leafGeometry() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute([
        0, 0, 0, -.37, .40, .12, -.28, .76, .29, .04, 1, .52,
        .34, .64, .26, .32, .30, .12, 0, .49, .27
    ], 3));
    geometry.setIndex([0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0]);
    geometry.computeVertexNormals();
    return geometry;
}

function roundedBox(radius) {
    const geometry = new T.BoxGeometry(1, 1, 1, 5, 5, 5);
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const point = new T.Vector3(), core = new T.Vector3(), direction = new T.Vector3();
    const half = .5 - radius;
    for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i);
        core.copy(point).clampScalar(-half, half);
        direction.subVectors(point, core).normalize();
        point.copy(core).addScaledVector(direction, radius);
        positions.setXYZ(i, point.x, point.y, point.z);
        normals.setXYZ(i, direction.x, direction.y, direction.z);
    }
    return geometry;
}

function shingleGeometry() {
    const outline = new T.Shape();
    outline.moveTo(-.5, -.48);
    outline.lineTo(.36, -.48);
    outline.quadraticCurveTo(.56, 0, .36, .48);
    outline.lineTo(-.5, .48);
    const tile = new T.ExtrudeGeometry(outline, { depth: .60, bevelSegments: 1, bevelSize: .026, bevelThickness: .13, curveSegments: 4 });
    return tile.rotateX(-Math.PI / 2).translate(0, -.30, 0);
}

export function walkHeight(x, z) {
    if (Math.abs(x) < 2.1 && Math.abs(z - 8) < 3.3) {
        return .55 * Math.max(0, Math.cos((z - 8) * Math.PI / 6.6));
    }
    const stationZ = z - wheelCenter.z;
    if (Math.abs(x - wheelCenter.x) <= wheelDeck.width / 2 && stationZ >= wheelDeck.back && stationZ <= wheelDeck.front) {
        const level = Math.floor((wheelDeck.front - stationZ) / wheelDeck.stepDepth) + 1;
        return Math.min(level, wheelDeck.steps + 1) * wheelDeck.stepRise;
    }
    return airfieldWalkHeight(x, z);
}

export function canWalk(x, z) {
    if (!insidePark(x,z)) return false;
    if (inLake(x, z, -.12) && !onPier(x, z)) return false;
    if (x > -25.1 && x < 13 && Math.abs(z - 8) < 2.12 && Math.abs(x) > 1.46) return false;
    if (x > -10 && x < 0 && z > -12.7 && z < -3.3) return false;
    if (Math.hypot(x + 16, z - 2.25) < 2.35) return false;
    if (Math.hypot(x - carouselGround.x, z - carouselGround.z) < carouselGround.platform + .10) return false;
    if (Math.abs(x - wheelCenter.x) < 7.2 && z > -2.75 && z < wheelCenter.z + wheelDeck.back) return false;
    const towerX = x - skyTower.x, towerZ = z - skyTower.z;
    if (Math.abs(towerX) < skyTower.width / 2 && Math.abs(towerZ) < skyTower.depth / 2 &&
        !(Math.abs(towerX) < 1.55 && towerZ < -skyTower.depth / 2 + 1.15)) return false;
    for (const park of Object.values(parks)) {
        const rideDistance = Math.hypot(x - park.cx, z - park.cz);
        const entryDistance = Math.hypot(x - park.x, z - park.z);
        const entryLength = Math.max(.001, Math.hypot(park.x - park.cx, park.z - park.cz));
        const entryDirection = Math.sign(park.entry) || 1;
        const alongEntry = ((x - park.cx) * (park.x - park.cx) + (z - park.cz) * (park.z - park.cz)) / entryLength;
        const acrossEntry = Math.abs((x - park.cx) * (park.z - park.cz) - (z - park.cz) * (park.x - park.cx)) / entryLength;
        // The flower field is reached from the diagonal west trail. Give its
        // entrance a wider meadow gate so the trail does not terminate at an
        // invisible wall before the hot-air balloon platform.
        const gateWidth = park === parks.balloon ? 8.2 : 1.72;
        const entryGate = acrossEntry < gateWidth && entryDirection * alongEntry >= Math.abs(park.entry) - .75 &&
            entryDirection * alongEntry <= park.radius * 1.08;
        if (rideDistance < park.radius * .78 && entryDistance > 2.45 && !entryGate) return false;
    }
    for (const [cx, cz] of [[1.9, -7.9], [-12.3, -8.7], [-20, -4.8], [21, -9]]) {
        if (Math.abs(x - cx) < 1.74 && Math.abs(z - cz) < 1.95) return false;
    }
    return clearOfHangarWalls(x, z);
}

function modeling(seasons) {
    const geometries = {
        box: new T.BoxGeometry(), rounded: roundedBox(.20), sphere: new T.SphereGeometry(1, 14, 10),
        shingle: shingleGeometry(),
        crown: crownGeometry(), pine: crownGeometry(true),
        tuft: new T.SphereGeometry(1,6,4), bud: new T.SphereGeometry(1,8,5),
        bead: new T.IcosahedronGeometry(1,0),
        pad: new T.CircleGeometry(1,16,.14,TAU-.28).rotateX(-Math.PI/2),
        cobble: cobbleGeometry(0), cobbleWide: cobbleGeometry(2.5), leaf: leafGeometry(),
        pebble: new T.IcosahedronGeometry(1, 1),
        cylinder: new T.CylinderGeometry(1, 1, 1, 20),
        rod: new T.CylinderGeometry(1, 1, 1, 9),
        cone: new T.ConeGeometry(1, 1, 24)
    };
    geometries.shrub = geometries.pebble;
    geometries.roofBoard = geometries.box;
    seasons.canopy(geometries.crown);
    seasons.canopy(geometries.pine);
    const materials = new Map();
    const up = new T.Vector3(0, 1, 0);
    const vector = new T.Vector3();
    const dummy = new T.Object3D();
    const batches = new Map();
    const foliage = new T.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
    const tiled = new Set(["pine", "crown", "tuft", "cobble", "cobbleWide", "bud", "leaf"]);
    let seed = 382419;
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    function mat(color) {
        if (color?.isMaterial) return color;
        if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .88 }));
        return materials.get(color);
    }
    function group(parent, x = 0, y = 0, z = 0) {
        const node = new T.Group();
        node.position.set(x, y, z);
        parent.add(node);
        return node;
    }
    function mesh(parent, shape, color, x, y, z, sx, sy, sz, shadow = false) {
        const node = new T.Mesh(geometries[shape] ?? shape, mat(color));
        node.position.set(x, y, z);
        node.scale.set(sx, sy, sz);
        node.userData.solid = !color?.isMaterial;
        node.castShadow = shadow;
        node.receiveShadow = true;
        parent.add(node);
        return node;
    }
    function batch(parent, shape, color, x, y, z, sx, sy, sz, angle = 0, shadow = false) {
        if (shape === "sphere" && Math.max(sx,sy,sz) <= .13) shape = "bud";
        const materialKey = color?.isMaterial ? "mat-" + color.id : "solid";
        const cell = tiled.has(shape) ? Math.round(x / 24) + ":" + Math.round(z / 24) : "";
        const key = [parent.id, shape, materialKey, shadow, cell].join("/");
        if (!batches.has(key)) batches.set(key, { parent, shape, color, shadow, transforms: [] });
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        batches.get(key).transforms.push({matrix:dummy.matrix.clone(), color});
    }
    function flush() {
        for (const { parent, shape, color, shadow, transforms } of batches.values()) {
            const material = shape === "crown" || shape === "pine" ? foliage : mat(color?.isMaterial ? color : 0xffffff);
            const set = new T.InstancedMesh(geometries[shape], material, transforms.length);
            transforms.forEach(({matrix, color}, i) => {
                set.setMatrixAt(i, matrix);
                if (!color?.isMaterial) set.setColorAt(i, new T.Color(color));
            });
            seasons.batch(set, shape, transforms);
            boundInstances(set);
            set.castShadow = shadow;
            set.receiveShadow = true;
            parent.add(set);
        }
        batches.clear();
    }
    function bar(parent, a, b, radius, color, shadow = false) {
        vector.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const stick = mesh(parent, "rod", color, (a[0] + b[0]) * .5, (a[1] + b[1]) * .5, (a[2] + b[2]) * .5, radius, vector.length(), radius, shadow);
        stick.quaternion.setFromUnitVectors(up, vector.normalize());
        return stick;
    }
    return { mesh, group, batch, flush, bar, random, seasons };
}

function arch(width, height) {
    const shape = new T.Shape();
    const radius = width / 2;
    shape.moveTo(-radius, 0);
    shape.lineTo(radius, 0);
    shape.lineTo(radius, height - radius);
    shape.absarc(0, height - radius, radius, 0, Math.PI, false);
    shape.closePath();
    return new T.ShapeGeometry(shape, 16);
}

function heart(size) {
    const shape = new T.Shape();
    shape.moveTo(0, -.70);
    shape.bezierCurveTo(-1, -.02, -1.04, .75, -.48, .79);
    shape.bezierCurveTo(-.25, .81, -.07, .70, 0, .50);
    shape.bezierCurveTo(.07, .70, .25, .81, .48, .79);
    shape.bezierCurveTo(1.04, .75, 1, -.02, 0, -.70);
    return new T.ShapeGeometry(shape, 18).scale(size, size, 1);
}

function paperTexture(random, base, mode) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    if (mode === "stone") {
        const patina = ctx.createRadialGradient(87, 109, 15, 87, 109, 200);
        patina.addColorStop(0, "#fff8e4");
        patina.addColorStop(.65, "#e7e1d1");
        patina.addColorStop(1, "#d8ccba");
        ctx.fillStyle = patina;
        ctx.fillRect(0, 0, 256, 256);
    }
    for (let i = 0; i < 3100; i++) {
        ctx.fillStyle = i % 2 ? "rgba(255,238,210,.10)" : "rgba(53,35,34,.08)";
        ctx.fillRect(random() * 256, random() * 256, 1 + random() * 5, 1 + random() * 2);
    }
    if (mode === "roof") {
        for (let row = 0; row < 8; row++) {
            const top = row * 32;
            for (let col = -1; col < 8; col++) {
                const left = col * 32 + (row % 2) * 16;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.lineTo(left, top + 19);
                ctx.quadraticCurveTo(left + 16, top + 40, left + 32, top + 19);
                ctx.lineTo(left + 32, top);
                ctx.fillStyle = random() < .5 ? "rgba(42,78,73,.32)" : "rgba(117,155,144,.27)";
                ctx.fill();
                ctx.strokeStyle = "rgba(24,60,54,.35)";
                ctx.stroke();
            }
        }
    }
    const texture = new T.CanvasTexture(canvas);
    texture.encoding = T.sRGBEncoding;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    const repetitions = mode === "stone" ? 1 : mode === "roof" ? 2 : 4;
    texture.repeat.set(repetitions, repetitions);
    return new T.MeshStandardMaterial({ map: texture, roughness: .94 });
}

function buildBuildings(outside, kit, glowing, planks) {
    const { mesh, group, bar, batch, random } = kit;
    const roof = paperTexture(random, "#efefef", "roof");
    roof.color.setHex(0x5b928c);
    kit.seasons.surface(roof, "roof");
    const plaster = paperTexture(random, "#e7ad9f");
    function archWindow(parent, x, y, z, w, h) {
        mesh(parent, arch(w + .27, h + .22), 0xc89c80, x, y - .06, z, 1, 1, 1);
        mesh(parent, arch(w + .15, h + .11), colors.darkTeal, x, y - .025, z + .028, 1, 1, 1);
        mesh(parent, arch(w, h), glowing, x, y, z + .044, 1, 1, 1);
        mesh(parent, "box", colors.darkTeal, x, y + h * .48, z + .067, .068, h * .93, .09);
        mesh(parent, "box", colors.darkTeal, x, y + h * .46, z + .067, w, .06, .09);
        mesh(parent, "rounded", colors.teal, x, y - .045, z + .052, w + .29, .115, .25, true);
    }
    function heartWindow(parent, x, y, z, size, color = glowing) {
        mesh(parent, heart(size + .1), colors.teal, x, y, z, 1, 1, 1);
        mesh(parent, heart(size), color, x, y, z + .032, 1, 1, 1);
        mesh(parent, "box", colors.teal, x, y, z + .047, .09, size * 1.33, .07);
        mesh(parent, "box", colors.teal, x, y, z + .047, size * 1.2, .075, .07);
        mesh(parent, "rounded", colors.teal, x, y - size * .70, z + .051, size * 1.45, .088, .21, true);
    }
    function door(parent, x, y, z, width, height) {
        mesh(parent, arch(width + .4, height + .24), colors.cream, x, y - .11, z, 1, 1, 1);
        mesh(parent, arch(width, height), 0x34615a, x, y, z + .04, 1, 1, 1);
        const radius = width * .57;
        const spring = height - width * .5;
        const stoneColors = [0xba9f8c, 0xcbaf9b, 0xab9586];
        for (let i = 0; i <= 10; i++) {
            const angle = i * Math.PI / 10;
            const block = mesh(parent, "box", stoneColors[i % 3], x + Math.cos(angle) * radius,
                y + spring + Math.sin(angle) * radius, z + .091, .19, .23, .19, true);
            block.rotation.z = angle;
        }
        for (const side of [-1, 1]) {
            for (let row = 0; row < 5; row++) {
                mesh(parent, "box", stoneColors[row % 3], x + side * radius, y + spring * (row + .48) / 5,
                    z + .091, .19, spring / 5 - .026, .19, true);
            }
        }
        for (const side of [-1, 1]) {
            const leaf = group(parent, x + side * width * .235, y + height * .43, z + .075);
            mesh(leaf, "box", 0x46796c, 0, 0, 0, width * .39, height * .55, .048);
            mesh(leaf, heart(width * .082), colors.gold, 0, height * .14, .03, 1, 1, 1);
            mesh(leaf, "box", colors.gold, side * width * .12, -height * .15, .033, width * .13, .045, .032);
        }
        mesh(parent, "box", colors.darkTeal, x, y + height * .44, z + .08, .041, height * .84, .064);
        for (const side of [-1, 1]) mesh(parent, "sphere", colors.gold, x + side * .22, y + height * .41, z + .12, .095, .096, .08);
    }
    function gable(parent, x, z, width, wallTop, peak, length, detailed = false) {
        const profile = new T.Shape([new T.Vector2(-width / 2, 0), new T.Vector2(width / 2, 0), new T.Vector2(0, peak)]);
        const triangle = new T.ExtrudeGeometry(profile, { depth: length, bevelEnabled: false });
        mesh(parent, triangle, plaster, x, wallTop, z - length / 2, 1, 1, 1, true);
        const widthWithOverhang = width / 2 + .35;
        const pitch = Math.atan2(peak + .16, widthWithOverhang);
        const slope = Math.hypot(peak + .16, widthWithOverhang);
        for (const side of [-1, 1]) {
            const eave = group(parent, x + side * widthWithOverhang / 2, wallTop + peak / 2 + .12, z);
            eave.rotation.z = -side * pitch;
            mesh(eave, "box", detailed ? colors.darkTeal : roof, 0, 0, 0, slope, .18, length + .57, true);
            mesh(eave, "box", colors.teal, 0, .015, length / 2 + .29, slope + .06, .22, .18);
            if (detailed) {
                const rows = Math.ceil(slope / .40);
                const tiles = Math.ceil((length + .43) / .45);
                const step = slope / rows;
                const tileWidth = (length + .43) / tiles;
                const shades = [0x426e6a, 0x477775, 0x57817d, 0x4c7774];
                for (let row = 0; row < rows; row++) {
                    for (let col = 0; col <= tiles; col++) {
                        const shift = (row % 2) * .5;
                        const start = Math.max(0, col + shift - .5);
                        const end = Math.min(tiles, col + shift + .5);
                        if (end <= start) continue;
                        batch(eave, "shingle", shades[(row * 7 + col * 3 + (row % 3)) % 4],
                            side * ((row + .5) * step - slope / 2), .126, ((start + end) / 2 - tiles / 2) * tileWidth,
                            step * 1.13, .065, (end - start) * tileWidth * .975, side < 0 ? Math.PI : 0);
                    }
                }
            }
        }
        if (detailed) bar(parent, [x, wallTop + peak + .22, z - length / 2 - .24],
            [x, wallTop + peak + .22, z + length / 2 + .33], .125, colors.teal, true);
    }
    const castle = group(outside, -5, 0, -8);
    mesh(castle, "box", plaster, 0, 2.83, 0, 8.65, 5.66, 8.75, true);
    mesh(castle, "box", colors.cream, 0, .32, 0, 8.86, .51, 8.99);
    mesh(castle, "box", colors.teal, 0, 5.60, 0, 8.99, .18, 9);
    for (const side of [-1, 1]) {
        gable(castle, side * 2.19, 0, 4.37, 5.66, 2.85, 8.8, true);
        heartWindow(castle, side * 2.70, 3.12, 4.42, .77);
        archWindow(castle, side * 2.19, 6.40, 4.42, 1.1, 1.20);
    }
    castleGarden(castle,kit,glowing,archWindow);
    door(castle, 0, .18, 4.44, 1.75, 2.45);
    heartWindow(castle, 0, 3.44, 4.46, .39);
    for (const side of [-1, 1]) {
        const sconce = group(castle, side * 1.65, 2.03, 4.53);
        bar(sconce, [0,.25,0], [0,.25,.28], .043, colors.darkTeal);
        mesh(sconce, "rounded", glowing, 0, -.02, .25, .23, .32, .22);
        mesh(sconce, "cone", colors.teal, 0, .205, .25, .174, .17, .174);
        mesh(sconce, "cylinder", colors.gold, 0, -.20, .25, .155, .08, .155);
    }
    for (const x of [-3.78, 3.78]) {
        for (let row = 0; row < 7; row++) {
            batch(castle, "box", row % 2 ? 0xd5b29a : 0xc9a28b, x, .65 + row * .69, 4.39,
                row % 2 ? .33 : .62, .25, .14);
        }
    }
    for (let i = 0; i < 3; i++) mesh(castle, "box", i % 2 ? colors.path : colors.cream, 0, .06 + i * .055, 5.15 - i * .21, 2.83 - i * .24, .14, .40);

    instanceParts(castle);
    const tree = group(outside, treehouse.x, 0, treehouse.z);
    const bark = paperTexture(random, "#785c48");
    const trunk = new T.LatheGeometry([[0,0],[1.48,0],[1.16,1.4],[.95,3.5],[.85,5.7],[.87,7.6],[.56,10],[0,10.4]]
        .map(([x, y]) => new T.Vector2(x, y)), 24);
    mesh(tree, trunk, bark, 0, 0, 0, 1, 1, 1, true);
    for (let i = 0; i < 7; i++) {
        const angle = i * TAU / 7;
        const x = Math.cos(angle), z = Math.sin(angle);
        bar(tree, [x * .64, 8.05, z * .72], [x * 4.5, 10.66, z * 4.5], .41, colors.bark, true);
        if (z < .84) bar(tree, [x * .8, 1.15, z * .8], [x * 2.3, .12, z * 2.1], .37, colors.bark);
        for (let j = 0; j < 10; j++) {
            const tint = [0x436b44, 0x638955, 0x819c62][j % 3];
            batch(tree, "crown", tint, x * 3.4 + (random() - .5) * 3.8, 10.3 + random() * 2.4, z * 3.3 + (random() - .5) * 3.8,
                1 + random() * 1.25, .58 + random() * .76, .98 + random() * .92, random() * TAU, true);
        }
    }
    for (const [level, radius] of [[.12, 2.18], [3.22, 1.91], [6.32, 1.96]]) {
        mesh(tree, "cylinder", colors.wood, 0, level, 0, radius + .12, .18, radius + .12);
        mesh(tree, "cylinder", level < 1 ? 0xb88866 : 0xe5c692, 0, level + 1.05, 0, radius * .94, 2.2, radius * .94, true);
        mesh(tree, "cone", roof, 0, level + 2.63, 0, radius * 1.11, 1.10, radius * 1.11, true);
        for (const angle of [0, TAU / 3, TAU * 2 / 3]) {
            const facade = group(tree, 0, level, 0);
            facade.rotation.y = angle;
            if (level < 1 && angle === 0) door(facade, 0, .01, radius * .94, 1.25, 1.95);
            else archWindow(facade, 0, .46, radius * .94, .86, 1.27);
        }
        for (let i = 0; i < 18; i++) {
            const a = i * TAU / 18;
            const r = radius * .943;
            if (Math.abs(Math.cos(a)) > .88) continue;
            batch(tree, "box", i % 2 ? 0xa27651 : 0xc1986b, Math.sin(a) * r, level + 1.04,
                Math.cos(a) * r, .076, 1.97, .06, a);
        }
    }
    treeLodge(tree,kit,glowing);
    const outerRail = [];
    const innerRail = [];
    for (let i = 0; i < treehouse.steps; i++) {
        const angle = i * stairAngle;
        const height = (i + 1) * stairRise;
        const radius = treehouse.radius;
        batch(tree, "box", planks[i % planks.length], Math.sin(angle) * radius, height - .076,
            Math.cos(angle) * radius, .445, .152, treehouse.width, angle);
        const outer = radius + treehouse.width * .52;
        const inner = radius - treehouse.width * .51;
        if (i === 2 || (i > 0 && i % 4 === 0) || i === treehouse.steps - 1) {
            outerRail.push(new T.Vector3(Math.sin(angle) * outer, height + .88, Math.cos(angle) * outer));
            innerRail.push(new T.Vector3(Math.sin(angle) * inner, height + .77, Math.cos(angle) * inner));
            for (const r of [inner, outer]) {
                const x = Math.sin(angle) * r, z = Math.cos(angle) * r;
                batch(tree, "rod", colors.wood, x, height + .41, z, .044, .88, .044);
                if (i % 8 === 0) batch(tree, "sphere", colors.gold, x, height + .91, z, .064, .064, .064);
            }
        }
        if (i % 8 === 4) {
            const x = Math.sin(angle), z = Math.cos(angle);
            bar(tree, [x * 1.38, height - .86, z * 1.38], [x * 3.36, height - .16, z * 3.36], .075, colors.bark);
            mesh(tree, "sphere", glowing, x * (outer + .035), height + .40, z * (outer + .035), .085, .105, .085);
        }
    }
    for (const rail of [outerRail, innerRail]) {
        mesh(tree, new T.TubeGeometry(new T.CatmullRomCurve3(rail), 82, .049, 6, false),
            colors.wood, 0, 0, 0, 1, 1, 1);
    }
    const landing = treehouse.turn - stairAngle / 2;
    const deck = new T.Shape();
    for (const [radius, reverse] of [[4.24, false], [1.94, true]]) {
        for (let i = 0; i <= 20; i++) {
            const angle = landing + (reverse ? 20 - i : i) * terraceSweep / 20;
            const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
            if (!reverse && i === 0) deck.moveTo(x, z);
            else deck.lineTo(x, z);
        }
    }
    deck.closePath();
    mesh(tree, new T.ExtrudeGeometry(deck, { depth: .19, bevelEnabled: false }), colors.wood,
        0, treehouse.rise - .19, 0, 1, 1, 1, true).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 19; i++) {
        const a = landing + (i + .5) * terraceSweep / 19;
        const radius = 3.08;
        batch(tree, "box", planks[i % planks.length], Math.sin(a) * radius, treehouse.rise - .013,
            Math.cos(a) * radius, .129, .034, 2.124, a);
    }
    const deckRail = [];
    for (let i = 0; i <= 10; i++) {
        const a = landing + i * terraceSweep / 10;
        const x = Math.sin(a) * 4.20, z = Math.cos(a) * 4.20;
        deckRail.push(new T.Vector3(x, treehouse.rise + .93, z));
        batch(tree, "rod", colors.wood, x, treehouse.rise + .44, z, .052, .90, .052);
        if (i % 3 === 0) mesh(tree, "sphere", glowing, x, treehouse.rise + 1.01, z, .092, .104, .092);
    }
    mesh(tree, new T.TubeGeometry(new T.CatmullRomCurve3(deckRail), 22, .055, 7, false),
        colors.wood, 0, 0, 0, 1, 1, 1);
    const end = landing + terraceSweep;
    bar(tree, [Math.sin(end) * 2, treehouse.rise + .93, Math.cos(end)*2],
        [Math.sin(end) * 4.2, treehouse.rise + .93, Math.cos(end)*4.2], .052, colors.wood);
    const chime = group(tree, treehouseChime.x - treehouse.x, treehouse.rise + 2.35, treehouseChime.z - treehouse.z);
    bar(tree, [Math.sin(treehouse.turn + .53) * 1.91, treehouse.rise + 2.36, Math.cos(treehouse.turn + .53) * 1.91],
        [chime.position.x, chime.position.y, chime.position.z], .068, colors.bark);
    mesh(chime, "cone", colors.teal, 0, 0, 0, .245, .155, .245);
    const chimeTubes = [];
    for (let i = 0; i < 5; i++) {
        const a = TAU * i / 5;
        const tube = group(chime, Math.sin(a) * .158, -.06, Math.cos(a) * .158);
        const length = .31 + i * .067;
        mesh(tube, "rod", colors.wood, 0, -.145, 0, .012, .29, .012);
        mesh(tube, "cylinder", i % 2 ? colors.gold : 0xe3c68c, 0, -.29 - length / 2, 0, .042, length, .042);
        chimeTubes.push(tube);
    }
    bar(chime, [0,0,0], [0,-.95,0], .012, colors.wood);
    mesh(chime, heart(.107), colors.rose, 0, -.97, .009, 1, 1, 1);
    const sign = group(tree, -1.18, 0, 3.56);
    mesh(sign, "rod", colors.bark, 0, .57, 0, .043, 1.16, .043);
    mesh(sign, "rounded", colors.teal, 0, 1.06, 0, .79, .28, .115);
    mesh(sign, "rounded", colors.cream, .006, 1.067, .063, .35, .044, .018);
    for (const side of [-1, 1]) {
        bar(sign, [.18,1.067,.073], [.055,1.067 + side * .088,.073], .023, colors.cream);
    }
    for (const [x, z, color] of [[1.9, -7.9, 0xd6b481], [-12.3, -8.7, 0xc99389], [-20, -4.8, 0xbba784], [21, -9, 0xcfa489]]) {
        const cottage = group(outside, x, 0, z);
        mesh(cottage, "box", color, 0, 1.49, 0, 2.95, 3, 3.35, true);
        gable(cottage, 0, 0, 3.15, 3, 1.22, 3.4);
        archWindow(cottage, -.61, 1.21, 1.681, .72, 1.02);
        archWindow(cottage, .61, 1.21, 1.681, .72, 1.02);
        villageHouse(cottage,kit,x<0?0xd95355:0x2f8d86,archWindow);
    }
    const shelter = group(outside, 5.2, 0, 18.2);
    mesh(shelter, "box", colors.wood, 0, .06, 0, 2.73, .12, 1.38);
    for (const x of [-1.2, 1.2]) {
        for (const z of [-.57, .57]) mesh(shelter, "box", colors.wood, x, 1.03, z, .14, 2.13, .14);
    }
    mesh(shelter, "box", roof, 0, 2.05, 0, 3.13, .17, 1.6, true).rotation.x = -.13;
    mesh(shelter, "box", colors.cream, 0, .43, -.44, 1.81, .15, .37);
    mesh(shelter, "sphere", glowing, 0, 1.85, .14, .11, .14, .11);
    return { archWindow, door, heartWindow, chime, chimeTubes };
}

function buildLandscape(outside, kit, glowing) {
    const { mesh, group, batch, bar, random } = kit;
    const stoneMap = paperTexture(random, "#f6eadd", "stone").map;
    const stones = [0xdcb28d, 0xe2c29a, 0xc9ab8e, 0xdcb794, 0xc59c7f].map(color =>
        new T.MeshStandardMaterial({ color, map: stoneMap, roughness: .97 }));
    // A flat height field with cutouts for the lake and the stream.
    const ground = new T.BufferGeometry();
    const xyz = [];
    const shade = [];
    const uv = [];
    const tint = new T.Color();
    const isWaterTile = (x,z) => inLake(x+.5,z+.5) || (x >= -25 && x < 13 && z >= 6 && z < 10);
    for (let z = -62; z < 63; z++) {
        for (let x = -65; x < 65; x++) {
            if (isWaterTile(x,z)) {
                // Seal the gap between the grass and the lower water surface.
                for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    if (isWaterTile(x+dx,z+dz)) continue;
                    batch(outside,"box",0x80795a,x+.5+dx*.53,-.26,z+.5+dz*.53,
                        dx ? .062 : 1.04,.45,dz ? .062 : 1.04);
                }
                continue;
            }
            xyz.push(x, -.03, z, x, -.03, z + 1, x + 1, -.03, z, x, -.03, z + 1, x + 1, -.03, z + 1, x + 1, -.03, z);
            uv.push(x / 6, z / 6, x / 6, (z + 1) / 6, (x + 1) / 6, z / 6,
                x / 6, (z + 1) / 6, (x + 1) / 6, (z + 1) / 6, (x + 1) / 6, z / 6);
            const verge = .90 + Math.sin(x * .29 + z * .36) * .12 + Math.cos(z * .49 - x * .46) * .10;
            tint.setScalar(.63 + verge*.39 + random() * .017);
            for (let i = 0; i < 6; i++) shade.push(tint.r, tint.g, tint.b);
        }
    }
    ground.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    ground.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
    ground.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    ground.computeVertexNormals();
    const grass = kit.seasons.surface(paperTexture(random, "#f9fcf5"), "meadow");
    grass.vertexColors = true;
    mesh(outside, ground, grass, 0, 0, 0, 1, 1, 1);

    const water = new T.ShaderMaterial({
        uniforms: {
            time: { value: 0 }, light: { value: 1 },
            sky: { value: new T.Color(0xd3e3d0) },
            zenith: { value: new T.Color(0x78b1c5) },
            skyLight: { value: new T.Color(0xffe8c5) },
            lamp: { value: 0 }, night: { value: 0 }, lunar: { value: moonDirection },
            lakeOval: { value: new T.Vector4(lake.x, lake.z, lake.rx, lake.rz) }
        },
        vertexShader: `
            varying vec3 world;
            void main() {
                world = (modelMatrix * vec4(position,1.0)).xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
            }`,
        fragmentShader: `
            varying vec3 world;
            uniform float time, light, lamp, night;
            uniform vec3 sky, zenith, skyLight, lunar;
            uniform vec4 lakeOval;

            float lanternReflection(vec2 point, vec2 source, float ripples) {
                vec2 facing = normalize(cameraPosition.xz - source + vec2(.00001));
                vec2 offset = point - source;
                float away = dot(offset, facing);
                float across = dot(offset, vec2(-facing.y, facing.x)) + ripples * .37;
                return exp(-across * across * 1.5 - away * away * .13) * smoothstep(-1.4, 1.2, away);
            }

            void main() {
                vec2 p = world.xz;
                vec2 skew = vec2(sin(p.y*.54+time*.69), cos(p.x*.47-time*.37));
                float swell = sin(dot(p,vec2(.98,2.78))+skew.x*1.7-time*1.13);
                float ripple = cos(dot(p,vec2(-2.86,2.47))+skew.y*1.92+time*1.57);
                float detail = sin(dot(p,vec2(6.7,5.9))+swell*1.19-time*2.4);
                vec3 n = normalize(vec3(.070*swell+.024*detail,1.0,.073*ripple+.030*detail));
                vec3 view = normalize(cameraPosition-world);
                float grazing = pow(1.0-clamp(dot(view,n),0.0,1.0),3.0);
                float skySheen = .12 + grazing*.48;
                float edge = length((p-lakeOval.xy)/lakeOval.zw);
                float shoal = smoothstep(.58,1.01,edge);
                if (p.x > -25.0 && p.x < 10.0 && abs(p.y-8.0) < 2.1) {
                    shoal = smoothstep(1.1,2.0,abs(p.y-8.0));
                }
                vec3 pool = mix(vec3(.012,.155,.202),vec3(.069,.362,.327),shoal);
                float caustic = abs(sin(5.*p.x+skew.y*3.+time*.31)+cos(p.y*4.+swell-time*.58));
                pool += vec3(.04,.13,.09)*(1.-smoothstep(.02,.13,caustic))*shoal;
                vec3 reflection = reflect(-view,n);
                float gleam = pow(max(0.0,dot(reflection,normalize(vec3(-.56,.79,.25)))),24.0);
                vec3 reflectedSky = mix(sky, zenith, smoothstep(-.05,.7,reflection.y));
                vec3 color = pool*light + reflectedSky*skySheen*(.53+.055*swell+.048*ripple);
                color += skyLight*gleam*light*.38;
                float glint = sin(p.x*5.+swell*2.6+time*.84+skew.x*2.) + cos(p.y*23.+ripple*3.8+time*1.8);
                color += vec3(.42,.58,.54)*smoothstep(1.925,1.995,glint)*light;
                if (night > .025) {
                    float bearing = atan(reflection.z, reflection.x);
                    float height = .135 + .052 * sin(bearing * 2.0 - time * .105);
                    float aurora = exp(-abs(reflection.y - height) * 8.0) * (.56 + .44 * cos(bearing + 1.92));
                    float moon = pow(max(0.0, dot(reflection, lunar)), 74.0);
                    color += (vec3(.013,.074,.051) * aurora + vec3(.15,.21,.34) * moon) * night * (.32 + grazing * .68);
                }
                float foam = exp(-abs(edge-.975)*65.0)*smoothstep(.18,.82,swell*.6+ripple*.4);
                if (p.x > 8.9) color += vec3(.084,.119,.096)*foam*light;
                if (lamp > .025) {
                    float sparkle = pow(max(0.0, .55 + .23*swell + .17*ripple + .12*detail), 2.7);
                    float gold = lanternReflection(p, vec2(9.2,14.8), ripple)
                        + .72 * lanternReflection(p, vec2(-1.9,10.0), ripple)
                        + .51 * lanternReflection(p, vec2(12.0,5.55), ripple);
                    color += vec3(.40,.195,.062) * lamp * gold * sparkle;
                }
                // Fade the outer sea into the sky before its rectangular limits
                // come into view in the portrait overview.
                color = mix(color, sky, smoothstep(160., 300., length(p)));
                gl_FragColor = vec4(color,1.0);
                #include <encodings_fragment>
            }`
    });
    mesh(outside, new T.CircleGeometry(1, 88), water, lake.x, -.305, lake.z, lake.rx + .86, lake.rz + .86, 1).rotation.x = -Math.PI / 2;
    mesh(outside, new T.PlaneGeometry(38, 4), water, -6, -.304, 8, 1, 1, 1).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 132; i++) {
        const a = i / 132 * TAU;
        const x = lake.x + Math.cos(a) * lake.rx, z = lake.z + Math.sin(a) * lake.rz;
        if (Math.abs(z - 15.4) < 2 && x < 10) continue;
        const size = .13 + random() * .42;
        batch(outside, "pebble", [0xb4b19a, 0x989d83, 0xc5ae92][i % 3], x, -.08, z, size * 1.65, size * .69, size, a);
    }
    for (let i = 0; i < 68; i++) {
        const x = -21.8 + i * .44;
        if (Math.abs(x) < 2.4) continue;
        for (const side of [-1, 1]) {
            const z = 8 + side * (1.93 + random() * .22);
            batch(outside, "pebble", i % 2 ? 0x9e9e80 : 0xbdb098, x, -.065, z, .28 + random() * .24, .13 + random() * .14, .32, random() * 4);
        }
    }
    for (let row = 0; row < 19; row++) {
        const z = 4.75 + row * .36;
        const y = walkHeight(0, z);
        for (let col = 0; col < 7; col++) {
            batch(outside, (row + col) % 2 ? "cobble" : "cobbleWide", stones[(row + col) % stones.length],
                (col - 3) * .48, y - .057, z, .469, .16, .347, (random() - .5) * .075);
        }
        batch(outside, "box", 0x756e5c, 0, y - .125, z, 3.41, .163, .401);
        for (const side of [-1, 1]) {
            batch(outside, "cobbleWide", [0xa09882, 0xb4aa94, 0x938976][row % 3], side * 1.83, y + .22, z, .31, .55, .374);
            batch(outside, "cobble", 0xc4b59b, side * 1.83, y + .49, z, .38, .12, .377);
        }
    }
    const paths = [
        [[0, 20], [0, 11], [0, 4.25], [-4.8, -.8], [-5, -2.6]],
        [[-1, 4.1], [-6.7, 3.1], [-12, 5.4], [-16, 5.2]],
        [[-1, 4.3], [3.8, 3.6], [8.5, 3.55], [12, 3.72]],
        [[0, 11.3], [2.8, 13.3], [6.5, 15.4], [8.15, 15.4]],
        [[0, 16.7], [-4, 17.45], [-8.05, 18.53], [-11.25, 19.03], [-13.6, 18.12]],
        [[0, 15.3], [-.77, 14.15], [-1.64, carouselGround.z], [carouselGround.boardingX + .27, carouselGround.z]]
    ];
    for (const path of paths) {
        const curve = new T.CatmullRomCurve3(path.map(([x, z]) => new T.Vector3(x, 0, z)));
        const steps = Math.ceil(curve.getLength() / .44);
        for (let i = 0; i <= steps; i++) {
            const p = curve.getPointAt(i / steps);
            if (Math.abs(p.x) < 2.05 && Math.abs(p.z - 8) < 3.48) continue;
            const dir = curve.getTangentAt(i / steps);
            const angle = Math.atan2(dir.x, dir.z);
            if (!inLake(p.x, p.z) && !airfieldWalkHeight(p.x, p.z) && (p.x >= 13 || Math.abs(p.z - 8) >= 2.12)) {
                batch(outside, "box", 0x746b55, p.x, -.031, p.z, 2.28, .076, .492, angle);
            }
            for (let col = -2; col <= 2; col++) {
                const side = col * .50 + (i % 2 ? .07 : -.07);
                const x = p.x + dir.z * side, z = p.z - dir.x * side;
                if (inLake(x, z) || airfieldWalkHeight(x, z) || Math.abs(z - 8) < 1.9 && x < 13) continue;
                batch(outside, (i + col) % 2 ? "cobble" : "cobbleWide", stones[(i * 3 + col + 2) % stones.length],
                    x, .019 + random() * .008, z, .49 + random() * .034, .066, .425 + random() * .04, angle + (random() - .5) * .18);
            }
        }
    }
    for (const [x, z] of [[-1.9, 11.7], [1.9, 4.4], [-3.3, -1.4], [-7.6, -1.4], [-11.2, 4.1], [-14.1, 6.1], [5.2, 4.2], [9.3, 4.8], [6.18, 14.18], [1.8, 15.85], [-7.42, 16.97]]) {
        mesh(outside, "rod", colors.darkTeal, x, .98, z, .055, 2.04, .055);
        mesh(outside, "rod", glowing, x, 2.04, z, .151, .33, .151);
        mesh(outside, "cone", colors.darkTeal, x, 2.265, z, .227, .21, .227);
        mesh(outside, "cylinder", colors.gold, x, 1.84, z, .18, .075, .18);
        mesh(outside, "sphere", colors.gold, x, 2.375, z, .062, .063, .062);
        mesh(outside, "cylinder", 0x897b62, x, .12, z, .22, .24, .22);
        for (let i = 0; i < 4; i++) {
            const angle = Math.PI / 4 + i * Math.PI / 2;
            batch(outside, "rod", colors.darkTeal, x + Math.cos(angle) * .168, 2.025,
                z + Math.sin(angle) * .168, .016, .385, .016);
        }
    }

    const leaves = [0x426b3e, 0x567746, 0x759251, 0x8ca462].map(color =>
        new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .92 }));
    for (const [x, z] of [[-1.63,14.4],[1.8,13.4],[-2.1,10.8],[2.4,4.75],[-3.3,3.9],[-5.5,2.9],[-4.1,1.3],[-7.8,-.5]]) {
        for (let i = 0; i < 43; i++) {
            const angle = random() * TAU;
            const radius = Math.sqrt(random()) * .91;
            const px = x + Math.cos(angle) * radius;
            const pz = z + Math.sin(angle) * radius;
            if (!canWalk(px, pz)) continue;
            const height = .11 + random() * .23;
            for (let j = 0; j < 3; j++) {
                batch(outside, "leaf", leaves[(i + j) % leaves.length], px, -.022, pz, height * .42,
                    height * (.82 + random() * .45), height * 1.02, angle + j * 2.4);
            }
        }
    }

    orchard(outside,kit,glowing,paths,walkHeight,inLake);
    for (const [x, z] of [[-18,14],[-10,12.6],[-10,11],[-14,-2],[-1,-5],[4,-8],[19,4],[22,2],[25,1],[29,3],[34,8],[37,14],[17,28],[24,30],[31,27]]) {
        for (let i = 0; i < 7; i++) {
            const angle = i * 2.4;
            const radius = Math.sqrt(random()) * 1.55;
            const px = x + Math.cos(angle) * radius, pz = z + Math.sin(angle) * radius;
            if (inLake(px, pz, -.08)) continue;
            const size = .27 + random() * .55;
            batch(outside, "shrub", [0x3e6d45, 0x4f7545, 0x6e914d][i % 3], px, size * .62, pz,
                size * 1.15, size * .68, size, angle, true);
        }
    }
    for (const [x, z] of [[-3.9, .4], [-7.4, .4], [3.4, 1.4], [-12.7, 5.2], [-18.7, 6.2], [8.1, 4.9], [15.5, 4.4], [-2.7, 11.4], [3.4, 16.4], [-7.35, 17.07], [6.0, 14.2], [-11, -1]]) {
        for (let i = 0; i < 25; i++) {
            const a = random() * TAU;
            const r = Math.sqrt(random()) * 1.35;
            const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
            if (inLake(px, pz) || !canWalk(px, pz)) continue;
            const height = .13 + random() * .34;
            for (let j=0;j<4;j++) {
                batch(outside,"leaf",leaves[(i+j)%4],px,-.021,pz,.16,height*.67,.36,a+j*1.57);
            }
            batch(outside, "box", 0x55774b, px, height / 2, pz, .025, height, .025, a);
            if (i % 3) {
                const pollen = [.069, .065, .077, .071, .062];
                const petals = [0xffe9cb, 0xf284a0, 0xc593e7, 0xffbf38][i % 4];
                for (let j = 0; j < 5; j++) {
                    const turn = j * TAU / 5;
                    batch(outside, "bud", petals, px + Math.sin(turn) * .075, height, pz + Math.cos(turn) * .075, pollen[j], .042, .062, turn);
                }
                batch(outside, "sphere", 0xe5b465, px, height + .023, pz, .047, .039, .047);
            }
        }
    }
    for (let i = 0; i < 27; i++) {
        const x = -3.8 - random() * 15;
        const z = 6.4 + random() * 3.2;
        batch(outside, "cylinder", i % 3 ? 0x57815c : 0x8bb879, x, -.279, z, .18 + random() * .29, .026, .21, random() * TAU);
        if (i % 4 === 0) batch(outside, "sphere", 0xe9a9b1, x, -.20, z, .125, .10, .115);
    }
    buildIsland(outside,kit,glowing,water);
    return { water, paths };
}

function buildWheel(outside, kit, glowing, planks) {
    const { mesh, group, bar, batch } = kit;
    const wheel = group(outside, wheelCenter.x, 0, wheelCenter.z);
    const radius = 6;
    const axle = 8.04;
    const cabinOffset = 1.76;
    const rotor = group(wheel, 0, axle, 0);
    const rideLamps = [0xffd896, 0xffedc7, 0xf8b78e].map(color =>
        new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .24, roughness: .51 }));
    mesh(wheel, "cylinder", 0xa29073, 0, -.15, 0, 7.25, .27, 3.36);
    mesh(wheel, "cylinder", colors.path, 0, -.029, 0, 6.96, .04, 3.23);
    for (const x of [-4.15, 4.15]) {
        for (const z of [-1.55, .75]) {
            bar(wheel, [x, .12, z], [0, axle, .72 * Math.sign(z)], .18, colors.teal, true);
            mesh(wheel, "rounded", colors.darkTeal, x, .18, z, .63, .38, .59, true);
            mesh(wheel, "cylinder", colors.gold, x, .385, z, .13, .045, .13);
        }
    }
    bar(wheel, [-2.27, 3.31, -1.06], [2.27, 3.31, -1.06], .101, colors.teal);
    bar(wheel, [0, axle, -1.36], [0, axle, .83], .36, colors.gold);
    for (const z of [-.28, .28]) {
        mesh(rotor, new T.TorusGeometry(radius, .085, 9, 90), colors.teal, 0, 0, z, 1, 1, 1, true);
        mesh(rotor, new T.TorusGeometry(radius - .27, .037, 7, 80), colors.gold, 0, 0, z, 1, 1, 1);
    }
    mesh(rotor, "sphere", colors.gold, 0, 0, .53, .58, .58, .26);
    mesh(rotor, new T.TorusGeometry(.48, .046, 7, 42), colors.cream, 0, 0, .70, 1, 1, 1);
    const crest = heart(.41);
    mesh(rotor, crest, colors.rose, 0, 0, .80, 1, 1, 1);
    const cabins = [];
    const cabinShell = new T.LatheGeometry([[0,-1.01],[.38,-1.01],[.57,-.94],[.68,-.83],[.73,-.72],[0,-.71]]
        .map(([r,y]) => new T.Vector2(r,y)), 30);
    const canopy = new T.LatheGeometry([[0,.643],[.77,.651],[.76,.68],[.56,.711],[.36,.763],[.18,.86],[.045,.91]]
        .map(([r,y]) => new T.Vector2(r,y)), 30);
    const occupants = [0xcf4757, 0x299090, 0xe69729, 0x8861b1];
    const rails = new T.TorusGeometry(.70, .021, 8, 40).rotateX(-Math.PI / 2);
    for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10;
        const x = Math.sin(a) * radius, y = -Math.cos(a) * radius;
        bar(rotor, [0, 0, .27], [x, y, .27], .036, colors.gold);
        bar(rotor, [0, 0, -.27], [x, y, -.27], .036, colors.gold);
        const pivot = group(rotor, x, y, cabinOffset);
        const cabin = group(pivot, 0, -.84, 0);
        const trim = occupants[i % occupants.length];
        bar(rotor, [x, y, .29], [x, y, cabinOffset + .02], .069, colors.gold);
        mesh(pivot, "sphere", colors.gold, 0, -.021, 0, .12, .115, .09);
        mesh(cabin, cabinShell, trim, 0, 0, 0, 1, 1, .94, true);
        mesh(cabin, canopy, trim, 0, 0, 0, 1, 1, .95, true);
        mesh(cabin, rails, colors.cream, 0, -.711, 0, 1.04, 1, .96);
        mesh(cabin, rails, colors.gold, 0, .650, 0, 1.087, 1, .967);
        mesh(cabin, "sphere", colors.gold, 0, .886, 0, .064, .075, .064);
        mesh(cabin, "sphere", glowing, 0, .552, 0, .079, .071, .079);
        mesh(cabin, crest, colors.cream, 0, -.849, .655, .26, .26, .26).rotation.x = .52;
        for (const side of [-1, 1]) {
            for (const z of [-.365, .385]) {
                bar(cabin, [side * .525, -.694, z], [side * .546, .658, z], .035, colors.gold);
                mesh(cabin, "sphere", colors.cream, side * .526, -.31, z, .05, .032, .05);
            }
            bar(cabin, [side * .624, -.335, -.36], [side * .624, -.335, .37], .029, colors.cream);
        }
        mesh(cabin, "rounded", colors.wood, 0, -.576, -.255, 1.047, .218, .43);
        mesh(cabin, "rounded", colors.cream, 0, -.447, -.249, 1.052, .091, .416);
        mesh(cabin, "rounded", colors.cream, 0, -.226, -.442, 1.044, .429, .093);
        const seatPositions = [[-.25, -.55, -.34], [.25, -.55, -.34],
            [-.25, -.55, .16], [.25, -.55, .16]];
        const seats = seatPositions.map(([sx, sy, sz]) => group(cabin, sx, sy, sz));
        for (const [sx, sy, sz] of seatPositions) {
            mesh(cabin, "rounded", colors.wood, sx, sy - .02, sz, .34, .12, .26);
            mesh(cabin, "rounded", colors.cream, sx, sy + .09, sz - .16, .36, .06, .08);
        }
        const seat = seats[0];
        const view = group(cabin, 0, .25, .28);
        dressWheel(kit,rotor,cabin,trim,i,glowing);
        instanceParts(cabin);
        cabins.push({ pivot, seat, seats, view });
    }
    const haloPositions = [];
    for (let i = 0; i < 96; i++) {
        const a = i * TAU / 96;
        const x = Math.sin(a) * radius, y = Math.cos(a) * radius;
        batch(rotor, "sphere", rideLamps[Math.floor(i / 4) % rideLamps.length], x, y, .374, .059, .059, .052);
        haloPositions.push(x, y, .43);
    }
    const haloArt = document.createElement("canvas");
    haloArt.width = haloArt.height = 32;
    const paint = haloArt.getContext("2d");
    const gradient = paint.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(.28, "rgba(255,255,255,.47)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 32, 32);
    const haloMaterial = new T.PointsMaterial({
        map: new T.CanvasTexture(haloArt), color: 0xffab64, size: .38, opacity: 0,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    const halos = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(haloPositions, 3)), haloMaterial);
    rotor.add(halos);
    const { front, back, width, stepDepth, stepRise, steps } = wheelDeck;
    for (let i = 0; i < steps; i++) {
        const height = stepRise * (i + 1);
        mesh(wheel, "rounded", planks[i], 0, height / 2, front - (i + .5) * stepDepth, width, height, stepDepth, true);
    }
    const deckHeight = (steps + 1) * stepRise;
    const plankWidth = (front - steps * stepDepth - back) / 4;
    for (let i = 0; i < 4; i++) {
        const z = back + (i + .5) * plankWidth;
        batch(wheel, "box", planks[i], 0, deckHeight / 2, z, width, deckHeight, plankWidth - .008);
    }
    for (const side of [-1, 1]) {
        for (const z of [back + .03, (back + front) / 2, front - .09]) {
            mesh(wheel, "rod", colors.teal, side * 1.36, .46, z, .049, .88, .049);
            mesh(wheel, "sphere", rideLamps[0], side * 1.36, .93, z, .074, .073, .074);
        }
        bar(wheel, [side * 1.36, .87, front - .07], [side * 1.36, .87, back], .045, colors.gold);
        mesh(wheel, "rod", colors.teal, side * 1.40, 1.23, front + .15, .076, 2.46, .076);
        mesh(wheel, "sphere", rideLamps[1], side * 1.40, 2.47, front + .15, .104, .125, .104);
    }
    bar(wheel, [-1.40, 2.40, front + .15], [1.40, 2.40, front + .15], .055, colors.gold);
    mesh(wheel, crest, colors.rose, 0, 2.48, front + .22, .54, .54, .54);
    instanceParts(wheel);
    instanceParts(rotor);
    return { rotor, cabins, rideLamps, halos };
}

function boatWake(outside) {
    const count = 20;
    const lifespan = 2.1;
    const trail = Array.from({ length: count }, () => ({ life: 0, x: 0, z: 0, yaw: 0, speed: 0 }));
    const strength = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage);
    const geometry = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    geometry.setAttribute("strength", strength);
    const material = new T.ShaderMaterial({
        vertexShader: `
            attribute float strength;
            varying vec2 surface;
            varying float opacity;
            void main() {
                surface = position.xz;
                opacity = strength;
                gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            varying vec2 surface;
            varying float opacity;
            void main() {
                float spread = abs(surface.x);
                float distance = abs(surface.y - (.47 - .89*spread));
                float ribbon = 1.0 - smoothstep(.009,.101,distance);
                float skirt = (1.0 - smoothstep(.63,1.0,spread))*smoothstep(.10,.27,spread);
                float breakup = .76 + .24*sin(surface.y*20.0 + surface.x*15.0);
                gl_FragColor = vec4(.73,.91,.83,ribbon*skirt*opacity*breakup);
            }`,
        transparent: true, depthWrite: false, toneMapped: false
    });
    const foam = new T.InstancedMesh(geometry, material, count);
    foam.frustumCulled = false;
    foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
    outside.add(foam);
    const transform = new T.Object3D();
    let next = 0;
    let interval = 0;
    function clear() {
        for (const item of trail) item.life = 0;
        interval = 0;
        foam.visible = false;
    }
    function update(dt, position, yaw, speed) {
        interval -= dt;
        if (Math.abs(speed) > .60 && interval <= 0) {
            const heading = yaw + (speed < 0 ? Math.PI : 0);
            const item = trail[next];
            const x = position.x - Math.sin(heading) * 1.47;
            const z = position.z - Math.cos(heading) * 1.47;
            if (inLake(x, z)) {
                Object.assign(item, { x, z, yaw: heading, life: lifespan, speed: Math.abs(speed) });
                next = (next + 1) % count;
            }
            interval = .115;
        }
        let active = false;
        for (let i = 0; i < trail.length; i++) {
            const item = trail[i];
            item.life = Math.max(0, item.life - dt);
            const age = 1 - item.life / lifespan;
            const alpha = (1 - age) ** 1.6 * Math.min(.38, item.speed * .085);
            strength.setX(i, alpha);
            if (alpha <= 0) continue;
            active = true;
            transform.position.set(item.x, -.292, item.z);
            transform.rotation.y = item.yaw;
            transform.scale.set(.71 + age * 1.24, 1, .31 + age * .40);
            transform.updateMatrix();
            foam.setMatrixAt(i, transform.matrix);
        }
        foam.visible = active;
        if (active) {
            foam.instanceMatrix.needsUpdate = true;
            strength.needsUpdate = true;
        }
    }
    clear();
    return { clear, update };
}

function buildHarbor(outside, kit, glowing, planks) {
    const { mesh, group, bar, batch } = kit;
    const pier = group(outside, 6.4, 0, 15.4);
    for (let i = 0; i < 11; i++) {
        const x = .10 + i * .221;
        batch(pier, "box", planks[i % planks.length], x, -.058, 0, .211, .17, 2.32 + Math.sin(i * 2.4) * .035);
        for (const z of [-.94, .94]) batch(pier, "sphere", 0x574538, x, .028, z, .019, .007, .018);
    }
    for (const x of [.14, 1.16]) {
        for (const z of [-1.06, 1.06]) {
            mesh(pier, "cylinder", colors.bark, x, -.18, z, .115, 1.44, .115, true);
            mesh(pier, "sphere", colors.cream, x, .57, z, .120, .075, .120);
        }
    }
    for (const x of [.14]) {
        const rope = new T.QuadraticBezierCurve3(new T.Vector3(x, .46, -1.06),
            new T.Vector3(x + .71, .20, -1.068), new T.Vector3(x + 1.34, .46, -1.06));
        mesh(pier, new T.TubeGeometry(rope, 16, .022, 6), 0xcbb590, 0, 0, 0, 1, 1, 1);
    }
    for (const x of [2.02, 2.32]) mesh(pier, "rod", 0x58625d, x, .11, -.57, .049, .16, .049);
    mesh(pier, "rounded", 0x58625d, 2.17, .182, -.57, .55, .086, .091);
    mesh(pier, "rounded", colors.darkTeal, .31, 1.34, -1.17, .82, .34, .14);
    mesh(pier, heart(.122), colors.cream, .31, 1.35, -1.09, 1, 1, 1);
    bar(pier, [.31,.10,-1.17], [.31,1.46,-1.17], .043, colors.bark);

    // Two short piers leave the central berth free for the boat.
    for (const spot of [places.fishing, places.dive]) {
        const deck = group(outside, 8, 0, spot.z);
        const side = spot === places.dive ? 1 : -1;
        for (let i = 0; i < 16; i++) {
            const x = -.43 + i * .249;
            batch(deck, "box", planks[i % planks.length], x, -.06, 0, .238, .17, 1.92);
            for (const z of [-.78, .78]) batch(deck, "sphere", colors.bark, x, .03, z, .018, .006, .018);
        }
        for (let i = 0; i < (side === 1 ? 3 : 2); i++) {
            batch(deck, "box", planks[i], .18, -.06, -side * (1.07 + i * .22), 1.31, .17, .21);
        }
        for (const x of [-.41, 1.34, 3.26]) {
            mesh(deck, "cylinder", colors.bark, x, -.31, side * .85, .105, 1.31, .105);
            mesh(deck, "sphere", colors.cream, x, .35, side * .85, .115, .065, .115);
        }
        if (side === 1) {
            for (const x of [1.91, 2.82]) {
                bar(deck, [x,.03,.79], [x,.68,.79], .038, colors.cream);
                bar(deck, [x,.68,.79], [x,.68,1.22], .038, colors.cream);
                bar(deck, [x,.68,1.22], [x,-.68,1.22], .038, colors.cream);
            }
            for (const y of [-.27,.05]) bar(deck, [1.91,y,1.22], [2.82,y,1.22], .05, colors.teal);
            const buoy = group(deck, .38, .55, .72);
            for (let i=0;i<8;i++) {
                mesh(buoy, new T.TorusGeometry(.33,.092,7,7,TAU/8), i%2 ? 0xff6532 : colors.milk,
                    0, 0, 0, 1, 1, 1).rotation.z = i * TAU / 8;
            }
        } else {
            mesh(deck, "cylinder", colors.teal, 1.23,.20,-.50,.23,.36,.23);
            mesh(deck, new T.TorusGeometry(.227,.029,7,24), colors.cream,1.23,.38,-.50,1,1,1).rotation.x=Math.PI/2;
            mesh(deck, "sphere", 0xff522d,1.26,.38,-.55,.082,.11,.082);
        }
    }

    const boat = group(outside, dockPoint.x, -.06, dockPoint.z);
    const hull = new T.Shape();
    hull.moveTo(0, 2);
    hull.bezierCurveTo(1.05, 1.75, 1, -1.41, .73, -1.58);
    hull.quadraticCurveTo(0, -1.81, -.73, -1.58);
    hull.bezierCurveTo(-1, -1.41, -1.05, 1.75, 0, 2);
    const body = new T.ExtrudeGeometry(hull, { depth: .57, bevelEnabled: true, bevelSegments: 3, bevelSize: .074, bevelThickness: .11 });
    mesh(boat, body, 0x3e8179, 0, .13, 0, .95, 1, 1, true).rotation.x = Math.PI / 2;
    const band = new T.ExtrudeGeometry(hull, { depth: .08, bevelEnabled: true, bevelSegments: 2, bevelSize: .034, bevelThickness: .029 });
    mesh(boat, band, 0xf0d3a5, 0, .21, 0, 1.013, 1, 1, true).rotation.x = Math.PI / 2;
    mesh(boat, new T.ShapeGeometry(hull), colors.bark, 0, .242, 0, .92, -.96, 1).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 16; i++) {
        const z = -1.56 + i * .218;
        const width = 1.56 * Math.max(.08, Math.sqrt(Math.max(0, 1 - ((z + .09) / 2.08) ** 2)) - Math.max(0, z) * .28);
        batch(boat, "box", planks[i % planks.length], 0, .252, z, width, .026, .209);
    }
    for (const side of [-1, 1]) {
        for (const z of [-1.14, -.42, .39, 1.01]) {
            mesh(boat, "rod", colors.gold, side * .67, .475, z, .032, .43, .032);
            mesh(boat, "sphere", colors.gold, side * .768, .181, z, .044, .037, .036);
        }
        const rail = new T.CatmullRomCurve3([
            new T.Vector3(side * .52, .65, -1.46), new T.Vector3(side * .706, .69, -.76),
            new T.Vector3(side * .72, .69, .48), new T.Vector3(side * .63, .68, 1.08),
            new T.Vector3(side * .39, .65, 1.53), new T.Vector3(0, .62, 1.89)
        ]);
        mesh(boat, new T.TubeGeometry(rail, 24, .039, 7), colors.cream, 0, 0, 0, 1, 1, 1);
    }
    for (const z of [-.79, .72]) {
        mesh(boat, "rounded", colors.wood, 0, .38, z, 1.28, .20, .33);
        mesh(boat, "rounded", z < 0 ? 0xd7a687 : 0xe0b899, 0, .489, z, 1.24, .077, .31);
        for (const x of [-.48, .48]) mesh(boat, "box", colors.bark, x, .32, z, .10, .187, .15);
    }
    const boatSeatPositions = [[-.34, .50, -.79], [.34, .50, -.79],
        [-.34, .50, .72], [.34, .50, .72]];
    const seats = boatSeatPositions.map(([sx, sy, sz]) => group(boat, sx, sy, sz));
    const helm = group(boat, 0, .32, .26);
    mesh(helm, "rounded", colors.bark, 0, .30, 0, .276, .60, .31);
    const tiller = group(helm, 0, .59, -.17);
    mesh(tiller, new T.TorusGeometry(.163, .022, 7, 22), 0x9c6648, 0, 0, 0, 1, 1, 1);
    for (let i = 0; i < 5; i++) {
        const angle = i * TAU / 5;
        bar(tiller, [0,0,0], [Math.cos(angle)*.195, Math.sin(angle)*.195, 0], .014, colors.gold);
    }
    mesh(tiller, "sphere", colors.cream, 0, 0, -.021, .046, .046, .020);
    mesh(boat, "rod", colors.bark, 0, .63, 1.37, .047, .80, .047);
    mesh(boat, "rounded", glowing, 0, 1.12, 1.37, .168, .22, .168);
    mesh(boat, "cone", colors.darkTeal, 0, 1.276, 1.37, .136, .136, .136);
    mesh(boat, "cylinder", colors.gold, 0, .988, 1.37, .112, .057, .112);
    const lifebuoy = group(boat, -.77, .48, -.47);
    lifebuoy.rotation.y = -Math.PI / 2;
    mesh(lifebuoy, new T.TorusGeometry(.167, .033, 8, 30), colors.rose, 0, 0, 0, 1, 1, 1);
    for (const angle of [.25, 1.82, 3.39, 4.96]) {
        const strap = mesh(lifebuoy, "rounded", colors.milk, Math.cos(angle) * .164, Math.sin(angle) * .164, .016, .069, .049, .040);
        strap.rotation.z = angle;
    }
    const dockRope = new T.QuadraticBezierCurve3(new T.Vector3(8.65, .187, 14.83),
        new T.Vector3(9.38, .087, 14.65), new T.Vector3(9.66, .49, 14.99));
    const mooring = mesh(outside, new T.TubeGeometry(dockRope, 18, .017, 6), 0xd6c19d, 0, 0, 0, 1, 1, 1);
    return { boat, tiller, seats, seat: seats[0], mooring, wake: boatWake(outside) };
}

function woodenPlanks(random) {
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = 128;
    grainCanvas.height = 512;
    const grain = grainCanvas.getContext("2d");
    grain.fillStyle = "#e6c29f";
    grain.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 92; i++) {
        const x = random() * 128, y = random() * 512;
        const length = 32 + random() * 440;
        const bend = (random() - .5) * 19;
        grain.beginPath();
        grain.moveTo(x, y - length * .5);
        grain.bezierCurveTo(x + bend, y - length * .20, x - bend, y + length * .29, x, y + length * .5);
        grain.strokeStyle = i % 3 ? "rgba(114,69,44,.13)" : "rgba(255,242,216,.29)";
        grain.lineWidth = .55 + random() * 1.7;
        grain.stroke();
    }
    const wood = new T.CanvasTexture(grainCanvas);
    wood.encoding = T.sRGBEncoding;
    wood.anisotropy = 4;
    return [0xc19676, 0xd0a081, 0xd7ad8a, 0xbd9274].map(color =>
        new T.MeshStandardMaterial({ color, map: wood, roughness: .87 }));
}

function roomMaterials(random, planks) {
    const plaster = [
        paperTexture(random, "#d79d91"),
        paperTexture(random, "#cba77e")
    ];
    const linen = paperTexture(random, "#e6d3b8");

    const rugs = [["#b97774", "#713e45"], ["#5f8774", "#406156"]].map(([base, border]) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        const ctx = canvas.getContext("2d");
        ctx.translate(256, 256);
        ctx.fillStyle = base;
        ctx.fillRect(-256, -256, 512, 512);
        for (const [radius, width, color] of [[239, 26, border], [248, 2, "#e4be97"], [225, 2, "#f0d6b0"], [203, 1.6, "#e5bd9b"], [194, 1.15, "#eccaa8"]]) {
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, TAU);
            ctx.lineWidth = width;
            ctx.strokeStyle = color;
            ctx.stroke();
        }
        ctx.fillStyle = "#ebc6a2";
        for (let i = 0; i < 32; i++) {
            ctx.save();
            ctx.rotate(i * TAU / 32);
            ctx.beginPath();
            ctx.moveTo(0, -224);
            ctx.quadraticCurveTo(-8, -215, 0, -204);
            ctx.quadraticCurveTo(8, -215, 0, -224);
            ctx.fill();
            ctx.fillRect(-1, -242, 2, 5);
            ctx.restore();
        }
        ctx.globalAlpha = .36;
        for (let i = 0; i < 8; i++) {
            ctx.save();
            ctx.rotate(i * TAU / 8);
            ctx.beginPath();
            ctx.ellipse(0, 45, 12, 31, 0, 0, TAU);
            ctx.fill();
            ctx.restore();
        }
        const texture = new T.CanvasTexture(canvas);
        texture.encoding = T.sRGBEncoding;
        texture.anisotropy = 4;
        return new T.MeshStandardMaterial({ map: texture, roughness: 1 });
    });
    const flame = new T.LatheGeometry([
        [.01, 0], [.16, .025], [.23, .16], [.20, .32], [.118, .47], [.075, .61], [0, .88]
    ].map(([x, y]) => new T.Vector2(x, y)), 14);
    const warm = [0xf3a656, 0xffd490].map(color =>
        new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .82 }));
    return { planks, plaster, linen, rugs, flame, warm };
}

function buildRoom(scene, kit, glowing, building, materials, isTree, videoEnabled = isTree) {
    const { mesh, group, batch, bar } = kit;
    const room = group(scene, isTree ? 140 : 100, 0, 0);
    const theme = Number(isTree);
    const wall = materials.plaster[theme];
    mesh(room, "box", colors.wood, 0, -.14, 0, 11.15, .28, 12.2);
    for (let i = 0; i < 26; i++) {
        const split = -3.6 + (i * 13 % 17) * .41;
        for (const [a, b, color] of [[-6, split, i], [split, 6, i + 2]]) {
            batch(room, "box", materials.planks[color % 4], (i - 12.5) * .42, .013,
                (a + b) / 2, .411, .029, b - a - .018);
        }
    }
    mesh(room, "box", wall, 0, 2.12, -6, 11.14, 4.25, .18, true);
    mesh(room, "box", wall, 0, 2.12, 6, 11.14, 4.25, .18);
    mesh(room, "box", 0xc4a98c, 0, 4.24, 0, 11.15, .14, 12.2);
    let windowViewTexture = null;
    if (isTree) {
        // Treehouse walls use warm timber boarding and a simple local view
        // panel. It stays procedural so no external panorama is required.
        const timber = new T.MeshStandardMaterial({ color: 0x8d5a3e, roughness: .93 });
        mesh(room, "box", timber, 0, 1.17, -5.88, 10.96, 1.64, .035);
        for (let i = -5; i <= 5; i++) mesh(room, "rod", 0x5e392d, i * 1.02, 1.17, -5.91, .026, 1.60, .026);
        const viewCanvas = document.createElement("canvas");
        viewCanvas.width = 512; viewCanvas.height = 256;
        const viewContext = viewCanvas.getContext("2d");
        const skyGradient = viewContext.createLinearGradient(0, 0, 0, 256);
        skyGradient.addColorStop(0, "#8dc9e4"); skyGradient.addColorStop(.58, "#d7e7cf");
        skyGradient.addColorStop(1, "#6d9a61");
        viewContext.fillStyle = skyGradient; viewContext.fillRect(0, 0, 512, 256);
        viewContext.fillStyle = "#6b925e";
        for (let i = 0; i < 18; i++) {
            const x = (i * 71) % 560 - 24, h = 48 + (i * 29) % 82;
            viewContext.beginPath(); viewContext.moveTo(x, 236); viewContext.lineTo(x + 32, 236 - h);
            viewContext.lineTo(x + 66, 236); viewContext.closePath(); viewContext.fill();
        }
        viewContext.fillStyle = "#fff2c5"; viewContext.font = "bold 23px sans-serif";
        viewContext.textAlign = "center"; viewContext.fillText("风铃树梢 · 小镇观景窗", 256, 38);
        windowViewTexture = new T.CanvasTexture(viewCanvas);
        windowViewTexture.encoding = T.sRGBEncoding;
        const viewMaterial = new T.MeshBasicMaterial({ map: windowViewTexture, side: T.DoubleSide });
        mesh(room, "box", viewMaterial, 1.72, 2.58, -5.925, 3.78, 2.16, .024);
        mesh(room, "box", colors.wood, 1.72, 3.71, -5.965, 4.06, .12, .18);
        mesh(room, "box", colors.wood, 1.72, 1.44, -5.965, 4.06, .12, .18);
        mesh(room, "box", colors.wood, -.26, 2.58, -5.965, .12, 2.38, .18);
        mesh(room, "box", colors.wood, 3.70, 2.58, -5.965, .12, 2.38, .18);
        const windowSeat = group(room, 1.72, 0, -4.92);
        mesh(windowSeat, "rounded", colors.wood, 0, .52, 0, 4.06, .20, 1.02);
        mesh(windowSeat, "rounded", 0xc88f67, 0, .67, .05, 3.72, .14, .78);
        for (const x of [-1.62, 1.62]) mesh(windowSeat, "cylinder", colors.bark, x, .30, 0, .11, .58, .11);
        mesh(windowSeat, "box", colors.gold, 0, .81, .02, 3.2, .045, .06);
    }
    for (const z of [-4.52, -1.5, 1.54, 4.55]) {
        mesh(room, "rounded", 0x977557, 0, 4.09, z, 10.98, .23, .31);
    }
    const panel = 0x56796b;
    for (const side of [-1, 1]) {
        mesh(room, "box", wall, side * 5.53, 2.12, 0, .18, 4.25, 12, true);
        mesh(room, "box", colors.teal, side * 5.4, .10, 0, .10, .20, 12);
        mesh(room, "box", panel, side * 5.4, .63, 0, .08, 1.04, 11.8);
        mesh(room, "rounded", colors.darkTeal, side * 5.32, 1.16, 0, .17, .13, 11.8);
        mesh(room, "rounded", colors.teal, side * 5.4, 3.85, 0, .15, .20, 12);
        for (let i = 0; i < 12; i++) batch(room, "box", 0x648577, side * 5.34, .62, (i - 5.5) * .98, .06, 1, .057);
    }
    mesh(room, "box", colors.teal, 0, .10, -5.86, 11, .2, .12);
    mesh(room, "box", panel, 0, .63, -5.86, 10.95, 1.04, .07);
    mesh(room, "rounded", colors.darkTeal, 0, 1.16, -5.78, 10.99, .13, .17);
    mesh(room, "rounded", colors.teal, 0, 3.85, -5.82, 11, .20, .15);
    const returnDoor = group(room, 0, 0, 5.87);
    returnDoor.rotation.y = Math.PI;
    building.door(returnDoor, 0, .04, 0, 1.64, 2.47);
    building.archWindow(room, -3.3, 1.45, -5.88, 1.42, 1.9);
    building.heartWindow(room, 3.13, 2.55, -5.88, .69);
    const rug = mesh(room, new T.CircleGeometry(1, 80), materials.rugs[theme], -1.0, .044, 1.05, 3.22, 2.54, 1);
    rug.rotation.set(-Math.PI / 2, 0, .04);
    for (let i = 0; i < 96; i++) {
        const angle = i * TAU / 96;
        batch(room, "box", 0xe0bd9b, -1.0 + Math.cos(angle) * 3.24, .033, 1.05 + Math.sin(angle) * 2.56, .12, .015, .022, -angle);
    }
    const hearth = group(room, -1.15, .02, -5.63);
    mesh(hearth, arch(2.16, 2.48), colors.cream, 0, 0, .04, 1, 1, 1);
    mesh(hearth, arch(1.72, 1.94), 0x432d28, 0, .10, .071, 1, 1, 1);
    mesh(hearth, "box", colors.wood, 0, 2.20, .16, 2.48, .18, .51);
    mesh(hearth, "rounded", colors.path, 0, .11, .31, 2.31, .19, .98);
    const tones = [0xc29f88, 0xcfb59f, 0xb59a88];
    for (let i = 0; i <= 12; i++) {
        const angle = Math.PI * i / 12;
        const brick = mesh(hearth, "rounded", tones[i % 3], Math.cos(angle) * .94, 1.19 + Math.sin(angle) * .94,
            .14, .24, .22, .23);
        brick.rotation.z = angle;
    }
    for (const x of [-.95, .95]) for (let row = 0; row < 5; row++) {
        mesh(hearth, "rounded", tones[row % 3], x, .23 + row * .195, .14, .24, .186, .23);
    }
    bar(hearth, [-.64,.24,.43], [.62,.24,.36], .11, colors.bark);
    bar(hearth, [-.53,.25,.27], [.57,.32,.56], .087, 0x674c40);
    const flames = [];
    for (let i = 0; i < 6; i++) {
        const flame = mesh(hearth, materials.flame, materials.warm[i % 2], (i - 2.5) * .205, .32, .45 + Math.cos(i * 3.5) * .08,
            .61, .60, .45);
        flames.push(flame);
        mesh(hearth, "sphere", materials.warm[0], (i - 2.5) * .22, .31, .51, .057, .034, .048);
    }
    const shelf = group(room, 3.2, .02, -5.22);
    mesh(shelf, "rounded", colors.darkTeal, 0, 1.49, -.30, 2.46, 3.07, .30);
    for (const x of [-1.18, 1.18]) mesh(shelf, "rounded", colors.teal, x, 1.52, .10, .15, 3.07, .74);
    for (let i = 0; i < 4; i++) {
        mesh(shelf, "box", colors.wood, 0, i * .77 + .10, 0, 2.4, .12, .70);
        for (let j = 0; j < 8; j++) {
            const x = (j - 3.5) * .26;
            const height = .39 + (i * 5 + j * 3) % 7 * .026;
            const y = i * .77 + .165 + height / 2;
            batch(shelf, "box", [0xcf9b67, 0x769a8e, 0xb57570, 0xe5c59a][(i + j) % 4],
                x, y, .007, .18 + j % 3 * .017, height, .35);
            batch(shelf, "box", colors.cream, x, y + height * .23, .19, .125, .018, .01);
        }
    }
    const sofa = group(room, 4.58, 0, .1);
    sofa.rotation.y = -Math.PI / 2;
    mesh(sofa, "rounded", colors.teal, 0, .30, 0, 3.34, .38, 1.40);
    mesh(sofa, "rounded", materials.linen, 0, 1.08, -.41, 3.19, 1.17, .42);
    for (const side of [-1, 1]) {
        mesh(sofa, "rounded", materials.linen, side * 1.44, .71, .08, .47, .68, 1.20);
        mesh(sofa, "rounded", materials.linen, side * .68, .53, .16, 1.33, .25, .96);
        const pillow = mesh(sofa, "rounded", side < 0 ? 0xc1817c : 0x719287,
            side * .94, .86, -.15, .65, .63, .25);
        pillow.rotation.z = side * .23;
        for (const z of [-.47, .51]) mesh(sofa, "rounded", colors.bark, side * 1.36, .13, z, .18, .25, .19);
    }
    // A low television faces the sofa. Its private material lets the room
    // interaction turn the screen glow on and off independently.
    const tv = group(room, -5.18, 1.62, 1.72);
    const tvFrame = new T.MeshStandardMaterial({ color: 0x263c48, roughness: .62 });
    let tvVideo = null, tvVideoTexture = null, tvFallbackTexture = null, screen;
    let tvAutoPlay = false;
    let tvLastPlayAttempt = 0;
    if (videoEnabled) {
        const fallbackCanvas = document.createElement("canvas");
        fallbackCanvas.width = 640; fallbackCanvas.height = 360;
        const fallbackContext = fallbackCanvas.getContext("2d");
        const fallbackGradient = fallbackContext.createLinearGradient(0, 0, 0, 360);
        fallbackGradient.addColorStop(0, "#183c51"); fallbackGradient.addColorStop(1, "#0e2338");
        fallbackContext.fillStyle = fallbackGradient; fallbackContext.fillRect(0, 0, 640, 360);
        fallbackContext.fillStyle = "#9de4e4"; fallbackContext.textAlign = "center";
        fallbackContext.font = "bold 28px sans-serif";
        fallbackContext.fillText("请放入已授权的视频文件", 320, 166);
        fallbackContext.font = "20px sans-serif"; fallbackContext.fillStyle = "#f4d99c";
        fallbackContext.fillText("media/tom-and-jerry.mp4", 320, 208);
        tvFallbackTexture = new T.CanvasTexture(fallbackCanvas);
        tvFallbackTexture.encoding = T.sRGBEncoding;
        tvVideo = document.createElement("video");
        tvVideo.src = "media/tom-and-jerry.mp4";
        tvVideo.muted = true; tvVideo.loop = true; tvVideo.playsInline = true; tvVideo.preload = "auto";
        tvVideo.setAttribute("aria-hidden", "true");
        tvVideo.style.cssText = "position:fixed;left:-8px;top:-8px;width:2px;height:2px;opacity:0;pointer-events:none";
        document.body.appendChild(tvVideo);
        tvVideo.load();
        tvVideoTexture = new T.VideoTexture(tvVideo);
        tvVideoTexture.encoding = T.sRGBEncoding;
        tvVideoTexture.minFilter = T.LinearFilter; tvVideoTexture.magFilter = T.LinearFilter;
    }
    const tvScreen = new T.MeshStandardMaterial({ color: videoEnabled ? 0xffffff : 0x16344e,
        map: tvFallbackTexture, emissive: 0x0a5d86, emissiveIntensity: 0, roughness: .36, metalness: .08 });
    mesh(tv, "rounded", tvFrame, 0, 0, 0, .18, 1.74, 2.82, true);
    screen = mesh(tv, "rounded", tvScreen, .104, .04, 0, .035, 1.32, 2.355, true);
    if (tvVideo) {
        const attemptAutoPlay = () => {
            if (!tvVideo || !tvAutoPlay || !tvVideo.paused) return;
            const now = performance.now();
            if (now - tvLastPlayAttempt < 700) return;
            tvLastPlayAttempt = now;
            tvVideo.play().catch(() => {});
        };
        tvVideo.addEventListener("loadeddata", () => {
            tvScreen.map = tvVideoTexture; tvScreen.color.set(0xffffff); tvScreen.needsUpdate = true;
            attemptAutoPlay();
        });
        tvVideo.addEventListener("canplay", attemptAutoPlay);
        tvVideo.addEventListener("error", () => {
            tvScreen.map = tvFallbackTexture; tvScreen.color.set(0xffffff); tvScreen.needsUpdate = true;
        });
    }
    mesh(tv, "box", colors.gold, .12, -.62, 0, .08, .08, .50);
    mesh(tv, "rounded", colors.wood, .22, -.82, 0, .42, .16, 1.12, true);
    mesh(tv, "cylinder", colors.gold, .25, -.69, -.41, .035, .17, .035);
    const tvGlow = mesh(tv, "sphere", tvScreen, .145, -.31, -.68, .035, .035, .035);
    const remote = group(room, -3.96, .11, 1.17);
    mesh(remote, "rounded", colors.darkTeal, 0, 0, 0, .11, .035, .27);
    mesh(remote, "sphere", colors.gold, 0, .038, .08, .025, .012, .025);
    const bookGlow = mesh(shelf, "sphere", glowing, 1.03, 2.72, .38, .075, .075, .075);
    bookGlow.visible = false;
    mesh(room, "cylinder", colors.wood, -1.44, .30, .65, .18, .59, .18);
    mesh(room, "cylinder", colors.wood, -1.44, .63, .65, .87, .13, .70);
    const tea = group(room, -1.42, .70, .67);
    mesh(tea, "cylinder", 0xbda378, 0, .019, 0, .50, .035, .36);
    mesh(tea, "sphere", 0x7a9f8e, -.09, .16, -.05, .18, .14, .15);
    mesh(tea, "sphere", colors.gold, -.09, .306, -.05, .036, .036, .033);
    for (const [x, z] of [[.24,.08],[-.25,.18]]) {
        mesh(tea, "cylinder", colors.cream, x, .05, z, .095, .022, .095);
        mesh(tea, "rounded", 0xe4bfb1, x, .118, z, .126, .126, .126);
    }
    const picture = group(room, -5.38, 2.32, -2.42);
    picture.rotation.y = Math.PI / 2;
    mesh(picture, "rounded", colors.wood, 0, 0, 0, .94, 1.17, .105);
    mesh(picture, "rounded", colors.cream, 0, 0, .06, .78, .99, .025);
    mesh(picture, heart(.20), colors.rose, 0, .08, .081, 1, 1, 1);
    for (const side of [-1, 1]) {
        mesh(room, "rod", colors.gold, side * 4.6, 3.08, -5.72, .038, .63, .047);
        mesh(room, "cone", colors.cream, side * 4.6, 3.22, -5.64, .24, .27, .21);
        mesh(room, "sphere", glowing, side * 4.6, 3.10, -5.61, .115, .11, .10);
    }
    roomDecor(room, kit, glowing, isTree);
    instanceParts(hearth);
    instanceParts(shelf);
    instanceParts(sofa);
    room.visible = false;
    return { room, flames, interactive: {
        tv, screen, tvScreen, tvGlow, remote, tvOn: false,
        videoPath: videoEnabled ? "media/tom-and-jerry.mp4" : "", video: tvVideo,
        startVideo() {
            if (!tvVideo) return;
            tvAutoPlay = true;
            if (!tvVideo.paused) return;
            const now = performance.now();
            if (now - tvLastPlayAttempt < 250) return;
            tvLastPlayAttempt = now;
            tvVideo.play().catch(() => {});
        },
        ensureVideoPlaying() {
            if (!tvVideo || !tvAutoPlay || !tvVideo.paused) return;
            const now = performance.now();
            if (now - tvLastPlayAttempt < 700) return;
            tvLastPlayAttempt = now;
            tvVideo.play().catch(() => {});
        },
        stopVideo() {
            tvAutoPlay = false;
            if (tvVideo) { tvVideo.pause(); tvVideo.currentTime = 0; }
        },
        sofa, sofaPulse: 0, bookGlow, bookPulse: 0, bookIndex: 0,
        bookTitles: ["风铃树屋日记", "云上植物图鉴", "小镇风景地图"]
    } };
}

function buildTreehousePlanRoom(scene, kit, building) {
    // This room is deliberately independent from buildRoom. It is a 3D
    // reading of the supplied apartment plan, with the plan's circulation and
    // room proportions kept visible from the exploration camera.
    const { mesh, group, flush } = kit;
    const room = group(scene, 100, 0, 0);
    const L = -4.90, R = 4.90, split = .18, northR = 3.28;
    const top = -5.30, bedHall = -2.74, kitchenTop = -1.84;
    const bathTop = -.34, masterTop = 1.08, south = 5.30, mainSouth = 4.22;
    const wallHeight = 2.56;
    const floorMat = new T.MeshStandardMaterial({ color: 0xd9c9af, roughness: .91 });
    const wallMat = new T.MeshStandardMaterial({ color: 0x9a9185, roughness: .86 });
    const trimMat = new T.MeshStandardMaterial({ color: 0xeadfc9, roughness: .84 });
    const glassMat = new T.MeshStandardMaterial({
        color: 0x8bc9d8, transparent: true, opacity: .34, roughness: .18, metalness: .05
    });
    const woodMat = new T.MeshStandardMaterial({ color: 0x8a5d44, roughness: .88 });
    const white = new T.MeshStandardMaterial({ color: 0xf4eee3, roughness: .82 });
    const roomTile = (x, z, w, d, color) => mesh(room, "box", color, x, .035, z, w, .045, d);
    mesh(room, "box", floorMat, 0, -.12, 0, 9.98, .24, 10.78);
    roomTile(-3.12, -4.02, 3.45, 2.20, 0xc9dded); // 儿童房 · 浅蓝
    roomTile(.88, -4.02, 4.92, 2.20, 0xf2c4cd);   // 次卧 · 粉色
    roomTile(2.55, -1.12, 4.70, 1.40, 0xe8d9b9);  // 厨房
    roomTile(2.55, .37, 2.85, 1.34, 0xd8e0d0);    // 卫生间
    roomTile(2.55, 2.65, 4.70, 2.38, 0xc8d0b8);   // 主卧
    roomTile(-2.36, 4.76, 4.92, 1.08, 0xb6cfc3);  // 阳台
    roomTile(-2.36, .74, 4.92, 6.54, 0xe2d8c5);   // 客厅

    const wallX = (z, x1, x2, gaps = []) => {
        const sorted = gaps.slice().sort((a, b) => a.center - b.center);
        let cursor = x1;
        for (const gap of sorted) {
            const a = Math.max(x1, gap.center - gap.width / 2);
            const b = Math.min(x2, gap.center + gap.width / 2);
            if (a > cursor) mesh(room, "box", wallMat, (cursor + a) / 2, wallHeight / 2, z, a - cursor, wallHeight, .14, true);
            cursor = Math.max(cursor, b);
        }
        if (cursor < x2) mesh(room, "box", wallMat, (cursor + x2) / 2, wallHeight / 2, z, x2 - cursor, wallHeight, .14, true);
        mesh(room, "box", trimMat, (x1 + x2) / 2, wallHeight + .05, z, x2 - x1, .10, .19);
    };
    const wallZ = (x, z1, z2, gaps = []) => {
        const sorted = gaps.slice().sort((a, b) => a.center - b.center);
        let cursor = z1;
        for (const gap of sorted) {
            const a = Math.max(z1, gap.center - gap.width / 2);
            const b = Math.min(z2, gap.center + gap.width / 2);
            if (a > cursor) mesh(room, "box", wallMat, x, wallHeight / 2, (cursor + a) / 2, .14, wallHeight, a - cursor, true);
            cursor = Math.max(cursor, b);
        }
        if (cursor < z2) mesh(room, "box", wallMat, x, wallHeight / 2, (cursor + z2) / 2, .14, wallHeight, z2 - cursor, true);
        mesh(room, "box", trimMat, x, wallHeight + .05, (z1 + z2) / 2, .19, .10, z2 - z1);
    };
    const windowX = (x, z, width) => mesh(room, "box", glassMat, x, 1.54, z, width, 1.34, .035);
    const windowZ = (x, z, depth) => mesh(room, "box", glassMat, x, 1.54, z, .035, 1.34, depth);
    const door = (x, z, rotate = false) => {
        // White patterned frames stay open by default. The leaf is folded
        // against the hinge side instead of blocking the doorway.
        const node = group(room, x, .02, z);
        node.rotation.y = rotate ? Math.PI / 2 : 0;
        const frame = new T.MeshStandardMaterial({ color: 0xf8f3e8, roughness: .72 });
        const motif = new T.MeshStandardMaterial({ color: 0xd8b36a, emissive: 0x6b4a21, emissiveIntensity: .12, roughness: .58 });
        if (!rotate) {
            mesh(node, "box", frame, -.47, 1.03, 0, .12, 2.06, .16);
            mesh(node, "box", frame, .47, 1.03, 0, .12, 2.06, .16);
            mesh(node, "box", frame, 0, 2.04, 0, 1.06, .13, .16);
            mesh(node, "box", frame, .47, 1.03, .40, .10, 2.00, .72);
            mesh(node, "box", motif, .43, 1.03, .40, .035, 1.72, .60);
            for (const y of [.48, 1.04, 1.60]) mesh(node, "sphere", motif, -.47, y, .02, .055, .055, .055);
        } else {
            mesh(node, "box", frame, 0, 1.03, -.47, .16, 2.06, .12);
            mesh(node, "box", frame, 0, 1.03, .47, .16, 2.06, .12);
            mesh(node, "box", frame, 0, 2.04, 0, .16, .13, 1.06);
            mesh(node, "box", frame, .40, 1.03, .47, .72, 2.00, .10);
            mesh(node, "box", motif, .40, 1.03, .43, .60, 1.72, .035);
            for (const y of [.48, 1.04, 1.60]) mesh(node, "sphere", motif, .02, y, -.47, .055, .055, .055);
        }
        return node;
    };

    // Outer shell and the structural walls follow the plan's stepped kitchen,
    // bathroom, master-bedroom and balcony outline.
    wallX(top, L, northR);
    wallZ(L, top, south);
    wallZ(northR, top, kitchenTop);
    wallZ(R, kitchenTop, south);
    wallX(kitchenTop, split, R, [{ center: 1.03, width: .86 }]);
    wallX(bathTop, 1.58, R, [{ center: 2.12, width: .74 }]);
    wallX(masterTop, split, R, [{ center: 2.78, width: .86 }]);
    wallX(south, L, R, [{ center: .28, width: 1.05 }]);
    wallZ(split, kitchenTop, masterTop, [{ center: .32, width: .88 }]);
    wallZ(split, masterTop, south, [{ center: 4.57, width: .92 }]);
    wallZ(-1.50, top, bedHall, [{ center: -2.27, width: .88 }]);
    wallX(bedHall, L, -1.50, [{ center: -2.08, width: .86 }]);
    wallX(kitchenTop, -1.50, split, [{ center: -.62, width: .88 }]);
    wallX(bathTop, split, 1.58, [{ center: .98, width: .78 }]);

    // Windows are placed on the same perimeter faces as the reference plan.
    windowX(-3.05, top - .015, 2.15);
    windowX(.82, top - .015, 2.25);
    windowZ(R + .015, -1.08, 1.32);
    windowZ(R + .015, 2.45, 2.05);
    windowX(-3.00, south + .015, 1.82);
    windowX(2.52, south + .015, 1.55);
    windowZ(L - .015, .52, 1.58);
    wallX(mainSouth, L, split, [{ center: -1.05, width: 1.38 }]);
    windowX(-2.35, mainSouth + .015, 1.42);
    windowX(1.90, south + .015, 1.35);
    door(.28, south + .075);
    door(-1.05, mainSouth + .075);

        // Background walls carry the requested room colours while the plan stays
    // empty for later furniture placement.
    mesh(room, "box", 0xc7e2f0, -3.08, 1.28, -5.18, 3.20, 2.22, .045);
    mesh(room, "box", 0xf4c8cf, .84, 1.28, -5.18, 4.40, 2.22, .045);
    mesh(room, "box", 0xb9d9bd, 2.48, 1.28, 4.14, 4.35, 2.22, .045);

    // Furniture is intentionally omitted in this first pass. The room is a
    // clean 3D floor-plan shell so later furniture can be placed one room at
    // a time without changing the reference layout.

    // A solid ceiling keeps this first-person room enclosed. The camera is
    // also clamped below it, so looking up never turns into a roof flyover.
    const ceilingMat = new T.MeshStandardMaterial({ color: 0xd2c3ad, roughness: .94, side: T.DoubleSide });
    mesh(room, "box", ceilingMat, 0, 2.72, 0, 9.82, .08, 10.62);

    // Use the rendered partitions, open doors, trim and panels for both
    // movement and the camera. Keep the exit on this side of the threshold.
    room.updateMatrixWorld(true);
    const toLocal = room.position.clone().negate();
    const solids = [new T.Box3(new T.Vector3(L, 0, south - .07), new T.Vector3(R, wallHeight, south + .07))];
    room.traverse(node => {
        if (!node.isMesh) return;
        const box = new T.Box3().setFromObject(node).translate(toLocal);
        if (box.max.y > .1) solids.push(box);
    });
    const walls = solids.filter(box => box.min.y < 1.3).map(box => box.clone().expandByScalar(.22));
    const walkable = (x, z) => x > L && x < (z < kitchenTop ? northR : R) && z > top && z < south &&
        !walls.some(({ min, max }) => x >= min.x && x <= max.x && z >= min.z && z <= max.z);

    // A small margin protects the camera's near plane, including at door posts.
    const blockers = solids.map(box => box.expandByScalar(.15));
    const ray = new T.Ray();
    const hit = new T.Vector3();
    function cameraDistance(pivot, direction, distance) {
        ray.origin.copy(pivot).sub(room.position);
        ray.direction.copy(direction);
        for (const box of blockers) {
            if (box.containsPoint(ray.origin)) return 0;
            if (ray.intersectBox(box, hit)) distance = Math.min(distance, hit.distanceTo(ray.origin));
        }
        return distance;
    }
    const tvScreen = new T.MeshStandardMaterial({ color: 0x183846, emissive: 0x0a5d86, emissiveIntensity: 0, roughness: .36 });
    const tvGlow = { material: { emissiveIntensity: 0 } };
    const sofa = new T.Object3D();
    const bookGlow = new T.Object3D();
    bookGlow.visible = false;
    room.visible = false;
    flush();
    return { room, flames: [], interactive: {
        tv: null, screen: null, tvScreen, tvGlow, remote: null, tvOn: false,
        videoPath: "", video: null, startVideo() {}, ensureVideoPlaying() {}, stopVideo() {},
        sofa, sofaPulse: 0, bookGlow, bookPulse: 0, bookIndex: 0, layout: "treehouse-floorplan",
        bookTitles: []
    }, walkable, cameraDistance, firstPerson: true, ceilingY: 2.68 };
}
function buildStumpTrail(outside, kit) {
    const { mesh, group, batch } = kit;
    const bark = [0x82553c, 0x977052, 0xa77754];
    for (const [i, stump] of stumpCourse.entries()) {
        const { x, z, radius, height } = stump;
        const log = group(outside, x, 0, z);
        mesh(log, "cylinder", bark[i], 0, height / 2, 0, radius, height, radius, true);
        mesh(log, "cylinder", 0xe3be8b, 0, height - .019, 0, radius * .94, .039, radius * .94);
        for (const ratio of [.27, .51, .75]) {
            const ring = new T.TorusGeometry(radius * ratio, .010, 5, 31);
            mesh(log, ring, 0xb68e62, .034, height + .003, -.013, 1, 1, 1).rotation.x = -Math.PI / 2;
        }
        for (let strip = 0; strip < 12; strip++) {
            const angle = strip * TAU / 12;
            batch(log, "box", bark[(strip + i + 1) % 3], Math.sin(angle) * radius * .994, height * .47,
                Math.cos(angle) * radius * .994, .035, height * .79, .023, angle);
        }
    }
    // The stumps remain as a small jumping lesson. The former star hunt has
    // been retired, so this trail no longer creates collectible markers.
}

function rabbitMeshes(random) {
    const head = new T.SphereGeometry(1, 36, 28);
    const vertices = head.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
        const cheek = Math.exp(-((y + .23) ** 2) / .23);
        vertices.setXYZ(i, x * (.341 + cheek * .066), y * .345 - cheek * .021,
            z * (.292 + cheek * .021));
    }
    head.computeVertexNormals();

    const ear = new T.SphereGeometry(1, 22, 22);
    const earPoints = ear.attributes.position;
    for (let i = 0; i < earPoints.count; i++) {
        const x = earPoints.getX(i), y = earPoints.getY(i), z = earPoints.getZ(i);
        const level = (1 + y) / 2;
        earPoints.setXYZ(i, x * (.092 + level * .039) + .064 * level ** 2,
            .605 * level, z * (.080 - level * .018) - .094 * level ** 2);
    }
    ear.computeVertexNormals();
    const fabric = paperTexture(random, "#e6d3c0", "stone").map;
    const fleece = paperTexture(random, "#fffbf0").map;
    const fur = new T.MeshStandardMaterial({ color: 0xfff6e7, map: fleece, roughness: .96 });
    const innerEar = new T.MeshStandardMaterial({ color: 0xe6a7a4, map: fleece, roughness: .96 });
    return { head, ear, fabric, fur, innerEar };
}

function contactShadow(root, mesh) {
    const contact = mesh(root, new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: .37 } },
        vertexShader: `
            varying vec2 point;
            void main() {
                point = uv * 2.0 - 1.0;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            varying vec2 point;
            uniform float strength;
            void main() {
                float weight = 1.0 - smoothstep(.12, 1.0, length(point));
                gl_FragColor = vec4(.08, .059, .038, weight * strength);
            }`
    }), 0, .056, .046, 1.42, .91, 1);
    contact.rotation.x = -Math.PI / 2;
    return contact;
}

function buildBoy(scene, kit, model, targetHeight = null) {
    const root = kit.group(scene);
    const contact = contactShadow(root, kit.mesh);
    const pose = boyAnimator(model);
    // The CharacterKit Sit clip keeps the feet on the ground, while its
    // pelvis is authored for a low chair. Six-One Castle's sofa has a
    // higher cushion, so raise only the upper body when the room player is
    // seated and counter the offset on both thigh bones. The lower legs
    // stay at their authored ground contact instead of floating with the
    // whole character.
    const pelvis = model.root.getObjectByName("Pelvis");
    const thighLeft = model.root.getObjectByName("Thigh.L");
    const thighRight = model.root.getObjectByName("Thigh.R");
    const roomSofaPelvisLift = .42;
    const baseScale = targetHeight && model?.height ? targetHeight / model.height : 1;
    root.userData.baseScale = baseScale;
    root.scale.setScalar(baseScale);
    root.add(model.root);
    function animate(time, dt, pace, seated, turning, jump, _wave, mode) {
        const lift = jump?.height || 0;
        contact.visible = !seated;
        contact.position.y = .056 - lift;
        contact.scale.set(1.18 + lift * .42, .84 + lift * .28, 1);
        contact.material.uniforms.strength.value = .37 / (1 + lift * 1.2);
        pose(time, dt, pace, seated, turning, jump, mode);
        if (mode === "walk" && seated) {
            if (pelvis) pelvis.position.y += roomSofaPelvisLift;
            if (thighLeft) thighLeft.position.y -= roomSofaPelvisLift;
            if (thighRight) thighRight.position.y -= roomSofaPelvisLift;
        }
    }
    return { root, animate, baseScale };
}

  function buildFamilyNPC(scene, kit, model, targetHeight = null) {
      const actor = buildBoy(scene, kit, model, targetHeight);
      return actor;
  }

function buildRabbit(scene, kit, sculpture, coat = 0xc88464, scarfColor = 0x5f9689) {
    const { mesh, group, bar } = kit;
    const root = group(scene);
    const frame = group(root);
    const arms = [], legs = [], ears = [], eyes = [];
    const face = group(frame, 0, 1.028, .01);
    face.scale.setScalar(1.065);
    const cloth = new T.MeshStandardMaterial({ color: coat === 0xc88464 ? 0xe89738 : coat, map: sculpture.fabric, roughness: .99 });
    const contact = contactShadow(root, mesh);
    const torsoProfile = [
        [0,.31],[.28,.31],[.35,.34],[.33,.39],[.29,.52],[.25,.65],[.254,.73],[.23,.80],[.16,.84],[0,.85]
    ];
    const jacket = new T.LatheGeometry(torsoProfile.map(([x,y]) => new T.Vector2(x,y)), 32);
    mesh(frame, jacket, cloth, 0, 0, 0, 1, 1, .74, true);
    mesh(frame, "sphere", 0xe6ba97, 0, .606, .155, .190, .17, .057);
    const hem = mesh(frame, new T.TorusGeometry(.328, .016, 6, 30), 0xe4b69a, 0, .363, 0, 1, .74, 1);
    hem.rotation.x = -Math.PI / 2;
    for (const side of [-1, 1]) {
        const pocket = mesh(frame, "rounded", 0xac7258, side * .174, .443, .187, .093, .074, .022);
        pocket.rotation.set(0, side * .40, side * .14);
        const rim = mesh(frame, "rounded", 0xe6b391, side * .176, .469, .200, .095, .020, .021);
        rim.rotation.copy(pocket.rotation);
    }
    const backpack = group(frame, 0, .645, -.218);
    mesh(backpack, "rounded", 0x795041, 0, -.015, -.011, .39, .361, .22, true);
    mesh(backpack, "rounded", 0xad7954, 0, .068, -.133, .371, .159, .048);
    mesh(backpack, "rounded", 0x644539, 0, -.017, -.158, .057, .116, .025);
    mesh(backpack, "box", 0xdcb582, 0, -.024, -.175, .085, .048, .019);
    mesh(backpack, "box", 0x78513e, 0, -.024, -.187, .043, .021, .01);
    for (let i = 0; i < 13; i++) {
        const angle = (.11 + i * .065) * Math.PI;
        const stitch = mesh(backpack, "box", 0xcb9f71, Math.cos(angle) * .171,
            .081 - Math.sin(angle) * .069, -.158, .013, .009, .008);
        stitch.rotation.z = angle - Math.PI / 2;
    }
    mesh(backpack, "rounded", 0xc39668, -.126, .097, -.137, .107, .053, .026).rotation.z = .14;
    mesh(backpack, "sphere", 0xe1bd80, .110, -.084, -.130, .022, .023, .023);
    const tail = group(frame, 0, .274, -.247);
    mesh(tail, "sphere", sculpture.fur, 0, 0, 0, .114, .104, .109);
    mesh(tail, "sphere", sculpture.fur, -.040, .036, -.031, .070, .072, .067);
    mesh(tail, "sphere", sculpture.fur, .052, .023, -.031, .062, .069, .069);
    mesh(face, sculpture.head, sculpture.fur, 0, 0, 0, 1, 1, 1, true);
    for (const [x, y, z, length] of [[-.065,.296,.103,.088], [0,.308,.105,.106], [.059,.301,.091,.079]]) {
        const tuft = mesh(face, "sphere", sculpture.fur, x, y, z, .056, length, .046);
        tuft.rotation.set(.37, .12, -.55);
    }

    const neckerchief = group(frame, 0, .775, .13);
    const scarfLoop = new T.TorusGeometry(.186, .028, 9, 36).rotateX(-Math.PI / 2);
    mesh(neckerchief, scarfLoop, scarfColor, 0, .032, -.106, 1.09, 1.03, .79);
    const scarfTips = group(neckerchief, -.050, -.003, .080);
    mesh(neckerchief, "sphere", scarfColor, -.047, .014, .084, .063, .047, .039);
    mesh(scarfTips, "rounded", scarfColor, -.056, -.058, .010, .081, .145, .028).rotation.z = -.47;
    mesh(scarfTips, "rounded", scarfColor, .034, -.047, .019, .076, .124, .032).rotation.z = .47;
    mesh(scarfTips, "rounded", 0xe6d4aa, -.074, -.098, .026, .063, .016, .008).rotation.z = -.47;
    for (const side of [-1, 1]) {
        mesh(face, "sphere", 0xffeedb, side * .069, -.116, .269, .131, .081, .069);
        bar(frame, [side * .16,.783,-.246],[side * .197,.813,-.024],.026,0x865d47);
        bar(frame, [side * .197,.813,-.024],[side * .166,.647,.185],.026,0x865d47);
    }
    for (const y of [.62, .54]) {
        mesh(frame, "sphere", 0xdba45c, 0, y, .218, .026, .024, .013);
        mesh(frame, "sphere", 0xf2c77d, -.007, y + .006, .229, .009, .009, .005);
    }
    mesh(face, "sphere", 0xb47573, 0, -.067, .331, .046, .032, .031);
    mesh(face, "sphere", 0xdca3a1, -.009, -.055, .357, .021, .009, .006);
    for (const side of [-1, 1]) {
        const ear = group(face, side * .164, .207, -.029);
        ear.scale.y = side === -1 ? 1.12 : 1.05;
        mesh(ear, sculpture.ear, sculpture.fur, 0, 0, 0, -side, 1, 1, true);
        mesh(ear, sculpture.ear, sculpture.innerEar, side * .007, .080, .044, -side * .70, .815, .54);
        ears.push(ear);
        const eye = group(face, side * .160, .022, .276);
        eye.rotation.y = side * .25;
        mesh(eye, "sphere", 0x8e6550, 0, 0, 0, .071, .084, .034);
        mesh(eye, "sphere", 0xae7751, 0, -.007, .021, .056, .070, .018);
        mesh(eye, "sphere", colors.eye, -.004, .004, .033, .046, .058, .015);
        mesh(eye, "sphere", 0xffffee, -.019, .030, .046, .018, .020, .008);
        mesh(eye, "sphere", 0xe9c9a1, .020, -.020, .045, .008, .009, .005);
        eyes.push(eye);
        const eyebrow = mesh(face, "sphere", 0xcca088, side * .151, .133, .239, .048, .014, .019);
        eyebrow.rotation.set(-.18, side * .32, side * -.16);
        mesh(face, "sphere", 0xe9b5ab, side * .244, -.087, .236, .072, .038, .023).rotation.y = side * .53;
        for (const [x, y, z] of [[.215,-.078,.269],[.247,-.082,.260],[.226,-.103,.268]]) {
            mesh(face, "sphere", 0xc99384, side * x, y, z, .007, .007, .005);
        }
        const smile = new T.CatmullRomCurve3([
            new T.Vector3(0,-.091,.351), new T.Vector3(side * .014,-.127,.343),
            new T.Vector3(side * .043,-.139,.339), new T.Vector3(side * .078,-.121,.339)
        ]);
        mesh(face, new T.TubeGeometry(smile, 10, .008, 6, false), 0x98695f, 0, 0, 0, 1, 1, 1);
        const arm = group(frame, side * .287, .724, 0);
        arm.rotation.z = side * .30;
        mesh(arm, "sphere", cloth, 0, -.09, 0, .105, .164, .105);
        mesh(arm, "sphere", 0xe8c1a0, 0, -.185, .004, .085, .045, .086);
        mesh(arm, "sphere", sculpture.fur, 0, -.214, .007, .086, .096, .086);
        mesh(arm, "sphere", sculpture.fur, side * -.047, -.196, .053, .041, .053, .041);
        arms.push(arm);
        const leg = group(frame, side * .141, .33, 0);
        mesh(leg, "sphere", sculpture.fur, 0, -.139, .032, .11, .17, .127);
        mesh(leg, "sphere", 0x886451, 0, -.246, .052, .122, .083, .170);
        mesh(leg, "sphere", 0xb58f6b, 0, -.283, .053, .121, .040, .163);
        mesh(leg, "rounded", 0xc99b74, 0, -.203, .098, .112, .038, .077);
        legs.push(leg);
    }
    dressRabbit(kit,face,frame,backpack,ears,coat === 0xc88464 ? 0 : coat === 0x85a683 ? 1 : 2);
    for (const section of [face,frame,backpack,neckerchief,...arms,...legs,...eyes]) instanceParts(section);
    let stride = 0;
    let sit = 0;
    function animate(time, dt, pace, seated = false, turning = 0, jump = null, wave = 0) {
        stride = (stride + dt * (8.1 + pace * 3.4)) % TAU;
        sit = T.MathUtils.damp(sit, Number(seated), 11, dt);
        const airtime = jump && jump.progress < 1 ? Math.sin(jump.progress * Math.PI) : 0;
        const landing = (jump?.landing ?? 0) ** 2;
        const lift = jump?.height ?? 0;
        const gait = pace * (1 - sit) * (1 - airtime);
        contact.visible = !seated;
        contact.position.y = .056 - lift;
        contact.scale.set(1.42 + lift * .42, .91 + lift * .28, 1);
        contact.material.uniforms.strength.value = .37 / (1 + lift * 1.2);
        frame.position.y = -.14 * sit - .085 * landing + (Math.sin(stride * 2 - .62) ** 2) * .068 * gait;
        frame.scale.set(1 + landing * .052, 1 - landing * .08, 1 + landing * .044);
        frame.rotation.z = Math.sin(stride) * .073 * gait - turning * .09;
        face.rotation.x = Math.sin(stride * 2) * .029 * gait + Math.sin(time * 2.05) * .012 - airtime * .11 + landing * .16;
        face.rotation.y = turning * .26 + Math.sin(time * .62) * .075 * (1 - Math.min(1, gait));
        backpack.rotation.x = Math.sin(stride - .8) * .092 * gait + airtime * .14;
        scarfTips.rotation.x = Math.sin(time * 3.2) * .066 + gait * .17 + airtime * .54 - landing * .18;
        tail.rotation.x = Math.sin(stride * 2) * .15 * gait + airtime * .35;
        const blink = Math.max(0, 1 - Math.abs((time + coat % 5) % 4.9 - 3.92) / .105);
        for (let i = 0; i < 2; i++) {
            const phase = stride + i * Math.PI;
            const cycle = Math.sin(phase) * .67 * gait;
            arms[i].rotation.x = -.84 * sit - cycle * .74 - airtime * (.77 - i * .16) - landing * .25;
            arms[i].rotation.z = (i * 2 - 1) * (.30 + airtime * .24);
            legs[i].rotation.x = -1.04 * sit + cycle - airtime * (i ? .69 : .96) - landing * .21;
            legs[i].position.y = .33 + Math.max(0, -Math.sin(phase)) ** 2 * .067 * gait;
            ears[i].rotation.x = Math.sin(time * 2.2 + i) * .053 + Math.sin(phase - .91) * .102 * gait + .14 * sit - airtime * .32 + landing * .31;
            ears[i].rotation.z = (i * 2 - 1) * (-.19 - airtime * .13) + .033 + Math.sin(time * 1.9 + i) * .023;
            eyes[i].scale.y = 1 - blink * .94;
        }
        arms[0].rotation.x -= wave * 2.25;
        arms[0].rotation.z -= wave * (.46 + Math.sin(time * 13) * .26);
    }
    return { root, animate };
}

function buildSkyTower(outside, kit, glowing) {
    const { mesh, group, batch, bar } = kit;
    const root = group(outside, skyTower.x, 0, skyTower.z);
    const floorHeight = .30;
    const floorBase = .90;
    const deckY = skyTower.deckY;
    const towerFloors = 98;
    const towerHeight = floorBase + floorHeight * towerFloors;
    const navy = 0x173b5d, deep = 0x102942, blue = 0x236f96;
    const cyan = 0x4bd5e1, silver = 0xb9e6e2, gold = 0xffd176;
    const glass = new T.MeshStandardMaterial({
        color: 0x6bd4df, transparent: true, opacity: .24,
        roughness: .23, metalness: .15, side: T.DoubleSide, depthWrite: false
    });
    const elevatorGlass = new T.MeshStandardMaterial({
        color: 0xa2f6ff, transparent: true, opacity: .32,
        roughness: .16, metalness: .06, side: T.DoubleSide, depthWrite: false
    });
    const windowLight = new T.MeshStandardMaterial({
        color: 0x86f4f4, emissive: 0x44dbe0, emissiveIntensity: .52,
        roughness: .27, metalness: .05
    });
    const glow = new T.MeshBasicMaterial({ color: 0x8cfbff, transparent: true, opacity: .78,
        side: T.DoubleSide, depthWrite: false });

    const body = group(root);
    mesh(body, "cylinder", deep, 0, .34, 0, 6.75, 7.45, .68, true);
    mesh(body, "cylinder", blue, 0, .77, 0, 5.98, 6.45, .22, true);
    // Stop the opaque core below the 98F lounge. Keeping the shaft open here
    // prevents a solid centre wall from cutting through the four-window room.
    const coreHeight = towerHeight - 3.7;
    mesh(body, "box", deep, 0, coreHeight / 2, 0, 9.10, coreHeight, 8.66, true);
    mesh(body, "box", glass, 0, towerHeight / 2, 0, 9.34, towerHeight + .04, 8.92);
    // Ninety-eight compact floor bands establish the vertical scale while the
    // window rhythm keeps the façade legible from the park paths.
    for (let floor = 0; floor < towerFloors; floor++) {
        const y = floorBase + floor * floorHeight;
        const edge = floor % 10 === 0 ? cyan : floor % 2 ? blue : 0x2d88aa;
        batch(body, "box", edge, 0, y, -4.58, 9.42, .034, .075);
        batch(body, "box", edge, 0, y, 4.58, 9.42, .034, .075);
        batch(body, "box", edge, -4.72, y, 0, .075, .034, 8.80);
        batch(body, "box", edge, 4.72, y, 0, .075, .034, 8.80);
        for (const x of [-3.72, -1.24, 1.24, 3.72]) {
            batch(body, "box", floor % 5 === 0 ? windowLight : 0x275e86,
                x, y + .14, -4.63, 1.84, .17, .035);
            batch(body, "box", floor % 5 === 0 ? windowLight : 0x275e86,
                x, y + .14, 4.63, 1.84, .17, .035);
        }
    }
    for (const x of [-4.55, 4.55]) {
        bar(body, [x, .82, -4.72], [x * .72, towerHeight - 1.05, -3.62], .18, silver, true);
        bar(body, [x, .82, 4.72], [x * .72, towerHeight - 1.05, 3.62], .18, silver, true);
    }
    // A faceted crown, halo and antenna give the central island a readable
    // night silhouette without relying on an image texture.
    const crown = group(body, 0, towerHeight + .1, 0);
    mesh(crown, "cylinder", navy, 0, .42, 0, 4.84, 5.36, .84, true);
    mesh(crown, "cylinder", cyan, 0, .88, 0, 4.32, 4.32, .10);
    for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        bar(crown, [Math.sin(a) * 1.55, .94, Math.cos(a) * 1.55],
            [Math.sin(a) * 4.48, .94, Math.cos(a) * 4.48], .065, silver);
        mesh(crown, "sphere", i % 2 ? glow : glowing, Math.sin(a) * 4.5, 1.0,
            Math.cos(a) * 4.5, .12, .12, .12);
    }
    mesh(crown, "cone", blue, 0, 2.25, 0, 1.18, 2.2, 1.18, true);
    mesh(crown, "cylinder", gold, 0, 3.65, 0, .11, 2.8, .11);
    mesh(crown, "sphere", glow, 0, 5.05, 0, .26, .26, .26);

    // External elevator rails and a lit boarding apron face the main path.
    for (const x of [-1.72, 1.72]) {
        bar(root, [x, .68, -5.34], [x, deckY + 1.03, -5.34], .095, silver, true);
        bar(root, [x, .68, -5.46], [x, deckY + 1.03, -5.46], .035, cyan);
    }
    mesh(root, "box", deep, 0, .10, -6.05, 5.20, .20, 2.25, true);
    mesh(root, "box", blue, 0, .22, -6.05, 4.70, .08, 1.82);
    mesh(root, "box", glow, 0, .28, -6.04, 3.55, .032, .18);
    mesh(root, "box", gold, 0, .36, -5.04, 2.14, .07, .07);

    const elevator = group(root, 0, .82, -5.36);
    elevator.userData.dynamic = true;
    mesh(elevator, "box", deep, 0, .04, 0, 3.48, .12, 2.44, true);
    mesh(elevator, "box", deep, 0, 3.02, 0, 3.48, .12, 2.44, true);
    for (const x of [-1.70, 1.70]) mesh(elevator, "box", glass, x, 1.52, 0, .045, 2.90, 2.20);
    for (const z of [-1.19, 1.19]) mesh(elevator, "box", elevatorGlass, 0, 1.52, z, 3.34, 2.90, .045);
    for (const x of [-1.55, 1.55]) for (const z of [-1.07, 1.07]) {
        mesh(elevator, "rod", silver, x, 1.52, z, .035, 2.92, .035);
    }
    mesh(elevator, "box", blue, 0, .37, -1.30, 2.72, .48, .10);
    mesh(elevator, "box", glow, 0, 1.57, -1.34, 1.10, .12, .025);

    const lounge = group(root, 0, deckY, 0);
    lounge.visible = false;
    const loungeWidth = 16.6, loungeDepth = 8.36;
    // The 98F deck follows the supplied apartment plan as a warm, open
    // observation home. Low partitions and furniture make each room legible
    // while the centre remains a generous walkable living area.
    mesh(lounge, "box", deep, 0, .05, 0, loungeWidth, .12, loungeDepth);
    // Keep the observation room open overhead. A solid ceiling would hide the
    // apartment from the slightly elevated third-person camera and defeat the
    // four-sided glass view.
    mesh(lounge, "box", 0x295d70, 0, .14, 0, 14.8, .055, 6.65);
    mesh(lounge, "box", 0xf0d39b, 0, .18, .15, 7.2, .025, 2.72);
    const roomFloor = (x, z, w, d, color) => mesh(lounge, "box", color, x, .18, z, w, .025, d);
    const partition = (x, z, w, d, color = 0x6e8c86) => {
        const wall = mesh(lounge, "rounded", color, x, .78, z, w, 1.20, d);
        wall.material.transparent = true;
        wall.material.opacity = .82;
        return wall;
    };
    const trim = (x, z, w, d, color = gold) => mesh(lounge, "box", color, x, .83, z, w, .055, d);
    const rug = (x, z, w, d, color) => {
        mesh(lounge, "rounded", color, x, .22, z, w, .035, d);
        mesh(lounge, "rounded", 0xf9e1a9, x, .245, z, w * .84, .018, d * .78);
    };
    const table = (x, z, w, d, color = 0x9f6e50) => {
        mesh(lounge, "rounded", color, x, .58, z, w, .10, d);
        for (const dx of [-w * .72, w * .72]) for (const dz of [-d * .72, d * .72])
            mesh(lounge, "rod", 0x5b4037, x + dx, .38, z + dz, .045, .40, .045);
    };
    const bed = (x, z, w, d, blanket) => {
        mesh(lounge, "rounded", 0x6d4c43, x, .42, z, w, .35, d);
        mesh(lounge, "rounded", blanket, x, .65, z + d * .04, w * .90, .11, d * .78);
        mesh(lounge, "rounded", 0xf5e4c5, x, .72, z - d * .28, w * .86, .08, d * .22);
    };
    const plant = (x, z, scale = 1) => {
        mesh(lounge, "cylinder", 0x71503a, x, .57 * scale, z, .12 * scale, 1.12 * scale, .12 * scale);
        mesh(lounge, "sphere", 0x7ebc83, x, 1.18 * scale, z, .45 * scale, .52 * scale, .45 * scale);
        mesh(lounge, "sphere", 0x9bd69a, x + .22 * scale, 1.34 * scale, z + .04 * scale, .28 * scale, .34 * scale, .28 * scale);
    };
    // Room colour blocks mirror the reference plan without closing the
    // central living route. North is the top of the plan, south is the view.
    roomFloor(-5.55, -2.55, 3.95, 2.25, 0x426f7c); // 老人房
    roomFloor(2.95, -2.55, 3.12, 2.25, 0x3d7182);  // 次卧
    roomFloor(6.18, -.82, 2.05, 1.20, 0x537e78);   // 厨房
    roomFloor(6.18, 1.12, 2.05, 1.20, 0x466b72);   // 卫生间
    roomFloor(4.72, 2.65, 4.55, 1.72, 0x3d6875);   // 主卧
    roomFloor(-5.65, 2.80, 3.65, 1.20, 0x668e88);  // 阳台
    roomFloor(-1.25, .10, 5.55, 6.28, 0x295d70);   // 客厅
    rug(-1.2, .18, 3.95, 2.55, 0x5b918c);
    // Apartment partitions. Door gaps are deliberately broad so the room
    // remains a single-floor exploration space even on a small screen.
    partition(-3.58, -2.55, .13, 2.20);            // 老人房 east wall
    partition(-5.55, -1.40, 3.82, .13);             // 老人房 south wall
    partition(1.55, -2.55, .13, 1.55);              // 次卧 west wall
    partition(3.10, -1.40, 2.92, .13);              // 次卧 south wall
    partition(5.05, -.90, .13, .84);                // kitchen west wall
    partition(5.05, 1.12, .13, .84);                // bath west wall
    partition(6.18, .06, 2.00, .13);                // kitchen / bath divider
    partition(2.50, 2.02, .13, 1.17);               // bedroom west nib
    partition(4.72, 1.80, 4.42, .13);               // bedroom north wall
    partition(-3.70, 2.78, .13, 1.14);              // balcony east edge
    trim(-3.58, -1.40, .14, 2.12);
    trim(3.10, -1.40, 2.80, .14);
    trim(6.18, .06, 1.96, .14);
    // Central living room, the main family gathering point.
    mesh(lounge, "rounded", 0x65483f, -1.22, .56, -1.62, 3.48, .62, .62);
    mesh(lounge, "rounded", 0xe6c58d, -1.22, 1.02, -1.87, 3.05, .54, .18);
    mesh(lounge, "rounded", 0x3f5660, -1.22, .85, 1.72, 2.62, 1.30, .16);
    mesh(lounge, "box", 0xa7e6e1, -1.22, .91, 1.62, 2.18, .93, .025);
    table(-1.2, .22, 1.25, .65);
    mesh(lounge, "cylinder", 0xf5d47d, -1.2, .78, .22, .10, .12, .10);
    plant(-3.15, .85, 1.05);
    // Bedrooms, kitchen and bathroom read as distinct areas from above.
    bed(-5.55, -2.55, 1.72, 1.05, 0xb4d9d7);
    table(-6.62, -2.70, .42, .42, 0x9f6e50);
    bed(2.95, -2.55, 1.42, .86, 0xe6b0bd);
    mesh(lounge, "rounded", 0xf4d9a7, 6.18, -.84, 0, .66, .12, .58);
    mesh(lounge, "rounded", 0x8ed6cb, 6.18, -.60, -.18, .16, .32, .34);
    mesh(lounge, "rounded", 0xf1dfd3, 6.18, 1.10, 0, .40, .05, .52);
    bed(4.72, 2.72, 1.78, .80, 0xd9c1dc);
    table(6.48, 2.70, .42, .42, 0x9f6e50);
    // Balcony planter boxes and a small reading nook reinforce the plan.
    mesh(lounge, "rounded", 0x765141, -6.08, 1.05, 2.80, 1.88, .12, .22);
    for (const x of [-6.72, -6.08, -5.44]) mesh(lounge, "sphere", 0x8fc887, x, 1.25, 2.80, .18, .18, .18);
    mesh(lounge, "rounded", 0xc28d63, -5.55, .48, 2.98, .64, .12, .42);
    mesh(lounge, "rounded", 0xe0b795, -5.55, .82, 2.98, .52, .46, .30);
    for (const x of [-loungeWidth / 2, loungeWidth / 2]) {
        mesh(lounge, "box", glass, x, 1.56, 0, .05, 3.0, loungeDepth - .12);
        mesh(lounge, "box", gold, x * .997, .35, 0, .10, .16, loungeDepth - .08);
    }
    for (const z of [-loungeDepth / 2, loungeDepth / 2]) {
        mesh(lounge, "box", glass, 0, 1.56, z, loungeWidth - .12, 3.0, .05);
        mesh(lounge, "box", gold, 0, .35, z * .997, loungeWidth - .08, .16, .10);
    }
    for (const x of [-5.7, -2.85, 0, 2.85, 5.7]) for (const z of [-loungeDepth / 2 - .03, loungeDepth / 2 + .03])
        mesh(lounge, "rod", silver, x, 1.56, z, .035, 3.05, .04);
    for (const x of [-loungeWidth / 2 - .03, loungeWidth / 2 + .03])
        for (const z of [-2.1, 0, 2.1]) mesh(lounge, "rod", silver, x, 1.56, z, .04, 3.05, .04);
    for (const z of [-loungeDepth / 2 + .22, loungeDepth / 2 - .22])
        mesh(lounge, "box", glow, 0, .22, z, 14.8, .045, .06);
    mesh(lounge, "cylinder", 0x285a73, 0, .19, 0, 3.45, .18, 3.45);
    mesh(lounge, "cylinder", glow, 0, .30, 0, 3.02, .034, 3.02);
    for (const x of [-2.7, 2.7]) {
        mesh(lounge, "box", 0x674a3c, x, .60, -1.22, 2.36, .68, 1.10);
        mesh(lounge, "box", 0xf6d89a, x, .98, -1.22, 1.92, .06, .90);
    }
    mesh(lounge, "box", 0x5d3f42, 0, .58, -3.18, 5.70, 1.02, .44);
    mesh(lounge, "box", 0xf6d89a, 0, 1.12, -3.18, 5.15, .07, .34);
    mesh(lounge, "box", glow, 0, 2.54, -4.08, 6.95, .06, .06);

    // Keep a body-width margin inside each glass wall. Both player movement
    // and the deck camera use this same rectangle.
    const deckBounds = { minX: -7.55, maxX: 7.55, minZ: -3.62, maxZ: 3.62 };
    const deckCenter = new T.Vector3(0, deckY + 1.50, 0);
    const forward = new T.Vector3();
    let lastProgress = 0;
    function elevatorHeight(progress) { return .82 + deckY * T.MathUtils.smoothstep(progress, 0, 1); }
    function update(seconds, progress) {
        const active = progress != null;
        const p = T.MathUtils.clamp(progress ?? 0, 0, 1);
        lastProgress = p;
        elevator.visible = active;
        elevator.position.y = elevatorHeight(p);
        lounge.visible = active && p > .975;
        glow.opacity = .62 + Math.sin(seconds * 5.4) * .14;
    }
    function camera(progress, first, eye, target, up, yaw, tilt, zoom) {
        const p = T.MathUtils.clamp(progress ?? lastProgress, 0, 1);
        up.set(0, 1, 0);
        if (p < .975) {
            const y = elevatorHeight(p);
            eye.set(0, y + 1.46, -5.02);
            target.set(Math.sin(yaw) * 6.4, y + 1.40 + Math.sin(tilt) * 2.5, -11.5);
        } else {
            const distance = T.MathUtils.clamp((zoom ?? 1) * 6.1, 3.6, 10.5);
            const cp = Math.cos(tilt ?? .23);
            // Positive tilt means looking down from above the deck.  The
            // previous sign put the camera below the floor, hiding the
            // apartment layout behind the ceiling slab.
            const sp = -Math.sin(tilt ?? .23);
            forward.set(Math.sin(yaw) * cp, sp, Math.cos(yaw) * cp);
            eye.copy(deckCenter).addScaledVector(forward, -distance);
            target.copy(deckCenter).addScaledVector(forward, 12);
        }
        root.updateMatrixWorld(true);
        root.localToWorld(eye);
        root.localToWorld(target);
        up.transformDirection(root.matrixWorld);
    }
    update(0, null);
    return {
        root, deckY, deckBounds, duration: 30, entry: { x: skyTower.x, z: skyTower.entryZ },
        update, camera, holdAtEnd: true,
        blocks: [[skyTower.x, skyTower.z, skyTower.width, skyTower.depth]]
    };
}

export function createWorld(scene, boy, family = {}) {
    const seasons = createSeasons(scene);
    const kit = modeling(seasons);
    const outside = kit.group(scene);
    const glowing = new T.MeshStandardMaterial({ color: 0xffd997, emissive: 0xffb56f, emissiveIntensity: .48, roughness: .59 });
    const landscape = buildLandscape(outside, kit, glowing);
    const planks = woodenPlanks(kit.random);
    const building = buildBuildings(outside, kit, glowing, planks);
    const wheel = buildWheel(outside, kit, glowing, planks);
    const carousel = buildCarousel(outside, kit, glowing, planks);
    const harbor = buildHarbor(outside, kit, glowing, planks);
    buildStumpTrail(outside, kit);
    const aircraft = buildAirfield(outside, kit, glowing, planks);
    const park = buildParks(outside, kit, glowing);
    const tower = buildSkyTower(outside, kit, glowing);
    const roomSurfaces = roomMaterials(kit.random, planks);
    const rooms = {
        // The castle keeps its original room and video behaviour. The
        // wind-chime treehouse now opens a separate 3D interior that carries
        // the supplied apartment layout.
        castle: buildRoom(scene, kit, glowing, building, roomSurfaces, true, true),
        treehouse: buildTreehousePlanRoom(scene, kit, building)
    };
    const sculpture = rabbitMeshes(kit.random);
    const player = boy ? buildBoy(scene, kit, boy, 1.2) : buildRabbit(scene, kit, sculpture);
    const familySpawns = [
        { id: "father", name: "爸爸", x: 2.44, z: 14.06, yaw: -.36, targetHeight: 1.8 },
        { id: "mother", name: "妈妈", x: 12, z: 3.85, yaw: Math.PI, targetHeight: 1.6 },
        { id: "sister", name: "妹妹", x: airfield.parkX - 1.2, z: airfield.runwayZ + 1.25, yaw: .4, targetHeight: .8 }
    ];
    const residents = familySpawns.flatMap(spec => {
        const model = family[spec.id];
        if (!model) return [];
        const actor = buildFamilyNPC(outside, kit, model, spec.targetHeight);
        actor.root.position.set(spec.x, walkHeight(spec.x, spec.z), spec.z);
        actor.root.rotation.y = spec.yaw;
        return [{ id: spec.id, name: spec.name, x: spec.x, z: spec.z, actor, wave: 0,
            baseScale: actor.baseScale, targetHeight: spec.targetHeight,
            attached: false, attachedRide: null, seatIndex: null,
            pendingRest: false, followState: "resting", safeGroundPosition: { x: spec.x, z: spec.z },
            previousParent: outside }];
    });
    instanceParts(outside);
    instanceParts(harbor.boat);
    kit.flush();
    seasons.setSeason(0);
    return { outside, seasons, ...landscape, ...harbor, boatSeats: harbor.seats, boatSeat: harbor.seat,
        aircraft, park, tower, glowing, wheel, carousel, rooms, player, residents,
        chime: building.chime, chimeTubes: building.chimeTubes };
}
