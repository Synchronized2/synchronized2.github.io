const T = window.THREE;
const {smoothstep,clamp,damp} = T.MathUtils;
const palette = {
    boy:[0xe85037,0xffac32], father:[0x1269ab,0x4cd6dc],
    mother:[0xb53b74,0xff939b], sister:[0x7245bf,0xd599fa]
};

// A curved, two-surface parafoil with alternating fabric cells, risers and a harness.
function canopy(id) {
    const rig=new T.Group(), points=[], colors=[], lines=[];
    const vertex=(u,v,bottom)=>{
        const x=u*1.92, z=(v-.5)*(1.22-.49*u*u)-.29*u*u;
        const bulge=Math.abs(Math.sin(u*6*Math.PI));
        const y=1.85-.76*u*u+.19*Math.sin(v*Math.PI)-.16*v+
            (bottom ? -.09-.045*bulge : .075*bulge)*Math.sin(v*Math.PI);
        return [x,y,z];
    };
    for (let i=0;i<24;i++) {
        const stripe=Math.floor(i/2);
        const base = stripe===2 || stripe===9 ? 0xfff4cf : palette[id][stripe%2];
        for (let j=0;j<6;j++) for(const underside of [false,true]) {
            const c=new T.Color(j===5 ? 0xffefc5 : base).multiplyScalar(underside ? .67:1);
            for(const [u,v] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]) {
                points.push(...vertex((i+u)/12-1,(j+v)/6,underside));
                colors.push(c.r,c.g,c.b);
            }
        }
    }
    const surface=new T.BufferGeometry();
    surface.setAttribute("position",new T.Float32BufferAttribute(points,3));
    surface.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    surface.computeVertexNormals();
    rig.add(new T.Mesh(surface,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    for (const side of [-1,1]) for (const u of [.33,.66,.98]) for(const v of [.15,.85])
        lines.push(side*.26,.04,-.12,...vertex(side*u,v,true));
    const ropes=new T.BufferGeometry();
    ropes.setAttribute("position",new T.Float32BufferAttribute(lines,3));
    rig.add(new T.LineSegments(ropes,new T.LineBasicMaterial({color:0x42352f})));
    const harness=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:palette[id][0]}));
    harness.position.set(0,0,-.19);
    harness.scale.set(.26,.32,.16);
    rig.add(harness);
    return rig;
}

function starGate() {
    const gate=new T.Group();
    const glow=new T.MeshBasicMaterial({color:0xffb429});
    gate.add(new T.Mesh(new T.TorusGeometry(2.75,.105,8,56),glow));
    gate.add(new T.Mesh(new T.TorusGeometry(2.57,.04,6,56),new T.MeshBasicMaterial({color:0xfff3a2})));
    const star=new T.Shape();
    for (let i=0;i<10;i++) {
        const a=Math.PI*(.5+i/5), r=i%2?.34:.72;
        star[i?"lineTo":"moveTo"](Math.cos(a)*r,Math.sin(a)*r);
    }
    star.closePath();
    const medal=new T.Mesh(new T.ExtrudeGeometry(star,{depth:.11,bevelSize:.042,bevelThickness:.04,bevelSegments:1}),glow);
    gate.add(medal);
    return gate;
}

