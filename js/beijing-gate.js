const T = window.THREE;
const tau = Math.PI * 2;
const radians = Math.PI / 180;

// Simplified longitude/latitude contours for the raised brass relief.
const coasts = [
    [[-168,66],[-163,57],[-151,61],[-135,57],[-124,48],[-124,38],[-113,28],[-106,21],
        [-95,16],[-84,10],[-78,8],[-84,17],[-89,21],[-95,18],[-99,24],[-94,29],[-84,30],
        [-81,25],[-80,32],[-74,40],[-65,46],[-53,49],[-61,60],[-72,62],[-77,54],[-88,57],
        [-90,65],[-101,70],[-120,69],[-135,72],[-155,71]],
    [[-80,9],[-69,12],[-58,6],[-50,0],[-36,-6],[-39,-17],[-48,-25],[-58,-36],[-66,-46],
        [-65,-54],[-73,-52],[-71,-37],[-70,-20],[-77,-12],[-81,-4]],
    [[-54,60],[-43,61],[-23,72],[-18,80],[-38,83],[-65,80],[-72,76],[-55,70]],
    [[-17,16],[-11,28],[0,36],[12,37],[20,32],[31,31],[37,20],[43,12],[51,12],[47,4],
        [42,-1],[39,-11],[40,-16],[33,-26],[27,-34],[18,-35],[12,-20],[13,-8],[9,4],[1,6],[-10,5]],
    [[-9,37],[-9,44],[-1,44],[-5,49],[5,52],[11,55],[22,58],[30,63],[21,66],[12,57],
        [5,58],[7,64],[20,71],[34,70],[47,67],[65,70],[82,73],[101,76],[120,72],[136,73],
        [160,69],[178,67],[166,60],[162,53],[155,51],[157,61],[141,59],[135,54],[140,50],
        [131,42],[129,35],[125,37],[124,41],[118,38],[122,31],[117,24],[109,21],[106,12],
        [102,11],[104,2],[100,4],[97,16],[91,22],[86,21],[78,8],[72,19],[67,24],[60,25],
        [51,29],[56,23],[52,16],[44,13],[39,22],[34,31],[34,36],[26,37],[28,42],[23,40],
        [23,36],[16,44],[12,45],[17,39],[14,38],[8,44],[3,43],[0,38]],
    [[112,-23],[120,-18],[129,-15],[134,-12],[140,-16],[144,-11],[153,-24],[152,-32],
        [146,-39],[139,-35],[132,-32],[124,-34],[116,-35]],
    [[130,32],[136,37],[141,43],[145,44],[142,39],[139,35],[132,31]],
    [[-6,50],[1,51],[-1,56],[-4,59],[-6,55]],
    [[47,-25],[50,-15],[48,-13],[44,-20],[44,-24]],
    [[95,6],[101,3],[106,-5],[114,-7],[105,-7]],
    [[109,2],[118,7],[119,0],[115,-4],[110,-2]],
    [[131,-2],[141,-2],[151,-7],[146,-10],[140,-6],[135,-6]],
    [[166,-46],[173,-40],[178,-36],[177,-40],[169,-47]]
];

