// Hand-built scenery for Stonebridge. All dimensions are in world units.
const T = window.THREE;
const tau = Math.PI * 2;
const teal = 0x216261, ink = 0x203c45, peach = 0xea7462, honey = 0xe9ac42, cream = 0xffedc9;
const vector = ([x,y,z]) => new T.Vector3(x,y,z);

function turned(profile, steps = 24) {
    return new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), steps);
}

// Variation in the silhouette and baked-in occlusion keep the forest legible from the air.
export function crownGeometry(pine = false) {
    const geometry = pine
        ? turned([[0,-.60],[.62,-.59],[.94,-.48],[.82,-.27],[.58,-.04],[.45,.19],[.25,.45],[0,.78]], 14)
        : new T.SphereGeometry(1, 14, 9);
    const vertices = geometry.attributes.position;
    const shades = [];
    for (let i = 0; i < vertices.count; i++) {
        const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
        const angle = Math.atan2(z, x);
        // A gentle three-lobed silhouette reads as foliage from every camera
        // angle, while keeping one shared buffer for all trees.
        const lobes = pine ? 1 : 1 + .075 * Math.sin(angle * 3 + .45) + .035 * Math.sin(angle * 7);
        const skirt = !pine && y < -.23 ? .88 + (y + .23) * .10 : 1;
        const r = (1 + .094*Math.sin(x*6+z*3)*Math.cos(y*7) + .036*Math.cos(z*12-x*5)) * lobes * skirt;
        vertices.setXYZ(i, x*r, y * (pine ? 1 : 1.04) + .06*Math.sin(z*8+x*6), z*r);
        const shade = (.69 + y*.34) * (.94 + .06*Math.sin(x*5-z*9));
        shades.push(shade*(1+y*.18), shade, shade*(1-y*.22));
    }
    geometry.setAttribute("color",new T.Float32BufferAttribute(shades,3));
    geometry.computeVertexNormals();
    return geometry;
}

// Three r149 culls against geometry.boundingSphere. Give each static group its
// own local bounds, sharing the original GPU buffers across all groups.
export function boundInstances(set) {
    const source = set.geometry;
    if (!source.boundingBox) source.computeBoundingBox();
    const bounds = new T.Box3(), box = new T.Box3(), matrix = new T.Matrix4();
    for (let i = 0; i < set.count; i++) {
        set.getMatrixAt(i, matrix);
        bounds.union(box.copy(source.boundingBox).applyMatrix4(matrix));
    }
    const geometry = new T.BufferGeometry();
    geometry.index = source.index;
    geometry.attributes = source.attributes;
    geometry.groups = source.groups;
    geometry.boundingBox = bounds;
    geometry.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    set.geometry = geometry;
    set.frustumCulled = true;
}

// Fold repeated solid parts
// into one draw per primitive and shadow mode, in their own local coordinate frame.
export function instanceParts(root) {
    const batches = new Map();
    for (const node of root.children) {
        if (!node.isMesh || node.isInstancedMesh || node.children.length || !node.userData.solid ||
            node.scale.x*node.scale.y*node.scale.z < 0) continue;
        const key = node.geometry.id + "/" + node.castShadow;
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key).push(node);
    }
    for (const list of batches.values()) {
        if (list.length < 3) continue;
        const first = list[0];
        const material = first.material.clone();
        material.color.set(0xffffff);
        const set = new T.InstancedMesh(first.geometry, material, list.length);
        set.castShadow = first.castShadow;
        set.receiveShadow = true;
        list.forEach((node,i) => {
            node.updateMatrix();
            set.setMatrixAt(i,node.matrix);
            set.setColorAt(i,node.material.color);
            root.remove(node);
        });
        boundInstances(set);
        root.add(set);
    }
}

function craft(parent, kit) {
    const {mesh, bar} = kit;
    const part = (shape, color, x,y,z, sx,sy,sz, cast = false) =>
        mesh(parent,shape,color,x,y,z,sx,sy,sz,cast);
    const ball = (color,x,y,z,w,h=w,d=w) => part("bud",color,x,y,z,w,h,d);
    const beam = (color,x,y,z,w,h,d,cast) => part("box",color,x,y,z,w,h,d,cast);
    const link = (a,b,r,c) => bar(parent,a,b,r,c);
    const pipe = (points,r,c) => {
        const curve = new T.CatmullRomCurve3(points.map(vector));
        return part(new T.TubeGeometry(curve, points.length*3, r, 6), c, 0,0,0,1,1,1);
    };
    return {part,ball,beam,link,pipe};
}

