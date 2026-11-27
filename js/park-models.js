export const rides = {
    wheel: { short: "摩天轮", title: "潮汐摩天轮", kind: "观景 · 平缓", color: "#f6ce85", x: -29, z: -17, height: 37, size: 42, copy: "坐进观景舱，转到最高处看海岸、岛上的灯和远处的帆船。" },
    coast: { short: "过山车", title: "海风过山车", kind: "轨道 · 刺激", color: "#f47f62", x: 27, z: -13, height: 27, size: 49, copy: "顺着珊瑚红双轨爬升，从最高坡俯冲，再贴着海湾转弯。" },
    carousel: { short: "旋转木马", title: "贝壳旋转木马", kind: "旋转 · 平缓", color: "#75d8bd", x: -20, z: 17, height: 11, size: 29, copy: "坐在上下起伏的木马上，绕着海绿与奶油色的篷顶转一圈。" },
    tower: { short: "跳楼机", title: "灯塔跳楼机", kind: "升降 · 刺激", color: "#f3b858", x: -1, z: -27, height: 43, size: 45, copy: "沿着灯塔缓升，在高处停一拍，然后随座舱回落到码头。" },
    ship: { short: "海盗船", title: "鲸湾海盗船", kind: "摆荡 · 刺激", color: "#e98f65", x: 28, z: 18, height: 16, size: 34, copy: "挑一个靠船头的位置，随着船身摆向海湾和岸上的彩棚。" },
    bumper: { short: "碰碰车", title: "泡泡碰碰车", kind: "驾驶 · 轻松", color: "#a7a4ef", x: 1, z: 30, height: 7, size: 26, copy: "握住方向盘。用方向键或屏幕按钮驾驶，和场内的小车碰个面。" }
};

