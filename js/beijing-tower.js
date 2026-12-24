// The central sky tower is a compressed 100-floor landmark. The exterior uses
// repeated floor bands and a faceted crown, while only the 99th floor is an
// accessible interior. The elevator is deliberately outside the glass facade.
const T = window.THREE;
const pi = Math.PI;
const tau = pi * 2;
const Y = new T.Vector3(0, 1, 0);
const floorHeight = .82;
const floorCount = 100;
const deckY = (floorCount - 1) * floorHeight;
const glassGeometry = new T.BoxGeometry(1, 1, 1);
const glassMaterial = new T.MeshPhongMaterial({
    color: 0x8eeaff, transparent: true, opacity: .18,
    side: T.DoubleSide, depthWrite: false, shininess: 90
});
const cabinGlass = new T.MeshPhongMaterial({
    color: 0x9deeff, transparent: true, opacity: .28,
    side: T.DoubleSide, depthWrite: false, shininess: 100
});
const lightMaterial = new T.MeshBasicMaterial({
    color: 0xa9f7ff, transparent: true, opacity: .84,
    side: T.DoubleSide, depthWrite: false
});

function glass(parent, x, y, z, w, h, d, material = glassMaterial) {
    const mesh = new T.Mesh(glassGeometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
}

function smooth(t) {
    t = T.MathUtils.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
}

function buildTowerExterior(root, kit) {
    const { group, box, cyl, ball, beam, sign, glow, batch } = kit;
    const dark = 0x102e4b, navy = 0x163c63, blue = 0x1b7194;
    const cyan = 0x45d4e5, silver = 0xb9e9e9, gold = 0xffd278;
    const body = group(root, 0, 0, -6);
    const height = floorCount * floorHeight;

    // A stepped podium makes the enormous vertical form feel anchored in the
    // central plaza and leaves a clear boarding apron on the +Z side.
    cyl(body, dark, 0, .35, 0, 12.2, 13.2, .7, 8);
    cyl(body, blue, 0, .82, 0, 10.9, 11.8, .24, 8);
    // Leave the upper three metres open so the 99th-floor glass lounge can
    // actually see out instead of being backed by an opaque core.
    const solidHeight = height - 3.7;
    box(body, navy, 0, solidHeight / 2, 0, 18.4, solidHeight, 13.6);
    box(body, dark, 0, solidHeight / 2, 0, 14.9, solidHeight + .1, 10.5);

    // One horizontal light line per floor is enough to read as 100 stories at
    // park scale. Static pieces are baked below into a few vertex buffers.
    for (let floor = 0; floor < floorCount; floor++) {
        const y = .43 + floor * floorHeight;
        const c = floor % 5 === 0 ? cyan : floor % 2 ? 0x2d9fbd : 0x256b99;
        box(body, c, 0, y, -6.83, 18.9, .045, .08);
        box(body, c, 0, y, 6.83, 18.9, .045, .08);
        box(body, c, -9.25, y, 0, .08, .045, 13.8);
        box(body, c, 9.25, y, 0, .08, .045, 13.8);
        for (const x of [-6.8, -3.4, 0, 3.4, 6.8]) {
            box(body, floor % 3 ? 0x235f86 : 0x4cc9d1, x, y + .26, -6.91, 2.54, .45, .045);
            box(body, floor % 4 ? 0x235f86 : 0x4cc9d1, x, y + .26, 6.91, 2.54, .45, .045);
        }
    }

    // Faceted corner spines and diagonal braces provide the exterior silhouette.
    for (const x of [-8.8, 8.8]) {
        beam(body, silver, [x, .75, -6.9], [x * .73, height - 1.8, -5.3], .22, 6);
        beam(body, silver, [x, .75, 6.9], [x * .73, height - 1.8, 5.3], .22, 6);
    }
    for (let floor = 0; floor < floorCount - 5; floor += 5) {
        const y = .8 + floor * floorHeight;
        for (const side of [-1, 1]) {
            beam(body, cyan, [side * 8.25, y, -6.98], [side * 4.2, y + 4.1, -6.98], .045, 5);
            beam(body, cyan, [side * 4.2, y + 4.1, -6.98], [side * 8.25, y + 8.2, -6.98], .045, 5);
        }
    }

    // Crown and antenna ring make the tower visible from every themed land.
    const crown = group(body, 0, height + .3, 0);
    cyl(crown, navy, 0, .72, 0, 9.4, 8.2, 1.44, 8);
    cyl(crown, cyan, 0, 1.48, 0, 7.8, 7.8, .12, 8);
    for (let i = 0; i < 8; i++) {
        const a = i * tau / 8;
        beam(crown, silver, [Math.sin(a) * 3.4, 1.53, Math.cos(a) * 3.4],
            [Math.sin(a) * 8.1, 1.53, Math.cos(a) * 8.1], .09, 5);
        ball(crown, glow(i % 2 ? 0xffd66f : 0x84f5ff), Math.sin(a) * 8.1, 1.58,
            Math.cos(a) * 8.1, .14);
    }
    cyl(crown, gold, 0, 2.72, 0, .4, .66, 2.45, 8);
    ball(crown, glow(0xffdc82), 0, 4.06, 0, .46);
    sign(body, "SKY 100", 0, height + 1.35, 7.08, 6.3, 1.04, "#102b4a", "#aef8ff");

    // Exterior elevator rails and a glowing counterweight frame.
    const railZ = 4.25;
    for (const x of [-2.35, 2.35]) {
        box(root, dark, x, height / 2, railZ + 1.32, .32, height + 1.1, .32);
        box(root, cyan, x, height / 2, railZ + 1.14, .08, height + .6, .08);
    }
    box(root, dark, 0, .43, railZ + 1.32, 6.5, .86, 3.1);
    box(root, cyan, 0, .9, railZ + 1.32, 4.8, .08, 2.56);
    sign(root, "99F 观景电梯", 0, 2.5, railZ + 2.94, 4.6, .66, "#10324f", "#ffe39a");
    batch(root);
    return { deckY, railZ };
}

function buildTopFloor(root, kit) {
    const { group, box, cyl, ball, sign, glow, batch } = kit;
    const room = group(root, 0, 0, -6);
    const roomWidth = 16.6, roomDepth = 11.6;
    const floor = deckY + .08;
    const frame = 0x183a58, wood = 0x5d443a, cream = 0xffe6b2;
    box(room, 0x122e4b, 0, floor, 0, roomWidth, .18, roomDepth);
    box(room, 0x0c2239, 0, floor + 3.16, 0, roomWidth, .12, roomDepth);
    for (const x of [-roomWidth / 2, roomWidth / 2]) {
        glass(room, x, floor + 1.55, 0, .06, 3.02, roomDepth, glassMaterial);
        for (const z of [-4.5, -1.5, 1.5, 4.5]) box(room, frame, x * .999, floor + 1.5, z, .16, 3.12, .1);
    }
    for (const z of [-roomDepth / 2, roomDepth / 2]) {
        glass(room, 0, floor + 1.55, z, roomWidth, 3.02, .06, glassMaterial);
        for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) box(room, frame, x, floor + 1.5, z * .999, .1, 3.12, .16);
    }
    // A low console and circular star map leave an unobstructed perimeter for
    // looking down at the entire resort through the floor-to-ceiling glass.
    cyl(room, 0x244e68, 0, floor + .18, 0, 3.7, 3.7, .16, 48);
    cyl(room, glow(0x4ce2e8), 0, floor + .27, 0, 3.22, 3.22, .035, 48);
    for (const x of [-5.5, 5.5]) {
        box(room, wood, x, floor + .52, -1.4, 2.8, .55, 1.2);
        box(room, cream, x, floor + .84, -1.4, 2.2, .08, 1.02);
    }
    box(room, 0x4a3440, 0, floor + .58, -3.6, 6.2, 1.05, .52);
    box(room, cream, 0, floor + 1.13, -3.6, 5.5, .08, .42);
    for (const x of [-6.6, 6.6]) {
        cyl(room, 0x755637, x, floor + .74, 3.8, .23, .31, 1.48, 8);
        for (let i = 0; i < 6; i++) {
            const a = i * tau / 6;
            ball(room, [0x4d984e, 0x67b65c, 0x3c7e48][i % 3], x + Math.sin(a) * .48,
                floor + 1.48 + Math.cos(a) * .18, 3.8 + Math.cos(a) * .48, .34, .43, .34);
        }
    }
    sign(room, "第 99 层 · 天际观景大平层", 0, floor + 2.45, -roomDepth / 2 + .05, 8.5, .66, "#173a59", "#ffe7a4");
    batch(room);
    room.visible = false;
    return room;
}