function garland(parent,kit,start,end,drop,count,size) {
    const {link,part,ball} = craft(parent,kit);
    const colors = [peach,0xffc452,0x57bcaa,cream,0xd66574];
    const triangle = new T.ShapeGeometry(new T.Shape([
        new T.Vector2(-.5,0),new T.Vector2(0,-1),new T.Vector2(.5,0)
    ]));
    const dx=end[0]-start[0], dz=end[2]-start[2];
    const at = t => [start[0]+dx*t, start[1]+(end[1]-start[1])*t-Math.sin(Math.PI*t)*drop, start[2]+dz*t];
    for (let i=0;i<count;i++) {
        const a=at(i/count), b=at((i+1)/count);
        link(a,b,.014,0x855437);
        const pin=at((i+.5)/count);
        const flag = part(triangle,colors[i%colors.length],...pin,size,size*1.19,1);
        flag.rotation.set(.14*Math.sin(i*5),-Math.atan2(dz,dx),Math.atan2(b[1]-a[1],Math.hypot(dx,dz)/count),"YXZ");
        ball(honey,...a,.026);
    }
}

function flowerBox(parent,kit,x,y,z,width) {
    const {beam,ball} = craft(parent,kit);
    beam(0xba5d42,x,y,z,width,.24,.32,true);
    beam(0xf69e65,x,y+.11,z,width+.055,.065,.36);
    for(let i=0;i<10;i++) {
        const u=x+width*(i/10-.45);
        ball(i%2?0x225841:0x58853d,u,y+.19,z+.04,.16,.13,.17);
        const h=y+.25+Math.sin(i*1.7)*.11;
        const tint=[0xff685c,0xffad9f,0xffdb76,cream][i%4];
        for(let j=0;j<5;j++) ball(tint,u+.061*Math.sin(tau*j/5),h+.061*Math.cos(tau*j/5),z+.176,.05,.057,.044);
        ball(honey,u,h,z+.21,.04);
    }
}

function spire(parent,kit,x,z,r,height,glowing,roofColor) {
    const {part,ball,link,beam} = craft(parent,kit);
    part("cylinder",0xffc7a0,x,height/2,z,r,height,r,true);
    for(const [at,scale,h,color] of [[.27,1.08,.5,0xb77558],[.63,1.11,.12,cream],
        [height-2.32,1.03,.14,cream],[height-.52,1.07,.16,0xba6655],[height-.33,1.11,.21,cream],
        [height-.16,1.16,.1,honey]]) part("cylinder",color,x,at,z,r*scale,h,r*scale);
    for(let i=0;i<10;i++){
        const a=i*tau/10, dx=Math.sin(a), dz=Math.cos(a);
        beam(cream,x+dx*r,height-.69,z+dz*r,r*.19,.4,.17).rotation.y=a;
        if(i%2) continue;
        const inset=(color,w,h,d,shift)=>ball(color,x+dx*(r+shift),height-1.57,z+dz*(r+shift),w*r,h,d);
        inset(0xa76551,.245,.61,.093,-.01).rotation.y=a;
        inset(ink,.188,.54,.071,.033).rotation.y=a;
        inset(glowing,.13,.44,.044,.076).rotation.y=a;
        link([x+dx*(r+.13),height-1.93,z+dz*(r+.13)],[x+dx*(r+.13),height-1.19,z+dz*(r+.13)],.019,ink);
    }
    const top = turned([[0,0],[1.34,0],[1.36,.12],[1.16,.33],[.93,.88],[.72,1.47],[.46,2.35],[.17,3.11],[.028,3.7]]);
    part(top,roofColor,x,height,z,r,r,r,true);
    for (const [alt,rad] of [[.105,1.36],[.36,1.16],[.89,.945],[1.5,.745],[2.35,.48],[3.08,.2]]) {
        part("cylinder",alt===.105?honey:teal,x,height+alt*r,z,rad*r,.074,rad*r);
    }
    const apex=height+3.69*r;
    link([x,apex-.14,z],[x,apex+.91,z],.034,honey);
    ball(honey,x,apex,z,.16,.21,.16);
    ball(honey,x,apex+.9,z,.064);
    const pennant=new T.Shape();
    pennant.moveTo(0,0);
    pennant.bezierCurveTo(.33,.17,.62,-.13,1.18,.02);
    pennant.lineTo(.88,-.22);
    pennant.lineTo(1.11,-.41);
    pennant.bezierCurveTo(.56,-.56,.48,-.24,0,-.41);
    part(new T.ExtrudeGeometry(pennant,{depth:.027,bevelEnabled:false}),peach,x,apex+.8,z,r,r,1);
}