export function buildPark(THREE, scene) {
    const { Vector3, Group, Mesh, Color } = THREE;
    const point = (x, y, z) => new Vector3(x, y, z);
    const up = point(0, 1, 0);
    const tau = Math.PI * 2;
    const materials = new Map();
    const lamps = new Set();
    const snowSurfaces = [];
    const batches = new Map();
    const pickables = [];
    const animations = [];
    const geometry = {
        box: new THREE.BoxGeometry(1, 1, 1),
        ball: new THREE.SphereGeometry(1, 12, 8),
        rock: new THREE.DodecahedronGeometry(1, 0),
        tube: new THREE.CylinderGeometry(1, 1, 1, 14),
        rod: new THREE.CylinderGeometry(1, 1, 1, 6),
        cone: new THREE.ConeGeometry(1, 1, 12)
    };
    const cream = "#ffe5b2";
    const iron = "#245a61";
    const coral = "#d65349";
    const seafoam = "#58bda1";
    const gold = "#eeaf55";
    const white = "#f7eddc";
    let seed = 725;
    const random = () => {
        seed = (1664525 * seed + 1013904223) >>> 0;
        return seed / 4294967296;
    };

    function material(color, lit = false) {
        const key = color + lit;
        if (!materials.has(key)) {
            const value = new THREE.MeshStandardMaterial({
                color, roughness: lit ? .48 : .77, metalness: lit ? .12 : .03,
                emissive: lit ? color : "#000000", emissiveIntensity: lit ? .17 : 0
            });
            materials.set(key, value);
            if (lit) lamps.add(value);
        }
        return materials.get(key);
    }

    function group(parent, x, y, z) {
        const value = new Group();
        value.position.set(x, y, z);
        parent.add(value);
        return value;
    }

    const instance = new THREE.Object3D();
    function shape(parent, form, color, x, y, z, sx, sy, sz, lit = false, yaw = 0) {
        const mesh = new Mesh(geometry[form], material(color, lit));
        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, sz);
        mesh.rotation.y = yaw;
        parent.add(mesh);
        return mesh;
    }

    function staticShape(form, color, x, y, z, sx, sy, sz, lit = false, yaw = 0, onlySnow = false) {
        const mat = material(color, lit);
        const key = form + mat.id + onlySnow;
        if (!batches.has(key)) batches.set(key, { form, mat, onlySnow, matrices: [] });
        instance.position.set(x, y, z);
        instance.scale.set(sx, sy, sz);
        instance.rotation.set(0, yaw, 0);
        instance.updateMatrix();
        batches.get(key).matrices.push(instance.matrix.clone());
    }

    function bar(parent, start, end, radius, color, lit = false) {
        const direction = end.clone().sub(start);
        const center = start.clone().add(end).multiplyScalar(.5);
        const mesh = shape(parent, "rod", color, center.x, center.y, center.z, radius, direction.length(), radius, lit);
        mesh.quaternion.setFromUnitVectors(up, direction.normalize());
        return mesh;
    }

    function path(parent, samples, radius, color, lit = false) {
        const curve = new THREE.CatmullRomCurve3(samples, true);
        const tube = new Mesh(new THREE.TubeGeometry(curve, samples.length * 2, radius, 6, true), material(color, lit));
        parent.add(tube);
        return tube;
    }

    function platform(parent, size, color = "#d1b593") {
        shape(parent, "tube", "#806b55", 0, .23, 0, size + .2, .55, size + .2);
        shape(parent, "tube", color, 0, .51, 0, size, .17, size);
        for (let i = 0; i < 20; i++) {
            const angle = i * tau / 20;
            shape(parent, "box", i % 2 ? cream : gold, Math.cos(angle) * size * .955, .61,
                Math.sin(angle) * size * .955, .43, .055, .16, false, -angle - Math.PI / 2);
        }
    }

    function lamp(x, z) {
        staticShape("rod", iron, x, 1.55, z, .09, 3.1, .09);
        staticShape("tube", iron, x, 2.98, z, .28, .11, .28);
        staticShape("ball", "#ffce82", x, 3.18, z, .22, .30, .22, true);
        staticShape("cone", iron, x, 3.49, z, .29, .21, .29);
    }

    function tree(x, z, tall) {
        const greens = ["#275b4f", "#397859", "#63976b"];
        staticShape("rod", "#725541", x, .75 * tall, z, .16 * tall, 1.5 * tall, .16 * tall);
        const color = greens[Math.floor(random() * greens.length)];
        if (random() < .45) {
            for (let i = 0; i < 3; i++) {
                const span = (1.18 - i * .24) * tall;
                staticShape("cone", color, x, (1.55 + i * .72) * tall, z, span, 1.95 * tall, span, false, i * .25);
            }
        } else {
            for (let i = 0; i < 3; i++) {
                const angle = i * tau / 3;
                staticShape("rock", color, x + Math.cos(angle) * .54 * tall, (2.0 + i * .26) * tall,
                    z + Math.sin(angle) * .54 * tall, .95 * tall, 1.02 * tall, .9 * tall, false, angle);
            }
            staticShape("rock", "#f0f3e4", x, 2.9 * tall, z, .88 * tall, .32 * tall, .78 * tall, false, 0, true);
        }
    }

    const landscape = group(scene, 0, 0, 0);
    const shorePoints = Array.from({ length: 96 }, (_, i) => {
        const angle = i * tau / 96;
        const cove = .15 * Math.exp(-((angle - .94) ** 2) * 23);
        const ripple = 1 + .037 * Math.cos(3 * angle) + .031 * Math.sin(5 * angle) - cove;
        return [62 * ripple * Math.cos(angle), 47 * ripple * Math.sin(angle)];
    });

    function islandLayer(scale, y, depth, color) {
        const outline = new THREE.Shape(shorePoints.map(([x, z]) => new THREE.Vector2(x * scale, -z * scale)));
        const land = new Mesh(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false }), material(color));
        land.rotation.x = -Math.PI / 2;
        land.position.y = y;
        landscape.add(land);
        return land.material;
    }

    islandLayer(.99, -4.2, 2.2, "#454d4d");
    islandLayer(1, -2.05, 1.52, "#c79c65");
    const grass = islandLayer(.955, -.58, .58, "#527850").clone();
    landscape.children.at(-1).material = grass;
    snowSurfaces.push({ material: grass, clear: new Color("#527850"), snow: new Color("#e5edf0") });

    for (let i = 0; i < shorePoints.length; i += 2) {
        const [x, z] = shorePoints[i];
        staticShape("rock", i % 6 ? "#586064" : "#76655a", x * .998, -2.35 + random() * .7, z * .998,
            1.6 + random() * 2, 1 + random() * 1.25, 1.5 + random(), false, random() * tau);
    }

    // The limestone paths form a loop around the fountain.
    const paths = new Mesh(new THREE.RingGeometry(.78, 1, 96), material("#d8c3a0"));
    paths.rotation.x = -Math.PI / 2;
    paths.scale.set(46, 34, 1);
    paths.position.y = .042;
    landscape.add(paths);
    for (const [x, z, sx, sz, yaw] of [[0, 13, 6, 25, 0], [0, -14, 6, 22, 0], [23, 0, 30, 6, .16], [-24, 0, 32, 6, -.14]]) {
        staticShape("box", "#d8c3a0", x, .024, z, sx, .05, sz, false, yaw);
    }
    staticShape("tube", "#e7ceab", 0, .10, 2, 9.6, .22, 7.7);
    staticShape("tube", "#578d92", 0, .22, 2, 8.8, .06, 6.88);
    staticShape("tube", "#64b7ac", 0, .256, 2, 8.45, .024, 6.56);
    staticShape("tube", cream, 0, .42, 2, 2.25, .38, 2.25);
    const fountain = [];
    for (let i = 0; i < 19; i++) {
        const angle = i * tau / 19;
        const offset = point(Math.cos(angle), 0, Math.sin(angle));
        const drop = shape(landscape, "ball", "#a1f5ea", 0, 0, 2, .075, .15, .075, true);
        fountain.push({ offset, drop });
    }
    animations.push(time => {
        fountain.forEach(({ offset, drop }, i) => {
            const phase = (time * .82 + i * .127) % 1;
            drop.position.set(offset.x * phase * 2.5, .62 + 1.95 * Math.sin(phase * Math.PI), 2 + offset.z * phase * 2.5);
        });
    });

    for (let i = 0; i < 22; i++) {
        const angle = i * tau / 22 + .09;
        lamp(Math.cos(angle) * 48, Math.sin(angle) * 35);
    }
    for (const [x, z] of [[-12, 27], [-36, 7], [-13, -25], [11, -28], [40, 10], [15, 25]]) {
        const yaw = Math.atan2(x, z);
        staticShape("box", "#a87451", x, .90, z, 2.3, .19, .61, false, yaw);
        staticShape("box", "#6c7661", x, .44, z, 1.46, .88, .36, false, yaw);
        for (let flower = 0; flower < 11; flower++) {
            const angle = flower * 2.4;
            const distance = .6 + random() * 2.0;
            const fx = x + Math.cos(angle) * distance;
            const fz = z + Math.sin(angle) * distance;
            const color = ["#f4ce70", "#e8a091", "#faf0c3"][flower % 3];
            staticShape("rock", "#478062", fx, .19, fz, .23, .24, .20);
            staticShape("ball", color, fx, .36, fz, .15, .12, .15);
        }
    }
    const exclusions = [[0, 2, 11], ...Object.values(rides).map(ride => [ride.x, ride.z, ride.short === "过山车" ? 23 : 10])];
    for (let i = 0; i < 210; i++) {
        const x = (random() - .5) * 113;
        const z = (random() - .5) * 84;
        const band = (x / 46) ** 2 + (z / 34) ** 2;
        if ((x / 58) ** 2 + (z / 43) ** 2 > .97 || (band > .59 && band < 1.04)
            || Math.abs(x) < 4 || Math.abs(z) < 3.7
            || exclusions.some(([rx, rz, radius]) => Math.hypot(x - rx, z - rz) < radius)) continue;
        tree(x, z, .56 + random() * 1.1);
    }

    function kiosk(x, z, color, yaw) {
        const stall = group(landscape, x, 0, z);
        stall.rotation.y = yaw;
        shape(stall, "box", "#d3b292", 0, .15, 0, 5.9, .31, 4.3);
        shape(stall, "box", color, 0, 1.52, -.74, 4.7, 2.67, 2.5);
        shape(stall, "box", cream, 0, 1.0, .99, 4.75, .23, 1.13);
        shape(stall, "box", iron, 0, 2.0, .55, 3.5, 1.16, .12);
        for (const side of [-1, 1]) {
            shape(stall, "box", cream, side * 2.06, 2.17, 1.59, .19, 2.9, .19);
            shape(stall, "ball", "#ffda91", side * 1.62, 2.66, .69, .15, .17, .15, true);
        }
        for (let i = 0; i < 10; i++) {
            const panel = shape(stall, "box", i % 2 ? color : cream, (i - 4.5) * .53, 3.36, .74, .53, .16, 2.75);
            panel.rotation.x = .18;
        }
    }
    kiosk(-39, 20, "#df7f64", .22);
    kiosk(17, 30, "#4b9c91", -.18);
    kiosk(43, 6, "#db985e", -.48);

    // Planks, rails and bollards give the front dock a readable silhouette.
    for (let i = 0; i < 32; i++) {
        const z = 43 + i * .49;
        staticShape("box", i % 3 ? "#9c6a4e" : "#ba8b60", -12, -.55, z, 6.05, .24, .47);
        if (i % 6 === 0) {
            for (const x of [-14.8, -9.2]) staticShape("box", "#775b49", x, -1.2, z, .28, 3.1, .28);
        }
    }
    for (const x of [-14.65, -9.35]) {
        staticShape("box", "#d9b687", x, .19, 50.6, .15, .12, 15.8);
        lamp(x, 57.9);
    }

    function cart(parent, color, scale = 1) {
        const vehicle = group(parent, 0, 0, 0);
        vehicle.scale.setScalar(scale);
        shape(vehicle, "box", color, 0, .06, 0, 1.86, .55, 2.45);
        shape(vehicle, "ball", color, 0, .18, 1.05, .90, .34, .56);
        shape(vehicle, "box", iron, 0, .61, -.55, 1.57, .72, .27);
        for (const side of [-1, 1]) {
            shape(vehicle, "box", cream, side * .81, .42, .22, .17, .21, 1.58);
            shape(vehicle, "ball", "#ffdfa0", side * .63, .19, 1.50, .13, .14, .14, true);
            for (const offset of [-.72, .76]) {
                const wheel = shape(vehicle, "tube", "#303e44", side * .93, -.20, offset, .28, .18, .28);
                wheel.rotation.z = Math.PI / 2;
            }
        }
        return vehicle;
    }

    function ferris(root) {
        platform(root, 10.5);
        const radius = 15.2;
        const hubHeight = 18.3;
        const rotor = group(root, 0, hubHeight, 0);
        for (const side of [-1, 1]) {
            for (const x of [-6.6, 6.6]) bar(root, point(x, .55, side * 4.7), point(0, hubHeight, side * 1.45), .27, white);
            bar(root, point(-6.6, 1.9, side * 4.3), point(6.6, 1.9, side * 4.3), .18, seafoam);
            for (const r of [radius, radius - .52]) {
                const rim = new Mesh(new THREE.TorusGeometry(r, .105, 6, 96), material(r === radius ? cream : gold, r === radius));
                rim.position.z = side * .68;
                rotor.add(rim);
            }
        }
        const cabins = [];
        const colors = [coral, seafoam, gold, "#817bc6"];
        for (let i = 0; i < 14; i++) {
            const angle = i * tau / 14;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            for (const side of [-1, 1]) {
                bar(rotor, point(0, 0, side * .67), point(x, y, side * .67), .052, white);
            }
            const cabin = group(rotor, x, y, 0);
            shape(cabin, "rod", gold, 0, -.45, 0, .11, 1.02, .11);
            shape(cabin, "box", colors[i % colors.length], 0, -1.65, 0, 2.20, .49, 1.74);
            shape(cabin, "box", cream, 0, -.72, 0, 2.31, .16, 1.86, true);
            for (const dx of [-.94, .94]) {
                for (const dz of [-.74, .74]) shape(cabin, "box", cream, dx, -1.19, dz, .075, .95, .075);
            }
            shape(cabin, "box", colors[i % colors.length], 0, -1.28, -.78, 1.97, .36, .12);
            cabins.push(cabin);
        }
        shape(rotor, "ball", gold, 0, 0, 1.05, 1.38, 1.38, .37, true);
        const view = group(cabins[10], 0, -1.08, .31);
        return { view, update(time) {
            rotor.rotation.z = time * .24;
            cabins.forEach(cabin => { cabin.rotation.z = -rotor.rotation.z; });
        } };
    }

    function coaster(root) {
        const trackNodes = [
            [-17, 2.9, 11], [-20, 4, -2], [-13, 10, -11], [-3, 20.7, -12], [7, 23.5, -10],
            [15, 12.0, -6], [18, 3.0, 1], [15, 2.5, 10], [8, 7.2, 13], [0, 9.0, 9], [-7, 3.2, 7]
        ];
        const track = new THREE.CatmullRomCurve3(trackNodes.map(node => point(...node)), true);
        track.arcLengthDivisions = 500;
        const railCount = 132;
        const leftRail = [];
        const rightRail = [];
        const normal = point(0, 0, 0);
        for (let i = 0; i < railCount; i++) {
            const u = i / railCount;
            const p = track.getPointAt(u);
            const direction = track.getTangentAt(u);
            normal.crossVectors(up, direction).normalize();
            leftRail.push(p.clone().addScaledVector(normal, .88));
            rightRail.push(p.clone().addScaledVector(normal, -.88));
            const tie = shape(root, "box", i % 7 ? iron : cream, p.x, p.y - .11, p.z, 2.05, .14, .28);
            tie.lookAt(p.clone().add(direction));
            if (i % 7 === 0) {
                for (const side of [-1, 1]) {
                    const top = p.clone().addScaledVector(normal, .83 * side);
                    const bottom = p.clone().addScaledVector(normal, 1.5 * side);
                    bottom.y = .12;
                    bar(root, bottom, top, .17, white);
                }
                if (p.y > 5) bar(root, point(p.x - 1.45, .28, p.z), point(p.x + 1.0, p.y * .55, p.z), .08, white);
            }
        }
        path(root, leftRail, .133, coral, true);
        path(root, rightRail, .133, coral, true);
        const station = group(root, -15.8, .1, 11.7);
        shape(station, "box", "#bd9f7b", 0, 1, 0, 6.5, 1.8, 6.9);
        for (const side of [-1, 1]) {
            for (const z of [-2.7, 2.7]) shape(station, "box", white, side * 2.9, 3.25, z, .18, 3.6, .18);
        }
        shape(station, "box", seafoam, 0, 5.35, 0, 7.4, .26, 6.6);
        const train = [cart(root, coral, .87), cart(root, gold, .87), cart(root, seafoam, .87)];
        const view = group(train[0], 0, 1.15, .58);
        let progress = .89;
        return { view, update(time, dt) {
            const slope = track.getTangentAt(progress).y;
            progress = (progress + dt * (.056 - .036 * slope)) % 1;
            train.forEach((car, i) => {
                const u = (1 + progress - i * .023) % 1;
                car.position.copy(track.getPointAt(u));
                car.position.y += .34;
                car.lookAt(car.position.clone().add(track.getTangentAt(u)));
            });
        } };
    }

    function horse(parent, color) {
        shape(parent, "ball", color, 0, 0, 0, .38, .34, .72);
        const neck = shape(parent, "ball", color, 0, .38, .45, .22, .54, .23);
        neck.rotation.x = -.42;
        shape(parent, "ball", color, 0, .75, .59, .25, .20, .38);
        shape(parent, "cone", color, 0, .99, .44, .10, .31, .10);
        shape(parent, "ball", coral, 0, .28, -.08, .37, .15, .38);
        for (const x of [-.22, .22]) {
            for (const z of [-.42, .41]) {
                const leg = shape(parent, "rod", color, x, -.40, z, .089, .72, .09);
                leg.rotation.x = z * 1.12;
            }
        }
    }

    function carousel(root) {
        platform(root, 9.2);
        const spinner = group(root, 0, .62, 0);
        shape(spinner, "tube", seafoam, 0, .15, 0, 7.6, .31, 7.6);
        shape(spinner, "tube", cream, 0, 3.4, 0, .62, 6.7, .62);
        for (let i = 0; i < 18; i++) {
            const angle = i * tau / 18;
            const wedge = new Mesh(new THREE.ConeGeometry(8.6, 2.75, 4, 1, true, angle, tau / 18), material(i % 2 ? seafoam : cream));
            wedge.position.y = 7.07;
            spinner.add(wedge);
            shape(spinner, "ball", "#ffdc96", Math.sin(angle) * 8.55, 5.70, Math.cos(angle) * 8.55, .13, .13, .13, true);
        }
        shape(spinner, "ball", gold, 0, 8.64, 0, .43, .56, .43, true);
        const horses = [];
        for (let i = 0; i < 8; i++) {
            const angle = i * tau / 8;
            const x = Math.cos(angle) * 5.35;
            const z = Math.sin(angle) * 5.35;
            shape(spinner, "rod", gold, x, 3.03, z, .06, 5.78, .06);
            const mount = group(spinner, x, 1.55, z);
            mount.rotation.y = -angle;
            horse(mount, i % 3 ? cream : "#baded3");
            horses.push(mount);
        }
        const view = group(horses[2], 0, 1.38, .13);
        return { view, update(time) {
            spinner.rotation.y = time * .44;
            horses.forEach((mount, i) => { mount.position.y = 1.65 + Math.sin(time * 2.7 + i * 1.1) * .49; });
        } };
    }

    function tower(root) {
        platform(root, 6);
        const shaft = 35;
        for (const x of [-1.24, 1.24]) {
            for (const z of [-1.24, 1.24]) bar(root, point(x, .58, z), point(x, shaft, z), .14, gold);
        }
        for (let y = 2.5; y < shaft - 1; y += 3.2) {
            for (const side of [-1, 1]) {
                bar(root, point(-1.24, y, side * 1.24), point(1.24, y, side * 1.24), .13, white);
                bar(root, point(-1.24, y, side * 1.24), point(1.24, y + 2.6, side * 1.24), .081, white);
                bar(root, point(side * 1.24, y, -1.24), point(side * 1.24, y + 2.6, 1.24), .081, white);
            }
        }
        shape(root, "tube", iron, 0, shaft, 0, 2, .48, 2);
        shape(root, "tube", cream, 0, shaft + .98, 0, 1.26, 1.6, 1.26, true);
        shape(root, "cone", coral, 0, shaft + 2.36, 0, 2.12, 1.3, 2.12);
        const cage = group(root, 0, 2.1, 0);
        shape(cage, "box", seafoam, 0, 0, 0, 5.12, .43, 5.12);
        for (let i = 0; i < 4; i++) {
            const row = group(cage, 0, 0, 0);
            row.rotation.y = i * Math.PI / 2;
            for (const x of [-1.41, 0, 1.41]) {
                shape(row, "box", coral, x, .34, 2.04, .97, .24, 1.0);
                shape(row, "box", cream, x, .73, 1.61, .95, .68, .22);
            }
        }
        const view = group(cage, 0, 1.26, 2.4);
        return { view, update(time) {
            const phase = time % 15;
            const ascent = Math.min(phase / 7, 1);
            const fall = Math.max(0, Math.min(1, (phase - 8.8) / 2.0));
            cage.position.y = 1.48 + 30.2 * (ascent * ascent * (3 - 2 * ascent)) * (1 - fall * fall);
        } };
    }

    function ship(root) {
        platform(root, 10.2);
        for (const side of [-1, 1]) {
            for (const x of [-6.4, 6.4]) bar(root, point(x, .6, side * 3.3), point(0, 13.4, side * 2.5), .23, iron);
        }
        bar(root, point(0, 13.4, -2.9), point(0, 13.4, 2.9), .28, gold);
        const swing = group(root, 0, 13.4, 0);
        const boat = group(swing, 0, -10.6, 0);
        for (const side of [-1, 1]) {
            for (const x of [-3.18, 3.18]) bar(swing, point(0, 0, side * 1.68), point(x, -10.0, side * 1.68), .105, gold);
        }
        shape(boat, "ball", "#854a3c", 0, -.31, 0, 6.4, 1.22, 2.15);
        shape(boat, "ball", "#cc8455", 0, .18, 0, 6.16, .46, 2.05);
        for (const side of [-1, 1]) {
            shape(boat, "box", cream, 0, .79, side * 1.61, 9.95, .49, .21);
            const prow = shape(boat, "rock", gold, side * 5.68, .48, 0, .84, 1.28, 1.12);
            prow.rotation.z = side * .37;
        }
        for (const x of [-3.7, -2.2, -.7, .8, 2.3, 3.8]) shape(boat, "box", cream, x, .58, 0, .52, .35, 3.0);
        const view = group(boat, 3.1, 1.52, .22);
        view.rotation.y = Math.PI / 2;
        return { view, update(time) { swing.rotation.z = Math.sin(time * 1.4) * .84; } };
    }

    function bumper(root) {
        platform(root, 9.3, "#beb5cf");
        shape(root, "tube", "#3f5861", 0, .603, 0, 8.63, .04, 8.63);
        const barrier = new Mesh(new THREE.TorusGeometry(8.7, .15, 6, 64), material("#a59ee6", true));
        barrier.rotation.x = -Math.PI / 2;
        barrier.position.y = .86;
        root.add(barrier);
        const palette = [coral, "#8a82d0", seafoam, gold, "#559ac0"];
        const cars = palette.map(color => cart(root, color, .57));
        const driver = cars[0];
        const traffic = cars.slice(1);
        driver.position.set(0, .82, 4.6);
        const view = group(driver, 0, 1.62, .52);
        let speed = 0;
        let heading = Math.PI;
        driver.rotation.y = heading;
        const offset = point(0, 0, 0);
        return { view, update(time, dt, input) {
            traffic.forEach((car, i) => {
                const angle = time * (.49 + i * .044) + i * tau / 4;
                const radius = 4.4 + (i % 2) * 1.9;
                car.position.set(Math.cos(angle) * radius, .82, Math.sin(angle) * radius);
                car.rotation.y = -angle;
            });
            if (input) {
                heading += (Number(input.left) - Number(input.right)) * dt * 2.4;
                const throttle = Number(input.forward) - Number(input.back);
                speed = THREE.MathUtils.lerp(speed, throttle * 9, 1 - Math.exp(-dt * 4));
                driver.position.x += Math.sin(heading) * speed * dt;
                driver.position.z += Math.cos(heading) * speed * dt;
                const distance = Math.hypot(driver.position.x, driver.position.z);
                if (distance > 7.65) {
                    driver.position.x *= 7.65 / distance;
                    driver.position.z *= 7.65 / distance;
                    speed *= -.27;
                }
                for (const car of traffic) {
                    offset.copy(driver.position).sub(car.position);
                    const gap = offset.length();
                    if (gap > .01 && gap < 1.12) {
                        driver.position.addScaledVector(offset, (1.12 - gap) / gap);
                        speed *= -.37;
                    }
                }
                driver.rotation.y = heading;
            } else {
                speed = 0;
            }
        } };
    }

    function batchRideParts(parent) {
        const parts = new Map();
        for (const child of parent.children) {
            if (!child.isMesh) {
                batchRideParts(child);
                continue;
            }
            const key = child.geometry.id + ":" + child.material.id;
            if (!parts.has(key)) parts.set(key, []);
            parts.get(key).push(child);
        }
        for (const meshes of parts.values()) {
            if (meshes.length < 2) continue;
            const { geometry, material } = meshes[0];
            const batch = new THREE.InstancedMesh(geometry, material, meshes.length);
            meshes.forEach((mesh, i) => {
                mesh.updateMatrix();
                batch.setMatrixAt(i, mesh.matrix);
            });
            parent.remove(...meshes);
            parent.add(batch);
        }
    }

    const builders = { wheel: ferris, coast: coaster, carousel, tower, ship, bumper };
    const attractions = Object.fromEntries(Object.entries(rides).map(([key, data]) => {
        const root = group(scene, data.x, 0, data.z);
        root.userData.ride = key;
        const ride = builders[key](root);
        batchRideParts(root);
        pickables.push(root);
        return [key, { ...ride, root, label: point(data.x, data.height, data.z) }];
    }));

    const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: [
            "varying vec2 vUv;",
            "void main() {",
            "    vUv = uv;",
            "    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);",
            "}"
        ].join("\n"),
        fragmentShader: [
            "varying vec2 vUv;",
            "void main() {",
            "    float edge = 1.0 - smoothstep(.42, .98, length((vUv-.5)*2.0));",
            "    gl_FragColor = vec4(.068,.108,.105,edge*.34);",
            "}"
        ].join("\n")
    }), 7);
    instance.rotation.set(-Math.PI / 2, 0, 0);
    const shadowSpots = [[0, 2, 10.4, 8.3], [-29, -17, 12.1, 10.9], [27, -13, 22.2, 14.7],
        [-20, 17, 10.8, 10.2], [-1, -27, 7.7, 7.4], [28, 18, 12.6, 10.2], [1, 30, 10.0, 8.9]];
    shadowSpots.forEach(([x, z, sx, sz], i) => {
        instance.position.set(x, .056, z);
        instance.scale.set(sx, sz, 1);
        instance.updateMatrix();
        shadow.setMatrixAt(i, instance.matrix);
    });
    scene.add(shadow);

    // Sailboats drift outside the rides and give the open water a sense of scale.
    for (let i = 0; i < 4; i++) {
        const sailboat = group(scene, 0, 0, 0);
        shape(sailboat, "ball", "#8b5542", 0, 0, 0, .8, .29, 2.45);
        shape(sailboat, "rod", cream, 0, 2.0, 0, .065, 4.09, .065);
        const triangle = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.1, 0), new THREE.Vector2(0, 3.2)]);
        const sailMaterial = material(i % 2 ? "#f8d09b" : white).clone();
        sailMaterial.side = THREE.DoubleSide;
        const sail = new Mesh(new THREE.ShapeGeometry(triangle), sailMaterial);
        sail.position.set(0, .47, 0);
        sail.rotation.y = Math.PI / 2;
        sailboat.add(sail);
        animations.push(time => {
            const angle = i * tau / 4 + time * .024;
            sailboat.position.set(Math.cos(angle) * (75 + i * 6), -2.24 + Math.sin(time * 1.3 + i) * .15, Math.sin(angle) * (62 + i * 5));
            sailboat.rotation.set(0, -angle + Math.PI, Math.sin(time * 1.1 + i) * .05);
        });
    }
    const frozenTrees = [];
    for (const { form, mat, onlySnow, matrices } of batches.values()) {
        const mesh = new THREE.InstancedMesh(geometry[form], mat, matrices.length);
        matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
        landscape.add(mesh);
        if (onlySnow) frozenTrees.push(mesh);
    }

    return {
        attractions, pickables,
        light(amount, snow) {
            lamps.forEach(lamp => { lamp.emissiveIntensity = .12 + amount * 1.65; });
            snowSurfaces.forEach(entry => { entry.material.color.copy(entry.clear).lerp(entry.snow, snow); });
            frozenTrees.forEach(mesh => { mesh.visible = snow > .6; });
        },
        update(time, dt, active, input) {
            for (const [key, ride] of Object.entries(attractions)) ride.update(time, dt, key === active ? input : null);
            animations.forEach(animate => animate(time));
        }
    };
}