function buildElevator(root, kit, railZ) {
    const { group, box, cyl, sign, glow, batch } = kit;
    const cabin = group(root, 0, .96, railZ + 1.32);
    cabin.userData.dynamic = true;
    box(cabin, 0x153c5d, 0, .04, 0, 4.02, .16, 2.6);
    box(cabin, 0x173653, 0, 3.22, 0, 4.02, .16, 2.6);
    glass(cabin, -1.98, 1.62, 0, .05, 3.02, 2.36, cabinGlass);
    glass(cabin, 1.98, 1.62, 0, .05, 3.02, 2.36, cabinGlass);
    glass(cabin, 0, 1.62, -1.28, 3.88, 3.02, .05, cabinGlass);
    glass(cabin, 0, 1.62, 1.28, 3.88, 3.02, .05, cabinGlass);
    for (const x of [-1.82, 1.82]) for (const z of [-1.13, 1.13]) cyl(cabin, 0x8cebf4, x, 1.62, z, .045, .045, 3.02, 6);
    box(cabin, 0x0c263f, 0, .48, -1.38, 3.46, .6, .12);
    sign(cabin, "99", 0, 1.42, -1.36, .72, .43, "#09243d", "#ffe6a5");
    const lamp = cyl(cabin, glow(0x8df9ff), 0, 3.02, 0, .18, .18, .035, 16);
    batch(cabin);
    return { cabin, lamp };
}

