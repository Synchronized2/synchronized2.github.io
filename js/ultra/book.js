const WIDTH = 3.8;
const LENGTH = 5.35;
const SURFACE = .39;
const COLUMNS = 48;
const ROWS = 16;
const PAPER = "#e9e5da";
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

function printer(THREE, cache) {
    return function print(key, draw, reverse = false) {
        if (cache.has(key)) return cache.get(key);
        const canvas = document.createElement("canvas");
        canvas.width = 720;
        canvas.height = 1014;
        draw(canvas.getContext("2d"), canvas.width, canvas.height);
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        texture.anisotropy = 4;
        if (reverse) {
            texture.repeat.x = -1;
            texture.offset.x = 1;
        }
        cache.set(key, texture);
        return texture;
    };
}

function line(ctx, text, x, y, size, color, style = "500") {
    ctx.font = style + " " + size + 'px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
}

function paragraph(ctx, text, y, color) {
    ctx.font = '28px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = color;
    let row = "";
    for (const char of text) {
        if (ctx.measureText(row + char).width > 562) {
            ctx.fillText(row, 77, y);
            y += 49;
            row = "";
        }
        row += char;
    }
    ctx.fillText(row, 77, y);
}

function coverArt(ctx, w, h) {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#2b3b63");
    gradient.addColorStop(.33, "#111c39");
    gradient.addColorStop(.73, "#0a1227");
    gradient.addColorStop(1, "#303f67");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#99bae4";
    ctx.lineWidth = 2;
    ctx.strokeRect(33, 35, w - 66, h - 70);
    ctx.strokeStyle = "#5a729d";
    ctx.strokeRect(43, 45, w - 86, h - 90);
    for (let i = 0; i < 144; i++) {
        const x = 49 + (i * 397 % 615);
        const y = 51 + (i * 541 % 908);
        ctx.fillStyle = i % 3 ? "#7cb6d841" : "#bfdef567";
        ctx.fillRect(x, y, i % 7 ? 1.3 : 3, 1.6);
    }
    ctx.textAlign = "center";
    line(ctx, "THE LEGEND OF LIGHT", 360, 148, 25, "#9fdcfa", "700");
    line(ctx, "ULTRA HERO", 360, 282, 61, "#f5f0e8", "800");
    line(ctx, "ARCHIVE", 360, 369, 106, "#dce8ff", "800");
    ctx.strokeStyle = "#8eb9e458";
    for (const radius of [99, 125, 153]) {
        ctx.beginPath();
        ctx.ellipse(360, 561, radius * 1.52, radius, -.27, 0, Math.PI * 2);
        ctx.stroke();
    }
    ["#9d96ed", "#ff8a83", "#61e5ec"].forEach((color, i) => {
        const x = 360 + (i - 1) * 121;
        const y = i === 1 ? 543 : 577;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.shadowColor = color;
        ctx.shadowBlur = 24;
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.strokeRect(-28, -28, 56, 56);
        ctx.fillStyle = color;
        ctx.fillRect(-12, -12, 24, 24);
        ctx.restore();
    });
    line(ctx, "奥特曼英雄立体图鉴", 360, 822, 36, "#f2e9d9");
    line(ctx, "TIGA   /   ZERO   /   GINGA", 360, 882, 23, "#93abce");
}

