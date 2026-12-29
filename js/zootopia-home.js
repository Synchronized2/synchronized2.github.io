import { createDailyLife, createHousehold, restSpot, applyRest } from "./zootopia-household.js?v=6";
// One renderer, one animation loop and one CharacterKit rig shared with the park.
// Geometry lives in metres, with the northwest corner at (0, 0) and +Z south.
export function createTreehouse(R, actor, exit, residents = [], tv = null, animals = ()=>null) {
    const T = window.THREE,
        host = document.createElement("div"),
        ui = host.attachShadow({ mode: "open" });
    host.hidden = true;
    host.id = "zoo-treehouse";
    ui.append(document.getElementById("treehouse-ui").content.cloneNode(true));
    const park = R.domElement.parentElement;
    park.append(host);
    const $ = (id) => ui.getElementById(id),
        S = new T.Scene(),
        C = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120),
        V = T.Vector3,
        pi = Math.PI,
        { sin, cos, hypot, min, max } = Math;
    S.background = new T.Color(0xeee9dd);
    S.add(new T.HemisphereLight(0xfffcf8, 0xf1e6da, 0.69));
    let sun = new T.DirectionalLight(0xfff5e8, 0.34);
    S.add(sun, sun.target);
    sun.position.set(-2, 15, 12);
    sun.target.position.set(4, 0, 6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 38 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.015;
    sun.shadow.bias = -0.00025;
    let seed = 81,
        rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        mats = {},
        cube = new T.BoxGeometry(),
        orb = new T.SphereGeometry(0.5, 16, 12),
        cyl = new T.CylinderGeometry(0.5, 0.5, 1, 24);
    function mesh(g, c, x, y, z, w, h, d, p = S) {
        let m = typeof c === "object" ? c : (mats[c] ??= new T.MeshStandardMaterial({ color: c }));
        let o = new T.Mesh(g, m);
        o.position.set(x, y, z);
        o.scale.set(w, h, d);
        p.add(o);
        o.castShadow = o.receiveShadow = true;
        return o;
    }
    const b = (...a) => mesh(cube, ...a),
        e = (...a) => mesh(orb, ...a),
        t = (x, y, z, w, h, c, p) => mesh(cyl, c, x, y, z, w, h, w, p),
        group = (x, y, z, p = S) => {
            let g = new T.Group();
            p.add(g);
            g.position.set(x, y, z);
            return g;
        };
    function soft(c, x, y, z, w, h, d, r = 0.06, p = S) {
        r = min(r, w * 0.48, h * 0.48, d * 0.48);
        let g = new T.BoxGeometry(w, h, d, 8, 5, 8),
            a = g.attributes.position,
            q = new V(),
            k = new V(w / 2 - r, h / 2 - r, d / 2 - r);
        for (let i = 0; i < a.count; i++) {
            q.fromBufferAttribute(a, i);
            let l = q.clone().clamp(k.clone().negate(), k);
            q.sub(l).normalize().multiplyScalar(r).add(l);
            a.setXYZ(i, q.x, q.y, q.z);
        }
        g.computeVertexNormals();
        return mesh(g, c, x, y, z, 1, 1, 1, p);
    }
    function tex(type) {
        let a = document.createElement("canvas");
        a.width = a.height = 512;
        let g = a.getContext("2d");
        g.fillStyle = type ? "#deb98e" : "#efdfcb";
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 512; i += type ? 32 : 128) {
            g.fillStyle = "rgba(98,48,6," + rand() * 0.095 + ")";
            g.fillRect(i, 0, 32 * type, 512);
            g.fillStyle = "#80592833";
            g.fillRect(i, 0, 1.4, 512);
            g.fillRect(i, type ? rand() * 512 : i, type ? 32 : 512, 1.4);
            if (!type) g.fillRect(0, i, 512, 1.3);
        }
        for (let i = 0; i < 15000; i++) {
            g.fillStyle = rand() < 0.5 ? "#fff2" : "#6d441611";
            g.fillRect(rand() * 512, rand() * 512, 1, type ? rand() * 35 : 2);
        }
        let m = new T.CanvasTexture(a);
        m.encoding = T.sRGBEncoding;
        m.wrapS = m.wrapT = T.RepeatWrapping;
        return m;
    }
    const wood = tex(1),
        tile = tex(0),
        oak = 0xbb8047,
        light = 0xe4b783,
        cream = 0xfff2d9,
        green = 0x829465,
        dark = 0x513a2b,
        white = 0xfffcf4,
        coral = 0xd77b4c;
    let floor = [],
        blocks = [],
        walls = [];
    // Floors define the walkable outline, including the stepped entrance.
    function slab(x, z, X, Z, map = tile) {
        floor.push([x, z, X, Z]);
        let a = map.clone();
        a.needsUpdate = true;
        a.repeat.set((X - x) / 3.2, (Z - z) / 3.2);
        b(0xa67e58, (x + X) / 2, -0.135, (z + Z) / 2, X - x, 0.24, Z - z);
        b(new T.MeshStandardMaterial({ map: a }), (x + X) / 2, -0.012, (z + Z) / 2, X - x, 0.024, Z - z);
    }
    slab(1.35, 0, 4.09, 3.2, wood);
    slab(4.09, 0, 6.79, 4.2, wood);
    slab(2, 3.2, 4.09, 4.315);
    slab(1.16, 4.315, 4.09, 7.675);
    slab(0, 7.675, 4.09, 11.775);
    slab(4.09, 4.2, 7.89, 7.675);
    slab(4.09, 7.675, 7.89, 11.775, wood);
    slab(0, 11.775, 4.09, 13.185);
    slab(5.09, 11.775, 7.02, 12.18, wood);
    function block(x, z, w, d) {
        blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    }
    function wall(v, n, a, h, open = []) {
        function part(i, j, type) {
            if (j - i < 0.001) return;
            let x = v ? n : (i + j) / 2,
                z = v ? (i + j) / 2 : n,
                w = v ? 0.14 : j - i,
                d = v ? j - i : 0.14,
                g = group(x, 0, z);
            block(x, z, w, d);
            walls.push([g, x, z, w, d]);
            let H = type === "w" ? 0.43 : type === "d" ? 1.35 : 1.27;
            b(type === "d" ? oak : 0xf2dfbf, 0, H / 2, 0, w, H, d, g);
            b(type === "d" ? light : cream, 0, H, 0, w + 0.014, 0.035, d + 0.014, g);
            b(0xc7a683, 0, 0.06, 0, w + 0.022, 0.12, d + 0.022, g);
            g.userData.type = type;
            if (type === "w") {
                b(scenery, 0, 0.74, 0, w - 0.06, 0.55, d - 0.06, g);
                for (let s of [-0.48, 0, 0.48]) b(white, s * w, 0.75, s * d, 0.048, 0.64, 0.048, g);
                b(white, 0, 1.04, 0, w, 0.06, d, g);
            }
        }
        for (let [i, j, k] of open) {
            part(a, i);
            if (k) part(i, j, k);
            a = j;
        }
        part(a, h);
    }
    function landscape() {
        const canvas = document.createElement("canvas");
        canvas.width = 768;
        canvas.height = 512;
        let ctx = canvas.getContext("2d"),
            grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, "#72c7f5");
        grad.addColorStop(0.64, "#fff2c9");
        grad.addColorStop(1, "#a6cd78");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 768, 512);
        function circle(x, y, r, c) {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 7);
            ctx.fillStyle = c;
            ctx.fill();
        }
        circle(587, 130, 59, "#ffe9a4");
        for (let i = 0; i < 4; i++)
            for (let j = -1; j <= 1; j++) circle(i * 222 + 45 + j * 33, 80 + 60 * (i % 2), j ? 27 : 42, "#fffdf0");
        for (let i = 0; i < 3; i++)
            for (let j = 0; j < 12; j++)
                circle(j * 90, 450 + 68 * i + rand() * 80, 190, ["#91c7b7", "#659d87", "#477b61"][i]);
        for (let i = 0; i < 16; i++) {
            let x = rand() * 768;
            ctx.fillStyle = "#795331";
            ctx.fillRect(x, 410, 12, 100);
            circle(x, 420 + rand() * 32, 41 + rand() * 27, i % 2 ? "#87ae55" : "#67975a");
        }
        let tx = new T.CanvasTexture(canvas);
        tx.encoding = T.sRGBEncoding;
        return new T.MeshBasicMaterial({ map: tx });
    }
    const scenery = landscape();
    const X = (...a) => wall(false, ...a),
        Z = (...a) => wall(true, ...a);
    X(0, 1.35, 6.79, [
        [2, 3.5, "w"],
        [4.64, 6.24, "w"],
    ]);
    Z(1.35, 0, 3.2);
    Z(6.79, 0, 4.2);
    X(3.2, 1.35, 4.09, [[3.17, 4.02]]);
    Z(2, 3.2, 4.315);
    X(4.315, 1.16, 2);
    Z(1.16, 4.315, 7.675, [[4.42, 5.43, "d"]]);
    X(7.675, 0, 1.16);
    Z(0, 7.675, 13.185);
    Z(4.09, 0, 5.975, [
        [3.3, 4.14],
        [4.32, 5.15],
    ]);
    X(4.2, 4.09, 7.89, [[6.86, 7.82, "w"]]);
    Z(7.89, 4.2, 11.775);
    X(5.975, 4.09, 7.89);
    Z(5.62, 5.975, 7.675, [[6.7, 7.57]]);
    X(7.675, 4.09, 7.89, [[4.24, 5.15]]);
    Z(4.09, 7.675, 13.185);
    X(11.775, 0, 7.89, [
        [0.95, 3.3],
        [5.09, 7.02],
    ]);
    Z(5.09, 11.775, 12.18);
    Z(7.02, 11.775, 12.18);
    X(12.18, 5.09, 7.02, [[5.1, 7, "w"]]);
    X(13.185, 0, 4.09, [[0.62, 4, "w"]]);
    function pot(x, z, y = 0, s = 1) {
        if (!y) block(x, z, 0.36 * s, 0.36 * s);
        t(x, y + 0.15 * s, z, 0.36 * s, 0.3 * s, cream);
        t(x, y + 0.3 * s, z, 0.32 * s, 0.03, dark);
        for (let i = 0; i < 13; i++) {
            let a = i * 2.4,
                u = 0.12 + rand() * 0.18,
                o = e(
                    [0x668345, 0x92a358, 0x3f7045][i % 3],
                    x + sin(a) * u * s,
                    y + (0.85 - u) * s,
                    z + cos(a) * u * s,
                    0.19 * s,
                    0.53 * s,
                    0.092 * s,
                );
            o.rotation.order = "YXZ";
            o.rotation.y = a;
            o.rotation.x = u * 4;
        }
    }
    function rug(x, z, w, d) {
        soft(0xb08d6e, x, 0.012, z, w, 0.021, d);
        b(0xf7e8ce, x, 0.027, z, w - 0.05, 0.015, d - 0.05);
        b(0xdcc3a5, x, 0.039, z, w - 0.16, 0.01, d - 0.16);
        for (let i = -1; i <= 1; i += 2)
            for (let j = -1; j <= 1; j += 2)
                b(0xfff2cc, x + i * (w / 2 - 0.23), 0.047, z + j * (d / 2 - 0.23), 0.18, 0.01, 0.18).rotation.y =
                    0.785;
    }
    function desk(x, z, w, d, h = 0.7, c = light) {
        block(x, z, w, d);
        for (let i of [-1, 1])
            for (let j of [-1, 1]) b(oak, x + i * (w / 2 - 0.07), h / 2, z + j * (d / 2 - 0.07), 0.065, h, 0.065);
        soft(c, x, h, z, w, 0.09, d);
    }
    function bed(x, z, w, d, a, col) {
        let g = group(x, 0, z);
        g.rotation.y = a;
        block(x, z, a ? d : w, a ? w : d);
        soft(oak, 0, 0.22, 0, w, 0.37, d, 0.07, g);
        soft(light, 0, 0.55, -d / 2, w + 0.04, 1, 0.12, 0.05, g);
        soft(white, 0, 0.48, 0, w, 0.26, d, 0.11, g);
        soft(cream, 0, 0.625, 0.22, w + 0.06, 0.14, d - 0.38, 0.07, g);
        soft(col, 0, 0.702, 0.6, w + 0.07, 0.05, 0.55, 0.02, g);
        for (let j of [-0.19, -0.14, 0.14, 0.19]) b(cream, 0, 0.731, 0.6 + j, w, 0.009, 0.013, g);
        for (let i of w > 1.25 ? [-0.24, 0.24] : [0])
            soft(white, i * w, 0.68, -0.69, w > 1.25 ? w * 0.44 : 0.77, 0.19, 0.45, 0.09, g).rotation.x = 0.18;
    }
    function lamp(x, z) {
        desk(x, z, 0.46, 0.44, 0.5);
        t(x, 0.64, z, 0.06, 0.28, oak);
        t(x, 0.83, z, 0.29, 0.25, new T.MeshBasicMaterial({ color: 0xffdb95 }));
    }
    rug(2.78, 1.52, 1.9, 2.05);
    bed(2.51, 1.53, 1.37, 1.95, pi / 2, 0xc69564);
    lamp(1.72, 0.49);
    pot(3.68, 0.46, 0, 0.82);
    bed(4.94, 1.14, 1.13, 1.98, 0, green);
    desk(6.39, 1.87, 0.56, 2.69);
    pot(6.4, 0.83, 0.76, 0.56);
    for (let i = 0; i < 6; i++) b([coral, cream, green][i % 3], 6.38, 0.9, 1.11 + i * 0.075, 0.29, 0.31, 0.068);
    b(dark, 6.55, 0.95, 2.32, 0.04, 0.43, 0.62);
    b(0x557777, 6.52, 0.95, 2.32, 0.03, 0.37, 0.56);
    b(0x534c45, 6.29, 0.76, 2.32, 0.18, 0.03, 0.45);
    desk(5.84, 2.32, 0.42, 0.44, 0.41);
    soft(green, 5.64, 0.67, 2.32, 0.08, 0.58, 0.42);
    rug(6.3, 9.75, 2.29, 2.65);
    bed(6.67, 9.75, 1.86, 2.12, -pi / 2, 0xc3976a);
    lamp(7.43, 8.46);
    lamp(7.43, 11.05);
    pot(4.59, 11.24);
    b(cream, 6.05, 0.26, 11.94, 1.87, 0.52, 0.34);
    block(6.05, 11.94, 1.87, 0.34);
    rug(1.93, 9.95, 2.36, 2.73);
    // Four separate cushions and an unobstructed aisle between sofa and coffee table.
    block(0.64, 9.84, 0.92, 2.98);
    soft(0xb68f69, 0.64, 0.255, 9.84, 0.92, 0.4, 2.98, 0.13);
    soft(cream, 0.31, 0.62, 9.84, 0.31, 1.04, 2.98, 0.14);
    for (let i = 0; i < 4; i++) {
        const z = 8.82 + i * 0.68;
        soft(0xffedd4, 0.765, 0.455, z, 0.67, 0.18, 0.67, 0.08);
        soft(i === 1 || i === 2 ? 0xf2d6b2 : 0xd1d3b3, 0.48, 0.83, z, 0.19, 0.66, 0.66, 0.09).rotation.z = 0.08;
    }
    for (let i of [-1, 1]) soft(cream, 0.7, 0.57, 9.84 + i * 1.43, 1, 0.55, 0.16, 0.075);
    pot(0.47, 8, 0, 0.77);
    pot(0.46, 11.51, 0, 0.72);
    block(2.47, 9.92, 0.72, 0.72);
    t(2.47, 0.23, 9.92, 0.44, 0.46, oak);
    t(2.47, 0.48, 9.92, 0.78, 0.08, cream);
    pot(2.36, 9.77, 0.52, 0.36);
    t(2.65, 0.59, 10.1, 0.13, 0.14, coral);
    desk(3.77, 9.91, 0.42, 2.42, 0.43);
    soft(0x302d2c, 3.86, 1.03, 9.91, 0.09, 1.04, 1.83);
    b(0x182328, 3.802, 1.03, 9.91, 0.03, 0.95, 1.73);
    pot(3.72, 10.96, 0.48, 0.43);
    desk(2.06, 6.8, 1.37, 0.79, 0.76);
    pot(2.06, 6.8, 0.81, 0.55);
    for (let i of [-1, 1])
        for (let j of [-1, 1]) {
            let x = 2.06 + i * 0.34,
                z = 6.8 + j * 0.88;
            desk(x, z, 0.46, 0.46, 0.43, cream);
            soft(oak, x, 0.64, z + j * 0.2, 0.45, 0.58, 0.08);
            t(x, 0.82, 6.8 + j * 0.2, 0.28, 0.028, white);
        }
    block(6.36, 4.62, 2.81, 0.64);
    b(light, 6.36, 0.45, 4.62, 2.81, 0.9, 0.64);
    b(white, 6.36, 0.92, 4.62, 2.84, 0.08, 0.66);
    for (let i = 0; i < 6; i++) b(oak, 5.17 + i * 0.464, 0.76, 4.95, 0.19, 0.035, 0.03);
    b(0x88989b, 5.31, 0.97, 4.6, 0.67, 0.026, 0.42);
    t(5.3, 1.115, 4.38, 0.05, 0.31, dark);
    b(dark, 5.3, 1.26, 4.48, 0.05, 0.04, 0.22);
    b(0x353637, 6.62, 0.97, 4.6, 0.74, 0.03, 0.46);
    for (let i of [-1, 1]) t(6.62 + i * 0.18, 0.99, 4.6, 0.25, 0.02, 0x656363);
    pot(7.51, 4.56, 0.96, 0.57);
    desk(6.1, 6.36, 0.68, 0.5, 0.75);
    soft(white, 6.1, 0.85, 6.36, 0.57, 0.21, 0.45);
    e(0xb2c7c8, 6.1, 0.955, 6.36, 0.4, 0.02, 0.29);
    block(6.81, 6.49, 0.48, 0.77);
    soft(white, 6.81, 0.49, 6.2, 0.46, 0.8, 0.21);
    e(white, 6.81, 0.28, 6.58, 0.48, 0.55, 0.65);
    e(white, 6.81, 0.56, 6.58, 0.49, 0.055, 0.65);
    b(0xb4a38a, 7.49, 0.022, 6.81, 0.62, 0.04, 1.47);
    b(
        new T.MeshStandardMaterial({ color: 0x83b9bf, transparent: true, opacity: 0.36 }),
        7.15,
        0.74,
        6.47,
        0.04,
        1.48,
        0.86,
    );
    block(7.15, 6.47, 0.04, 0.86);
    t(7.49, 0.83, 6.13, 0.04, 1.64, dark);
    t(7.49, 1.63, 6.31, 0.25, 0.05, dark);
    // Resting places against the balcony wall leave the door, treasure
    // and the family's play spot in front of the window accessible.
    const nest=group(0,0,0);
    for(const [x,w,c] of [[1.04,1.13,0x8db699],[3.42,.86,0xe99473]]){
        block(x,12.68,w,.84);
        soft(c,x,.03,12.68,w,.06,.84,.025,nest);
        soft(cream,x,.11,12.997,w,.16,.12,.044,nest);
        for(const k of [-1,1])soft(c,x+k*(w/2-.066),.09,12.7,.122,.17,.61,.046,nest);
        t(x+.22,.046,12.16,.227,.092,0xcb7757,nest);
        t(x+.22,.095,12.16,.19,.015,0x8bcfda,nest);
    }
    block(1.79,12.77,.18,.19);
    t(1.79,.445,12.77,.055,.89,oak,nest);
    t(1.79,.866,12.77,.42,.076,0xce8657,nest);
    t(1.79,.898,12.77,.34,.022,0xffcc70,nest);
    pot(.29,12.21,0,.67);
    t(2.19, 0.27, 12.71, 0.44, 0.54, oak);
    block(2.19, 12.71, 0.44, 0.44);
    pot(2.19, 12.71, 0.54, 0.38);

    // A owns the indoor transform. The original actor retains its model scale and mixer.
    const A = group(2.89, 0, 5.02),
        boy = group(0, 0, 0, A);
    let firstPerson = false;
    const ring = new T.Mesh(new T.RingGeometry(0.34, 0.39, 40), new T.MeshBasicMaterial({ color: 0x189272 }));
    ring.rotation.x = -pi / 2;
    ring.position.y = 0.062;
    A.add(ring);
    const rooms = {
            客厅: [2.98, 8.75],
            餐厅: [3.56, 6.68],
            老人房: [3.63, 2.6],
            次卧: [5.32, 3.51],
            厨房: [6.6, 5.46],
            卫生间: [6.35, 7.21],
            主卧: [4.94, 9.77],
            阳台: [2.84, 12.45],
        },
        P = A.position;
    function valid(x, z, ignore = false) {
        return (
            (ignore || !doors.some((o) => o.f < 0.96 && inDoor(o, x, z))) &&
            floor.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d) &&
            !blocks.some(([a, b, c, d]) => max(0, a - x, x - c) ** 2 + max(0, b - z, z - d) ** 2 < 0.282 ** 2)
        );
    }
    const indoor = new T.PerspectiveCamera(66, 1, 0.035, 60),
        roof = group(0, 0, 0),
        doors = [],
        items = [],
        solids = [],
        art = group(0, 0, 0);
    ring.visible = false;
    function boxAt(x, z, w, d, y, h) {
        return new T.Box3(new V(x - w / 2, y, z - d / 2), new V(x + w / 2, h, z + d / 2));
    }
    for (let [g, x, z, w, d] of walls) {
        solids.push(boxAt(x, z, w, d, 0, 2.8));
        if (g.userData.type === "w") b(0xf2dfbf, 0, 1.155, 0, w, 0.207, d, g);
        if (g.userData.type === "d") {
            b(dark, 0.075, 0.52, 0.27, 0.06, 0.05, 0.13, g);
            b(0x997148, 0.073, 0.85, 0, 0.018, 0.68, 0.74, g);
        }
    }
    for (let [x, z, X, Z] of floor) {
        let o = b(cream, (x + X) / 2, 2.82, (z + Z) / 2, X - x + 0.01, 0.08, Z - z + 0.01, roof);
        o.castShadow = false;
    }
    // The same door state drives the mesh, navigation and line of sight.
    function door(name, x, z, v, w, opened = false) {
        let g = group(x, 0, z),
            p = group(0, 0, 0, g);
        if (v) g.rotation.y = -pi / 2;
        b(0xe9d7ba, 0, 2.49, 0, w, 0.59, 0.14, roofAt(g));
        function roofAt(g) {
            let h = group(x, 0, z, roof);
            h.rotation.y = g.rotation.y;
            return h;
        }
        for (let i of [-1, 1]) b(oak, (i * w) / 2, 1.1, 0, 0.042, 2.21, 0.17, g);
        b(light, 0, 2.2, 0, w + 0.05, 0.06, 0.17, g);
        b(light, 0, 1.09, 0, w, 2.18, 0.052, p);
        for (let k of [-1, 1]) {
            b(0xcd9963, 0, 1.43, k * 0.028, w * 0.77, 1.09, 0.012, p);
            b(0xe9c496, 0, 0.48, k * 0.028, w * 0.77, 0.62, 0.012, p);
            b(dark, w * 0.27, 1, k * 0.05, 0.052, 0.27, 0.033, p);
        }
        let o = {
            name,
            x,
            z,
            v,
            w,
            g,
            p,
            f: +opened,
            open: opened,
            box: boxAt(x, z, v ? 0.12 : w, v ? w : 0.12, 0, 2.24),
        };
        doors.push(o);
        return o;
    }
    door("老人房", 3.595, 3.2, 0, 0.85);
    door("次卧", 4.09, 3.72, 1, 0.84);
    door("厨房", 4.09, 4.735, 1, 0.83);
    door("卫生间", 5.62, 7.135, 1, 0.87);
    door("主卧", 4.695, 7.675, 0, 0.91);
    const balconyDoor = door("阳台", 2.125, 11.775, 0, 2.35, true);
    function inDoor(o, x, z) {
        return (
            Math.abs(x - o.x) < (o.v ? 0.352 : o.w / 2 + 0.282) &&
            Math.abs(z - o.z) < (o.v ? o.w / 2 + 0.282 : 0.352)
        );
    }
    function lampShade(x, z) {
        t(x, 2.59, z, 0.02, 0.4, dark, roof);
        t(x, 2.381, z, 0.51, 0.16, light, roof);
        t(x, 2.29, z, 0.45, 0.05, new T.MeshBasicMaterial({ color: 0xfff2be }), roof);
    }
    for (let [x, z] of [
        [2.36, 6.8],
        [2.1, 9.89],
        [5.18, 9.42],
        [2.68, 1.6],
        [5.48, 2.2],
        [6, 5.3],
        [6.5, 7.1],
        [3, 4.26],
    ])
        lampShade(x, z);
    function painting(x, z, a, c) {
        let g = group(x, 1.68, z, art);
        g.rotation.y = a;
        b(oak, 0, 0, 0, 0.76, 1.03, 0.055, g);
        b(white, 0, 0, 0.03, 0.7, 0.97, 0.02, g);
        b(c, 0, 0, 0.045, 0.57, 0.82, 0.012, g);
        e(0xffda81, 0.104, 0.15, 0.057, 0.224, 0.224, 0.014, g);
        for (let j = 0; j < 3; j++)
            e(
                [0x59755c, 0x7fa67e, 0x416c60][j],
                (j - 1) * 0.13,
                -0.21,
                0.063 + j * 0.01,
                0.3,
                0.32 + 0.12 * rand(),
                0.016,
                g,
            );
    }
    painting(1.24, 6.44, pi / 2, 0xe2af88);
    painting(1.24, 7.3, pi / 2, 0xa4c4c0);
    painting(0.08, 9.4, pi / 2, 0xffcc99);
    painting(0.08, 10.31, pi / 2, 0x98bac2);
    painting(3.99, 1.76, -pi / 2, 0x89ab9a);
    painting(7.8, 9.76, -pi / 2, 0xeab287);
    painting(5.8, 7.76, 0, 0x92ada8);
    for (let i = 0; i < 4; i++) {
        let x = 5.21 + i * 0.55;
        b(light, x, 1.96, 4.48, 0.54, 0.81, 0.38);
        b(cream, x, 1.96, 4.68, 0.512, 0.78, 0.025);
        b(oak, x, 1.65, 4.71, 0.14, 0.024, 0.022);
    }
    for (let x of [1.56, 2.83]) {
        for (let i = -1; i < 2; i++) t(x + i * 0.07, 1.24, 13, 0.13, 2.46, cream, art);
    }
    b(oak, 5.64, 1, 8.05, 0.78, 2, 0.56);
    block(5.64, 8.05, 0.78, 0.56);
    const cabinet = [];
    for (let i of [-1, 1]) {
        let panel = group(5.64 + i * 0.37, 1, 8.342);
        cabinet.push(panel);
        b(light, -i * 0.18, 0, 0, 0.364, 1.89, 0.035, panel);
        b(dark, -i * 0.32, 0, 0.039, 0.022, 0.24, 0.04, panel);
    }
    b(0x684b32, 5.64, 1, 8.335, 0.7, 1.82, 0.008);
    for (let h of [0.51, 1.03, 1.55]) b(0xe1b981, 5.64, h, 8.35, 0.69, 0.042, 0.025);
    for (let j of [-1, 1])
        for (let k of [0.74, 1.28])
            soft(j === 1 ? green : cream, 5.64 + j * 0.162, k, 8.366, 0.26, 0.34, 0.04, 0.015);

    const treasure = [
        ["小熊", "客厅", 2.6, 9.82, 0.475],
        ["饼干", "餐厅", 2.77, 6.78, 0.723],
        ["橙子", "厨房", 6, 4.72, 0.97],
        ["绘本", "次卧", 6.33, 2.82, 0.76],
        ["小鸭", "卫生间", 6.09, 6.59, 0.98],
        ["积木", "老人房", 3.18, 2.04, 0.78],
        ["星星", "主卧", 5.65, 8.41, 1.05],
        ["小花", "阳台", 2.19, 12.63, 0.75],
    ];

    let cupboard = 0;
    let saveKey = "zootopia-treehouse-collect-v1",
        found = new Set();
    try {
        found = new Set(JSON.parse(localStorage.getItem(saveKey) || "[]"));
    } catch {}
    for (let [i, [name, room, x, z, y]] of treasure.entries()) {
        let g = group(x, y + 0.12, z);
        let col = [oak, 0xe0a046, 0xff8815, 0x188499, 0xffdf25, coral, 0xffce22, 0xe65a60][i];
        if (i === 0 || i === 4) {
            e(col, 0, 0.04, 0, 0.24, 0.23, 0.22, g);
            e(col, 0, 0.195, 0, 0.215, 0.19, 0.19, g);
            for (let j of [-1, 1]) {
                if (!i) e(col, j * 0.09, 0.27, 0, 0.075, 0.08, 0.07, g);
                e(dark, j * 0.042, 0.207, 0.09, 0.023, 0.024, 0.019, g);
            }
            e(i ? coral : cream, 0, 0.17, 0.095, 0.09, 0.05, 0.055, g);
        } else if (i === 3 || i === 5) {
            for (let j of [-1, 1]) soft(col, 0, j * 0.045, 0, 0.255, 0.07, 0.185, 0.016, g);
            b(white, 0, 0, 0, 0.237, 0.065, 0.178, g);
        } else if (i === 6 || i === 7) {
            for (let j = 0; j < 5; j++) {
                let a = j * pi * 0.4;
                e(col, 0.092 * sin(a), 0.092 * cos(a), 0, 0.095, 0.16, 0.067, g).rotation.z = -a;
            }
            e(0xffdc42, 0, 0, 0.03, 0.124, 0.124, 0.06, g);
        } else {
            e(col, 0, 0, 0, 0.21, i === 1 ? 0.074 : 0.21, 0.21, g);
            if (i === 2) e(green, 0.04, 0.11, 0, 0.12, 0.04, 0.07, g);
            else
                for (let j = 0; j < 5; j++)
                    e(dark, 0.062 * cos(j * 1.27), 0.031, 0.062 * sin(j * 1.27), 0.026, 0.016, 0.026, g);
        }
        let label = document.createElement("span");
        $("labels").append(label);
        label.textContent = "搜索";
        items.push({ name, room, x, z, y, g, label });
    }
    const cabinetPrize = items.find((item) => item.room === "主卧");
    S.updateMatrixWorld(true);
    const shell = solids.slice();
    for (let m of S.children) {
        if (!m.isMesh || m.position.y < 0.09) continue;
        let a = new T.Box3().setFromObject(m);
        if (a.max.y > 0.32) solids.push(a);
    }
    // The navigation graph includes closed doorways. Autowalk waits for the leaf
    // to open; manual movement always uses the current collision state.
    const grid = new Map();
    for (let i = 1; i < 80; i++)
        for (let j = 1; j < 132; j++) if (valid(i / 10, j / 10, true)) grid.set(i * 200 + j, [i / 10, j / 10]);
    function nearest(x, z) {
        let best = Infinity,
            id;
        for (let [k, [a, b]] of grid) {
            let d = (x - a) ** 2 + (z - b) ** 2;
            if (d < best) {
                best = d;
                id = k;
            }
        }
        return id;
    }
    function route(x, z, origin = P, avoid = null) {
        let start = nearest(origin.x, origin.z),
            end = nearest(x, z),
            q = [start],
            prev = new Map([[start, null]]);
        for (let k of q) {
            if (k === end) break;
            for (let s of [-200, 200, 0])
                for (let j of [-1, 1, 0]) {
                    let n = k + s + j;
                    if (
                        grid.has(n) &&
                        !prev.has(n) &&
                        grid.has(k + s) &&
                        grid.has(k + j) &&
                        (!avoid || !avoid(...grid.get(n)))
                    ) {
                        prev.set(n, k);
                        q.push(n);
                    }
                }
        }
        let path = [];
        if (!prev.has(end)) return path;
        for (let k = end; k != null; k = prev.get(k)) path.push(grid.get(k));
        return path.reverse();
    }
    let path = [],
        yaw = -2.93,
        pitch = 0.22,
        zoom = 1,
        inside = true,
        W,
        H,
        keys = {},
        jx = 0,
        jy = 0,
        clearTime = 0, arm = 0,
        slip = 0,
        seat = false,
        watch = false,
        active = null,
        elapsed = 0,
        stamp;
    const clamp = (x, a, b) => min(b, max(a, x)),
        lerp = T.MathUtils.lerp,
        eye = new V(),
        dir = new V(),
        side = new V(),
        ray = new T.Ray(),
        hit = new V(),
        tmp = new T.Box3();
    // Sweep the camera boom against padded walls, furniture and closed doors.
    function cast(a, u, len, rad, geo = solids, skip = null) {
        ray.set(a, u);
        function test(box) {
            tmp.copy(box).expandByScalar(rad);
            if (tmp.containsPoint(a)) {
                len = 0;
                return;
            }
            if (ray.intersectBox(tmp, hit)) len = min(len, max(0, hit.distanceTo(a) - 0.012));
        }
        for (let m of geo) test(m);
        for (let o of doors) if (o !== skip && o.f < 0.96) test(o.box);
        return len;
    }
    function sight(x, z, skip) {
        let d = new V(x - P.x, 0, z - P.z),
            l = d.length();
        return cast(new V(P.x, 1.26, P.z), d.normalize(), l, 0, shell, skip) >= l - 0.04;
    }
    function camera(dt, snap) {
        let sy = sin(yaw),
            cy = cos(yaw),
            cp = cos(pitch),
            sp = sin(pitch),
            asp = W / H;
        indoor.aspect = asp;
        indoor.fov = asp < 0.85 ? 78 : 65;
        indoor.updateProjectionMatrix();
        eye.set(P.x, firstPerson ? 1.04 : seat ? 1.15 : 1.34, P.z);
        dir.set(sy * cp, sp, cy * cp);
        side.set(cy, 0, -sy);
        let offset = cast(eye, side, asp < 0.8 ? 0.16 : 0.32, 0.104);
        slip = snap ? offset : min(offset, lerp(slip, offset, 1 - Math.exp(-dt * 11)));
        let pivot = eye.clone().addScaledVector(side, slip);
        let dist = cast(pivot, dir, 1.86 / zoom, 0.105);
        if (sp > 0) dist = min(dist, (2.62 - eye.y) / sp);
        if (sp < 0) dist = min(dist, (eye.y - 0.16) / -sp);
        let check = pivot.clone().addScaledVector(dir, dist).sub(eye),
            l = check.length();
        if (l && cast(eye, check.normalize(), l, 0.075) < l - 0.01) {
            pivot.copy(eye);
            slip = 0;
            dist = min(dist, cast(eye, dir, dist, 0.105));
        }
        arm = snap ? dist : min(dist, lerp(arm, dist, 1 - Math.exp(-dt * 8)));
        indoor.position.copy(pivot).addScaledVector(dir, arm);
        indoor.lookAt(indoor.position.clone().sub(dir));
        indoor.updateMatrixWorld();
        // Move to the player's eyes in tight spots. Never change shared materials.
        clearTime=arm>.62?clearTime+dt:0;
        if (firstPerson || arm<.42 || (!snap&&!boy.visible&&clearTime<.17)) {
            indoor.position.copy(eye);
            indoor.lookAt(eye.clone().sub(dir));
            indoor.updateMatrixWorld();
            boy.visible = false;
        } else boy.visible = true;
    }
    // The map uses the same physical shell. Only the display height changes.
    function mapCamera() {
        let k = sin(yaw),
            l = cos(yaw),
            u = Math.abs(k),
            v = Math.abs(l),
            sp = sin(pitch),
            cp = cos(pitch),
            aspect = W / H;
        let fit = (max((8.16 * v + 13.48 * u) / aspect, (13.48 * v + 8.16 * u) * sp + 1.7 * cp) * 1.13) / zoom;
        let center = new V(3.95, 0.58, 6.59).lerp(new V(P.x, 0.55, P.z), clamp(zoom - 1, 0, 1));
        C.position.copy(center).addScaledVector(new V(k * cp, sp, l * cp), 30);
        C.lookAt(center);
        C.left = -(C.right = (fit * aspect) / 2);
        C.bottom = -(C.top = fit / 2);
        C.updateProjectionMatrix();
        C.updateMatrixWorld();
    }
    let prevYaw = yaw,
        prevPitch = pitch;
    function mode(value) {
        closeFamily();
        familyView = false;
        if (!value && ui.pointerLockElement) document.exitPointerLock();
        if (value !== inside) {
            if (inside) {
                prevYaw = yaw;
                prevPitch = pitch;
            }
            yaw = value ? prevYaw : -0.32;
            pitch = value ? prevPitch : 1.09;
        }
        inside = value;
        zoom = 1;
        arm = 1.9;
        slip = 0.26;
        for (let [g] of walls) g.scale.y = inside ? 2.18 : 1;
        for (let o of doors) o.g.scale.y = inside ? 1 : 0.54;
        roof.visible = art.visible = inside;
        ring.visible = !inside;
        $("dot").hidden = !inside;
        boy.visible = true;
        $("fp").classList.toggle("on", value && firstPerson);
        $("all").classList.toggle("on", !value);
        $("follow").classList.toggle("on", value && !firstPerson);
        $("list").hidden = true;
        $("tip").textContent = inside
            ? W < 700
                ? "左侧摇杆移动 · 滑动转向 · 靠近搜索"
                : "WASD 移动　拖动转向　双击锁定鼠标　E 互动　Shift 奔跑　M 全屋"
            : W < 700
              ? "点地面行走 · 双指缩放"
              : "点击地面行走　拖动旋转　滚轮缩放　M 返回探索";
    }
    function toast(s) {
        $("hint").textContent = s;
        $("hint").hidden = false;
        clearTimeout(stamp);
        stamp = setTimeout(() => ($("hint").hidden = true), 2300);
    }
    function sync() {
        if (found.has("星星")) cupboard = 1;
        for (let o of items) o.g.visible = !found.has(o.name);
        $("bag").innerHTML = "✦　寻宝 <b>" + found.size + " / 8</b>";
        try {
            localStorage.setItem(saveKey, JSON.stringify([...found]));
        } catch {}
    }
    const daily = createDailyLife(S,false);
    const family = createHousehold({
        daily,
        scene: S,
        residents,
        player: P,
        resting: () => !!seat,
        route,
        valid,
        doors,
        inDoor,
        toast,
    });
    let sleep = null,
        destination = null,
        wantEveryone = false,
        familyView = false;
    // The castle and treehouse never render together. Share one muted MP4 decoder and GPU texture.
    const movie = new T.Mesh(
        new T.PlaneGeometry(1.245, 0.934),
        new T.MeshBasicMaterial({ map: tv?.videoTexture || null, toneMapped: false }),
    );
    movie.rotation.y = -pi / 2;
    movie.position.set(3.781, 1.03, 9.91);
    S.add(movie);
    movie.visible = false;
    let automaticTV=false, lastWatcher=false;
    function television(on,automatic=false) {
        automaticTV=automatic && on;
        if (!tv?.video) return;
        watch = on;
        $("remote").textContent = watch ? "关电视" : "开电视";
        if (!watch) {
            movie.visible = false;
            tv.stopVideo();
            return;
        }
        tv.startVideo();
        if (tv.video.error) videoError();
    }
    function videoError() {
        if (!watch) return;
        television(false);
        toast("视频未能播放，请检查网络或浏览器是否支持 AV1");
    }
    function goRest(kind) {
        if (seat && (sleep ? "sleep" : "sit") === kind) {
            familyView = !sleep && !firstPerson;
            return;
        }
        stand();
        clearInput();
        const spot = restSpot("boy", kind);
        path = route(...spot.walk);
        if (!path.length) return toast("请靠近一点再试");
        destination = spot;
    }
    function settle() {
        const spot = destination;
        destination = null;
        if (!spot || hypot(P.x - spot.walk[0], P.z - spot.walk[1]) > 0.2) return;
        seat = P.clone();
        if (spot.kind === "sleep") sleep = spot;
        P.set(spot.pos[0], 0, spot.pos[2]);
        applyRest(boy, spot);
        boy.position.set(0, spot.pos[1], 0);
        if (sleep) {
            yaw = 0;
            pitch = 1.03;
        } else {
            yaw = -pi / 2;
            pitch = 0.06;
        }
        familyView = !sleep && !firstPerson;
    }
    function closeFamily() {
        $("members").hidden = true;
    }
    function toggleDaily() {
        if (!family.guests.size) return;
        wantEveryone = false;
        const running = [...family.guests.values()].some(g=>g.state==="daily");
        for (const g of family.guests.values()) family.command(g,running ? "follow":"daily");
        refreshFamily();
        closeFamily();
        toast(running ? "大家跟着六一啦！" :
            "家人会自己换活动，点「叫回家人」就能集合。");
    }
    $("daily").onclick = toggleDaily;
    function sendAll(what) {
        wantEveryone = what === "tv" ? "sit" : what;
        family.invite();
        for (const g of family.guests.values()) family.command(g, what === "tv" ? "sit" : what);
        if (what === "tv") television(true);
        if (what === "sleep" && watch) television(false);
        if (what === "sit" || what === "tv" || what === "sleep") goRest(what === "tv" ? "sit" : what);
        else {
            stand();
            clearInput();
        }
        closeFamily();
        if (residents.length < 3) toast("家人还在准备中，已到的先出发");
    }
    function showFamily() {
        if (!$("members").hidden) {
            closeFamily();
            return;
        }
        if (ui.pointerLockElement) document.exitPointerLock();
        clearInput();
        $("list").hidden = $("panel").hidden = true;
        const list = $("guest-list");
        list.replaceChildren();
        for (const r of residents) {
            const line = document.createElement("div");
            const name = document.createElement("b");
            name.textContent = r.name;
            line.append(name);
            const status = document.createElement("small");
            status.id = "status-" + r.id;
            line.append(status);
            for (const [action, label] of [
                ["daily", "自由"],
                ["follow", "跟随"],
                ["sit", "坐下"],
                ["sleep", "睡觉"],
            ]) {
                const button = document.createElement("button");
                button.textContent = label;
                button.dataset.action = action;
                button.onclick = () => {
                    family.add(r);
                    family.command(family.guests.get(r.id), action);
                    refreshFamily();
                };
                line.append(button);
            }
            list.append(line);
        }
        if (residents.length < 3) {
            let p = document.createElement("small");
            p.textContent = "部分家人还未到达，稍后重新打开面板。";
            list.append(p);
        }
        $("members").hidden = false;
        refreshFamily();
    }
    function refreshFamily() {
        const summary=family.summary;
        $("life").hidden=!summary;
        if ($("life").textContent!==summary) $("life").textContent=summary;
        $("daily").hidden = !family.guests.size;
        const label = [...family.guests.values()].some(g=>g.state==="daily") ? "叫回家人" : "家人自由活动";
        if ($("daily").textContent!==label) $("daily").textContent=label;
        if ($("members").hidden) return;
        for (const r of residents) {
            const label = $("status-" + r.id);
            if (!label) continue;
            const status = family.status(r.id);
            if (label.textContent !== status) label.textContent = status;
            for (const btn of label.parentElement.querySelectorAll("button")) {
                const selected = family.guests.get(r.id)?.state === btn.dataset.action;
                if (btn.classList.contains("on") !== selected) btn.classList.toggle("on", selected);
            }
        }
    }
    $("family").onclick = showFamily;
    $("close-family").onclick = closeFamily;
    $("remote").onclick = () => television(!watch);
    for (const button of $("members").querySelectorAll("[data-all]"))
        button.onclick = () => sendAll(button.dataset.all);
    // Frame all four seats through the balcony opening. Drag to resume shoulder view.
    function restCamera() {
        const aspect = W / H;
        indoor.aspect = aspect;
        // Fit the nearest head and the screen edges even in portrait.
        indoor.fov = sleep ? (aspect < 0.85 ? 88 : 70) : max(58, (2 * Math.atan(0.952 / aspect) * 180) / pi);
        indoor.updateProjectionMatrix();
        if (sleep) {
            indoor.position.set(5.33, 2.58, 2.91);
            indoor.lookAt(4.95, 0.81, 1.31);
        } else {
            const balcony = doors.find((o) => o.name === "阳台");
            balcony.open = true;
            indoor.position.set(2.04, 1.90, 13.06);
            indoor.lookAt(2.14, 0.91, 9.66);
        }
        indoor.updateMatrixWorld();
        boy.visible = true;
    }

    function bag() {
        closeFamily();
        if (ui.pointerLockElement) document.exitPointerLock();
        $("list").hidden = true;
        let p = $("panel");
        p.hidden = !p.hidden;
        if (p.hidden) return;
        keys = {};
        path = [];
        release();
        p.innerHTML =
            "<strong>" +
            (found.size === 8 ? "全部找到啦！" : "寻宝清单") +
            "</strong>" +
            items
                .map(
                    (o) =>
                        "<p><span>" +
                        o.room +
                        "</span><b>" +
                        (found.has(o.name) ? "✓ " + o.name : "待搜索") +
                        "</b></p>",
                )
                .join("") +
            '<button id="back">继续探索</button>' +
            (found.size === 8 ? '<button id="again">再玩一次</button>' : "");
        $("back").onclick = bag;
        if ($("again"))
            $("again").onclick = () => {
                found.clear();
                cupboard = 0;
                sync();
                bag();
            };
    }
    $("bag").onclick = bag;
    // Rank nearby actions only when the target is reachable without crossing a wall.
    function decide() {
        active = null;
        let best = 100;
        function near(x, z, maxDist, score, text, act, skip) {
            let dist = hypot(x - P.x, z - P.z),
                dot = (-(x - P.x) * sin(yaw) - (z - P.z) * cos(yaw)) / (dist || 1);
            if (dist > maxDist || !sight(x, z, skip) || (dot < -0.25 && dist > 0.57)) return;
            let s = score + dist - 0.5 * dot;
            if (s < best) {
                active = { text, act };
                best = s;
            }
        }
        for (let o of items) {
            if (found.has(o.name) || !inside || seat) {
                o.label.hidden = true;
                continue;
            }
            let dist = hypot(P.x - o.x, P.z - o.z),
                p = o.g.position.clone();
            p.y += 0.29;
            p.project(indoor);
            if (
                dist < 3.1 &&
                Math.abs(p.x) < 0.95 &&
                Math.abs(p.y) < 0.82 &&
                p.z < 1 &&
                p.z > -1 &&
                sight(o.x, o.z)
            ) {
                o.label.hidden = false;
                o.label.style.left = ((p.x + 1) * W) / 2 + "px";
                o.label.style.top = ((1 - p.y) * H) / 2 + "px";
            } else o.label.hidden = true;
            near(
                o.x,
                o.z,
                1.49,
                0,
                o.room === "主卧" ? (cupboard >= 0.95 ? "拾取星星" : "搜索衣柜") : "搜索 · " + o.room,
                () => {
                    if (o.room === "主卧" && cupboard < 0.95) {
                        if (!cupboard) cupboard = 0.01;
                        toast("打开衣柜，里面有颗星星！");
                        return;
                    }
                    found.add(o.name);
                    sync();
                    toast(
                        found.size === 8
                            ? "八件宝物全部找到啦！"
                            : "找到「" + o.name + "」　" + found.size + " / 8",
                    );
                },
            );
        }
        if (!inside) {
            $("use").hidden = true;
            return;
        }
        if (seat) active = { text: sleep ? "起床" : "站起来", act: stand };
        else {
            for (let o of doors)
                near(
                    o.x,
                    o.z,
                    o.v || o.w < 2 ? 1.45 : 1.8,
                    o.open ? 4 : 1,
                    (o.open ? "关门" : "开门") + " · " + o.name,
                    () => {
                        if (o.open && (inDoor(o, P.x, P.z) || family.atDoor(o))) return toast("稍微退后一点再关门");
                        o.open = !o.open;
                    },
                    o,
                );
            near(0.95, 9.52, 1.46, 2, "坐到沙发上", () => goRest("sit"));
            near(4.94, 1.98, 1.29, 2, "上床睡觉", () => goRest("sleep"));
            near(3.77, 9.93, 1.65, 2, watch ? "关闭电视" : "打开电视", () => television(!watch));
            near(1.16, 4.9, 1.2, 3, "返回乐园", exit);
        }
        $("use").hidden = !active;
        if (active) {
            const text = (W > 700 ? "E　" : "") + active.text;
            if ($("use").textContent !== text) $("use").textContent = text;
        }
    }
    function stand() {
        destination = null;
        familyView = false;
        if (seat) {
            P.copy(seat);
            boy.position.set(0, 0, 0);
            boy.rotation.set(0, boy.rotation.y, 0);
            sleep = null;
            pitch = 0.22;
            seat = false;
        }
    }
    function interact() {
        if (!$("members").hidden) return;
        destination = null;
        if (!$("panel").hidden) return;
        path = [];
        decide();
        active?.act();
        decide();
    }
    $("use").onclick = interact;
    function walk(x, z) {
        stand();
        clearInput();
        path = route(x,z,P,(u,v)=>!family.clearOfFamily(u,v));
        $("list").hidden = true;
        if (!path.length) toast("请换个位置");
    }
    for (let [name, p] of Object.entries(rooms)) {
        let btn = document.createElement("button");
        btn.textContent = name;
        btn.onclick = () => walk(...p);
        $("list").append(btn);
    }
    $("go").onclick = () => ($("list").hidden = !$("list").hidden);
    $("all").onclick = () => {
        mode(false);
    };
    $("follow").onclick = () => {
        firstPerson = false;
        mode(true);
    };
    $("fp").onclick = () => {
        firstPerson = true;
        mode(true);
    };
    $("leave").onclick = exit;
    $("pets").onclick=()=>{
        if(!animals())return;
        clearInput();closeFamily();$("panel").hidden=$("list").hidden=true;
        if(!animals().friends.pets.some(f=>f.hearts===3)){
            toast("先在屋外点「小动物」，喂满三颗心再带回家吧！");
            return;
        }
        animals().ui.open(true);
    };
    $("reset").onclick = () => {
        stand();
        path = [];
        P.set(2.89, 0, 5.02);
        firstPerson = false;
        mode(true);
        yaw = -2.93;
        pitch = 0.22;
        boy.rotation.y = 0.21;
        toast("回到玄关");
    };
    $("reset").ariaLabel = "回到玄关";
    function scale(f) {
        if (firstPerson && inside) {
            firstPerson = false;
            mode(true);
        }
        zoom = clamp(zoom * f, inside ? 0.77 : 0.65, inside ? 1.9 : 3);
    }
    $("plus").onclick = () => scale(1.18);
    $("minus").onclick = () => scale(0.84);

    const keyDown = (e) => {
        if (e.code === "KeyG" && !e.repeat && !e.ctrlKey && !e.metaKey) return showFamily();
        if (e.code === "Escape") closeFamily();
        if (!$("members").hidden) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === "Escape") {
            clearInput();
            $("panel").hidden = $("list").hidden = true;
            return;
        }
        if (e.repeat) return;
        if (e.code === "KeyV" && $("panel").hidden) {
            firstPerson = !firstPerson;
            mode(true);
            return;
        }
        if (e.code === "KeyB") return bag();
        if (!$("panel").hidden) return;
        if (e.code === "KeyE") return interact();
        if (e.code === "KeyM") {
            stand();
            mode(!inside);
        }
        keys[e.code] = 1;
    };
    const keyUp = (e) => (keys[e.code] = 0);
    let cv = $("look"),
        pts = new Map(),
        tap = null;
    const dist = () => {
        let [p, q] = pts.values();
        return hypot(p.x - q.x, p.y - q.y);
    };
    cv.ondblclick = () => {
        if (inside && cv.requestPointerLock && matchMedia("(pointer:fine)").matches)
            cv.requestPointerLock()?.catch(() => {});
    };
    const mouseMove = (e) => {
        if (ui.pointerLockElement === cv && inside) {
            yaw -= e.movementX * 0.0027;
            pitch = clamp(pitch + e.movementY * 0.0027, -0.67, 0.89);
        }
    };
    cv.onwheel = (e) => {
        e.preventDefault();
        scale(Math.exp(-e.deltaY * 0.0012));
    };
    cv.onpointerdown = (e) => {
        if (!$("members").hidden) {
            closeFamily();
            return;
        }
        familyView = false;
        if (!$("panel").hidden) return;
        cv.setPointerCapture(e.pointerId);
        $("list").hidden = true;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        tap = pts.size === 1 ? [e.clientX, e.clientY] : null;
    };
    cv.onpointermove = (e) => {
        if (ui.pointerLockElement) return;
        let p = pts.get(e.pointerId);
        if (!p) return;
        let d = pts.size === 2 ? dist() : 0,
            x = e.clientX,
            y = e.clientY;
        if (pts.size === 1) {
            yaw -= (x - p.x) * 0.008;
            pitch = clamp(pitch + (y - p.y) * 0.005, inside ? -0.67 : 0.45, inside ? 0.89 : 1.54);
            if (tap && hypot(x - tap[0], y - tap[1]) > 5) tap = null;
        }
        p.x = x;
        p.y = y;
        if (d) scale(dist() / d);
    };
    cv.onpointerup = (e) => {
        pts.delete(e.pointerId);
        if (tap && !inside) {
            let ray = new T.Raycaster(),
                p = new V();
            ray.setFromCamera({ x: (e.clientX / W) * 2 - 1, y: 1 - (e.clientY / H) * 2 }, C);
            ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), p);
            if (floor.some(([a, b, c, d]) => p.x >= a && p.x <= c && p.z >= b && p.z <= d)) walk(p.x, p.z);
        }
        tap = null;
    };
    cv.onpointercancel = (e) => {
        pts.delete(e.pointerId);
        tap = null;
    };
    const pad = $("pad");
    pad.onpointerdown = (e) => {
        pad.setPointerCapture(e.pointerId);
        pad.onpointermove(e);
    };
    pad.onpointermove = (e) => {
        if (!pad.hasPointerCapture(e.pointerId)) return;
        let r = pad.getBoundingClientRect(),
            x = e.clientX - r.left - r.width / 2,
            y = e.clientY - r.top - r.height / 2,
            s = max(31, hypot(x, y));
        jx = x / s;
        jy = y / s;
        $("knob").style.transform = "translate(" + jx * 31 + "px," + jy * 31 + "px)";
    };
    function release() {
        jx = jy = 0;
        $("knob").style.transform = "";
    }
    pad.onlostpointercapture = release;
    const canMove = (x,z) => valid(x,z) && family.clearOfFamily(x,z);
    function move(dt) {
        let x = jx + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0),
            z = jy + (keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0),
            dx = x * cos(yaw) + z * sin(yaw),
            dz = z * cos(yaw) - x * sin(yaw),
            len = (keys.ShiftLeft ? 3.3 : 1.96) * dt;
        if (hypot(x, z) > 0.055) {
            path = [];
            stand();
            len *= min(1, hypot(x, z));
        } else if (path.length) {
            dx = path[0][0] - P.x;
            dz = path[0][1] - P.z;
            let o = doors.find((o) => inDoor(o, ...path[0]) && o.f < 0.96);
            if (o) {
                o.open = true;
                return false;
            }
            if (hypot(dx, dz) <= len) {
                len = hypot(dx, dz);
                path.shift();
            }
            if (inside && len > 0.001) {
                let next = path[min(6, path.length - 1)];
                let a = (next ? Math.atan2(P.x - next[0], P.z - next[1]) : Math.atan2(-dx, -dz)) - yaw;
                yaw += Math.atan2(sin(a), cos(a)) * min(1, dt * 6);
            }
        } else return false;
        let l = hypot(dx, dz) || 1;
        dx *= len / l;
        dz *= len / l;
        let ox = P.x,
            oz = P.z;
        if (canMove(P.x + dx, P.z + dz)) {
            P.x += dx;
            P.z += dz;
        } else {
            if (canMove(P.x + dx, P.z)) P.x += dx;
            if (canMove(P.x, P.z + dz)) P.z += dz;
        }
        let a = Math.atan2(dx, dz) - boy.rotation.y;
        boy.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 18);
        let delta = hypot(P.x - ox, P.z - oz);
        return delta > 0;
    }
    function doorsTick(dt) {
        for (let o of doors) {
            if (!o.open && o.f >= 0.96 && (inDoor(o, P.x, P.z) || family.atDoor(o))) o.open = true;
            o.f = clamp(o.f + dt * (o.open ? 3.8 : -3.8), 0, 1);
            o.p.scale.x = 1 - 0.99 * o.f;
            o.p.position.x = -o.w * 0.495 * o.f;
            o.p.visible = o.f < 0.96;
        }
    }
    function roomName(x, z) {
        return z > 11.775 && x < 4.09
            ? "阳台"
            : z > 7.675
              ? x > 4.09
                  ? "主卧"
                  : "客厅"
              : x > 5.62 && z > 5.975
                ? "卫生间"
                : x > 4.09 && z >= 4.2 && z <= 5.975
                  ? "厨房"
                  : z < 3.2 && x < 4.09
                    ? "老人房"
                    : z < 4.2 && x > 4.09
                      ? "次卧"
                      : z > 5.4
                        ? "餐厅"
                        : "玄关";
    }

    function tick(dt, familyTime=dt) {
        W = R.domElement.clientWidth || innerWidth;
        H = R.domElement.clientHeight || innerHeight;
        const pets=animals();
        if(pets?.ui.selected){
            const eye=pets.ui.camera(Math.min(.5,familyTime));
            pets.room(S,dt);
            // Keep the balcony close-up unobstructed, even with four visitors.
            const actors=[balconyDoor.p,A,...residents.map(r=>r.actor.root)];
            const seen=actors.map(o=>o.visible);
            for(const o of actors)o.visible=false;
            R.render(S,eye);
            actors.forEach((o,i)=>o.visible=seen[i]);
            return;
        }
        pets?.room(S,dt);
        let moving = false;
        elapsed += dt;
        doorsTick(dt);
        if (cupboard > 0) cupboard = min(1, cupboard + dt * 2.4);
        cabinet.forEach((m, i) => (m.rotation.y = (i ? 1 : -1) * cupboard * 1.47));
        cabinetPrize.g.visible = cupboard > 0.45 && !found.has(cabinetPrize.name);

        // Keep each substep under 4 cm even when a frame stalls.
        const steps = max(1, Math.ceil((dt * 3.3) / 0.04));
        for (let i = 0; i < steps; i++) moving = move(dt / steps) || moving;

        if (!path.length && destination) settle();
        actor.animate(
            elapsed,
            dt,
            moving ? (keys.ShiftLeft ? 1.48 : 1) : 0,
            !!seat && !sleep,
            0,
            null,
            0,
            sleep ? "sleep" : "home",
        );
        family.tick(familyTime, elapsed);
        if (family.watching!==lastWatcher) {
            lastWatcher=family.watching;
            if (lastWatcher && !watch) television(true,true);
            else if (!lastWatcher && automaticTV) television(false);
        }
        refreshFamily();
        if (watch && tv?.video) {
            movie.visible = tv.video.readyState >= 2;
            tv.ensureVideoPlaying();
        }

        let loc =
            roomName(P.x, P.z) +
            (path.length ? " · 行走中" : inside && !firstPerson && !boy.visible ? " · 近身视角" : "");
        if ($("loc").textContent !== loc) $("loc").textContent = loc;
        if (!inside) mapCamera();
        else if (sleep || familyView) restCamera();
        else camera(dt);
        family.unobstruct(indoor, new V(P.x, 1.16, P.z), inside && !sleep && !familyView,dt);

        decide();
        R.render(S, inside ? indoor : C);
    }
    let saved = null;
    function clearInput() {
        destination = null;
        keys = {};
        release();
        path = [];
        tap = null;
        for (const id of pts.keys()) if (cv.hasPointerCapture(id)) cv.releasePointerCapture(id);
        pts.clear();
    }
    // Listeners and pointer lock belong to one visit, not the lifetime of the park.
    // The original treasure bear sits on the opposite edge of the coffee table.
    const souvenirs=group(2.327,.523,10.032);
    souvenirs.name="从风铃商街带回的玩具";
    const train=group(0,0,0,souvenirs),bear=group(0,0,0,souvenirs),plane=group(0,0,0,souvenirs);
    b(green,0,.066,0,.239,.088,.109,train);
    b(coral,-.056,.138,0,.103,.084,.109,train);
    b(cream,-.056,.19,0,.124,.019,.13,train);
    for(const s of [-1,1]){
        for(const u of [-1,1])e(dark,s*.075,.03,u*.054,.056,.056,.023,train);
        e(oak,s*.063,.221,0,.059,.059,.055,bear);
        e(dark,s*.029,.173,.076,.019,.019,.019,bear);
    }
    e(oak,0,.069,0,.143,.15,.121,bear);e(oak,0,.165,0,.167,.151,.157,bear);
    e(cream,0,.141,.079,.07,.048,.034,bear);
    e(0xffbb32,0,.062,0,.089,.09,.252,plane);
    b(green,0,.069,0,.29,.02,.062,plane);b(coral,0,.107,-.09,.034,.09,.047,plane);
    function enter(following = []) {
        let toy;
        try{toy=localStorage.getItem("zoo-home-present");}catch{}
        [train,bear,plane].forEach((m,i)=>m.visible=toy===String(i));
        if (saved) return;
        const root = actor.root;
        const events = new AbortController();
        saved = {
            parent: root.parent,
            position: root.position.clone(),
            quaternion: root.quaternion.clone(),
            scale: root.scale.clone(),
            visible: root.visible,
            events,
            tone: R.toneMapping,
        };
        boy.add(root);
        root.position.set(0, 0, 0);
        root.quaternion.identity();
        root.visible = true;
        R.toneMapping = T.NoToneMapping;
        for (const [name, fn] of Object.entries({
            keydown: keyDown,
            keyup: keyUp,
            blur: clearInput,
            mousemove: mouseMove,
        })) {
            window.addEventListener(name, fn, { signal: events.signal });
        }
        document.addEventListener("visibilitychange", clearInput, { signal: events.signal });
        host.hidden = false;
        park.classList.add("in-treehouse");
        W = innerWidth;
        H = innerHeight;
        $("panel").hidden = true;
        $("reset").onclick();
        $("hint").hidden = true;
        for (const person of following) {
            family.add(person);
            family.command(family.guests.get(person.id),"follow");
        }
        refreshFamily();
        if (tv?.video) tv.video.addEventListener("error", videoError, { signal: events.signal });
        sync();
        if (following.length) toast(following.map((g) => g.name).join("、") + "一起进屋了");
        cv.focus({ preventScroll: true });
    }
    function leave() {
        if (!saved) return;
        animals()?.ui.close();
        if (ui.pointerLockElement) document.exitPointerLock();
        saved.events.abort();
        closeFamily();
        wantEveryone = false;
        if (watch) television(false);
        lastWatcher=automaticTV=false;
        family.restore();
        clearInput();
        stand();
        clearTimeout(stamp);
        const root = actor.root;
        saved.parent.add(root);
        root.position.copy(saved.position);
        root.quaternion.copy(saved.quaternion);
        root.scale.copy(saved.scale);
        root.visible = saved.visible;
        R.toneMapping = saved.tone;
        host.hidden = true;
        park.classList.remove("in-treehouse");
        saved = null;
    }
    return {
        enter,
        leave,
        tick,
        familyArrived(person) {
            if (!saved) return;
            if (!$("members").hidden) {
                closeFamily();
                showFamily();
            }
            if (wantEveryone) {
                family.add(person);
                family.command(family.guests.get(person.id), wantEveryone);
            }
        },
        get active() {
            return !!saved;
        },
    };
}