export function castleGarden(castle,kit,glowing,archWindow) {
    const {beam,part,ball,link,pipe}=craft(castle,kit);
    const slate=0x246080;
    for(const side of [-1,1]){
        spire(castle,kit,side*4.17,3.06,.91,6.72,glowing,slate);
        spire(castle,kit,side*3.98,-3.09,1.22,8.5,glowing,0x24526e);
        const wing=kit.group(castle,side*4.39,0,0);
        wing.rotation.y=side*Math.PI/2;
        for(const x of [-1.26,1.26]) {
            archWindow(wing,x,2.16,.005,1.05,1.88);
            flowerBox(wing,kit,x,1.81,.16,1.36);
        }
        instanceParts(wing);
        const x=side*2.58;
        flowerBox(castle,kit,x,2.18,4.65,1.56);
        for(const a of [-1,1]) {
            const u=x+a*.86;
            beam(teal,u,3.10,4.52,.33,1.38,.12);
            for(let i=0;i<7;i++) beam(0x418b80,u,2.56+i*.18,4.60,.27,.115,.055).rotation.x=.19;
        }
        for(let j=0;j<4;j++) {
            const tx=side*(.95+j*.7);
            beam(0x945042,tx,5.28,4.52,.115,.69,.21);
            link([tx,5.08,4.56],[tx+side*.34,5.46,4.56],.064,cream);
        }
        for(let j=0;j<6;j++) {
            const u=side*(1.75+j*.42);
            beam(0xbd8269,u,.73,4.43,.39,.24,.17);
        }
        const end=side*2.19;
        for(const d of [-1,1]){
            link([end,8.38,4.65],[end+2.18*d,5.78,4.65],.077,cream);
            link([end,8.73,4.77],[end+2.5*d,5.76,4.77],.078,honey);
        }
        link([end,8.56,4.57],[end,9.2,4.57],.052,honey);
        ball(honey,end,9.21,4.57,.11);
        for(let k=0;k<4;k++){
            const height=.52+.34*Math.sin(k*3.7);
            const start=side*(3.53+k*.15);
            for(let j=0;j<9;j++){
                const t=j/9;
                ball(j%2?0x468044:0x6f9d49,start+.05*Math.sin(j*3),4.9-height*t*1.6,4.55,.11,.169,.1).rotation.z=Math.sin(j*3.4)*.8;
            }
        }
    }
    beam(0xb26953,0,4.95,4.49,8.58,.2,.23);
    beam(cream,0,5.04,4.55,8.71,.09,.32);
    garland(castle,kit,[-3.96,4.93,4.78],[0,4.73,4.81],.59,11,.246);
    garland(castle,kit,[0,4.73,4.81],[3.96,4.93,4.78],.59,11,.246);

    // Clock tower with a copper bell cap, carved dial and two rabbit ears.
    part("cylinder",0xf9b592,0,7.35,.67,1.52,5.3,1.52,true);
    for(const [r,y,c] of [[1.56,8.8,cream],[1.67,9.58,teal],[1.76,9.85,honey]]) part("cylinder",c,0,y,.67,r,.18,r);
    part(turned([[0,0],[1.91,0],[2,.15],[1.77,.3],[1.64,1.07],[1.41,1.57],[1.04,1.98],[.5,2.29],[.22,2.76],[0,2.9]],36),
        0x288f91,0,9.91,.67,1,1,1,true);
    ball(honey,0,12.87,.67,.226,.29,.226);
    for(const side of [-1,1]){
        part("sphere",cream,side*.42,12.72,.67,.247,.77,.21,true).rotation.z=-side*.29;
        part("sphere",0xf08a7d,side*.42,12.72,.8,.138,.59,.134).rotation.z=-side*.29;
    }
    beam(0x864637,0,5.99,4.61,1.86,1.96,.39,true);
    for(const [r,z,c] of [[1.15,4.76,teal],[1.02,4.89,honey],[.922,4.97,cream]])
        part("cylinder",c,0,6.41,z,r,.17,r).rotation.x=Math.PI/2;
    for(let j=0;j<12;j++){
        const a=j*tau/12;
        beam(ink,.77*Math.sin(a),6.41+.77*Math.cos(a),5.071,.052,.128,.042).rotation.z=-a;
    }
    link([0,6.41,5.11],[-.37,6.70,5.11],.042,ink);
    link([0,6.41,5.11],[.5,6.81,5.11],.033,ink);
    ball(peach,0,6.41,5.14,.094);
    for(const side of [-1,1]){
        const x=1.22*side;
        part("cylinder",cream,x,1.43,4.69,.133,2.55,.133,true);
        for(const y of [.32,.57,2.25,2.49])part("cylinder",honey,x,y,4.69,.18,.095,.18);
        pipe([[x,.34,4.58],[x,2.08,4.58],[x*.90,2.53,4.58],[x*.51,2.95,4.58],[0,3.18,4.58]],.11,cream);
        for(let i=0;i<13;i++) {
            const a=i*.65, y=2.57-i*.135;
            const u=side*(1.165+.153*Math.cos(a));
            ball(i%2?0x427447:0x67994a,u,y,4.84,.12,.163,.094).rotation.z=Math.sin(a);
            if(i%3===0) ball(i%2?0xf58479:0xffbd63,u+.07,y,4.911,.083);
        }
        for(const y of [.66,1.49]) {
            beam(0x244746,side*.452,y,4.567,.72,.047,.046);
            for(const u of [.20,.71]) ball(honey,u*side,y,4.60,.031);
        }
        const ring=new T.TorusGeometry(.088,.017,6,16);
        part(ring,honey,side*.22,1.09,4.649,1,1,1);
    }
    for(let i=0;i<9;i++){
        const a=i*Math.PI/8;
        ball(glowing,Math.cos(a)*1.04,1.94+Math.sin(a)*.99,4.69,.048);
    }
    instanceParts(castle);
}

