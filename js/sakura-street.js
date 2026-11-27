(function () {
    "use strict";

    window.SakuraStreet = function ({ THREE, world, add, box, ball, beam, mat, decal, rand, lowPower }) {
        const cream = mat("#fff1df");
        const rose = mat("#e895aa", { metalness: .12 });
        const roseLight = mat("#f8bbcb");
        const mauve = mat("#aa819e");
        const blue = mat("#778da7");
        const navy = mat("#56637c");
        const glass = mat("#8bb5d2", { roughness: .4 });
        const upperGlass = mat("#adcee0", { roughness: .4 });
        const glassGlint = mat("#d6eaf1");
        const mint = mat("#9cbdaf");
        const grass = mat("#87a688");
        const flowerColors = ["#ffb8ca", "#ef92ad", "#f8d6a7", "#ffe3ea"].map(color => mat(color));
        const detailBox = new THREE.BoxGeometry(1, 1, 1);
        const detailSphere = new THREE.SphereGeometry(1, lowPower ? 6 : 8, 5);
        const transform = new THREE.Object3D();

        function groupAt(parent, x, y, z) {
            const group = new THREE.Group();
            parent.add(group);
            group.position.set(x, y, z);
            return group;
        }

        function instances(parent, geometry, material, transforms, castsShadow = false) {
            const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
            transforms.forEach(([x, y, z, w, h, d, ry = 0], index) => {
                transform.position.set(x, y, z);
                transform.scale.set(w, h, d);
                transform.rotation.set(0, ry, 0);
                transform.updateMatrix();
                mesh.setMatrixAt(index, transform.matrix);
            });
            mesh.castShadow = castsShadow;
            mesh.receiveShadow = true;
            parent.add(mesh);
        }

        const base = groupAt(world, 0, 0, 0);
        box(base, mat("#c19bb4"), 0, -.84, -2.8, 27.9, 1.12, 17.0, .32);
        box(base, mat("#e8c9d0"), 0, -.57, -2.8, 28.0, .26, 17.07, .12);
        box(base, mat("#f4dce0"), 0, -.29, -2.8, 27.91, .31, 16.97, .16);
        box(base, mat("#d5dbe1"), 0, -.035, -6.8, 27.7, .29, 8.74, .12).receiveShadow = true;
        box(base, mat("#c1c9d6"), 0, .13, -5.45, 27.7, .12, 3.96, .05).receiveShadow = true;
        box(base, mat("#e9e2e5"), 0, .105, -3.36, 27.7, .18, 1.03, .075).receiveShadow = true;
        box(base, cream, 0, .17, -2.83, 27.65, .15, .14, .04);

        const track = groupAt(world, 0, 0, -.95);
        box(track, mat("#8d8296"), 0, -.102, 0, 27.83, .15, 2.15, .06).receiveShadow = true;
        instances(track, detailBox, mat("#776d88"), Array.from({ length: 49 }, (_, i) => [
            -13.46 + i * .56, -.024, 0, .22, .085, 1.78
        ]));
        const fasteners = [];
        for (let i = 0; i < 49; i++) {
            for (const railZ of [-.53, .53]) {
                fasteners.push([-13.46 + i * .56, .026, railZ, .16, .04, .2]);
            }
        }
        instances(track, detailBox, mat("#b5a1aa"), fasteners);
        for (const railZ of [-.53, .53]) {
            box(track, navy, 0, .019, railZ, 27.94, .079, .103, .025);
            box(track, mat("#e1d0d3", { metalness: .36 }), 0, .063, railZ, 27.96, .038, .12, .016);
        }
        const gravel = Array.from({ length: lowPower ? 86 : 164 }, (_, index) => {
            const size = .031 + rand() * .045;
            const z = (index % 2 ? -1 : 1) * (.78 + rand() * .22);
            return [-13.45 + rand() * 26.9, -.022, z, size * 1.4, size * .58, size, rand() * Math.PI];
        });
        instances(track, detailSphere, mat("#b5a6b5"), gravel);

        const deck = groupAt(world, 0, 0, 0);
        box(deck, mat("#d2aeb5"), 0, .075, 2.91, 27.86, .45, 5.36, .13);
        box(deck, mat("#e9d4cc"), 0, .32, 2.91, 27.86, .16, 5.35, .069).receiveShadow = true;
        box(deck, cream, 0, .387, 5.53, 27.77, .056, .14, .027);
        box(deck, mat("#9f7993"), 0, .17, 5.592, 27.59, .058, .036, .014);
        box(deck, mauve, 0, .092, .22, 27.71, .076, .055, .016);
        box(deck, mat("#f4cb94"), 0, .408, .594, 27.66, .035, .41, .02);
        box(deck, mat("#fff3dd"), 0, .409, .32, 27.68, .022, .108, .011);
        instances(deck, detailSphere, mat("#ffdfa7"), Array.from({ length: 190 }, (_, i) => [
            -13.6 + Math.floor(i / 2) * .289, .431, i % 2 ? .66 : .52, .044, .016, .044
        ]));

        const tileSeams = [];
        for (let row = 0; row < 4; row++) {
            const z = 1.21 + row * 1.12;
            tileSeams.push([0, .402, z, 27.68, .006, .012]);
            for (let i = 0; i < 18; i++) {
                tileSeams.push([-13.12 + i * 1.48 + (row % 2) * .48, .402, z + .55, .012, .006, 1.09]);
            }
        }
        instances(deck, detailBox, mat("#d9bcb7"), tileSeams);

        const shadeCanvas = document.createElement("canvas");
        shadeCanvas.width = 512;
        shadeCanvas.height = 256;
        const shadeContext = shadeCanvas.getContext("2d");
        const shadeClusters = [
            [.2, .24, 34], [.33, .36, 44], [.46, .49, 34], [.58, .62, 27],
            [.71, .43, 39], [.84, .53, 33], [.91, .35, 27]
        ];
        for (const [u, v, radius] of shadeClusters) {
            for (let i = 0; i < 15; i++) {
                const x = u * shadeCanvas.width + (rand() - .5) * 65;
                const y = v * shadeCanvas.height + (rand() - .5) * 52;
                const r = radius * (.22 + rand() * .62);
                const dapple = shadeContext.createRadialGradient(x, y, 0, x, y, r);
                dapple.addColorStop(0, "rgba(110,92,134,.16)");
                dapple.addColorStop(.47, "rgba(110,92,134,.1)");
                dapple.addColorStop(1, "rgba(110,92,134,0)");
                shadeContext.fillStyle = dapple;
                shadeContext.fillRect(x - r, y - r, r * 2, r * 2);
            }
        }
        const shade = decal(deck, 10.9, 4.21, 7.66, .41, 3.04, shadeCanvas);
        shade.rotation.x = -Math.PI / 2;

        function railing(start, end, z) {
            const center = (start + end) / 2;
            const length = end - start;
            box(deck, rose, center, 1.16, z, length + .12, .104, .096, .047);
            box(deck, roseLight, center, 1.205, z, length + .095, .028, .076, .014);
            box(deck, rose, center, .793, z, length, .049, .051, .022);
            const posts = [];
            const bases = [];
            const uprights = Math.round(length / .58);
            for (let i = 0; i <= uprights; i++) {
                const x = start + length * i / uprights;
                const width = i % 3 === 0 ? .086 : .038;
                posts.push([x, .784, z, width, .761, width]);
                if (i % 3 === 0) bases.push([x, .44, z, .17, .076, .17]);
            }
            instances(deck, detailBox, rose, posts, !lowPower);
            instances(deck, detailBox, roseLight, bases);
        }

        railing(-13.22, -7.05, 4.99);
        railing(7.67, 13.16, 4.99);
        railing(-13.28, -8.28, 1.09);

        const bench = groupAt(deck, -10.22, .4, 2.03);
        for (const x of [-.79, .79]) {
            box(bench, navy, x, .26, 0, .103, .52, .54, .04);
            beam(bench, navy, [x, .31, -.24], [x, .84, -.31], .043);
        }
        for (const z of [-.22, -.05, .12]) box(bench, roseLight, 0, .52, z, 2.05, .093, .146, .031);
        for (const y of [.69, .85]) box(bench, rose, 0, y, -.29, 2.05, .126, .083, .032);

        function planter(x, z, width, depth) {
            const planterGroup = groupAt(deck, x, .4, z);
            box(planterGroup, roseLight, 0, .17, 0, width, .34, depth, .13);
            box(planterGroup, mauve, 0, .34, 0, width * .88, .037, depth * .85, .013);
            const clumps = [];
            const flowers = flowerColors.map(() => []);
            for (let i = 0; i < Math.round(width * 10); i++) {
                const x = (rand() - .5) * (width - .2);
                const z = (rand() - .5) * (depth - .12);
                const size = .09 + rand() * .085;
                const height = .39 + rand() * .2;
                clumps.push([x, height, z, size * 1.7, size * 1.2, size * 1.2]);
                flowers[i % flowers.length].push([x, height + size * .94, z, size * .69, size * .41, size * .69]);
            }
            instances(planterGroup, detailSphere, grass, clumps, !lowPower);
            flowers.forEach((flowersForColor, index) => {
                instances(planterGroup, detailSphere, flowerColors[index], flowersForColor);
            });
        }

        planter(-12.12, 4.07, 1.55, .83);
        planter(11.53, 3.64, 2.67, 1.12);

        function shopSign(parent, label, subtitle, color, w, x, y, z) {
            const signCanvas = document.createElement("canvas");
            signCanvas.width = 512;
            signCanvas.height = 164;
            const ctx = signCanvas.getContext("2d");
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 512, 164);
            ctx.strokeStyle = "#fff3e5";
            ctx.lineWidth = 3;
            ctx.strokeRect(13, 13, 486, 138);
            ctx.fillStyle = "#fff7e8";
            ctx.textAlign = "center";
            ctx.font = "bold 61px 'Yu Gothic', 'Hiragino Kaku Gothic ProN', sans-serif";
            ctx.fillText(label, 256, 84, 452);
            ctx.font = "bold 26px sans-serif";
            ctx.fillText(subtitle, 256, 126, 430);
            decal(parent, w, w * .32, x, y, z, signCanvas);
        }

        function windowPanel(parent, x, y, z, w, h) {
            box(parent, cream, x, y, z, w + .12, h + .11, .085, .04);
            box(parent, upperGlass, x, y, z + .056, w, h, .057, .025);
            box(parent, glassGlint, x - w * .29, y + h * .038, z + .09, w * .097, h * .72, .015, .006);
            box(parent, cream, x, y, z + .096, .044, h, .022, .009);
        }

        function storefront(parent, w, z, palette, name, kana, stripe) {
            box(parent, palette.trim, 0, 1.02, z, w - .39, 1.68, .13, .05);
            for (const x of [-w * .26, 0, w * .26]) {
                box(parent, glass, x, 1.01, z + .081, w * .216, 1.43, .062, .027);
                box(parent, glassGlint, x - w * .059, 1.113, z + .117, .045, .99, .008, .004);
                box(parent, palette.trim, x, .664, z + .122, w * .215, .058, .031, .012);
            }
            box(parent, cream, .14, .945, z + .152, .042, .21, .04, .015);
            box(parent, palette.trim, 0, 2.061, z + .33, w - .27, .135, .69, .056).rotation.x = -.094;
            const awningColors = [stripe, cream];
            for (const [index, color] of awningColors.entries()) {
                const widths = w - .34;
                const stripes = Array.from({ length: 6 }, (_, i) => {
                    const x = -widths / 2 + (i * 2 + index + .5) * widths / 12;
                    return [x, 1.973, z + .668, widths / 12, .145, .067];
                });
                instances(parent, detailBox, color, stripes);
            }
            shopSign(parent, kana, name, palette.sign, Math.min(w - .61, 2.46), 0, 2.58, z + .01);
        }

        function building({ x, z, w, h, d, wall, trim, sign, name, kana, roof, rows, stripe, balcony }) {
            const block = groupAt(world, x, .19, z);
            const panelZ = d / 2;
            const trimMaterial = mat(trim);
            const roofMaterial = mat(roof);
            const walls = box(block, mat(wall), 0, h / 2, 0, w, h, d, .116);
            walls.castShadow = !lowPower;
            walls.receiveShadow = true;
            box(block, trimMaterial, 0, .08, .045, w + .13, .16, d + .12, .06);
            box(block, trimMaterial, 0, h + .02, 0, w + .18, .134, d + .18, .06);
            box(block, roofMaterial, 0, h + .159, 0, w + .31, .184, d + .3, .076);
            for (const side of [-1, 1]) {
                box(block, cream, side * (w / 2 - .115), h / 2, panelZ + .029, .147, h - .15, .072, .031);
            }
            storefront(block, w, panelZ, { trim: trimMaterial, sign }, name, kana, mat(stripe));
            for (const y of rows) {
                box(block, trimMaterial, 0, y - .54, panelZ + .07, w - .26, .122, .21, .048);
                for (const x of [-w * .278, 0, w * .278]) windowPanel(block, x, y, panelZ + .022, w * .208, .91);
            }
            const rearWall = groupAt(block, 0, 0, -panelZ - .012);
            rearWall.rotation.y = Math.PI;
            box(rearWall, trimMaterial, -.32, .86, 0, .64, 1.49, .093, .04);
            for (const y of rows) windowPanel(rearWall, w * .13, y, 0, w * .31, .91);
            const sideWall = groupAt(block, w / 2 + .014, 0, 0);
            sideWall.rotation.y = Math.PI / 2;
            for (const y of rows) windowPanel(sideWall, -.25, y, 0, d * .33, .91);
            if (balcony) {
                const balconyY = rows[0] - .61;
                box(block, roofMaterial, 0, balconyY, panelZ + .28, w * .85, .13, .63, .045);
                box(block, cream, 0, balconyY + .413, panelZ + .595, w * .85, .061, .055, .023);
                instances(block, detailBox, trimMaterial, Array.from({ length: 9 }, (_, i) => [
                    (i - 4) * w * .097, balconyY + .217, panelZ + .592, .05, .422, .057
                ]));
            }
            box(block, roofMaterial, w * .22, h + .48, -.46, .78, .52, .68, .067);
            box(block, cream, w * .22, h + .753, -.46, .85, .073, .75, .032);
        }

        [
            { x: -11, z: -6.95, w: 4.28, h: 7.7, d: 3.18, wall: "#f0c3bf", trim: "#ba91a8", sign: "#c46c87", name: "SAKURA CAFE", kana: "さくら喫茶", roof: "#9a92ad", rows: [3.91, 5.28, 6.72], stripe: "#eab2bb", balcony: true },
            { x: -6.54, z: -7.49, w: 3.88, h: 6.64, d: 3.28, wall: "#c1dbe8", trim: "#87aac3", sign: "#6f9faa", name: "FLOWER SHOP", kana: "花屋", roof: "#93acc2", rows: [3.71, 5.15], stripe: "#a9ccc6", balcony: false },
            { x: -2.54, z: -8.15, w: 3.66, h: 8.26, d: 3.41, wall: "#f5d7bb", trim: "#c49a9c", sign: "#ba8c90", name: "POST OFFICE", kana: "郵便局", roof: "#a999b5", rows: [3.75, 5.24, 6.82], stripe: "#e3b5a8", balcony: true },
            { x: 1.63, z: -8.31, w: 4.37, h: 6.82, d: 3.29, wall: "#d9cde5", trim: "#a0a7c2", sign: "#8b89b4", name: "BOOKS & TEA", kana: "本とお茶", roof: "#a4a1ba", rows: [3.67, 5.11], stripe: "#bdb3d6", balcony: false },
            { x: 10.37, z: -8.55, w: 4.57, h: 6.48, d: 2.93, wall: "#c4dce7", trim: "#88a8b7", sign: "#779db3", name: "SPRING BAKERY", kana: "春のパン", roof: "#a1b8c5", rows: [3.64, 5.16], stripe: "#bdc0da", balcony: false }
        ].forEach(building);

        const lane = groupAt(world, 0, 0, -5.14);
        instances(lane, detailBox, cream, Array.from({ length: 15 }, (_, i) => [
            -12.65 + i * 1.795, .197, .02, .76, .011, .045
        ]));
        for (const x of [-8.95, -.17, 11.4]) {
            const light = groupAt(lane, x, .19, 1.13);
            beam(light, blue, [0, 0, 0], [0, 2.51, 0], .055);
            beam(light, blue, [0, 2.49, 0], [0, 2.62, .17], .043);
            beam(light, blue, [0, 2.62, .17], [0, 2.62, .37], .039);
            ball(light, cream, 0, 2.573, .371, .13, .067, .146);
        }
        for (const x of [-7.79, -5.29]) {
            box(lane, mint, x, .37, -.36, .56, .34, .48, .11);
            ball(lane, grass, x, .62, -.36, .23, .28, .23);
            ball(lane, flowerColors[1], x - .09, .801, -.23, .087, .115, .085);
            ball(lane, flowerColors[2], x + .078, .81, -.34, .081, .099, .086);
        }

        const shelter = groupAt(world, 4.65, .15, -2.75);
        for (const x of [-3.1, .05, 3.2]) {
            box(shelter, blue, x, 1.99, -.23, .16, 3.98, .169, .056);
            beam(shelter, blue, [x, 3.49, -.23], [x, 3.99, .23], .05);
        }
        box(shelter, navy, 0, 4.057, 0, 7.67, .202, 1.25, .087).castShadow = true;
        box(shelter, blue, .024, 4.207, -.055, 7.75, .118, 1.23, .048);
        box(shelter, glassGlint, 0, 4.138, .62, 7.62, .028, .034, .012);
        instances(shelter, detailBox, cream, Array.from({ length: 13 }, (_, i) => [
            -3.27 + i * .545, 4.045, .635, .083, .039, .016
        ]));

        return { blank: deck };
    };
})();
