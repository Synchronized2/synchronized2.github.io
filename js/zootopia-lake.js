const T = window.THREE;
export const V = (x,y,z) => new T.Vector3(x,y,z);
export const tau = Math.PI * 2;
const { sin, cos } = Math;
const up = V(0,1,0);
const sphere = new T.SphereGeometry(1, 14, 10);
const rod = new T.CylinderGeometry(1, 1, 1, 9);
const paints = new Map();

export function group(parent,x=0,y=0,z=0) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x,y,z);
    return o;
}
export function mesh(parent,geo,c,x=0,y=0,z=0,w=1,h=w,d=w) {
    if (!c.isMaterial && !paints.has(c)) paints.set(c,new T.MeshStandardMaterial({color:c,roughness:.58}));
    const o = new T.Mesh(geo,c.isMaterial ? c : paints.get(c));
    parent.add(o);
    o.position.set(x,y,z);
    o.scale.set(w,h,d);
    return o;
}
export const ball = (parent,c,...args) => mesh(parent,sphere,c,...args);
function span(o,a,b) {
    o.position.lerpVectors(a,b,.5);
    o.scale.y = a.distanceTo(b);
    o.quaternion.setFromUnitVectors(up,dir.subVectors(b,a).normalize());
}
const dir=V();
export function bar(parent,c,r,a,b) {
    const o = mesh(parent,rod,c,0,0,0,r,1,r);
    span(o,V(...a),V(...b));
    return o;
}
export function tube(parent,c,r,path) {
    const curve = new T.CatmullRomCurve3(path.map(p=>V(...p)));
    return mesh(parent,new T.TubeGeometry(curve,18,r,7),c);
}