export function villageHouse(parent,kit,accent,window) {
    const {part,beam,ball,link}=craft(parent,kit);
    beam(cream,0,.22,0,3.06,.38,3.43);
    beam(0x875339,0,3,1.732,3.18,.162,.14);
    for (const s of [-1,1]) {
        beam(0x905743,s*1.35,1.63,1.7,.146,2.78,.16);
        link([s*1.26,2.38,1.77],[s*.7,2.99,1.77],.064,cream);
        const wall=kit.group(parent,s*1.491,0,0);
        wall.rotation.y=s*Math.PI/2;
        window(wall,0,1.22,.01,.88,1.22);
        instanceParts(wall);
    }
    beam(0x965344,.87,4.05,-.39,.39,1.58,.55,true);
    beam(cream,.87,4.84,-.39,.52,.17,.67);
    for(let i=0;i<10;i++){
        const x=(i-4.5)*.306, color=i%2?cream:accent;
        beam(color,x,2.59,2.043,.306,.094,.816,true).rotation.x=.29;
        ball(color,x,2.413,2.399,.154,.17,.055);
    }
    ball(teal,0,3.55,1.73,.325,.325,.1);
    ball(honey,0,3.55,1.78,.237,.237,.096);
    flowerBox(parent,kit,0,1.022,1.887,2.46);
    instanceParts(parent);
}