function pageArt(ctx, w, h, chapter, hero, index, side) {
    const left = side === "left";
    const accent = hero?.color || "#54a8de";
    ctx.fillStyle = left ? PAPER : "#111936";
    ctx.fillRect(0, 0, w, h);
    const gutter = ctx.createLinearGradient(0,0,w,0);
    if (left) {
        gutter.addColorStop(0,"#55453c18");
        gutter.addColorStop(.15,"#fff0");
        gutter.addColorStop(.80,"#fff0");
        gutter.addColorStop(1,"#23314c35");
    } else {
        gutter.addColorStop(0,"#0c1124");
        gutter.addColorStop(.6,"#27355a");
        gutter.addColorStop(1,"#161e3c");
    }
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = left ? "#777e8c66" : accent + "77";
    ctx.lineWidth = 2;
    ctx.strokeRect(49, 51, w - 98, h - 102);
    if (!left) {
        ctx.strokeStyle = accent + "42";
        for(let i=0;i<8;i++) {
            ctx.beginPath();
            ctx.ellipse(360, 505, 214+i*12, 180+i*19, -.47, 0, Math.PI*2);
            ctx.stroke();
        }
        line(ctx, chapter.stamp, 76, 921, 27, "#e7edff");
        line(ctx, chapter.label, 76, 104, 22, "#d6eaff", "700");
        return;
    }
    line(ctx, "ULTRA HERO ARCHIVE", 77, 114, 24, "#303d61", "800");
    ctx.fillStyle = accent;
    ctx.fillRect(76, 146, 70, 6);
    line(ctx, hero?.english || chapter.label, 77, 253, 29, "#4e5c77", "700");
    line(ctx, hero?.name || chapter.title, 70, 359, 66, "#1e2b46", "700");
    if (hero) line(ctx, chapter.title, 77, 424, 36, "#4b5174", "600");
    paragraph(ctx, chapter.text, 526, "#33415a");
    const entries = hero ? [...hero.stats.slice(0,2),["代表招式",hero.skill]] : [["收藏索引","迪迦 / 赛罗 / 银河"]];
    entries.forEach(([title, value], i) => {
        ctx.fillStyle = "#575d7550";
        ctx.fillRect(76, 743+i*56, 568, 1);
        line(ctx, title, 77, 779+i*56, 23, "#4c5a73");
        line(ctx, value, 243, 779+i*56, 25, "#1e2b46", "700");
    });
    line(ctx, String(index * 2 + 1).padStart(2, "0"), 610, 934, 25, "#303d61");
}

