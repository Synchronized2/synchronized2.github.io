(function () {
    "use strict";
    window.PenglaiBuildings = function ({ THREE, world, feature, mesh, box, beam, mat, lamps, snowCaps, riverCenter }) {
        const timber = mat("#592e25");
        const lacquer = mat("#933e2e");
        const stone = mat("#8b8b75");
        const plaster = mat("#b39a76");
        const tile = mat("#234d47");
        const trim = mat("#356963");
        const brass = mat("#c69c56");
        const snow = mat("#ebf4ef");
        const light = new THREE.MeshStandardMaterial({ color: 0xffbb65, emissive: 0xff7729, emissiveIntensity: .85 });
        lamps.push(light);
        const lanternBody = new THREE.SphereGeometry(1, 10, 8);

        function at(parent, x, y, z) {
            const group = new THREE.Group();
            parent.add(group);
            group.position.set(x, y, z);
            return group;
        }

        function lantern(parent, x, y, z) {
            const group = at(parent, x, y, z);
            const bulb = mesh(group, lanternBody, light);
            bulb.scale.set(.14, .2, .14);
            box(group, brass, 0, .18, 0, .18, .035, .18);
            box(group, lacquer, 0, -.19, 0, .1, .08, .1);
            feature(group, "灯笼", "", "frame");
        }

        function roof(parent, level, width, depth) {
            const corners = [[1,1], [-1,1], [-1,-1], [1,-1]];
            const profile = (u, v, axis) => {
                const ends = axis % 2 === 0;
                const [sx, sz] = corners[axis];
                const [ex, ez] = corners[(axis + 1) % 4];
                const edgeX = (sx + (ex - sx) * u) * width;
                const edgeZ = (sz + (ez - sz) * u) * depth;
                const ridgeX = ends ? edgeX * .37 : sx * width * .37;
                const tip = Math.pow(Math.abs(u * 2 - 1), 6) * .29;
                return [THREE.MathUtils.lerp(edgeX, ridgeX, v), level + v * v * .68 + tip * (1 - v), edgeZ * (1 - v)];
            };
            const vertices = [];
            const indices = [];
            for (let side = 0; side < 4; side++) {
                const offset = vertices.length / 3;
                for (let row = 0; row < 6; row++) {
                    for (let column = 0; column <= 10; column++) {
                        vertices.push(...profile(column / 10, row / 5, side));
                        if (row < 5 && column < 10) {
                            const i = offset + row * 11 + column;
                            indices.push(i, i + 11, i + 1, i + 1, i + 11, i + 12);
                        }
                    }
                }
                const eave = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(...profile(i / 10, 0, side)));
                mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eave), 14, .036, 5, false), trim);
                for (let column = 0; column <= 10; column++) {
                    const rib = [0,.25,.5,.75,1].map(v => new THREE.Vector3(...profile(column / 10, v, side)));
                    mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rib), 5, .014, 4, false), trim);
                }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            tile.side = THREE.DoubleSide;
            snow.side = THREE.DoubleSide;
            mesh(parent, geometry, tile);
            const cap = mesh(parent, geometry, snow, 0, .027, 0);
            cap.visible = false;
            snowCaps.push(cap);
            beam(parent, trim, [-width * .42, level + .69, 0], [width * .42, level + .69, 0], .056);
            for (const x of [-1, 1]) beam(parent, brass, [x*width*.36,level+.69,0], [x*width*.49,level+.88,0], .033);
        }

        function pavilion(x, z, floors, title, words, scale = 1) {
            const group = at(world, x, .38, z);
            group.scale.setScalar(scale);
            group.userData.labelHeight = (floors * 1.49 + .53) * scale;
            box(group, stone, 0, -.015, 0, 2.6, .27, 2.26);
            for (let n = 0; n < floors; n++) {
                const level = n * 1.49;
                const w = 1.08 - n * .12;
                const d = .87 - n * .095;
                box(group, timber, 0, level + .15, 0, w*2.17, .14, d*2.22);
                box(group, plaster, 0, level + .7, 0, w*1.92, 1.04, d*1.85);
                for (const sx of [-1,1]) for (const sz of [-1,1]) {
                    box(group, lacquer, sx*w, level + .74, sz*d, .12, 1.24, .12);
                    box(group, trim, sx*w, level + .41, sz*d*1.18, .075, .41, .075);
                    lantern(group, sx*w*.82, level + 1.12, sz*d*1.16);
                }
                for (const zSide of [-1,1]) {
                    box(group, timber, 0, level + .37, zSide*d*1.18, w*2, .06, .05);
                    for (const sx of [-.57,0,.57]) {
                        box(group, light, sx*w*1.12, level + .76, zSide*d*.936, .36, .61, .022);
                        box(group, timber, sx*w*1.12, level + .76, zSide*d*.957, .027, .62, .032);
                        box(group, timber, sx*w*1.12, level + .82, zSide*d*.957, .36, .027, .032);
                    }
                }
                for (const sx of [-1,1]) for (const zSide of [-.42,.42]) {
                    box(group, light, sx*w*.97, level + .77, zSide*d, .035, .58, .36);
                    box(group, timber, sx*w*.984, level + .78, zSide*d, .035, .58, .03);
                }
                roof(group, level + 1.31, w * 1.37, d * 1.45);
            }
            for (let step = 0; step < 4; step++) {
                box(group, stone, 0, .22 - .06*step, 1.09 + step*.115, 1.16, .12, .27);
            }
            feature(group, title, words);
            return group;
        }

        pavilion(-3.75, -2.22, 3, "听雨楼", "雨落瓦檐，楼里的人换了三回茶，始终没舍得合窗。", 1.02);
        pavilion(3.55, -1.92, 2, "望河楼", "楼上可见河水过桥，晚灯沿水散作一线金。", 1);
        pavilion(4.56, 2.08, 2, "东阁", "阁门朝东，传说春天的第一枝花总先在这里开。", .82);
        pavilion(-3.25, 3.11, 1, "松风茶铺", "今日有新茶。雨大了，可以坐到下一盏灯亮。", .97);

        function bridge(z, title, covered) {
            const center = riverCenter(z);
            const group = at(world, center, 0, z);
            group.userData.labelHeight = covered ? 2.85 : 1.45;
            const half = 2.17;
            const step = 2 * half / 18;
            const rise = x => .53 + .66*(1 - (x/half)**2);
            for (let i = 0; i <= 18; i++) {
                const x = -half + i*step;
                box(group, covered ? timber : stone, x, rise(x), 0, step+.02, .14, covered ? .92 : 1.03);
                if (i % 3 === 0) for (const side of [-1,1]) {
                    box(group, covered ? lacquer : stone, x, rise(x)+.17, side*.49, .09, .4, .09);
                }
            }
            for (const side of [-1,1]) {
                const curve = new THREE.CatmullRomCurve3(Array.from({length:9}, (_, i) => {
                    const x = -half + i * half / 4;
                    return new THREE.Vector3(x, rise(x)+.32, side*.49);
                }));
                mesh(group, new THREE.TubeGeometry(curve, 20, .05, 5, false), covered ? lacquer : stone);
            }
            if (covered) {
                for (const x of [-1.8,-.6,.6,1.8]) for (const zSide of [-.44,.44]) {
                    box(group, lacquer, x, 1.66, zSide, .09, 1.2, .09);
                    lantern(group, x, 2.12, zSide);
                }
                roof(group, 2.28, 2.24, .68);
            }
            feature(group, title, covered ? "连廊檐角相接，竹风从两岸贯穿而过。" : "舟过桥洞，水面只剩半盏灯的倒影。");
        }
        bridge(-1.87, "听雨连廊", true);
        bridge(1.02, "玉带桥", false);

        for (const side of [-1,1]) {
            const dock = at(world, side*7.18, .25, .4);
            for (let i = 0; i < 13; i++) box(dock, timber, side*i*.129, 0, 0, .12, .12, .91);
            for (const x of [0, side*1.5]) for (const z of [-.38,.38]) box(dock, lacquer, x, -.06, z, .1, .64, .1);
            lantern(dock, side*1.45, .61, .38);
            feature(dock, side < 0 ? "西码头" : "东码头", "船至岸边，收桨稍歇。");
        }
        const gate = at(world, 2.26, .36, 3.36);
        const gateShape = new THREE.Shape();
        gateShape.moveTo(-.69, 0);
        gateShape.lineTo(-.69, 1.39);
        gateShape.lineTo(.69, 1.39);
        gateShape.lineTo(.69, 0);
        gateShape.lineTo(.43, 0);
        gateShape.lineTo(.43, .57);
        gateShape.absarc(0, .57, .43, 0, Math.PI, false);
        gateShape.lineTo(-.43, 0);
        gateShape.closePath();
        mesh(gate, new THREE.ExtrudeGeometry(gateShape,{depth:.24,bevelEnabled:false,curveSegments:12}), plaster);
        roof(gate, 1.38, .78, .34);
        feature(gate,"花月门","穿过门洞，石阶将你引到东阁。");

        const musicAnchor = at(world, -3.28, .39, 4.88);
        musicAnchor.rotation.y = -.09;
        box(musicAnchor, timber, 0, .51, 0, 1.08, .13, .43);
        box(musicAnchor, brass, 0, .587, 0, .94, .035, .333);
        for (const x of [-.39,.39]) for (const z of [-.13,.13]) box(musicAnchor, lacquer, x, .26, z, .092, .54, .078);
        const strings = Array.from({length:9}, (_, i) => {
            const z = -.137 + i*.034;
            box(musicAnchor, lacquer, -.14 + i*.032, .632, z, .047, .039, .026);
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(-.47,.645,z), new THREE.Vector3(0,.65,z), new THREE.Vector3(.47,.645,z)
            ]), new THREE.LineBasicMaterial({color:0xffe6a9}));
            musicAnchor.add(line);
            return line;
        });
        feature(musicAnchor, "檐前古筝", "轻触琴面，拨弦听雨。", "music");
        return {strings, musicAnchor};
    };
})();