export function createGlide(scene,tower,walkHeight) {
    const height=walkHeight(20.5,39);
    const path=new T.CatmullRomCurve3([
        [tower.x,tower.deckY+.255,tower.z-12.2],[0,30.9,14],[-4,28,1],[-6,25,-11],
        [4,22,-19],[20,19,-15],[29,16,-3],[27,14,9],[21,11,18],
        [20.5,8.6,25],[20.5,5.4,31],[20.5,height+.63,37],[20.5,height,39]
    ].map(p=>new T.Vector3(...p)));
    const root=new T.Group(), rigs=new Map();
    root.visible=false;
    scene.add(root);
    const target=new T.Group();
    target.position.set(20.5,height+.043,39);
    root.add(target);
    for(const radius of [1.8,2.18]) {
        const ring=new T.Mesh(new T.RingGeometry(radius-.1,radius,48),
            new T.MeshBasicMaterial({color:0xfff0b3,side:T.DoubleSide}));
        ring.rotation.x=-Math.PI/2;
        target.add(ring);
    }
    const gates=[.17,.36,.56,.76].map((at,i)=>({at,side:[0,1.98,-1.95,0][i],up:[0,.4,.75,0][i]}));
    const forward=new T.Vector3(),right=new T.Vector3(),centre=new T.Vector3(),ahead=new T.Vector3();
    const direction=(t,out)=>path.getTangentAt(t,out).setY(0).normalize();
    function frame(t) {
        path.getPointAt(t,centre);
        direction(t,forward);
        right.set(-forward.z,0,forward.x);
    }
    let people=[],score=0,drift=0,lift=0,prior=0,lastX=0,lastY=0,yaw=0,spread=0;
    function begin(player,guests) {
        people=[{id:"boy",body:player,h:1.2},...guests.map(r=>({id:r.id,body:r.actor.root,h:r.targetHeight}))];
        for (const {id} of people) if (!rigs.has(id)) {
            const rig=canopy(id);
            rigs.set(id,rig);
            root.add(rig);
        }
        for(const gate of gates) {
            if (!gate.node) {
                gate.node=starGate();
                root.add(gate.node);
            }
            frame(gate.at);
            gate.node.position.copy(centre).addScaledVector(right,gate.side);
            gate.node.position.y+=gate.up+1.14;
            gate.node.rotation.y=Math.atan2(forward.x,forward.z);
            gate.node.visible=true;
            gate.node.scale.setScalar(1);
            gate.hit=false;
        }
        root.visible=true;
        score=drift=lift=prior=lastX=lastY=0;
        update(0,0,0,0);
    }
    function update(t,dt,horizontal,vertical) {
        // Use arc length for an even cruise. Ease out over the landing meadow.
        const u=t<=.86 ? t : t+.14*((t-.86)/.14)**2*((1-t)/.14);
        frame(u);
        direction(Math.min(1,u+.035),ahead);
        yaw=Math.atan2(forward.x,forward.z);
        const control=smoothstep(u,.02,.1)*(1-smoothstep(u,.755,.834));
        drift=clamp(drift+horizontal*dt*4.3,-3.65,3.65);
        lift=clamp(lift+vertical*dt*3,-1.85,2.3);
        // A small pull towards each star helps younger players without taking over steering.
        const next=gates.find(g=>g.at>=u);
        if (next && next.at-u<.1 && !horizontal) drift=damp(drift,next.side,.55,dt);
        const x=drift*control,y=lift*control;
        centre.addScaledVector(right,x);
        centre.y+=y;
        spread=smoothstep(u,0,.067)*(1-smoothstep(u,.824,.954));
        const open=smoothstep(u,0,.047)*(1-smoothstep(u,.971,.997));
        const bank=clamp(-right.dot(ahead)*.79-horizontal*control*.18,-.42,.42)*spread;
        for(const [i,{id,body,h}] of people.entries()) {
            const side=[0,-1,1,0][i],trail=i===3;
            body.position.copy(centre).addScaledVector(right,trail ? 1.78*spread : side*(1.17+3.16*spread))
                .addScaledVector(forward,trail ? -1.48-.54*spread : -Math.abs(side)*(.38+1.2*spread));
            body.position.y+=spread*((trail?3.72:side?.7:0)+.095*Math.sin(t*48+i*2));
            body.rotation.set(.12*spread,yaw,bank*.54,"YXZ");
            const rig=rigs.get(id);
            rig.visible=open>.015;
            rig.position.copy(body.position);
            rig.position.y+=h*.66;
            rig.rotation.set(.028*Math.sin(t*36),yaw,bank,"YXZ");
            const size=id==="sister" ? .71 : id==="boy" ? .92 : 1.04;
            const width=open*(.26+.74*spread)*size;
            rig.scale.set(width,size,width);
        }
        for(const g of gates) {
            // Interpolate a crossing even if a slow frame skipped the ring.
            if (prior<g.at && g.at<=u) {
                const k=(g.at-prior)/(u-prior);
                g.hit=Math.hypot(lastX+(x-lastX)*k-g.side,lastY+(y-lastY)*k-g.up)<2.24;
                if (g.hit) score++;
            }
            g.node.visible=u<g.at+.018 && g.at-u<.285;
            g.node.children[2].rotation.y=t*39;
            if (u>=g.at) {
                g.node.children[2].visible=false;
                g.node.scale.setScalar(g.hit ? 1+(u-g.at)*114 : 1);
            } else g.node.children[2].visible=true;
        }
        prior=u;
        lastX=x;
        lastY=y;
    }
    function camera(wanted,look,aspect,angle,tilt,zoom,front) {
        const group=people.length>1;
        const azimuth=yaw+angle+(front?0:Math.PI);
        const range=(group ? Math.max(8+3*spread,(4.9+5.3*spread)/aspect) : Math.max(6.9,4.28/aspect))*clamp(zoom,.84,1.48);
        const pitch=clamp(tilt,.16,.91);
        look.copy(centre);
        look.y+=1.06+(group ? 1.4:.4)*spread;
        if (group) look.addScaledVector(forward,-.94*spread);
        wanted.set(Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch),Math.cos(azimuth)*Math.cos(pitch))
            .multiplyScalar(range).add(look);
    }
    function end() {
        for(const {body} of people) {
            body.rotation.set(0,yaw,0,"XYZ");
            body.position.y=walkHeight(body.position.x,body.position.z);
        }
        for(const rig of rigs.values()) rig.visible=false;
        root.visible=false;
        people=[];
    }
    return {begin,update,camera,end,duration:26,get score(){return score;},total:gates.length};
}