export function createBook(THREE, chapters, heroes) {
    const root = new THREE.Group();
    const textures = new Map();
    const print = printer(THREE, textures);
    const metal = new THREE.MeshStandardMaterial({color:0x354872,metalness:.67,roughness:.38});
    const silver = new THREE.MeshStandardMaterial({color:0xaab9d9,metalness:.52,roughness:.38});
    const edge = new THREE.MeshStandardMaterial({color:0xd3c9b7,roughness:.84});
    const seam = new THREE.MeshStandardMaterial({color:0xb3a596,roughness:.88});
    const paper = map => new THREE.MeshStandardMaterial({map, roughness:.84});
    function box(parent,w,h,d,x,y,z,material) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
        mesh.position.set(x,y,z);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }
    box(root,.22,.48,LENGTH+.19,0,.134,0,metal);
    for (const z of [-2.24,-1.84,1.84,2.24]) {
        box(root,.26,.5,.077,0,.14,z,silver);
    }
    box(root,WIDTH+.15,.13,LENGTH+.22,WIDTH/2,.015,0,metal);
    box(root,WIDTH-.08,.27,LENGTH-.018,WIDTH/2,.22,0,edge);
    const leftStack = new THREE.Group();
    root.add(leftStack);
    box(leftStack,WIDTH-.08,.22,LENGTH-.025,-WIDTH/2,.24,0,edge);
    for (let i=0;i<15;i++) {
        const y=.095+i*.0182;
        if (i >= 3) box(leftStack,WIDTH-.056,.003,LENGTH-.01,-WIDTH/2,y,0,seam);
        box(root,WIDTH-.056,.003,LENGTH-.01,WIDTH/2,y,0,seam);
    }
    const lid = new THREE.Group();
    lid.position.set(0,.378,0);
    root.add(lid);
    const coverTexture = print("cover", coverArt);
    const coverMaterial = new THREE.MeshStandardMaterial({
        map:coverTexture, emissiveMap:coverTexture, emissive:0x688ac9, emissiveIntensity:.22,
        metalness:.19, roughness:.46
    });
    const front = box(lid,WIDTH+.15,.125,LENGTH+.22,WIDTH/2,.06,0,[
        silver,metal,coverMaterial,metal,metal,metal
    ]);
    for (const z of [-LENGTH/2-.05,LENGTH/2+.05]) {
        box(lid,WIDTH+.1,.045,.04,WIDTH/2,.125,z,silver);
    }
    const pageGeometry = new THREE.PlaneGeometry(WIDTH-.05,LENGTH-.03);
    pageGeometry.rotateX(-Math.PI/2);
    function page(x) {
        const item = new THREE.Mesh(pageGeometry,paper(null));
        item.position.set(x,SURFACE,0);
        item.receiveShadow = true;
        root.add(item);
        return item;
    }
    const left = page(-WIDTH/2);
    const right = page(WIDTH/2);
    const sheet = new THREE.Group();
    root.add(sheet);
    const geometry = new THREE.PlaneGeometry(WIDTH-.05,LENGTH-.03,COLUMNS,ROWS);
    const frontPaper = paper(null);
    const reversePaper = paper(null);
    reversePaper.side = THREE.BackSide;
    for (const material of [frontPaper,reversePaper]) {
        const face = new THREE.Mesh(geometry,material);
        face.frustumCulled = false;
        face.castShadow = face.receiveShadow = true;
        sheet.add(face);
    }
    const sidePositions = new Float32Array(ROWS*18);
    const sideGeometry = new THREE.BufferGeometry();
    sideGeometry.setAttribute("position",new THREE.BufferAttribute(sidePositions,3));
    const foreEdge = new THREE.Mesh(sideGeometry,new THREE.MeshStandardMaterial({
        color:0xc6b6a1,side:THREE.DoubleSide,roughness:.82
    }));
    foreEdge.frustumCulled = false;
    sheet.add(foreEdge);

    function artwork(index, side, reverse = false) {
        const chapter = chapters[index];
        return print([index,side,reverse].join("-"), (ctx,w,h) =>
            pageArt(ctx,w,h,chapter,heroes[chapter.hero],index,side),reverse);
    }
    function setMap(meshMaterial, map) {
        if (!meshMaterial.map) meshMaterial.needsUpdate = true;
        meshMaterial.map = map;
    }
    function trimTextures() {
        const active = new Set([coverTexture,left.material.map,right.material.map,frontPaper.map,reversePaper.map]);
        for (const [key,texture] of textures) {
            if (textures.size <= 10) break;
            if (active.has(texture)) continue;
            texture.dispose();
            textures.delete(key);
        }
    }
    function spread(index) {
        setMap(left.material, artwork(index,"left"));
        setMap(right.material, artwork(index,"right"));
        sheet.visible = false;
        trimTextures();
    }
    function opening(amount) {
        lid.rotation.z = Math.PI * amount;
        left.visible = leftStack.visible = amount > .94;
        right.visible = amount > .025;
    }
    function start(from,to) {
        const forward = to > from;
        const a = forward ? from : to;
        const b = forward ? to : from;
        setMap(left.material, artwork(a,"left"));
        setMap(right.material, artwork(b,"right"));
        setMap(frontPaper, artwork(a,"right"));
        setMap(reversePaper, artwork(b,"left",true));
        sheet.visible = true;
        trimTextures();
    }
    function bend(progress, corner = 0) {
        const pos = geometry.attributes.position;
        const lift = Math.sin(Math.PI * progress);
        const angle = Math.PI * progress;
        for(let row=0;row<=ROWS;row++) {
            const v = row / ROWS;
            const bias = (v-.5)*corner;
            for(let column=0;column<=COLUMNS;column++) {
                const u = column / COLUMNS;
                const curve = angle + lift * ((u-.38)*.94 + bias*.52);
                const distance = u * (WIDTH-.05);
                const x = Math.cos(curve)*distance + .031*Math.cos(angle);
                const y = SURFACE+.024 + Math.sin(curve)*distance + lift*u*(.08 + bias*.12);
                const z = (v-.5)*(LENGTH-.03) + lift*.095*u*u*corner;
                pos.setXYZ(row*(COLUMNS+1)+column,x,y,z);
            }
        }
        for(let row=0;row<ROWS;row++) {
            const a=(row+1)*(COLUMNS+1)-1;
            const b=a+COLUMNS+1;
            const ax=pos.getX(a), ay=pos.getY(a), az=pos.getZ(a);
            const bx=pos.getX(b), by=pos.getY(b), bz=pos.getZ(b);
            sidePositions.set([ax,ay,az,bx,by,bz,ax,ay-.012,az,bx,by,bz,bx,by-.012,bz,ax,ay-.012,az],row*18);
        }
        sideGeometry.attributes.position.needsUpdate = true;
        sideGeometry.computeVertexNormals();
        pos.needsUpdate = true;
        geometry.computeVertexNormals();
    }
    spread(0);
    opening(0);
    return {root,cover:front,coverMaterial,left,right,spread,opening,start,bend,surface:SURFACE};
}