export function orchard(outside,kit,glowing,paths,walkHeight,inLake) {
    const {batch,group,random}=kit;
    const garden=group(outside);
    const {part,beam,ball,link,pipe}=craft(garden,kit);
    const tones = [0x266054,0x437e50,0x71a04e,0xadd351,0x24715e,0x458d62,
        0xc54c5a,0xef818b,0xffb796,0xffd4b0];
    function tree(x,z,size,kind,near) {
        const pine=kind===0, blossom=kind===2;
        const bark=0x704537;
        batch(garden,"rod",bark,x,size*.57,z,size*.094,size*1.16,size*.094);
        if(pine) {
            for(let i=0;i<4;i++){
                const r=size*(.72-i*.117);
                batch(garden,"pine",tones[[0,4,1,5][i]],x,size*(.86+i*.37),z,r,size*.74,r,random()*tau,true);
            }
            return;
        }
        const count=near?9:5;
        const shade=blossom?6:0;
        for(let i=0;i<count;i++){
            const a=i*2.399, bend=i===0?0:(.33+random()*.31)*size;
            const dx=Math.cos(a)*bend, dz=Math.sin(a)*bend;
            const y=size*(i===0?1.92:1.32+random()*.43), r=size*(.42+random()*.23);
            batch(garden,"crown",tones[shade+(i===0?2:i%3)],x+dx,y,z+dz,r,r*.89,r,a,true);
            if(!near) continue;
            link([x,size*.53,z],[x+dx,y,z+dz],.052*size,bark);
            const scatter=blossom?18:9;
            for(let j=0;j<scatter;j++) {
                const angle=random()*tau,t=random()*1.44-.34;
                const depth=Math.cos(t)*r;
                const rad=(.075+random()*.178)*r;
                const px=x+dx+depth*Math.cos(angle), pz=z+dz+depth*Math.sin(angle);
                const py=y+.86*r*Math.sin(t);
                batch(garden,"tuft",tones[shade+Math.min(3,Math.floor((t+.55)*2+random()))],px,py,pz,rad*1.46,rad,rad,angle);
                if(j%6===0) batch(garden,"bead",blossom?0xffe5ca:0xe94b30,px,py-rad,pz,.085,.1,.086);
            }
        }
    }
    for(const coords of [[-19,-12,3.7,0],[-14,-14,3.4,1],[2,-13,4,0],[18,-8,4,2],[26,-2,3,0],[-10.8,10.9,2.2,2],
        [-19.5,11.3,3.3,2],[-22,15,3.3,0],[33,5,2.8,2],[28,29,3.6,1],[14,27,2.6,0],[36,11,3.1,1],
        [-10.55,-3.7,2.2,2],[3.25,-3.5,2.88,2],[5.2,-7,2.6,0],[-19,-1,2.64,0],[20,1,2.2,1],[7.3,24.4,1.65,1]]) {
        tree(...coords,true);
    }
    // Flowering river banks and small reed beds, kept clear of the landing.
    const leaf=new T.MeshStandardMaterial({color:0x408357,side:T.DoubleSide});
    const mint=new T.MeshStandardMaterial({color:0x85b643,side:T.DoubleSide});
    function shore(x,z) {
        for(let i=0;i<6;i++){
            const dx=x+(random()-.5)*.54,dz=z+(random()-.5)*.42, h=.17+random()*.54;
            batch(garden,"leaf",i%2?leaf:mint,dx,-.27,dz,.15,h,.46,random()*tau);
            if(i%4===1) {
                batch(garden,"rod",0x618038,dx,h*.5-.21,dz,.014,h,.014);
                batch(garden,"bud",0x9c5933,dx,h-.18,dz,.04,.142,.04);
            }
        }
    }
    for(let j=0;j<72;j++){
        const a=tau*j/72;
        const x=22+Math.cos(a)*13.8,z=16+Math.sin(a)*12.24;
        if(x>10 || Math.abs(z-15.4)>2) shore(x,z);
        if(j%3===0){
            const u=-20+random()*27;
            if(Math.abs(u)>2.45) shore(u,8+(j%2?1:-1)*1.72);
        }
    }
    for(let i=0;i<76;i++){
        const a=i*2.399, d=.77+random()*.17;
        const x=22+Math.sin(a)*14*d, z=16+Math.cos(a)*12.5*d;
        if(Math.abs(z-15.4)<2.42&&x<13) continue;
        const r=.15+random()*.24;
        batch(garden,"pad",i%2?0x4d9161:0x8dbe60,x,-.283,z,r,1,r,a);
        if(i%5===0) for(let j=0;j<8;j++){
            const turn=j*tau/8;
            batch(garden,"bud",j%2?0xe75e88:0xffb5bf,x+.074*Math.sin(turn),-.203,z+.074*Math.cos(turn),.046,.078,.087,turn);
        }
    }
    for(let j=0;j<57;j++){
        const x=-23+j*.53;
        if(Math.abs(x)<2.15 || Math.abs(x+16)<1.5) continue;
        for(const z of [5.74,10.26]){
            if(random()>.57) continue;
            const size=.16+random()*.45;
            batch(garden,"crown",tones[j%3],x,size*.36,z,size,size*.65,size*.88,j);
        }
    }
    function nearTrail(x,z,line) {
        for(let i=1;i<line.length;i++) {
            const [u,v]=line[i-1], dx=line[i][0]-u, dz=line[i][1]-v;
            const t=T.MathUtils.clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1);
            if ((x-u-dx*t)**2+(z-v-dz*t)**2<1.98) return true;
        }
        return false;
    }
    for(const path of paths){
        const curve=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)));
        const count=Math.floor(curve.getLength()*8);
        for(let i=0;i<count;i++){
            const t=i/count, p=curve.getPointAt(t), dir=curve.getTangentAt(t);
            const side=(1.45+random()*.76)*(i%2?1:-1);
            const x=p.x+dir.z*side,z=p.z-dir.x*side;
            if((z>5.9&&z<10.1)||inLake(x,z)||walkHeight(x,z)>.05||paths.some(line=>nearTrail(x,z,line))) continue;
            for(let j=0;j<7;j++){
                const turn=random()*tau;
                batch(garden,"leaf",j%3?mint:leaf,x+random()*.11,-.02,z+random()*.12,.043+random()*.06,.06+random()*.135,.22,turn);
            }
            if(i%2===0)batch(garden,"bead",i%4?honey:cream,x,.116,z,.035,.04,.033);
        }
    }
    // A low picket fence follows the edge of the meadow, beyond the walkable
    // path and clear of the airstrip. A gap frames the distant forest.
    for (const side of [-1,1]) {
        if(side<0)continue; // West gate opens onto the tower car park.
        const z=24.78;
        for (const y of [.24,.53]) beam(0xbc8260,side*5.25,y,z,7.6,.097,.076);
        for (let i=0;i<20;i++) {
            const x=side*(1.5+i*.39), h=.67+.09*Math.cos(i*1.26);
            beam(cream,x,h/2,z-.097,.234,h,.095,true);
            ball(cream,x,h,z-.097,.117,.097,.048);
            ball(0x965444,x,.535,z-.152,.021);
            const r=.17+.25*Math.cos(i*3.1)**2;
            batch(garden,"crown",tones[i%3],x,.13,z-.31,r,.84*r,r,i);
            if(i%3!==1)continue;
            const u=x+.086;
            part("rod",cream,u,.125,z-.75,.055,.265,.055);
            ball(0xd64c34,u,.26,z-.75,.167,.127,.156);
            for(const d of [-1,1])ball(cream,u+d*.062,.335,z-.855,.031);
        }
        for (let i=0;i<12;i++) {
            const x=side*(1.5+i*1.32);
            tree(x,28.9+random()*3.1,1.26+random()*1.4,i%4===2?0:1,false);
        }
    }
    // Mossy stone abutments, brass lamp finials and bowed handrails.
    for(const side of [-1,1]){
        const x=side*1.82;
        const coords=[];
        for(let i=0;i<7;i++){
            const z=4.91+i*1.03, y=walkHeight(0,z);
            coords.push([x,y+.88,z]);
            beam(0xb18b66,x,y+.44,z,.25,.89,.24,true);
            beam(cream,x,y+.83,z,.291,.113,.294);
            ball(honey,x,y+.949,z,.086);
            if(i===0||i===6){
                part("cylinder",teal,x,y+.986,z,.156,.11,.156);
                ball(glowing,x,y+1.202,z,.148,.21,.148);
                part("cone",teal,x,y+1.43,z,.218,.196,.218);
                ball(honey,x,y+1.58,z,.055);
            }
        }
        pipe(coords,.06,teal);
        pipe(coords.map(([x,y,z])=>[x,y-.21,z]),.027,honey);
        for(let j=0;j<15;j++){
            const a=j/14*Math.PI;
            const y=-.38+Math.sin(a)*.68;
            beam(0x917761,x-side*.06,y,8+Math.cos(a)*2.12,.33,.25,.46).rotation.x=a-Math.PI/2;
        }
    }
    // Stream-side bunting and unlit timber posts.
    for(const [x1,x2,z] of [[-8.5,-2.73,5.89],[2.82,8.53,5.81],[-18.72,-11.06,10.21]]) {
        for(const x of [x1,x2]){
            part("rod",0x875338,x,1.36,z,.046,2.78,.046);
            ball(glowing,x,2.77,z,.106);
        }
        garland(garden,kit,[x1,2.62,z],[x2,2.62,z],.58,14,.27);
    }
    instanceParts(garden);
}
// Accessories are parented to the motion rig so the hat, bag and scarf
// follow the same small rotations as the head and jacket.
export function dressRabbit(kit,face,frame,bag,ears,style) {
    const {part,ball,beam,link,pipe}=craft(face,kit);
    const ribbon = [0xc64633,0xa24330,0x4e538c][style];
    if(style===0){
        const cap=turned([[0,0],[.314,0],[.352,.019],[.366,.061],[.332,.117],[.24,.164],[.095,.182],[0,.177]],36);
        const hat=part(cap,0xd55335,0,.226,-.015,1,1,.86,true);
        hat.rotation.z=.12;
        part(new T.TorusGeometry(.314,.022,6,36).rotateX(-Math.PI/2),0x963323,0,.24,-.015,1,1,.86).rotation.z=.12;
        ball(0xf6b340,-.023,.432,-.026,.052,.045,.048);
        for (const a of [-1,1]) {
            pipe([[.31*a,.263,-.072],[.25*a,.344,-.142],[.152*a,.381,-.13],[-.012,.407,-.041]],.006,0xea7a46);
        }
        ball(0xf4b44a,.266,.285,-.205,.069,.069,.031).rotation.y=-.63;
        ball(cream,.271,.296,-.231,.028,.027,.019);
        const travel=craft(bag,kit);
        travel.part("cylinder",0x246d72,.005,.215,-.055,.065,.453,.065).rotation.z=Math.PI/2;
        for(const x of [-.129,.13]){
            travel.part("cylinder",0x824020,x,.215,-.055,.07,.041,.07).rotation.z=Math.PI/2;
            travel.beam(0xffb13f,x,.215,-.123,.038,.031,.012);
        }
        travel.part("cylinder",cream,.22,.213,-.059,.046,.029,.046).rotation.z=Math.PI/2;
        travel.part("cylinder",0x2d887e,-.218,-.025,-.036,.056,.185,.056);
        travel.part("cylinder",honey,-.218,.076,-.036,.041,.024,.041);
        travel.beam(0x9f442d,.112,-.047,-.139,.086,.084,.023).rotation.z=.13;
        travel.ball(honey,.112,-.047,-.166,.023);
        const cloth=craft(frame,kit);
        cloth.part(new T.TorusGeometry(.254,.041,8,40).rotateX(-Math.PI/2),0x26736a,0,.744,0,1,1,.84);
        cloth.part("rounded",0x226862,.207,.634,-.201,.121,.26,.039).rotation.z=.34;
        cloth.beam(cream,.24,.555,-.221,.119,.025,.01).rotation.z=.34;
    } else if(style===1){
        // Chestnut's felt forager hat and a two-leaf sprig.
        part("cylinder",0xbf7426,0,.236,0,.398,.036,.33,true);
        part("sphere",0xdea442,0,.25,0,.313,.163,.247,true);
        part("cylinder",0x50845c,0,.276,0,.309,.061,.244);
        link([0,.387,.01],[.028,.563,.024],.012,0x366c46);
        for(const side of [-1,1]) ball(0x649645,side*.062,.543,.024,.052,.108,.028).rotation.z=-side*.99;
    } else {
        const bow=craft(ears[1],kit);
        for (const side of [-1,1]) bow.ball(ribbon,side*.087,.17,.091,.102,.083,.056).rotation.z=side*.47;
        bow.ball(honey,0,.17,.136,.05);
    }
    for(const s of [-1,1]) {
        for(let j=0;j<2;j++) {
            const y=-.13-.037*j;
            link([s*.244,y,.252],[s*(.408-j*.022),y-.029*j,.225],.005,0xaf7253);
        }
        ball(0xffc9bb,s*.257,-.094,.257,.038,.011,.006).rotation.y=s*.5;
    }
}

