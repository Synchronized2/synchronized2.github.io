const T = window.THREE;
const { clamp, damp, lerp, smoothstep } = T.MathUtils;

export const airfield = {
    hangarX: -13.6, hangarZ: 15.45, hangarWidth: 6.1, hangarDepth: 4.68,
    parkX: -11.25, runwayZ: 20.75, west: -22.6, east: -3.15, runwayWidth: 3.45
};
const runwayHeight = .057;
const cruiseHeight = 16.8;
const teal = 0x3e776e, dark = 0x2e4c45, cream = 0xf5e3bb, red = 0xbd5960, gold = 0xcda460;

function onRunway(x, z) {
    return x >= airfield.west && x <= airfield.east && Math.abs(z - airfield.runwayZ) <= airfield.runwayWidth / 2;
}

export function airfieldWalkHeight(x, z) {
    const localX = Math.abs(x - airfield.hangarX), localZ = Math.abs(z - airfield.hangarZ);
    if (localX < airfield.hangarWidth / 2 && localZ < airfield.hangarDepth / 2) return .075;
    return onRunway(x, z) ? runwayHeight : 0;
}

export function clearOfHangarWalls(x, z) {
    const dx = Math.abs(x - airfield.hangarX), dz = z - airfield.hangarZ;
    const halfWidth = airfield.hangarWidth / 2, halfDepth = airfield.hangarDepth / 2;
    if (dx > halfWidth + .25 || Math.abs(dz) > halfDepth + .24) return true;
    if (dz > halfDepth - .32) return dx < 2.25;
    return dx < halfWidth - .38 && dz > -halfDepth + .44;
}

const halfWidth = airfield.hangarWidth / 2;
const halfDepth = airfield.hangarDepth / 2;
const hangarObstacles = [
    [-halfWidth - .08, 0, -halfDepth, -halfWidth + .20, 2.91, halfDepth],
    [halfWidth - .20, 0, -halfDepth, halfWidth + .08, 2.91, halfDepth],
    [-halfWidth, 0, -halfDepth, halfWidth, 2.91, -halfDepth + .27],
    [-halfWidth, 0, halfDepth - .11, -2.25, 2.91, halfDepth + .24],
    [2.25, 0, halfDepth - .11, halfWidth, 2.91, halfDepth + .24],
    [-halfWidth - .28, 2.72, -halfDepth - .27, halfWidth + .28, 4.15, halfDepth + .27]
].map(([x0, y0, z0, x1, y1, z1]) => new T.Box3(
    new T.Vector3(airfield.hangarX + x0, y0, airfield.hangarZ + z0),
    new T.Vector3(airfield.hangarX + x1, y1, airfield.hangarZ + z1)
));
const cameraRay = new T.Ray();
const hitPoint = new T.Vector3();

export function keepHangarOutsideCamera(aim, eye) {
    if (Math.abs(aim.x - airfield.hangarX) > 12 || Math.abs(aim.z - airfield.hangarZ) > 12 || aim.y > 4.2) return;
    cameraRay.origin.copy(aim);
    cameraRay.direction.subVectors(eye, aim).normalize();
    let distance = eye.distanceTo(aim);
    for (const obstacle of hangarObstacles) {
        if (cameraRay.intersectBox(obstacle, hitPoint)) distance = Math.min(distance, hitPoint.distanceTo(aim) - .20);
    }
    cameraRay.at(Math.max(.15, distance), eye);
}