// Bake each rigid assembly once, including the vertex colours. A school needs
// only a body and a hinged tail per fish, independent of fins and markings.
const painted = new T.MeshStandardMaterial({vertexColors:true,roughness:.48});
export function bake(parts) {
    const xyz=[],rgb=[],index=[],p=V();
    parts.updateMatrixWorld(true);
    parts.traverse(o=>{
        if (!o.isMesh) return;
        const {position,color}=o.geometry.attributes, start=xyz.length/3;
        const tint=o.material.color;
        for (let i=0;i<position.count;i++) {
            p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
            xyz.push(p.x,p.y,p.z);
            if (color) rgb.push(color.getX(i),color.getY(i),color.getZ(i));
            else rgb.push(tint.r,tint.g,tint.b);
        }
        for(const id of o.geometry.index.array) index.push(id+start);
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return new T.Mesh(geo,painted);
}

const species=[
    ["蜜橘小锦鲤",0xff8228,0xfff3bf,0xea4726],
    ["蓝莓条纹鱼",0x20afe6,0x93ffed,0x3858ce],
    ["桃花扇尾鱼",0xff6794,0xffe4cc,0xce3667],
    ["柠檬灯鱼",0xffce24,0xfffea3,0xff8723]
];
const shapes=new Map();
export function makeFish(parent,kind,quality={}) {
    const [name,body,belly,fin]=species[kind];
    const detail=quality.low ? "low" : quality.mobile ? "mobile" : "full";
    const key=kind+":"+detail;
    if (!shapes.has(key)) {
        const parts=new T.Group(), fan=new T.Group();
        const height=[.19,.243,.215,.17][kind];
        const geo=new T.SphereGeometry(1,detail==="low"?16:detail==="mobile"?22:32,detail==="low"?9:detail==="mobile"?12:16);
        const pos=geo.attributes.position, rgb=[];
        for (let i=0;i<pos.count;i++) {
            const x=pos.getX(i),y=pos.getY(i);
            const stripe = kind===0 ? Math.cos(8*x+y*1.8)>.52 :
                kind===1 ? Math.sin(16*x-y*1.7)>.25 : kind===2 ? Math.abs(x+.29)<.08 : Math.abs(y-.1)<.105;
            const color=new T.Color(body).lerp(new T.Color(belly),T.MathUtils.smoothstep(-y,.13,.8));
            if(stripe && x<.35 && y>-.71) color.lerp(new T.Color(kind===1?fin:belly),.91);
            rgb.push(...color.toArray());
            pos.setY(i,y*(1+.20*x));
        }
        geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
        mesh(parts,geo,painted,0,0,0,.412,height,.146);
        ball(parts,fin,-.078,height*.88,0,.152,.074,.025).rotation.z=.37;
        for (const s of [-1,1]) {
            ball(parts,0xfff9e9,.231,.045,s*.111,.078,.079,.046);
            ball(parts,0x17243d,.248,.048,s*.142,.052,.056,.025);
            ball(parts,0xffffff,.262,.068,s*.165,.016);
            ball(parts,fin,.01,-.053,s*.142,.107,.046,.04).rotation.z=.50;
            ball(fan,fin,-.117,.073*s,0,.17,.077,.028).rotation.z=-.56*s;
            ball(fan,body,-.114,.054*s,.001,.13,.046,.031).rotation.z=-.49*s;
        }
        ball(parts,belly,.397,-.033,0,.028,.019,.049);
        shapes.set(key,[bake(parts),bake(fan)]);
    }
    const root=group(parent);
    root.name=name;
    root.add(shapes.get(key)[0].clone());
    const tail=group(root,-.348);
    tail.add(shapes.get(key)[1].clone());
    return {root,tail,name};
}

export function createFishing(scene,player,play,quality={}) {
    const main = createRod(scene,player,play,quality);
    const pool = new Map();
    let rods = [main], released = 0;
    function cast(spot, guests) {
        rods = [main];
        if (!guests.length) {
            player.position.set(spot.x,spot.y,spot.z);
            main.cast(spot.yaw,spot.reach);
            return;
        }
        // Use the broad family pier even when approached from a steep bank.
        // Reserve the outside positions for the taller anglers.
        player.position.set(10.85,.028,11.62);
        main.cast(0,4.06);
        for (const [i,r] of guests.entries()) {
            if (!pool.has(r)) pool.set(r,createRod(scene,r.actor.root,()=>{},quality,true));
            const rod = pool.get(r);
            r.actor.root.position.set(10.81,.028,[10.56,13.46,12.54][i]);
            rod.cast(0,[4.35,3.78,3.44][i],main.count+i+1);
            rods.push(rod);
        }
    }
    return {
        cast,
        action(){
            if (main.caught) released += rods.length;
            for (const rod of rods) rod.action();
        },
        update(dt,time){for (let i=0;i<rods.length;i++) rods[i].update(dt,time+i*.63);},
        hide(){for (const rod of rods) rod.hide(); rods=[main];},
        get button(){return main.button;}, get ready(){return main.ready;},
        get length(){return main.length;}, get yaw(){return main.yaw;},
        get portrait(){return main.portrait;},
        get status(){
            if (rods.length===1) return main.status;
            if (main.caught) return "一起钓到了 "+rods.length+" 条鱼！";
            return main.ready ? "浮漂动啦，一起收线！" : "家庭钓鱼 · 已放生 "+released+" 条";
        }
    };
}

function createRod(scene,player,play,quality,guest=false) {
    const rig=group(scene);
    const hand=player.getObjectByName("Hand.R") || player.getObjectByName("RightHand");
    const pole=group(rig);
    // Local +X is the direction of the cast. Gold ferrules break up the dark silhouette.
    bar(pole,0x763c21,.049,[-.32,0,0],[.36,0,0]);
    bar(pole,0xffba43,.054,[-.34,0,0],[-.28,0,0]);
    for (let i=0;i<6;i++) bar(pole,0xe5a458,.05,[i*.048,0,0],[i*.048+.026,0,0]);
    const reel=group(pole,.065,-.108,0);
    for(const z of [-.054,.054]) ball(reel,0x183749,0,0,z,.102,.102,.029);
    bar(reel,0xffc264,.078,[0,0,-.055],[0,0,.055]);
    ball(reel,0xffc264,0,0,.082,.057,.057,.016);
    bar(reel,0xd88b35,.015,[0,0,.096],[.099,0,.096]);
    ball(reel,0x183749,.098,0,.106,.028);
    // Bake the handle and reel of each auxiliary rod into one draw call.
    if (guest) {
        const handle=bake(pole);
        pole.clear();
        pole.add(handle);
    }
    const sections=[],points=[];
    const segments = guest ? 4 : 10;
    for (let i=0;i<=segments;i++) {
        points.push(V());
        if (i===segments) break;
        const r=.035-.021*i/segments;
        const section=mesh(pole,rod,i%3===0?0xf25c2b:0x12344b,0,0,0,r,1,r);
        const cuff=guest ? null : ball(pole,0xffbf47,0,0,0,r*1.21);
        sections.push({section,cuff});
    }
    const tip=V(), end=V();
    const lineMat=new T.MeshBasicMaterial({color:0xfffcd1});
    const line=Array.from({length:guest?3:9},()=>mesh(rig,rod,lineMat,0,0,0,.009,1,.009));
    const bob=group(rig);
    ball(bob,0xfffbea,0,0,0,.117,.143,.117);
    ball(bob,0xff2820,0,.06,0,.12,.11,.12);
    bar(bob,0x253347,.019,[0,.138,0],[0,.32,0]);
    ball(bob,0xffbd1f,0,.32,0,.041);
    for(const y of [.17,.239]) bar(bob,0xfff6a0,.022,[0,y,0],[0,y+.035,0]);
    const rings=Array.from({length:guest?1:3},()=>{
        const ring=mesh(rig,new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({
            color:0xbffff8,transparent:true,depthWrite:false,side:T.DoubleSide
        }));
        ring.rotation.x=-Math.PI/2;
        return ring;
    });
    const fish=species.map((_,i)=>makeFish(rig,i,quality));
    let stage,age,count=0,catchFish,portrait=0,castLength=3.95;
    const head=player.getObjectByName("Head");
    const water=-.305, smooth=t=>T.MathUtils.smoothstep(t,0,1);
    function set(next) {
        stage=next;
        age=0;
    }
    function cast(yaw=rig.rotation.y,length=castLength,index=count) {
        count=index;
        player.rotation.y=yaw+Math.PI/2;
        castLength=length;
        rig.position.set(player.position.x,0,player.position.z);
        rig.rotation.y=yaw;
        rig.updateMatrixWorld(true);
        if (!rig.visible) portrait=0;
        rig.visible=true;
        catchFish=fish[count%fish.length];
        for (const f of fish) f.root.visible=false;
        set("cast");
        play([392,523],.11,.04);
    }
    function action() {
        if (stage==="bite") {
            set("reel");
            play([523,659,784,1047]);
        } else if(stage==="caught") {
            count++;
            set("release");
        }
    }
    const a=V(),b=V();
    function update(dt,time) {
        age+=dt;
        if(stage==="cast" && age>.82) {
            stage="wait";
            age-=.82;
            if (age<=2.15) play([293,392],.05,.04);
        }
        if(stage==="wait" && age>2.15) { set("bite"); play([879,1175,879],.14); }
        if(stage==="reel" && age>.85) set("caught");
        if(stage==="release" && age>.72) cast();
        const castT=stage==="cast"?smooth(age/.82):1;
        const reelT=stage==="reel"?smooth(age/.85):stage==="caught"||stage==="release"?1:0;
        const release=stage==="release"?smooth(age/.72):0;
        portrait=T.MathUtils.damp(portrait,stage==="caught"?1:0,5,dt);
        player.rotation.y=rig.rotation.y+Math.PI/2-.32*portrait;
        if (head) head.rotation.set(.15-.23*portrait+.022*sin(time*2),-.46*portrait,.09*portrait);
        if (hand) {
            pole.position.set(0,-.055,.006);
            rig.worldToLocal(hand.localToWorld(pole.position));
        } else pole.position.set(.32,.82,.11);
        pole.rotation.z=.41+.85*(1-castT)+.48*reelT+.018*sin(time*2.5);
        const tug=stage==="bite"?.5+.5*sin(age*10):0;
        const bend=.18+.21*tug+.55*reelT*(1-release)+.26*sin(castT*Math.PI);
        for(let i=0;i<points.length;i++) points[i].set(.32+i*2.24/segments,-bend*(i/segments)**2,0);
        sections.forEach(({section,cuff},i)=>{
            span(section,points[i],points[i+1]);
            cuff?.position.copy(points[i+1]);
        });
        reel.rotation.z=stage==="reel"?-age*22:0;
        rig.worldToLocal(pole.localToWorld(tip.copy(points[segments])));
        const reach=1.02+(castLength-1.02)*castT;
        bob.position.set(reach,water+.047+.035*sin(time*3)-.17*tug+
            (1-castT)*1.42+1.22*sin(Math.PI*castT),pole.position.z);
        bob.position.lerp(end.copy(tip).add(a.set(-.16,-.63,0)),reelT);
        bob.rotation.z=tug*.6;
        bob.visible=reelT<.21;
        const f=catchFish.root;
        f.visible=reelT>0;
        f.position.copy(bob.position);
        f.position.y+=.90*sin(Math.PI*reelT)-.34;
        f.position.x=T.MathUtils.lerp(f.position.x,castLength,release);
        f.position.y=T.MathUtils.lerp(f.position.y,water-.45,release)+.71*sin(Math.PI*release);
        f.rotation.z=1.42+.18*sin(time*7)-release*2;
        f.scale.setScalar(guest ? .78 : 1.14);
        catchFish.tail.rotation.y=.52*sin(time*17);
        end.copy(bob.position);
        if (!bob.visible) end.y+=.12;
        a.copy(tip);
        line.forEach((piece,i)=>{
            const t=(i+1)/line.length;
            b.lerpVectors(tip,end,t);
            b.y-=.18*(1-reelT)*sin(Math.PI*t);
            span(piece,a,b);
            a.copy(b);
        });
        rings.forEach((ring,i)=>{
            ring.visible=castT>.95 && reelT<.05;
            const t=(age*(stage==="bite"?1.23:.52)+i/3)%1;
            ring.position.set(bob.position.x,water+.014,bob.position.z);
            ring.scale.setScalar(.12+t*(stage==="bite"?.78:.52));
            ring.material.opacity=.88*(1-t);
        });
    }
    rig.visible=false;
    return {
        get count(){return count;},get caught(){return stage==="caught";},
        cast,update,action,hide(){rig.visible=false;},
        get button(){return ({cast:"抛竿中…",wait:"等鱼上钩",bite:"收线！",reel:"收线中…",caught:"放生再钓",release:"游回去啦"})[stage];},
        get length(){return castLength;},
        get yaw(){return rig.rotation.y;},
        get portrait(){return portrait;},
        get ready(){return stage==="bite" || stage==="caught";},
        get status(){return stage==="caught"?"钓到了"+catchFish.name+"！":stage==="bite"?"浮漂动啦，快收线！":"湖边钓鱼 · "+count+" 条已放生";}
    };
}