export function treeLodge(tree,kit,glowing) {
    const {part,beam,ball,link,pipe}=craft(tree,kit);
    for (const level of Array.from({length:24},(_,i)=>.12+i*.42)) {
        const r=level<1 ? 2.10 : 1.87;
        for(const [y,scale,shade] of [[.13,1.02,teal],[.32,1,honey],[1.98,1.02,0x884f31],[2.14,1.1,teal]]) {
            part("cylinder",shade,0,level+y,0,r*scale,.092,r*scale);
        }
        for(let i=0;i<22;i++){
            const a=i*tau/22;
            if(level<1 && Math.cos(a)>.87)continue;
            const dx=Math.sin(a), dz=Math.cos(a);
            beam(0x8e563d,dx*r,level+1.82,dz*r,.12,.369,.12).rotation.y=a;
            ball(i%2?honey:0xf3cd8c,dx*(r+.08),level+1.93,dz*(r+.08),.051);
            if(i%2===0){
                link([dx*r,level+2.11,dz*r],[dx*(r+.18),level+1.85,dz*(r+.18)],.017,ink);
                ball(glowing,dx*(r+.18),level+1.82,dz*(r+.18),.065,.083,.065);
            }
        }
    }
    pipe([[-.88,1.35,1.98],[-.7,2.03,2.01],[0,2.27,2.17],[.7,2.03,2.01],[.88,1.35,1.98]],.061,0x914931);
    for (const s of [-1,1]){
        for(let i=0;i<7;i++){
            const a=i*.96;
            const x=s*(.85+.11*Math.cos(a));
            ball(0x507939,x,1.3+i*.122,1.936,.088,.14,.133).rotation.z=Math.sin(a);
            if(i%3===1)ball(0xf5855d,x,1.33+i*.122,2.041,.075);
        }
    }
    for(let i=0;i<37;i++){
        const a=i*2.399, radius=3.2+(i%7)*.27;
        const x=radius*Math.cos(a),z=radius*Math.sin(a);
        const y=10.4+(i%3)*.39;
        const drop=.44+.139*(i%11);
        link([x,y,z],[x,y-drop,z],.019,0x50653b);
        for(let j=0;j<7;j++){
            ball(j%2?0x577c36:0x88ad45,x+.12*Math.sin(j*2),y-drop*j/7,z+.095*Math.cos(j*2),.117,.243,.082).rotation.z=Math.sin(j*2);
        }
        if(i%3===0)ball(glowing,x,y-drop,z,.125,.194,.125);
    }
    instanceParts(tree);
}