export function buildAirfield(parent, kit, glowing, planks) {
    const { group, mesh, batch, bar } = kit;
    const { hangarX, hangarZ, hangarWidth, hangarDepth, parkX, runwayZ, east, west, runwayWidth } = airfield;
    const end = hangarDepth / 2;
    const hangar = group(parent, hangarX, 0, hangarZ);
    const wood = 0x9f7860;
    const frame = 0x7c5c48;
    mesh(hangar, "box", 0xa68e6f, 0, .016, 0, hangarWidth, .118, hangarDepth);
    mesh(hangar, "rounded", 0xb9a487, 0, .03, end + .15, 4.58, .07, .35);
    for (let i = 0; i < 15; i++) {
        batch(hangar, "box", planks[i % 4], (i - 7) * .40, .072, -.008, .393, .012, hangarDepth - .06);
    }
    mesh(hangar, "box", wood, 0, 1.47, -end + .08, hangarWidth, 2.94, .18, true);
    for (const side of [-1, 1]) {
        const x = side * (hangarWidth / 2 - .09);
        mesh(hangar, "box", wood, x, 1.45, 0, .18, 2.90, hangarDepth, true);
        mesh(hangar, "box", frame, x - side * .10, 1.46, end - .12, .27, 2.92, .24, true);
        mesh(hangar, "box", frame, x - side * .10, 1.46, -end + .13, .24, 2.92, .25);
        for (let i = 0; i < 8; i++) {
            batch(hangar, "box", i % 2 ? 0xb38b6b : 0xbc9476, x + side * .101, .26 + i * .315, 0, .035, .294, hangarDepth);
        }
        const shutter = mesh(hangar, "rounded", teal, side * 2.60, 1.31, end + .08, .72, 2.56, .13, true);
        shutter.rotation.y = side * -.24;
        for (const y of [.26, 2.42]) mesh(hangar, "box", gold, side * 2.59, y, end + .152, .60, .079, .08);
        mesh(hangar, "rounded", dark, side * 2.34, 1.27, end + .15, .043, .22, .07);
        mesh(hangar, "rounded", frame, side * 1.92, 2.23, -end + .21, .86, .93, .14);
        mesh(hangar, "box", glowing, side * 1.92, 2.23, -end + .291, .67, .71, .018);
        mesh(hangar, "box", frame, side * 1.92, 2.23, -end + .309, .047, .72, .036);
        mesh(hangar, "box", frame, side * 1.92, 2.23, -end + .31, .68, .05, .036);
        const roof = group(hangar, side * 1.67, 3.45, 0);
        roof.rotation.z = -side * .342;
        mesh(roof, "rounded", dark, 0, 0, 0, 3.54, .18, hangarDepth + .67, true);
        for (let i = 0; i < 13; i++) {
            batch(roof, "box", [0x416f66, 0x4b796e, 0x517d72][i % 3], 0, .10,
                (i - 6) * .406, 3.49, .048, .393);
            batch(roof, "box", dark, 0, .136, (i - 6) * .406 + .194, 3.51, .045, .047);
        }
    }
    mesh(hangar, "rounded", dark, 0, 4.053, 0, .19, .14, hangarDepth + .72);
    const gable = new T.Shape().moveTo(-3.15, 2.78).lineTo(3.15, 2.78).lineTo(0, 3.95).closePath();
    const gableMaterial = new T.MeshStandardMaterial({ color: wood, side: T.DoubleSide, roughness: .92 });
    const gableGeometry = new T.ShapeGeometry(gable);
    for (const z of [-end + .11, end - .09]) {
        mesh(hangar, gableGeometry, gableMaterial, 0, 0, z - .03, 1, 1, 1);
        bar(hangar, [-3.05, 2.83, z], [3.05, 2.83, z], .12, frame);
        bar(hangar, [-3.2, 2.90, z], [0, 3.99, z], .12, frame);
        bar(hangar, [3.2, 2.90, z], [0, 3.99, z], .12, frame);
    }
    const sign = document.createElement("canvas");
    sign.width = 512;
    sign.height = 144;
    const paint = sign.getContext("2d");
    paint.fillStyle = "#365b51";
    paint.fillRect(0, 0, sign.width, sign.height);
    paint.strokeStyle = "#dec48f";
    paint.lineWidth = 5;
    paint.strokeRect(9, 9, 494, 126);
    paint.fillStyle = "#fff2c9";
    paint.font = 'bold 66px "Microsoft YaHei", sans-serif';
    paint.textAlign = "center";
    paint.textBaseline = "middle";
    paint.fillText("風鈴飛行站", 256, 73);
    const signTexture = new T.CanvasTexture(sign);
    signTexture.encoding = T.sRGBEncoding;
    const signMaterial = new T.MeshStandardMaterial({ map: signTexture, roughness: .85 });
    mesh(hangar, "rounded", frame, 0, 3.04, end + .115, 2.78, .81, .15);
    mesh(hangar, new T.PlaneGeometry(2.65, .746), signMaterial, 0, 3.04, end + .196, 1, 1, 1);
    for (const x of [-1.65, 1.65]) {
        mesh(hangar, "rod", gold, x, 2.69, end + .18, .052, .29, .053);
        mesh(hangar, "sphere", glowing, x, 2.54, end + .18, .102, .128, .106);
    }
    const bench = group(hangar, 1.25, .078, -end + .60);
    mesh(bench, "rounded", frame, 0, .74, 0, 2.43, .15, .82);
    for (const x of [-1, 1]) for (const z of [-.28, .28]) mesh(bench, "box", frame, x, .37, z, .14, .73, .14);
    mesh(bench, "rounded", red, -.44, .97, 0, .78, .34, .45);
    mesh(bench, "rounded", cream, -.44, 1.16, 0, .25, .07, .065);
    for (const x of [.34, .64, .92]) {
        mesh(bench, "cylinder", teal, x, .91, -.04, .098, .18, .098);
        mesh(bench, "cylinder", gold, x, 1.01, -.04, .103, .046, .103);
    }
    for (const [x, z, size] of [[-1.91, -1.66, .79], [-2.23, -.96, .62], [-1.91, -1.66, .49]]) {
        const y = size === .49 ? .79 : 0;
        mesh(hangar, "rounded", 0xb2885b, x, .078 + y + size / 2, z, size, size, size);
        for (const offset of [-.30, .30]) mesh(hangar, "box", frame, x + size * offset, .078 + y + size / 2,
            z + size / 2, .08, size * .91, .03);
    }

    const runway = group(parent, (west + east) / 2, 0, runwayZ);
    const length = east - west;
    mesh(runway, "rounded", 0xa39570, 0, .018, 0, length + .24, .067, runwayWidth + .14);
    mesh(runway, "rounded", 0x8f9a67, 0, .041, 0, length, .034, runwayWidth);
    for (let i = 0; i < 10; i++) {
        const x = (i - 4.5) * 1.88;
        batch(runway, "box", cream, x, .062, 0, .92, .009, .096);
        for (const z of [-1.82, 1.82]) {
            batch(runway, "cylinder", dark, x, .081, z, .083, .135, .083);
            batch(runway, "sphere", glowing, x, .165, z, .062, .073, .062);
        }
    }
    for (const x of [-length / 2 + .47, length / 2 - .47]) {
        for (let i = -3; i <= 3; i++) batch(runway, "box", cream, x, .062, i * .36, .47, .009, .15);
    }
    const windsock = group(parent, hangarX - 3.80, 0, runwayZ - 2.04);
    mesh(windsock, "rod", frame, 0, 1.41, 0, .057, 2.82, .057, true);
    mesh(windsock, "sphere", gold, 0, 2.86, 0, .105, .105, .105);
    const sleeve = group(windsock, .12, 2.68, 0);
    for (let i = 0; i < 5; i++) {
        const cloth = new T.CylinderGeometry(.20 - i * .022, .178 - i * .022, .21, 16, 1, true);
        const material = new T.MeshStandardMaterial({ color: i % 2 ? cream : red, roughness: .91, side: T.DoubleSide });
        const piece = mesh(sleeve, cloth, material, (i + .5) * .208, 0, 0, 1, 1, 1);
        piece.rotation.z = Math.PI / 2;
    }

    const plane = group(parent, parkX, runwayHeight, runwayZ);
    plane.rotation.y = Math.PI / 2;
    const profile = [[0,-1.92],[.13,-1.66],[.23,-1.17],[.43,-.72],[.55,-.13],[.53,.54],[.48,1.15],[.37,1.50],[0,1.53]];
    const body = new T.LatheGeometry(profile.map(([r,z]) => new T.Vector2(r,z)), 32).rotateX(Math.PI / 2);
    mesh(plane, body, teal, 0, .797, 0, 1, 1, 1, true);
    const cowl = new T.CylinderGeometry(.369, .464, .40, 32).rotateX(Math.PI / 2);
    mesh(plane, cowl, red, 0, .80, 1.36, 1, 1, 1, true);
    const rim = new T.TorusGeometry(.372, .027, 10, 32);
    mesh(plane, rim, gold, 0, .8, 1.55, 1, 1, 1);
    mesh(plane, "sphere", dark, 0, .80, 1.545, .337, .337, .058);
    for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9;
        mesh(plane, "sphere", 0x8d806f, Math.sin(a) * .243, .80 + Math.cos(a) * .243, 1.58, .049, .049, .031);
    }
    const rotor = group(plane, 0, .80, 1.66);
    for (const side of [-1, 1]) {
        const blade = mesh(rotor, "rounded", 0x7c4936, side * .385, 0, 0, .76, .125, .057);
        blade.rotation.x = side * .23;
        mesh(rotor, "rounded", cream, side * .707, 0, 0, .13, .11, .053);
    }
    mesh(rotor, "sphere", gold, 0, 0, .023, .147, .147, .128);
    const seat = group(plane, 0, 1.153, -.49);
    mesh(plane, "sphere", 0x573e34, 0, 1.184, -.48, .415, .165, .478);
    mesh(plane, "rounded", 0xa67854, 0, 1.29, -.86, .52, .38, .13);
    mesh(plane, rim, gold, 0, 1.305, -.48, 1.08, 1.18, 1).rotation.x = -Math.PI / 2;
    const windscreen = new T.MeshStandardMaterial({ color: 0x77b6b2, transparent: true, opacity: .62, roughness: .27, depthWrite: false });
    mesh(plane, "rounded", windscreen, 0, 1.475, -.04, .68, .25, .047).rotation.x = -.24;
    bar(plane, [-.34,1.39,-.061], [-.34,1.58,-.109], .026, gold);
    bar(plane, [.34,1.39,-.061], [.34,1.58,-.109], .026, gold);
    bar(plane, [-.34,1.58,-.109], [.34,1.58,-.109], .027, gold);
    const view = group(plane, 0, 1.72, .02);
    for (const [height, span, z] of [[.68, 3.98, .31], [2.24, 4.58, .39]]) {
        mesh(plane, "rounded", cream, 0, height, z, span, .111, .92, true);
        for (const side of [-1, 1]) {
            mesh(plane, "rounded", red, side * (span / 2 - .095), height + .002, z, .33, .114, .901);
            mesh(plane, "cylinder", red, side * 1.47, height + .059, z, .186, .014, .186);
            mesh(plane, "cylinder", cream, side * 1.47, height + .069, z, .101, .011, .101);
            mesh(plane, "cylinder", teal, side * 1.47, height + .077, z, .050, .008, .050);
        }
    }
    mesh(plane, "rounded", cream, 0, .83, -1.50, 1.88, .085, .50);
    const fin = mesh(plane, "rounded", red, 0, 1.17, -1.55, .095, .68, .51, true);
    fin.rotation.x = -.27;
    for (const side of [-1, 1]) {
        const x = side * 1.52;
        for (const z of [.078, .69]) bar(plane, [x,.74,z], [x * 1.09,2.18,z + .078], .035, gold, true);
        bar(plane, [x,.74,.078], [x * 1.09,2.18,.75], .013, dark);
        bar(plane, [side * .30,1.08,.70], [side * .67,2.18,.78], .030, teal);
        bar(plane, [side * .31,.57,.47], [side * .78,.25,.55], .052, gold);
        const tire = new T.CylinderGeometry(.256, .256, .155, 24).rotateZ(Math.PI / 2);
        mesh(plane, tire, 0x3d3e3b, side * .80, .246, .55, 1, 1, 1, true);
        mesh(plane, "sphere", cream, side * .882, .246, .55, .031, .103, .103);
    }
    bar(plane, [0,.66,-1.47], [0,.16,-1.58], .039, gold);
    mesh(plane, "sphere", 0x3d3e3b, 0, .118, -1.59, .07, .12, .12);
    return { plane, seat, view, rotor, sleeve };
}

