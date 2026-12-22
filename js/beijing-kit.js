const T = window.THREE;
const cube = new T.BoxGeometry();
const sphere = new T.IcosahedronGeometry(1, 1);
const columns = new Map();
const materials = new Map();
const lights = new Map();
const yAxis = new T.Vector3(0, 1, 0);

function material(color) {
    if (color.isMaterial) return color;
    if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }));
    return materials.get(color);
}

function glow(color) {
    if (!lights.has(color)) lights.set(color, new T.MeshBasicMaterial({ color }));
    return lights.get(color);
}

function place(parent, object, x, y, z) {
    parent.add(object);
    object.position.set(x, y, z);
    return object;
}

function group(parent, x = 0, y = 0, z = 0) {
    return place(parent, new T.Group(), x, y, z);
}

function part(parent, geometry, color, x, y, z, w, h, d) {
    const mesh = new T.Mesh(geometry, material(color));
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    return place(parent, mesh, x, y, z);
}

function box(parent, color, x, y, z, w, h, d) {
    return part(parent, cube, color, x, y, z, w, h, d);
}

function ball(parent, color, x, y, z, rx, ry = rx, rz = rx) {
    return part(parent, sphere, color, x, y, z, rx, ry, rz);
}

function cyl(parent, color, x, y, z, top, bottom, height, segments = 12) {
    const radius = Math.max(top, bottom);
    const key = [top / radius, bottom / radius, segments].join("/");
    if (!columns.has(key)) columns.set(key, new T.CylinderGeometry(top / radius, bottom / radius, 1, segments));
    return part(parent, columns.get(key), color, x, y, z, radius, height, radius);
}

function beam(parent, color, start, end, radius, segments = 6) {
    const a = new T.Vector3(...start);
    const b = new T.Vector3(...end);
    const mid = a.clone().lerp(b, .5);
    const rod = cyl(parent, color, mid.x, mid.y, mid.z, radius, radius, a.distanceTo(b), segments);
    rod.quaternion.setFromUnitVectors(yAxis, b.sub(a).normalize());
    return rod;
}

function sign(parent, text, x, y, z, width, height, bg = "#193b52", fg = "#ffedbc") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.max(48, Math.round(512 * height / width));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, canvas.height);
    ctx.strokeStyle = ctx.fillStyle = fg;
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 502, canvas.height - 10);
    ctx.font = 'bold ' + Math.round(canvas.height * .59) + 'px "Microsoft YaHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, canvas.height * .53, 474);
    const map = new T.CanvasTexture(canvas);
    map.encoding = T.sRGBEncoding;
    map.anisotropy = 4;
    return place(parent, new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map })), x, y, z);
}

// Bake each rigid assembly in its own local frame. Textured signs and moving
// children stay attached to their original parents, including nested pivots.
const lit = new T.MeshLambertMaterial({ vertexColors: true });
const unlit = new T.MeshBasicMaterial({ vertexColors: true });
function batch(root) {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    const bins = new Map();
    function collect(object) {
        if (object.userData.dynamic || !object.visible) return;
        const m = object.material;
        if (object.isMesh && !object.isInstancedMesh && (m.isMeshLambertMaterial || m.isMeshBasicMaterial) &&
            !m.map && !m.transparent && !m.vertexColors && m.side === T.FrontSide && !m.emissive?.getHex()) {
            const key = m.isMeshBasicMaterial ? unlit : lit;
            if (!bins.has(key)) bins.set(key, []);
            bins.get(key).push(object);
        }
        object.children.forEach(collect);
    }
    root.children.forEach(collect);
    const v = new T.Vector3(), matrix = new T.Matrix4(), normalMatrix = new T.Matrix3();
    for (const [mat, meshes] of bins) {
        let size = 0, count = 0;
        for (const { geometry: geo } of meshes) {
            size += geo.attributes.position.count;
            count += geo.index?.count ?? geo.attributes.position.count;
        }
        const pos = new Float32Array(size * 3), norm = new Float32Array(size * 3);
        const colors = new Float32Array(size * 3);
        const indices = size > 65535 ? new Uint32Array(count) : new Uint16Array(count);
        let offset = 0, cursor = 0;
        for (const mesh of meshes) {
            const { attributes: { position, normal }, index } = mesh.geometry;
            matrix.multiplyMatrices(inverse, mesh.matrixWorld);
            normalMatrix.getNormalMatrix(matrix);
            for (let i = 0; i < position.count; i++) {
                const j = (offset + i) * 3;
                v.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(pos, j);
                if (normal) v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(norm, j);
                mesh.material.color.toArray(colors, j);
            }
            const mirrored = matrix.determinant() < 0;
            for (let i = 0; i < (index?.count ?? position.count); i++) {
                const j = mirrored ? i + 2 - 2 * (i % 3) : i;
                indices[cursor++] = offset + (index ? index.getX(j) : j);
            }
            offset += position.count;
            mesh.removeFromParent();
        }
        const geometry = new T.BufferGeometry();
        geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
        geometry.setAttribute("normal", new T.BufferAttribute(norm, 3));
        geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
        geometry.setIndex(new T.BufferAttribute(indices, 1));
        const mesh = new T.Mesh(geometry, mat);
        mesh.castShadow = mesh.receiveShadow = mat === lit;
        root.add(mesh);
    }
    return root;
}

export const kit = { group, box, cyl, ball, beam, glow, sign, batch };