function continents() {
    const positions = [], normals = [], colors = [];
    const top = new T.Color(0xffcc54), edge = new T.Color(0xbd6c22);
    const point = ([lon, lat], radius) => {
        const a = lon * radians, b = lat * radians;
        return new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(radius);
    };
    const length = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
    const half = (a,b) => [(a[0]+b[0])/2, (a[1]+b[1])/2];
    function face(a,b,c,color) {
        const normal = T.Triangle.getNormal(a,b,c,new T.Vector3());
        for (const p of [a,b,c]) {
            positions.push(p.x,p.y,p.z);
            normals.push(normal.x,normal.y,normal.z);
            colors.push(color.r,color.g,color.b);
        }
    }
    // Bisect long edges in map space so the metal plates follow the sphere.
    function cap(a,b,c) {
        const ab = length(a,b), bc = length(b,c), ca = length(c,a);
        const longest = Math.max(ab,bc,ca);
        if (longest <= 11) return face(point(a,1.026),point(b,1.026),point(c,1.026),top);
        if (bc === longest) [a,b,c] = [b,c,a];
        else if (ca === longest) [a,b,c] = [c,a,b];
        const mid = half(a,b);
        cap(a,mid,c);
        cap(mid,b,c);
    }
    function coast(a,b) {
        if (length(a,b)>11) {
            const mid = half(a,b);
            coast(a,mid);
            coast(mid,b);
            return;
        }
        const u = point(a,1.026), v = point(b,1.026), x = point(a,.993), y = point(b,.993);
        face(u,x,y,edge);
        face(u,y,v,edge);
    }
    for (const region of coasts) {
        const contour = region.map(p => new T.Vector2(...p));
        for (const [i,j,k] of T.ShapeUtils.triangulateShape(contour,[])) cap(region[i],region[j],region[k]);
        const ordered = T.ShapeUtils.isClockWise(contour) ? region.slice().reverse() : region;
        ordered.forEach((p,i) => coast(p,ordered[(i+1)%ordered.length]));
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    return geo;
}

// Hand-lettered capitals. Extrude them together, then bend the whole line
// round the equator. The face stays bright while the bevel picks up the sun.
function lettering() {
    const outlines = [
        [[0,1],[.22,1],[.22,.35],[.26,.24],[.33,.2],[.47,.2],[.54,.24],[.58,.35],[.58,1],
            [.8,1],[.8,.32],[.76,.16],[.65,.05],[.49,0],[.31,0],[.15,.05],[.04,.16],[0,.32]],
        [[0,0],[0,1],[.23,1],[.59,.39],[.59,1],[.8,1],[.8,0],[.58,0],[.21,.61],[.21,0]],
        [[0,0],[0,1],[.23,1],[.23,0]],
        [[0,1],[.24,1],[.44,.29],[.64,1],[.88,1],[.56,0],[.32,0]],
        [[0,0],[0,1],[.71,1],[.71,.8],[.22,.8],[.22,.61],[.64,.61],[.64,.41],[.22,.41],
            [.22,.2],[.71,.2],[.71,0]],
        [[0,0],[0,1],[.51,1],[.66,.96],[.75,.86],[.78,.69],[.74,.53],[.6,.4],[.82,0],
            [.56,0],[.37,.36],[.22,.36],[.22,0]],
        [[0,.26],[.22,.28],[.27,.21],[.37,.18],[.49,.2],[.55,.24],[.55,.32],[.48,.37],
            [.17,.46],[.05,.55],[.01,.7],[.05,.85],[.17,.96],[.35,1],[.56,.98],[.69,.91],
            [.77,.75],[.55,.72],[.49,.79],[.34,.82],[.23,.78],[.22,.71],[.26,.65],[.58,.56],
            [.71,.49],[.78,.39],[.78,.22],[.7,.09],[.55,.02],[.35,0],[.17,.03],[.05,.12]],
        [[0,0],[.33,1],[.58,1],[.91,0],[.67,0],[.61,.19],[.29,.19],[.23,0]],
        [[0,1],[.22,1],[.22,.2],[.68,.2],[.68,0],[0,0]]
    ];
    const holes = {
        5: [[.22,.8],[.48,.8],[.55,.76],[.55,.62],[.48,.56],[.22,.56]],
        7: [[.35,.38],[.55,.38],[.45,.74]]
    };
    const gap = .119;
    const widths = outlines.map(path => Math.max(...path.map(p => p[0])));
    let left = -(widths.reduce((a,b) => a+b,0) + gap*(widths.length-1))/2;
    const shapes = outlines.map((shape,i) => {
        const path = points => points.map(([x,y]) => new T.Vector2(x+left,y-.5));
        const letter = new T.Shape(path(shape));
        if (holes[i]) letter.holes.push(new T.Path(path(holes[i]).reverse()));
        left += widths[i]+gap;
        return letter;
    });
    const geometry = new T.ExtrudeGeometry(shapes,{depth:.29,bevelThickness:.032,bevelSize:.025,bevelSegments:1});
    geometry.clearGroups();
    const attr = geometry.attributes.position, colors = [];
    const ivory = new T.Color(0xfff9e5), gold = new T.Color(0xe8a13b), shadow = new T.Color(0x122b55);
    for (let i=0; i<attr.count; i++) {
        const angle = attr.getX(i)*.177, y = attr.getY(i), z = attr.getZ(i);
        const r = 1.84 + z*.275;
        attr.setXYZ(i, Math.sin(angle)*r, y*.33, Math.cos(angle)*r-.80);
        const color = z>.31 ? ivory : z>.19 ? gold : shadow;
        colors.push(color.r,color.g,color.b);
    }
    geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
}

function blueEnamel() {
    const surface = document.createElement("canvas");
    surface.width = 1024;
    surface.height = 512;
    const ctx = surface.getContext("2d");
    const ocean = ctx.createLinearGradient(0,0,0,512);
    ocean.addColorStop(0,"#0656ae");
    ocean.addColorStop(.27,"#148bdf");
    ocean.addColorStop(.5,"#08479e");
    ocean.addColorStop(.78,"#147cc4");
    ocean.addColorStop(1,"#123673");
    ctx.fillStyle = ocean;
    ctx.fillRect(0,0,1024,512);
    for (const dy of [1,0]) {
        ctx.beginPath();
        for(let i=0; i<=24; i++) {
            const x = i*1024/24 + dy;
            ctx.moveTo(x,0);
            ctx.lineTo(x,512);
            if (i>0 && i<12) {
                ctx.moveTo(0,x);
                ctx.lineTo(1024,x);
            }
        }
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = dy ? "#123578" : "#75cdfd";
        ctx.stroke();
    }
    const map = new T.CanvasTexture(surface);
    map.encoding = T.sRGBEncoding;
    map.wrapS = T.RepeatWrapping;
    return new T.MeshPhongMaterial({map, specular:0x9aecff, shininess:42, emissive:0x021f48});
}

function buildGlobe(parent,kit) {
    const mount = kit.group(parent,0,5.41,0);
    mount.scale.setScalar(3.62);
    const earth = kit.group(mount);
    const ocean = new T.Mesh(new T.SphereGeometry(1,72,36),blueEnamel());
    ocean.castShadow = true;
    const plates = new T.Mesh(continents(),new T.MeshPhongMaterial({
        vertexColors:true, specular:0xffcc86, shininess:24, emissive:0x342006
    }));
    earth.add(ocean,plates);
    const letteringMesh = new T.Mesh(lettering(),new T.MeshPhongMaterial({
        vertexColors:true, specular:0xfacc98, shininess:15, emissive:0x100a08
    }));
    const reverse = letteringMesh.clone();
    reverse.rotation.y = Math.PI;
    mount.add(letteringMesh,reverse);
    return seconds => { earth.rotation.y = -1.74 + seconds*.115; };
}

const cream = 0xffe6b5, stone = 0xe6b576, white = 0xfff5d6, copper = 0xaf592b;
const gold = 0xf6ad38, aqua = 0x177b82, glass = 0x144159, slate = 0x194a60;

function archway(parent,kit) {
    const {group,box,cyl,ball,sign,glow} = kit;
    const gate = group(parent,0,0,-12);
    const lamp = glow(0xffdc8a);

    // Stepped piers with bronze fluting and a sunburst above each window.
    function pier(x,scale) {
        const p = group(gate,x,0,0);
        p.scale.setScalar(scale);
        box(p,cream,0,4.65,0,2.33,9.3,2.34);
        for (const [y,w,h,c] of [
            [.17,2.74,.34,copper],[.51,2.64,.38,stone],[.85,2.52,.31,white],
            [1.08,2.6,.14,gold],[3.37,2.44,.19,stone],[3.56,2.54,.14,white],
            [8.34,2.42,.15,stone],[8.58,2.67,.3,white],[8.8,2.79,.14,copper],
            [8.97,2.89,.21,cream],[9.19,2.69,.22,gold],[9.56,2.17,.58,cream],
            [9.94,2.35,.18,copper],[10.18,1.71,.34,stone],[10.38,1.93,.1,white]
        ]) box(p,c,0,y,0,w,h,w);
        for (const side of [-1,1]) {
            const front = group(p);
            if (side<0) front.rotation.y = Math.PI;
            for (const u of [-1,1]) {
                box(front,stone,u*.99,4.78,1.18,.27,7.24,.22);
                box(front,white,u*.95,4.78,1.3,.13,7.26,.12);
            }
            box(front,copper,0,5.97,1.18,1.48,4.1,.11);
            box(front,aqua,0,5.97,1.25,1.31,3.91,.06);
            for (let i=-2;i<=2;i++) {
                const h = 2.42-Math.abs(i)*.28;
                box(front,i%2 ? lamp : gold,i*.235,4.21+h/2,1.31,.1,h,.09);
            }
            for (let i=-3;i<=3;i++) {
                const angle = i*.32;
                box(front,gold,Math.sin(angle)*.32,6.94+Math.cos(angle)*.33,1.31,.059,.55,.07)
                    .rotation.z = -angle;
            }
            ball(front,lamp,0,6.94,1.33,.245,.245,.1);
            box(front,copper,0,2.2,1.22,.64,1.56,.13);
            box(front,lamp,0,2.2,1.33,.45,1.33,.14);
            box(front,aqua,0,9.56,1.105,1.84,.37,.05);
        }
        cyl(p,aqua,0,10.78,0,.59,1.36,.74,4).rotation.y = Math.PI/4;
        cyl(p,gold,0,11.24,0,.46,.62,.19,12);
        ball(p,gold,0,11.6,0,.36);
        cyl(p,copper,0,12.02,0,.025,.092,.46,10);
    }
    for (const s of [-1,1]) {
        pier(s*5.38,1);
        pier(s*13.69,.69);
        const wing = group(gate,s*9.76,0,0);
        box(wing,stone,0,2.17,0,6.41,4.34,1.74);
        for (const [y,h,d,c] of [
            [.25,.5,2.1,copper],[.76,.55,2.02,cream],[1.13,.12,2.25,white],
            [3.46,.25,2.21,white],[3.7,.22,2.53,aqua],[3.87,.19,2.62,gold],
            [4.07,.24,2.22,cream],[4.35,.15,2.38,white]
        ]) box(wing,c,0,y,0,6.43,h,d);
        for (const x of [-2,0,2]) {
            box(wing,glass,x,2.22,0,1.69,2.02,1.78);
            box(wing,aqua,x,2.86,0,1.65,.42,1.81);
            box(wing,gold,x,2.61,0,1.67,.064,1.85);
            box(wing,copper,x,2.2,0,.07,2,1.86);
            for (const u of [-1,1]) {
                box(wing,white,x+.91*u,2.21,0,.11,2.1,2.02);
                ball(wing,lamp,x,3.46,u*1.1,.105);
            }
        }
    }

    const opening = new T.Shape();
    opening.moveTo(-4.29,8.55);
    opening.lineTo(-4.29,3.72);
    opening.bezierCurveTo(-4.29,7.54,4.29,7.54,4.29,3.72);
    opening.lineTo(4.29,8.55);
    opening.closePath();
    const lintel = new T.Mesh(new T.ExtrudeGeometry(opening,{depth:1.96,bevelEnabled:false,curveSegments:28}),
        new T.MeshLambertMaterial({color:cream}));
    lintel.position.z = -.98;
    lintel.castShadow = lintel.receiveShadow = true;
    gate.add(lintel);
    for (const [h,w,d,c] of [[8.42,.21,2.06,stone],[8.59,.14,2.32,copper],[8.78,.26,2.43,white],
        [9.03,.24,2,gold],[9.22,.15,2.14,white]]) box(gate,c,0,h,0,8.62,w,d);
    for (const side of [-1,1]) {
        const front = group(gate);
        if (side<0) front.rotation.y = Math.PI;
        const curve = new T.CubicBezierCurve(
            new T.Vector2(-4.29,3.72),new T.Vector2(-4.29,7.54),
            new T.Vector2(4.29,7.54),new T.Vector2(4.29,3.72)
        );
        for (let i=0;i<25;i++) {
            const a = curve.getPoint(i/25), b = curve.getPoint((i+1)/25);
            const t = Math.atan2(b.y-a.y,b.x-a.x);
            const x = (a.x+b.x)/2, y = (a.y+b.y)/2;
            box(front,i%2 ? stone : white,x-.12*Math.sin(t),y+.12*Math.cos(t),1.01,
                a.distanceTo(b)+.02,.32,.23).rotation.z = t;
            box(front,gold,x,y,1.15,a.distanceTo(b)+.02,.081,.07).rotation.z = t;
            if (i%2===0) ball(front,lamp,x,y,1.2,.068);
        }
        box(front,copper,0,7.58,1.05,8.42,1.52,.25);
        box(front,gold,0,7.58,1.18,8.31,1.44,.11);
        sign(front,"北 京 环 球 影 城",0,7.8,1.256,8.16,.89,"#123753","#fff1bd");
        sign(front,"UNIVERSAL STUDIOS BEIJING",0,7.13,1.256,8.16,.46,"#123753","#ffd77a");
        for (let i=-9;i<=9;i++) ball(front,lamp,i*.424,8.75,1.23,.075);
    }
}

function fountain(parent,kit) {
    const {cyl,box,glow} = kit;
    const light = glow(0xa3f6ff);
    // The copper and stone lips follow the pool, without obscuring the water.
    for (const [base,top,y,h,c] of [
        [6,6,.095,.19,stone],[5.99,5.91,.23,.09,white],[5.78,5.75,.34,.14,slate],
        [5.8,5.8,.46,.11,gold],[5.64,5.64,.57,.12,aqua],[5.5,5.5,.64,.06,0x42bec5],
        [2.04,1.89,.83,.4,slate],[1.93,1.95,1.08,.12,gold],[1.68,1.35,1.31,.38,aqua],
        [1.49,1.58,1.56,.12,gold],[1.16,.69,1.88,.62,slate]
    ]) cyl(parent,c,0,y,0,top,base,h,64);

    for(let i=0;i<48;i++) {
        const a = i*tau/48;
        const at = (c,r,y,w,h,d) => {
            box(parent,c,r*Math.sin(a),y,r*Math.cos(a),w,h,d).rotation.y = a;
        };
        at(i%2 ? cream : white,5.53,.71,.728,.18,.43);
        at(i%3 ? gold : light,5.735,.56,.36,.06,.04);
    }
    const spray = new T.BufferGeometry();
    const drops = [], jets = [];
    // Equal launch intervals keep droplets denser at the crest of each jet.
    for (let i=0; i<24; i++) {
        const a = i*tau/24;
        const x = Math.sin(a), z = Math.cos(a);
        cyl(parent,gold,x*5.08,.7,z*5.08,.081,.114,.15,8);
        for (let j=0; j<48; j++) {
            const phase = j/48;
            drops.push(x,phase,z);
            jets.push(i%2,Math.sin(337*i+j*6.13),Math.cos(89*i+j*1.4));
        }
    }
    spray.setAttribute("position",new T.Float32BufferAttribute(drops,3));
    spray.setAttribute("jet",new T.Float32BufferAttribute(jets,3));
    spray.boundingSphere = new T.Sphere(new T.Vector3(0,1.5,0),5.5);
    const clock = {value:0};
    const water = new T.ShaderMaterial({
        uniforms:{clock}, depthWrite:false, transparent:true,
        vertexShader: /* glsl */ `
            uniform float clock;
            attribute vec3 jet;
            varying float alpha;
            void main() {
                float t = fract(position.y + clock * (1.11 + .26 * jet.x));
                float peak = 1.32 - .54 * jet.x + .28 * sin(clock * 2.2 + 2.75 * position.x);
                float height = .77 - t * .12 + peak * 4. * t * (1.-t);
                vec2 p = position.xz * (5.08 - t * (2.49 - jet.x)) + jet.yz * (.026 + .093*t*t);
                vec4 eye = modelViewMatrix * vec4(p.x,height,p.y,1.);
                gl_Position = projectionMatrix * eye;
                gl_PointSize = clamp(76. / -eye.z,1.,10.);
                alpha = .88 - .43*t;
            }
        `,
        fragmentShader: /* glsl */ `
            varying float alpha;
            void main() {
                float d = length(gl_PointCoord - .5);
                gl_FragColor = vec4(.53,.95,1.,alpha * (1. - smoothstep(.25,.5,d)));
                #include <encodings_fragment>
            }
        `
    });
    const mist = new T.Points(spray,water);
    parent.add(mist);
    return seconds => { clock.value = seconds; };
}

export function buildGate(parent,kit) {
    archway(parent,kit);
    const spray = fountain(parent,kit);
    kit.batch(parent);
    const spin = buildGlobe(parent,kit);
    spin(0);
    return seconds => {
        spin(seconds);
        spray(seconds);
    };
}
