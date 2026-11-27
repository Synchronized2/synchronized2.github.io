(function () {
    "use strict";

    window.PenglaiLife = function ({ THREE, world, feature, mesh, beam, mat, rand, lowPower, riverCenter, riverWidth, wake }) {
        const tau = 2 * Math.PI;
        const wood = mat(0x633f37);
        const lacquer = mat(0x372827);
        const bamboo = mat(0xc3985d);
        const brass = mat(0xd8ab60);
        const ivory = mat(0xf2e2c0);
        const jade = mat(0x346756);
        const jadeLight = mat(0x78aa76);
        const jadeDark = mat(0x284d42);
        const ember = new THREE.MeshStandardMaterial({ color: 0xe68e55, emissive: 0xff8d37, emissiveIntensity: 1.25 });
        const eye = new THREE.MeshBasicMaterial({ color: 0x302a27 });
        const ballGeometry = new THREE.SphereGeometry(1, 10, 8);
        const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
        const coneGeometry = new THREE.ConeGeometry(1, 1, 5);

        function group(parent, x = 0, y = 0, z = 0) {
            const object = new THREE.Group();
            object.position.set(x, y, z);
            parent.add(object);
            return object;
        }

        function form(parent, geometry, material, x, y, z, sx, sy, sz) {
            const object = mesh(parent, geometry, material, x, y, z);
            object.scale.set(sx, sy, sz);
            return object;
        }

        function ball(parent, material, x, y, z, sx, sy, sz) {
            return form(parent, ballGeometry, material, x, y, z, sx, sy, sz);
        }

        function cube(parent, material, x, y, z, sx, sy, sz) {
            return form(parent, cubeGeometry, material, x, y, z, sx, sy, sz);
        }

        function cone(parent, material, x, y, z, sx, sy, sz) {
            return form(parent, coneGeometry, material, x, y, z, sx, sy, sz);
        }

        function curveMesh(parent, material, coords, radius, steps = 10) {
            const curve = new THREE.CatmullRomCurve3(coords.map((point) => new THREE.Vector3(...point)));
            return mesh(parent, new THREE.TubeGeometry(curve, steps, radius, 5, false), material);
        }

        // Assemble stationary details into one draw per material. Articulated parts use their own groups.
        function batch(parent) {
            const batches = new Map();
            const matrix = new THREE.Matrix4();
            const normalMatrix = new THREE.Matrix3();
            const point = new THREE.Vector3();
            const normal = new THREE.Vector3();
            parent.updateWorldMatrix(true, true);
            const inverse = parent.matrixWorld.clone().invert();
            const children = parent.children.slice();

            children.forEach((child) => child.traverse((part) => {
                if (!part.isMesh) return;
                const geometry = part.geometry;
                const index = geometry.index;
                const { position, normal: normals } = geometry.attributes;
                if (!batches.has(part.material)) batches.set(part.material, { positions: [], normals: [] });
                const destination = batches.get(part.material);
                matrix.multiplyMatrices(inverse, part.matrixWorld);
                normalMatrix.getNormalMatrix(matrix);
                for (let i = 0; i < (index ? index.count : position.count); i += 1) {
                    const source = index ? index.getX(i) : i;
                    point.fromBufferAttribute(position, source).applyMatrix4(matrix);
                    normal.fromBufferAttribute(normals, source).applyNormalMatrix(normalMatrix);
                    destination.positions.push(point.x, point.y, point.z);
                    destination.normals.push(normal.x, normal.y, normal.z);
                }
            }));
            parent.remove(...children);
            batches.forEach((attributes, material) => {
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute("position", new THREE.Float32BufferAttribute(attributes.positions, 3));
                geometry.setAttribute("normal", new THREE.Float32BufferAttribute(attributes.normals, 3));
                mesh(parent, geometry, material);
            });
        }

        const catCream = mat(0xffeddb);
        const catPaws = mat(0xd4b8a0);
        const catBlush = mat(0xdf9984);
        const catGold = mat(0xc17a49);
        const catGrey = mat(0x625b61);

        function makeCat(parent, coat, patch, curled = false) {
            const cat = group(parent);
            const torso = group(cat);
            ball(torso, coat, 0, .23, -.04, .175, .15, .28);
            ball(torso, catCream, 0, .165, .024, .139, .09, .222);
            if (patch) {
                ball(torso, patch, -.12, .274, -.08, .074, .108, .154);
                ball(torso, catGold, .094, .334, -.18, .076, .051, .128);
            }
            batch(torso);

            const head = group(cat, 0, .33, .17);
            ball(head, coat, 0, .017, .05, .174, .15, .149);
            if (patch) ball(head, patch, -.12, .052, .069, .062, .095, .09);
            for (const side of [-1, 1]) {
                cone(head, coat, side * .103, .162, .049, .085, .154, .066).rotation.z = -side * .19;
                cone(head, catBlush, side * .105, .168, .094, .048, .109, .03).rotation.z = -side * .19;
                ball(head, catCream, side * .055, -.019, .16, .058, .044, .042);
                ball(head, eye, side * .056, .057, .167, curled ? .031 : .014, curled ? .005 : .02, .013).rotation.z = side * .16;
            }
            ball(head, catBlush, 0, .012, .197, .024, .016, .013);
            batch(head);

            const tail = group(cat, 0, .246, -.255);
            curveMesh(tail, coat, [[0, 0, 0], [0, .094, -.11], [.026, .234, -.22], [.112, .262, -.27]], .037);
            const legs = [];
            for (const z of [-.206, .126]) {
                for (const side of [-1, 1]) {
                    const leg = group(cat, side * .112, .187, z);
                    ball(leg, coat, 0, -.073, .011, .047, .089, .05);
                    ball(leg, catPaws, 0, -.153, .026, .055, .032, .056);
                    batch(leg);
                    legs.push(leg);
                }
            }
            if (curled) {
                torso.position.y = -.105;
                head.position.set(-.05, .167, .18);
                head.rotation.z = .31;
                tail.rotation.set(-.48, -.7, -.45);
                legs.forEach((leg) => { leg.visible = false; });
            }
            return { cat, head, legs, tail };
        }

        const cats = [
            { x: -2.65, z: 1.82, rangeX: .45, rangeZ: 1.28, phase: .35, hue: catCream, name: "白团" },
            { x: 2.56, z: 4.83, rangeX: .48, rangeZ: .88, phase: 1.67, hue: catGold, name: "橘酥" },
            { x: -4.72, z: 4.95, rangeX: .63, rangeZ: .73, phase: 3.48, hue: catGrey, name: "墨爪" }
        ].map((route) => {
            const cat = makeCat(world, route.hue, route.hue === catCream ? null : catGold);
            cat.cat.scale.setScalar(1.19);
            feature(cat.cat, route.name, "它巡遍河岸，也知道哪一块石阶最先晒暖。", "cat");
            return { ...route, ...cat };
        });

        function hull(parent, material, length, width, depth) {
            const hullShape = new THREE.Shape();
            hullShape.moveTo(0, -length / 2);
            hullShape.quadraticCurveTo(width * .52, -length * .35, width / 2, 0);
            hullShape.quadraticCurveTo(width * .52, length * .35, 0, length / 2);
            hullShape.quadraticCurveTo(-width * .52, length * .35, -width / 2, 0);
            hullShape.quadraticCurveTo(-width * .52, -length * .35, 0, -length / 2);
            const geometry = new THREE.ExtrudeGeometry(hullShape, { depth, bevelEnabled: false, curveSegments: 7 });
            const body = mesh(parent, geometry, material);
            body.rotation.x = Math.PI / 2;
            return body;
        }

        function lantern(parent, x, y, z, scale = 1) {
            const lamp = group(parent, x, y, z);
            lamp.scale.setScalar(scale);
            ball(lamp, ember, 0, 0, 0, .074, .091, .074);
            cube(lamp, brass, 0, .085, 0, .1, .022, .075);
            cube(lamp, brass, 0, -.087, 0, .082, .016, .072);
            beam(lamp, bamboo, [0, -.09, 0], [0, -.163, 0], .009);
        }

        function awning(parent) {
            const roof = new THREE.Shape();
            roof.moveTo(-.41, 0);
            roof.quadraticCurveTo(-.36, .42, 0, .414);
            roof.quadraticCurveTo(.36, .42, .41, 0);
            roof.lineTo(.348, 0);
            roof.quadraticCurveTo(.307, .37, 0, .348);
            roof.quadraticCurveTo(-.307, .37, -.348, 0);
            roof.closePath();
            mesh(parent, new THREE.ExtrudeGeometry(roof, { depth: .9, bevelEnabled: false, curveSegments: 9 }), lacquer, 0, .295, -.596);
            for (let z = -.603; z < .32; z += .18) {
                const points = [];
                for (let n = 0; n <= 8; n += 1) {
                    const angle = Math.PI * n / 8;
                    points.push([Math.cos(angle) * .41, .295 + Math.sin(angle) * .419, z]);
                }
                curveMesh(parent, z === -.603 ? wood : bamboo, points, .014);
            }
            for (const side of [-1, 1]) {
                for (const z of [-.59, .29]) beam(parent, bamboo, [side * .35, .09, z], [side * .388, .37, z], .023);
            }
            lantern(parent, .29, .36, .34, .84);
        }

        function makeFisherman(parent) {
            const straw = mat(0xb39363);
            const thread = mat(0x766049);
            const shirt = mat(0x47746b);
            const skin = mat(0xd5a980);
            const trousers = mat(0x344650);
            ball(parent, trousers, -.075, .23, .63, .087, .078, .125);
            ball(parent, trousers, .074, .23, .64, .087, .078, .125);
            cone(parent, straw, 0, .36, .52, .194, .298, .144).rotation.x = -.11;
            for (let i = 0; i < 8; i += 1) {
                const angle = tau * i / 8;
                beam(parent, thread, [Math.sin(angle) * .08, .427, .52 + Math.cos(angle) * .06],
                    [Math.sin(angle) * .174, .222, .52 + Math.cos(angle) * .124], .009);
            }
            ball(parent, skin, 0, .535, .535, .086, .087, .078);
            ball(parent, ivory, 0, .476, .59, .04, .056, .038);
            const hat = mesh(parent, new THREE.CylinderGeometry(.032, .188, .087, 12), straw, 0, .619, .536);
            hat.rotation.z = -.13;
            const brim = mesh(parent, new THREE.CylinderGeometry(.189, .189, .012, 12), thread, 0, .577, .536);
            brim.rotation.z = -.13;
            beam(parent, shirt, [.069, .43, .561], [.175, .32, .628], .036);
            ball(parent, skin, .18, .33, .65, .035, .038, .031);
            curveMesh(parent, bamboo, [[.18, .337, .64], [.35, .52, .86], [.47, .61, 1.125], [.515, .572, 1.32]], .013);
            beam(parent, ivory, [.515, .572, 1.32], [.565, .058, 1.48], .003);
            ball(parent, catGold, .565, .05, 1.48, .019, .022, .019);
        }

        const riverBoats = ["听雨乌篷", "渔翁乌篷"].map((name, index) => {
            const boat = group(world);
            const dressing = group(boat);
            hull(dressing, wood, 2.14, .76, .15);
            hull(dressing, lacquer, 1.965, .856, .045).position.y = .075;
            hull(dressing, bamboo, 1.79, .7, .046).position.y = .096;
            awning(dressing);
            if (index) makeFisherman(dressing);
            batch(dressing);
            if (!index) {
                const sleepingCat = makeCat(boat, catCream, catGrey, true);
                sleepingCat.cat.position.set(-.052, .125, .566);
                sleepingCat.cat.scale.setScalar(.87);
                feature(sleepingCat.cat, "打盹的三花猫", "雨打乌篷，船头的三花正打着盹。", "cat");
            }
            feature(boat, name, "", "frame");
            return boat;
        });

        const leaf = mat(0x547b57);
        const youngLeaf = mat(0x77a36c);
        const vein = mat(0x9cb476);
        const lotus = mat(0xd98e99);
        const lotusTip = mat(0xf5d9b8);
        const padShape = new THREE.Shape();
        padShape.moveTo(0, 0);
        padShape.lineTo(.8, .48);
        padShape.absarc(0, 0, 1, .54, tau - .54, false);
        padShape.lineTo(0, 0);
        const padGeometry = new THREE.ShapeGeometry(padShape, 7);
        padGeometry.rotateX(-Math.PI / 2);
        const lanternLotusClusters = [[-1, 4.75], [1, 2.5], [-1, -4.2], [1, -5.3]].map(([side, z], index) => {
            const patch = group(world, riverCenter(z) + side * (riverWidth(z) - .43), .155, z);
            for (let n = 0; n < (lowPower ? 5 : 8); n += 1) {
                const x = (rand() - .5) * .64;
                const leafZ = (rand() - .5) * 1.1;
                const scale = .092 + rand() * .14;
                const pad = form(patch, padGeometry, n % 3 ? leaf : youngLeaf, x, n * .0019, leafZ, scale, scale, scale);
                pad.rotation.y = rand() * tau;
                beam(patch, vein, [x, .012 + n * .0019, leafZ], [x + scale * .45, .016 + n * .0019, leafZ + scale * .38], .0035);
            }
            if (!(index % 2)) {
                for (let n = 0; n < 6; n += 1) {
                    const angle = n * tau / 6;
                    ball(patch, n % 2 ? lotus : lotusTip, Math.sin(angle) * .051, .065, Math.cos(angle) * .051, .038, .048, .027).rotation.y = angle;
                }
                ball(patch, brass, 0, .082, 0, .031, .023, .031);
            }
            batch(patch);
            feature(patch, "河心浮荷", "小荷才露尖尖角，早有蜻蜓立上头。" );
            return patch;
        });

        const koiCount = lowPower ? 12 : 18;
        const koiMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .76 });
        const finGeometry = new THREE.BufferGeometry();
        finGeometry.setAttribute("position", new THREE.Float32BufferAttribute([
            0, 0, 0, -.7, .19, -1, 0, -.03, -.63,
            0, 0, 0, 0, -.03, -.63, .7, -.19, -1
        ], 3));
        finGeometry.computeVertexNormals();
        const finMaterial = koiMaterial.clone();
        finMaterial.side = THREE.DoubleSide;
        const koiBodies = new THREE.InstancedMesh(ballGeometry, koiMaterial, koiCount);
        const koiPatches = new THREE.InstancedMesh(ballGeometry, koiMaterial, koiCount);
        const koiTails = new THREE.InstancedMesh(finGeometry, finMaterial, koiCount);
        [koiBodies, koiPatches, koiTails].forEach((part) => {
            part.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            part.frustumCulled = false;
            world.add(part);
        });
        const koiColors = [0xffe5c2, 0xe67640, 0xf4b552, 0xd95e4a];
        const koi = Array.from({ length: koiCount }, (_, index) => {
            const color = new THREE.Color(koiColors[index % koiColors.length]);
            koiBodies.setColorAt(index, color);
            koiTails.setColorAt(index, color);
            koiPatches.setColorAt(index, new THREE.Color(index % 4 ? 0xfbe5bf : 0xe47645));
            return { size: .72 + rand() * .58, phase: rand() * tau, school: index % 2 ? -1 : 1, spread: (rand() - .5) * 1.24 };
        });

        function dragonHead(parent, main, accent, scale) {
            const head = group(parent);
            head.scale.setScalar(scale);
            ball(head, main, 0, .045, .01, .25, .235, .318);
            ball(head, main, 0, -.074, .28, .204, .118, .287);
            ball(head, brass, 0, -.042, .503, .177, .093, .091);
            ball(head, lacquer, 0, -.156, .346, .159, .031, .195);
            ball(head, accent, 0, -.187, .33, .158, .048, .194);
            for (const side of [-1, 1]) {
                ball(head, accent, side * .172, .07, .1, .087, .12, .153);
                ball(head, brass, side * .186, .093, .214, .073, .046, .088);
                ball(head, eye, side * .212, .101, .244, .041, .028, .067);
                ball(head, ember, side * .24, .105, .254, .016, .014, .03);
                ball(head, eye, side * .099, -.008, .563, .03, .018, .017);
                cone(head, ivory, side * .125, -.173, .477, .023, .089, .023).rotation.z = side * .17;
                cone(head, main, side * .19, .241, -.158, .08, .188, .076).rotation.z = -side * .57;
                curveMesh(head, brass, [[side * .118, .196, -.056], [side * .208, .335, -.158], [side * .279, .473, -.285], [side * .249, .541, -.41]], .034);
                curveMesh(head, brass, [[side * .221, .378, -.186], [side * .31, .488, -.186], [side * .342, .516, -.252]], .021, 6);
                curveMesh(head, ivory, [[side * .142, -.027, .489], [side * .34, .049, .625], [side * .62, .157, .596], [side * .746, .224, .36]], .0155);
                curveMesh(head, accent, [[side * .122, .005, -.09], [side * .281, -.119, -.266], [side * .295, -.172, -.481]], .042);
            }
            return head;
        }

        function sail(parent, fabric, offset, size) {
            const columns = 12;
            const rows = 11;
            const vertices = [];
            const indices = [];
            function fabricPoint(u, v) {
                const width = .32 + (1 - v) * .785 + .17 * Math.sin(v * Math.PI);
                return [u * width * size, (.6 + 1.535 * v) * size, offset + size * (.25 * Math.sin(v * Math.PI) * (1 - u * u) - .14 * u * u + .11 * v)];
            }
            for (let row = 0; row <= rows; row += 1) {
                for (let column = 0; column <= columns; column += 1) {
                    vertices.push(...fabricPoint(column / columns * 2 - 1, row / rows));
                    if (!row || !column) continue;
                    const current = row * (columns + 1) + column;
                    indices.push(current, current - 1, current - columns - 1, current - columns - 1, current - 1, current - columns - 2);
                }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            mesh(parent, geometry, fabric);
            for (let row = 0; row <= 5; row += 1) {
                const v = row / 5;
                const rib = Array.from({ length: 9 }, (_, i) => {
                    const [x, y, z] = fabricPoint(i / 4 - 1, v);
                    return [x, y, z + .009];
                });
                curveMesh(parent, row === 0 || row === 5 ? brass : bamboo, rib, row === 0 ? .025 : .013);
            }
            beam(parent, wood, [0, .17, offset - .088], [0, 2.29 * size, offset + .03], .034);
            ball(parent, brass, 0, 2.32 * size, offset + .03, .061, .07, .061);
        }

        const boatSchemes = [
            { name: "金帆龙船", paint: 0x884039, highlight: 0xe59c4d, fabric: 0xab493f, x: 9.55, z: 7.65, y: 1.66, low: true },
            { name: "青帆龙船", paint: 0x386174, highlight: 0x8abbb0, fabric: 0x548a9e, x: 11.85, z: 9.9, y: 5, low: false }
        ];
        const airboats = boatSchemes.map((scheme) => {
            const boat = group(world);
            const dressing = group(boat);
            const paint = mat(scheme.paint);
            const highlight = mat(scheme.highlight);
            const fabric = new THREE.MeshStandardMaterial({ color: scheme.fabric, roughness: .91, side: THREE.DoubleSide });
            hull(dressing, paint, 4.32, 1.31, .35);
            hull(dressing, brass, 4.37, 1.4, .059).position.y = .034;
            hull(dressing, wood, 4.1, 1.22, .068).position.y = .074;
            curveMesh(dressing, paint, [[0, .083, 1.62], [0, .24, 1.946], [0, .492, 2.195], [0, .64, 2.26]], .151);
            const prow = dragonHead(dressing, paint, highlight, .94);
            prow.position.set(0, .623, 2.254);
            curveMesh(dressing, brass, [[0, .03, -1.935], [0, .263, -2.027], [0, .497, -2.182], [0, .597, -2.349]], .081);
            for (const side of [-1, 1]) {
                const line = [[0, .24, -2.14], [side * .38, .202, -1.36], [side * .625, .178, -.36], [side * .612, .171, .66], [side * .38, .239, 1.49], [0, .404, 2.08]];
                curveMesh(dressing, brass, line, .0235, 21);
                for (let i = 0; i < 4; i += 1) {
                    const z = -1.19 + .686 * i;
                    beam(dressing, bamboo, [side * .5, .11, z], [side * .666, .29, z], .021);
                    lantern(dressing, side * .666, .2, z, .96);
                }
            }
            sail(dressing, fabric, .35, 1.03);
            sail(dressing, fabric, -1.145, .763);
            const anchor = group(dressing, -.61, -.382, .65);
            anchor.rotation.y = Math.PI / 2;
            beam(dressing, lacquer, [-.62, .164, .65], [-.61, -.33, .65], .013);
            beam(anchor, brass, [0, .065, 0], [0, -.182, 0], .016);
            beam(anchor, brass, [-.064, .013, 0], [.064, .013, 0], .012);
            curveMesh(anchor, brass, [[-.103, -.101, 0], [-.06, -.171, 0], [0, -.183, 0], [.06, -.171, 0], [.105, -.101, 0]], .013, 6);
            batch(dressing);

            const paddles = [];
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i += 1) {
                    const oar = group(boat, side * .46, -.05, -.94 + i * .67);
                    beam(oar, bamboo, [0, 0, 0], [side * .665, -.1, 0], .019);
                    ball(oar, brass, side * .735, -.11, 0, .147, .022, .093);
                    batch(oar);
                    paddles.push({ oar, side, i });
                }
            }
            feature(boat, scheme.name, "", "frame");
            return { ...scheme, boat, paddles };
        });

        const dragon = group(world);
        const dragonFace = dragonHead(dragon, jade, jadeLight, 1);
        batch(dragonFace);
        const dragonRings = lowPower ? 34 : 52;
        const dragonSides = 9;
        const dragonPositions = new Float32Array(dragonRings * dragonSides * 3);
        const dragonColors = new Float32Array(dragonPositions.length);
        const dragonIndices = [];
        const scaleColor = new THREE.Color();
        for (let ring = 0; ring < dragonRings; ring += 1) {
            for (let side = 0; side < dragonSides; side += 1) {
                const index = ring * dragonSides + side;
                const nextSide = ring * dragonSides + (side + 1) % dragonSides;
                if (ring < dragonRings - 1) dragonIndices.push(index, nextSide, index + dragonSides, nextSide, nextSide + dragonSides, index + dragonSides);
                const belly = Math.cos(side * tau / dragonSides) < -.55;
                const scaleLight = ((ring + side * 2) % 5 === 0) ? .12 : 0;
                scaleColor.setHSL(belly ? .142 : .376, belly ? .41 : .45, (belly ? .57 : .35) + scaleLight);
                scaleColor.toArray(dragonColors, index * 3);
            }
        }
        const dragonGeometry = new THREE.BufferGeometry();
        dragonGeometry.setIndex(dragonIndices);
        dragonGeometry.setAttribute("position", new THREE.BufferAttribute(dragonPositions, 3).setUsage(THREE.DynamicDrawUsage));
        dragonGeometry.setAttribute("color", new THREE.BufferAttribute(dragonColors, 3));
        const dragonBody = mesh(dragon, dragonGeometry, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .85, side: THREE.DoubleSide }));
        dragonBody.frustumCulled = false;

        const spineCount = 15;
        const spine = new THREE.InstancedMesh(coneGeometry, jadeDark, spineCount);
        spine.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        spine.frustumCulled = false;
        dragon.add(spine);
        const hands = [5, 17].map(() => {
            const shoulder = group(dragon);
            for (const side of [-1, 1]) {
                curveMesh(shoulder, jadeDark, [[.05 * side, .02, 0], [.27 * side, -.09, -.09], [.36 * side, -.26, .021], [.46 * side, -.27, .122]], .045);
                for (let talon = 0; talon < 3; talon += 1) {
                    curveMesh(shoulder, ivory, [[.457 * side, -.27, .104 + .025 * talon],
                        [(.488 + .032 * talon) * side, -.3, .174 + .02 * talon], [(.495 + .043 * talon) * side, -.347, .13 + .036 * talon]], .013, 5);
                }
            }
            batch(shoulder);
            return shoulder;
        });
        feature(dragonFace, "云中青龙", "一鳞才出云边，万壑已闻春雷。" );

        const dummy = new THREE.Object3D();
        const headPosition = new THREE.Vector3();
        const tangent = new THREE.Vector3();
        const bodyPoint = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const axis = new THREE.Vector3(0, 1, 0);
        const facing = new THREE.Vector3();
        const secondAxis = new THREE.Vector3();

        function dragonPoint(angle, destination) {
            destination.set(10.25 * Math.cos(angle), 7.15 + 1.33 * Math.sin(angle * 3.12) + .65 * Math.sin(angle * 8.6), 7.25 * Math.sin(angle) - 1.8 + .61 * Math.sin(angle * 5));
            return destination;
        }

        function moveDragon(time) {
            const angle = time * .163 + .49;
            dragonPoint(angle, headPosition);
            dragonPoint(angle + .018, facing);
            dragonFace.position.copy(headPosition);
            dragonFace.lookAt(facing);

            const arc = 1.06;
            for (let ring = 0; ring < dragonRings; ring += 1) {
                const portion = ring / (dragonRings - 1);
                const phase = angle - .032 - arc * portion;
                const radius = .025 + .195 * Math.pow(1 - portion, .64);
                dragonPoint(phase, bodyPoint);
                dragonPoint(phase + .015, facing);
                tangent.copy(facing).sub(bodyPoint).normalize();
                normal.crossVectors(axis, tangent).normalize();
                secondAxis.crossVectors(tangent, normal);
                for (let side = 0; side < dragonSides; side += 1) {
                    const index = (ring * dragonSides + side) * 3;
                    const ramp = side * tau / dragonSides;
                    const alongNormal = radius * Math.sin(ramp);
                    const alongUp = radius * Math.cos(ramp);
                    dragonPositions[index] = bodyPoint.x + normal.x * alongNormal + secondAxis.x * alongUp;
                    dragonPositions[index + 1] = bodyPoint.y + normal.y * alongNormal + secondAxis.y * alongUp;
                    dragonPositions[index + 2] = bodyPoint.z + normal.z * alongNormal + secondAxis.z * alongUp;
                }
            }
            hands.forEach((shoulder, index) => {
                const angleHere = angle - [0.204, 0.51][index];
                dragonPoint(angleHere, shoulder.position);
                dragonPoint(angleHere + .017, facing);
                shoulder.lookAt(facing);
                shoulder.rotateZ(Math.sin(time * 3.9 + index) * .33);
            });
            for (let i = 0; i < spineCount; i += 1) {
                const portion = .045 + i * .058;
                const phase = angle - .032 - arc * portion;
                dragonPoint(phase, dummy.position);
                dummy.position.y += .185 * (1 - portion) + .025;
                dummy.rotation.set(.2, -phase, Math.sin(phase) * .28);
                const size = Math.pow(1 - portion, .48);
                dummy.scale.set(.06 * size, .35 * size, .13 * size);
                dummy.updateMatrix();
                spine.setMatrixAt(i, dummy.matrix);
            }
            spine.instanceMatrix.needsUpdate = true;
            dragonGeometry.attributes.position.needsUpdate = true;
            dragonGeometry.computeVertexNormals();
        }

        function moveKoi(time) {
            koi.forEach((fish, index) => {
                const progress = time * .44 + fish.phase;
                const loop = fish.school * 2.83 + Math.sin(progress) * 1.12;
                const channelX = riverCenter(loop) + Math.cos(progress) * .49 + fish.spread;
                const ripple = .017 * Math.sin(time * 4.1 + fish.phase);
                const nextZ = fish.school * 2.83 + Math.sin(progress + .025) * 1.12;
                const nextX = riverCenter(nextZ) + Math.cos(progress + .025) * .49 + fish.spread;
                const facing = Math.atan2(nextX - channelX, nextZ - loop);
                const scale = fish.size;
                dummy.position.set(channelX, .141 + ripple, loop);
                dummy.rotation.set(0, facing, 0);
                dummy.scale.set(.077 * scale, .039 * scale, .176 * scale);
                dummy.updateMatrix();
                koiBodies.setMatrixAt(index, dummy.matrix);

                dummy.position.y += .028 * scale;
                dummy.position.x += Math.sin(facing) * .056 * scale;
                dummy.position.z += Math.cos(facing) * .056 * scale;
                dummy.scale.set(.055 * scale, .014 * scale, .083 * scale);
                dummy.updateMatrix();
                koiPatches.setMatrixAt(index, dummy.matrix);

                dummy.position.set(channelX - Math.sin(facing) * .135 * scale, .14 + ripple, loop - Math.cos(facing) * .135 * scale);
                dummy.rotation.set(0, facing + .49 * Math.sin(time * 8.7 + fish.phase), Math.sin(time * 7.1 + fish.phase) * .12);
                dummy.scale.set(.111 * scale, .079 * scale, .143 * scale);
                dummy.updateMatrix();
                koiTails.setMatrixAt(index, dummy.matrix);
            });
            [koiBodies, koiPatches, koiTails].forEach((part) => { part.instanceMatrix.needsUpdate = true; });
        }

        let lastWake = -1;
        function update(time) {
            moveKoi(time);
            moveDragon(time);
            lanternLotusClusters.forEach((patch, index) => { patch.position.y = .154 + .0045 * Math.sin(time * 1.5 + index); });
            cats.forEach(({ cat, head, tail, legs, x, z, rangeX, rangeZ, phase }) => {
                const cycle = time * .34 + phase;
                cat.position.set(x + Math.cos(cycle) * rangeX, .363 + .012 * Math.sin(time * 7 + phase), z + Math.sin(cycle) * rangeZ);
                cat.rotation.y = Math.atan2(-Math.sin(cycle) * rangeX, Math.cos(cycle) * rangeZ);
                head.rotation.x = .06 * Math.sin(time * 3 + phase);
                head.rotation.y = .17 * Math.sin(cycle * 2 + 1.1);
                tail.rotation.y = .38 * Math.sin(time * 3.4 + phase);
                legs.forEach((leg, i) => { leg.rotation.x = .33 * Math.sin(time * 6.8 + phase + (i === 1 || i === 2 ? Math.PI : 0)); });
            });

            const rippleStep = Math.floor(time * 1.45);
            riverBoats.forEach((boat, index) => {
                const angle = time * .149 + index * Math.PI + .74;
                const z = Math.cos(angle) * 6.24;
                const x = riverCenter(z) + .49 * Math.sin(angle);
                const next = angle + .015;
                const nextZ = Math.cos(next) * 6.24;
                const nextX = riverCenter(nextZ) + .49 * Math.sin(next);
                boat.position.set(x, .152 + Math.sin(time * 2.2 + index * .9) * .022, z);
                boat.rotation.set(0, Math.atan2(nextX - x, nextZ - z), Math.sin(time * 2.45 + index) * .024, "YXZ");
                if (wake && rippleStep !== lastWake) wake(x - .46 * Math.sin(boat.rotation.y), z - .46 * Math.cos(boat.rotation.y));
            });
            lastWake = rippleStep;

            airboats.forEach(({ boat, paddles, x, y, z, low }) => {
                const legTime = time + 5.2;
                const leg = Math.floor(legTime / 22);
                const movement = THREE.MathUtils.clamp((legTime % 22 - 3) / 19, 0, 1);
                const easedMovement = movement * movement * (3 - 2 * movement);
                const angle = low ? (leg + easedMovement) * Math.PI : 1.34 - time * .108;
                const direction = low ? 1 : -1;
                const rowing = low ? Math.min(1, movement * 24, (1 - movement) * 24) : 1;
                boat.position.set(Math.cos(angle) * x, y + .136 * Math.sin(time * 1.6 + (low ? 0 : 2)), Math.sin(angle) * z + (low ? .2 : -.95));
                boat.rotation.set(0, Math.atan2(-Math.sin(angle) * x * direction, Math.cos(angle) * z * direction), .024 * Math.sin(time * 1.45), "YXZ");
                paddles.forEach(({ oar, side, i }) => {
                    const phase = time * (low ? 3.5 : 4.65) + .55 * i;
                    oar.rotation.y = side * (rowing * .39 * Math.sin(phase) + (1 - rowing) * 1.44);
                    oar.rotation.z = side * (rowing * .21 * Math.cos(phase) - .1);
                });
            });
        }

        update(0);
        return update;
    };
})();