export function dressWheel(kit,rotor,cabin,trim,i,glowing) {
    const {part,beam,ball} = craft(cabin,kit);
    const a=i*tau/10;
    const rim=craft(rotor,kit);
    for(let j=0;j<4;j++){
        const t=a+j*tau/40, next=t+tau/40;
        const r=j%2===0?5.89:5.32;
        const end=j%2===0?5.32:5.89;
        rim.link([r*Math.sin(t),-r*Math.cos(t),.31],[end*Math.sin(next),-end*Math.cos(next),.31],.032,0xde9858);
        rim.ball(glowing,end*Math.sin(next),-end*Math.cos(next),.33,.058);
    }
    if(!i) {
        rim.part(new T.TorusGeometry(5.31,.056,6,80),teal,0,0,.31,1,1,1);
        rim.part(new T.TorusGeometry(1.4,.058,6,40),honey,0,0,.31,1,1,1);
    }
    rim.ball(i%2?0xc54752:teal,Math.sin(a)*1.08,-Math.cos(a)*1.08,.34,.165,.365,.094).rotation.z=a;
    for(let j=0;j<16;j++){
        const t=tau*j/16;
        const dx=Math.sin(t),dz=Math.cos(t);
        ball(j%2?trim:cream,.71*dx,.59,.67*dz,.149,.105,.127).rotation.y=t;
        beam(trim,.67*dx,-.595,.636*dz,.238,.202,.049).rotation.y=t;
        if(j%2===0)ball(honey,.69*dx,-.608,.65*dz,.036);
    }
    part(new T.TorusGeometry(.7,.037,6,28).rotateX(-Math.PI/2),cream,0,-.501,0,1,1,.94);
}