export function createFlight({ plane, rotor, sleeve }) {
    const { parkX, runwayZ } = airfield;
    const position = plane.position;
    const tangent = new T.Vector3();
    let phase = "parked", heading = Math.PI / 2, pitch = 0, bank = 0;
    let curve, duration = 0, time = 0;

    function flyRoute(points, nextPhase, speed, endTime) {
        curve = new T.CatmullRomCurve3([position.clone(), ...points.map(p => new T.Vector3(...p))]);
        duration = endTime ?? Math.max(5, curve.getLength() / speed);
        time = 0;
        phase = nextPhase;
    }

    function depart() {
        flyRoute([[-8, runwayHeight, runwayZ], [-5.1, runwayHeight, runwayZ], [-2.4, .48, runwayZ],
            [1.8, 3.8, runwayZ], [7.3, 9.7, runwayZ], [13.8, cruiseHeight, runwayZ], [19, cruiseHeight + .4, runwayZ]],
        "takeoff", 1, 6.4);
    }

    function returnHome() {
        const { x, y, z } = position;
        const ahead = [x + Math.sin(heading) * 5, y, z + Math.cos(heading) * 5];
        flyRoute([ahead, [-30, Math.max(y * .72, cruiseHeight), 22.1], [-26, 11, runwayZ],
            [-22.8, 5.4, runwayZ], [-18.7, 1.30, runwayZ], [-15.9, runwayHeight, runwayZ], [parkX, runwayHeight, runwayZ]],
        "landing", 10.5);
    }

    function update(dt, elapsed, horizontal, vertical) {
        sleeve.rotation.z = -.17 + Math.sin(elapsed * 3.2) * .12;
        sleeve.rotation.y = Math.sin(elapsed * 1.25) * .27;
        if (phase === "parked" || dt === 0) return null;
        const previous = heading;
        let tiltTarget = -vertical * .19;
        let event = null;
        if (phase === "cruise") {
            const edge = Math.hypot((position.x - 2) / 39, (position.z - 5) / 34);
            const towardCenter = Math.atan2(2 - position.x, 5 - position.z);
            const turn = Math.atan2(Math.sin(towardCenter - heading), Math.cos(towardCenter - heading));
            const correction = horizontal ? smoothstep(edge, .99, 1.12) : smoothstep(edge, .81, 1.03);
            heading += lerp(horizontal, clamp(turn * 2, -1, 1), correction) * 1.14 * dt;
            position.x += Math.sin(heading) * 8.2 * dt;
            position.z += Math.cos(heading) * 8.2 * dt;
            position.y = clamp(position.y + vertical * 4.5 * dt, cruiseHeight, 30);
        } else {
            time = Math.min(duration, time + dt);
            const t = time / duration;
            const progress = phase === "takeoff" ? .18 * t + .82 * t * t : t + .66 * t * (1 - t);
            curve.getPointAt(progress, position);
            position.y = Math.max(runwayHeight, position.y);
            curve.getTangentAt(progress, tangent);
            heading = Math.atan2(tangent.x, tangent.z);
            tiltTarget = -Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)) * .48;
            if (t === 1) {
                phase = phase === "takeoff" ? "cruise" : "parked";
                event = phase;
            }
        }
        const turn = Math.atan2(Math.sin(heading - previous), Math.cos(heading - previous));
        bank = damp(bank, clamp(-turn / dt * .38, -.54, .54), 5.7, dt);
        pitch = damp(pitch, tiltTarget, 5.7, dt);
        if (event === "parked") {
            position.set(parkX, runwayHeight, runwayZ);
            heading = Math.PI / 2;
            pitch = bank = 0;
            rotor.rotation.z = .12;
        } else {
            rotor.rotation.z += dt * 29;
        }
        plane.rotation.set(pitch, heading, bank, "YXZ");
        return event;
    }

    return { depart, returnHome, update, get phase() { return phase; }, get heading() { return heading; } };
}