export function buildTower(parent, kit) {
    const exterior = kit.group(parent);
    const { deckY: topY, railZ } = buildTowerExterior(exterior, kit);
    const top = buildTopFloor(parent, kit);
    const { cabin, lamp } = buildElevator(parent, kit, railZ);
    const forward = new T.Vector3();
    let last = 0;
    function elevatorY(progress) {
        return .96 + topY * smooth(progress);
    }
    function update(seconds, progress) {
        const active = progress != null;
        const p = T.MathUtils.clamp(progress ?? 0, 0, 1);
        last = p;
        cabin.visible = active;
        cabin.position.y = elevatorY(p);
        lamp.material.opacity = .62 + .26 * Math.sin(seconds * 5.5);
        top.visible = active && p > .94;
    }
    function camera(progress, first, eye, target, up, yaw = 0, pitch = .31, distance = 6.7) {
        const p = T.MathUtils.clamp(progress ?? last, 0, 1);
        up.set(0, 1, 0);
        if (p < .94) {
            const y = elevatorY(p);
            if (first) {
                eye.set(0, y + 1.58, railZ + 1.18);
                target.set(0, y + 2.28, railZ + 10.8);
            } else {
                eye.set(13.5, y + 6.2, railZ + 10.5);
                target.set(0, y + 1.9, railZ + 1.3);
            }
        } else if (first) {
            const center = new T.Vector3(0, topY + 1.54, -6);
            const radius = T.MathUtils.clamp(distance * .72, 3.2, 8.4);
            const cp = Math.cos(pitch), sp = Math.sin(pitch);
            forward.set(Math.sin(yaw) * cp, sp, Math.cos(yaw) * cp);
            eye.copy(center).addScaledVector(forward, -radius);
            target.copy(eye).addScaledVector(forward, 12);
        } else {
            eye.set(20 + Math.sin(yaw) * 4, topY + 11.5, 20 + Math.cos(yaw) * 4);
            target.set(0, topY + 1.8, -6);
        }
        parent.localToWorld(eye);
        parent.localToWorld(target);
        up.transformDirection(parent.matrixWorld);
    }
    update(0, null);
    return {
        duration: 34,
        holdAtEnd: true,
        blocks: [[0, -7, 22, 12]],
        update,
        camera
    };
}