// Keep the centre and the route to the fireplace open for walking and jumping.
export function roomDecor(room,kit,glowing,isTree) {
    const {part,ball,beam,link,pipe}=craft(room,kit);
    const trim=isTree?0x427657:0xb8494a;
    for(const side of [-1,1]) {
        // Gathered curtains around the arched reading window.
        for(let j=0;j<3;j++){
            const x=-3.3+side*(.68+.093*j);
            ball(j===1?trim:isTree?0x72a26b:0xe57c62,x,2.86,-5.66,.095,.69,.112).rotation.z=side*.15;
            ball(trim,x+side*.087,1.78,-5.67,.105,.54,.128).rotation.z=-side*.08;
        }
        ball(honey,-3.3+side*.838,2.16,-5.658,.209,.057,.146);
        const x=-1.15+side*.86;
        part("cylinder",honey,x,2.36,-5.45,.121,.08,.121);
        part("cylinder",cream,x,2.51,-5.45,.08,.28,.08);
        ball(glowing,x,2.723,-5.45,.045,.093,.045);
    }
    link([-4.4,3.45,-5.63],[-2.21,3.45,-5.63],.043,honey);
    // Copper pendants and filigree.
    for(const x of [-3.65,2.96]){
        link([x,4.13,-1.5],[x,3.42,-1.5],.026,ink);
        ball(glowing,x,3.19,-1.5,.24,.29,.24);
        part("cone",trim,x,3.44,-1.5,.343,.28,.343);
        ball(honey,x,2.9,-1.5,.064);
    }
    if(isTree){
        for(let i=0;i<16;i++){
            const x=-5+i*.65, h=.34+.69*(.5+.5*Math.sin(i*2.63));
            link([x,3.94,-5.47],[x,3.94-h,-5.48],.014,0x506338);
            for(let j=0;j<6;j++){
                const k=j%2?1:-1;
                ball(j%2?0x508743:0x80a845,x+k*.073,3.91-j*h/6,-5.47,.077,.138,.061).rotation.z=k*.82;
            }
        }
        for(let j=0;j<3;j++){
            const x=.66+.39*j;
            const bottom=2.36+.21*Math.cos(j*2.44);
            link([x,3.77,-5.26],[x,bottom,-5.26],.013,ink);
            part("cylinder",honey,x,bottom,-5.26,.047,.69,.047);
            ball(glowing,x,bottom-.42,-5.26,.068);
        }
        pipe([[.14,3.51,-5.28],[.97,3.62,-5.28],[2.06,3.36,-5.28]],.063,0x884a31);
        flowerBox(room,kit,-3.27,1.22,-5.52,1.51);
    }else{
        garland(room,kit,[-5.21,3.69,-5.18],[.18,3.74,-5.2],.35,16,.198);
        garland(room,kit,[.18,3.74,-5.2],[5.18,3.69,-5.18],.35,16,.198);
        for(const [r,z,c] of [[.51,-5.58,teal],[.471,-5.54,honey],[.429,-5.49,cream]])
            part("cylinder",c,-1.15,2.806,z,r,.087,r).rotation.x=Math.PI/2;
        for(let j=0;j<12;j++){
            const a=j*tau/12;
            ball(ink,-1.15+.347*Math.sin(a),2.806+.347*Math.cos(a),-5.433,.021);
        }
        link([-1.15,2.806,-5.397],[-1.32,2.94,-5.397],.023,ink);
        link([-1.15,2.806,-5.397],[-.92,2.99,-5.397],.021,ink);
        ball(peach,-1.15,2.806,-5.39,.042);
        for(let j=0;j<3;j++) {
            const x=.61+j*.4;
            beam(j%2?0xffcc62:trim,x,2.6,-5.75,.372,1.29,.069);
            beam(honey,x,2.066,-5.69,.384,.062,.055);
            ball(cream,x,2.626,-5.685,.11,.11,.052);
        }
    }
    instanceParts(room);
}
