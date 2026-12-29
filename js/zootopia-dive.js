import { V, tau, group, mesh, ball, bar, tube, makeFish, bake } from "./zootopia-lake.js?v=5";
const T=window.THREE;
const { cos,sin }=Math;
const { clamp,lerp }=T.MathUtils;
const level=8;
const sites=[[1.15,2.15],[-5.9,-4.5],[5.65,-5.2]];
const arches=[[0,-2.25,1],[-9,6,.72],[9,4,.77]];
const sandY=(x,z)=>.16*sin(.7*x+.4*z)+.13*cos(z*.9)+.1*sin(x*1.73-z*.63);

// Shared ripples across the lake ceiling and the sand. The colour ramps here
// are authored in display space, independent of the park's day/night cycle.
function water(scene,clock,quality={}) {
    const uniforms={t:clock};
    const vertexShader=`
        varying vec3 p;
        void main(){
            p=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`;
    const waves=`
        varying vec3 p;
        uniform float t;
        float net(vec2 q) {
            q+=.44*sin(q.yx*1.17+t*.65)+.20*cos(q.xy*2.06-t*.4);
            vec3 f=sin(vec3(q.x,q.y,q.x+q.y)*2.1+vec3(.4,.58,-.44)*t);
            return pow(max(.0,1.-abs(f.x+f.y+f.z)*.54),5.);
        }
        vec3 waterColor(vec3 dir){
            return mix(vec3(.025,.22,.45),vec3(.12,.75,.81),smoothstep(-.53,.4,dir.y));
        }`;
    const segments=quality.low ? 86 : quality.mobile ? 112 : 150;
    const floor=new T.PlaneGeometry(64,64,segments,segments).rotateX(-Math.PI/2);
    const attr=floor.attributes.position;
    for(let i=0;i<attr.count;i++) attr.setY(i,sandY(attr.getX(i),attr.getZ(i)));
    mesh(scene,floor,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:waves+`
        void main(){
            vec3 ray=p-cameraPosition;
            vec2 q=p.xz;
            float sand=.55+.20*sin(q.y*5.+sin(q.x*1.7))+.24*sin(q.x*.75+q.y*.46);
            vec3 col=mix(vec3(.27,.65,.69),vec3(.99,.85,.58),sand);
            col+=vec3(.19,.21,.16)*(net(q*1.95)+.44*net(q*2.85+.86));
            float fog=smoothstep(1.3,19.,length(ray));
            gl_FragColor=vec4(mix(col,waterColor(normalize(ray)),fog),1.);
        }`}));
    mesh(scene,new T.SphereGeometry(53,quality.low ? 24 : quality.mobile ? 30 : 36,quality.low ? 14 : quality.mobile ? 17 : 20),new T.ShaderMaterial({
        uniforms,side:T.BackSide,vertexShader,fragmentShader:waves+`
        void main(){
            vec3 d=normalize(p-cameraPosition);
            vec2 q=cameraPosition.xz+d.xz*(8.-cameraPosition.y)/max(.06,d.y);
            float sun=pow(max(dot(d,normalize(vec3(-.42,.62,-.81))),0.),9.);
            float wave=net(q*.79)+.48*net(q*1.33);
            vec3 col=waterColor(d)+vec3(.48,.29,.19)*sun;
            col+=smoothstep(.07,.48,d.y)*(.15+.25*sun)*vec3(.65,1.,1.)*wave;
            gl_FragColor=vec4(col,1.);
        }`
    }));
    // Subtle, tapered shafts of sunlight. Depth testing lets fish cross the beams.
    const rays=new T.ShaderMaterial({
        uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
        vertexShader:`varying vec2 v;
            void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 v; uniform float t;
            void main(){
                float x=(v.x-.5)*(.72+v.y*.56)+.032*sin(3.*v.y+.6*t);
                float k=1.-smoothstep(.015,.39,abs(x));
                gl_FragColor=vec4(.43,.96,1.,k*v.y*.28*(.75+.25*cos(17.*x+t)));
            }`
    });
    const plane=new T.PlaneGeometry(1,1);
    const shafts=[[-4,-5,2.6],[-2,-5,.94],[-1,-6,.56],[4,-9,4],[7,-2,1.2],[-8,2,3.4],[0,9,2],[3,10,.7]];
    for(const [x,z,w] of shafts.slice(0,quality.low ? 5 : quality.mobile ? 6 : shafts.length)) {
        mesh(scene,plane,rays,x,4.6,z,w,10,1).rotation.z=.44;
    }
}

function garden(scene,random,quality={}) {
    const rock=new T.DodecahedronGeometry(1,0);
    const stones=[],fronds=[],plants=[],fans=[],stars=[],shade=[];
    const transform=new T.Object3D();
    function scatter(proto,items) {
        const batch=new T.InstancedMesh(proto.geometry,proto.material,items.length);
        items.forEach(([x,y,z,a,w,h=w,d=w,c],i)=>{
            transform.position.set(x,y,z);
            transform.rotation.set(0,a,0);
            transform.scale.set(w,h,d);
            transform.updateMatrix();
            batch.setMatrixAt(i,transform.matrix);
            if(c) batch.setColorAt(i,new T.Color(c));
        });
        batch.frustumCulled=false;
        scene.add(batch);
        return batch;
    }
    const stone=(x,y,z,w,h,d,color)=>{
        stones.push([x,y,z,random()*tau,w,h,d,color]);
        shade.push([x,sandY(x,z)+.055,z,0,w*1.42,1,d*1.46]);
    };
    const grey=[0x245376,0x47748b,0x394778,0x4f8997];
    const rockTint=()=>grey[Math.floor(random()*4)];
    // An open swim-through arch sits behind the first pearl.
    for(const [x,z,k] of arches) {
        for(let i=0;i<=12;i++) {
            const a=i*Math.PI/12;
            stone(x+3.56*k*cos(a),k*(.3+4.15*sin(a)),z+.22*sin(a*6),
                k*(.87+random()*.39),k*.94,k*1.16,rockTint());
        }
        for(const s of [-1,1]) {
            for(let i=0;i<4;i++) stone(x+s*(3.53+i*.35)*k,.15,z+.89*cos(i),1.35*k,(2.8-i*.48)*k,1.23*k,rockTint());
            plants.push([x+s*3.18*k,4.13*k,z,0,.67*k]);
            fans.push([x+s*2.63*k,3.58*k,z+.62*k,0,.88*k]);
            fans.push([x+s*2.8*k,1.16*k,z+1.06*k,.56,1.24*k]);
            for(let i=0;i<4;i++) {
                const a=.19+i*.42;
                const dx=x+s*3.68*k*cos(a), dy=k*(.44+4.12*sin(a));
                stone(dx,dy,z+k,.47*k,.22*k,.52*k,i%2?0x32ac95:0x418ca1);
                plants.push([dx,dy+.08*k,z+1.12*k,.27*i,.51*k]);
            }
        }
    }
    for(let i=0;i<46;i++) {
        const a=i*tau/46, r=15.3+random()*1.4;
        stone(r*cos(a),0,r*sin(a),2.1+random(),2.3+random()*4.8,2.5,rockTint());
    }
    const stoneCount=quality.low ? 280 : quality.mobile ? 360 : 480;
    for(let i=0;i<stoneCount;i++) {
        const x=random()*26-13,z=random()*26-13,y=sandY(x,z);
        const w=.056+.25*random();
        stone(x,y,z,w,w*.68,w*.8,random()<.35?0xe6b992:rockTint());
    }

    // Grouped branching fans and broad leaf rosettes frame open sandy paths.
    const fan=new T.Group(),rosette=new T.Group(),star=new T.Group();
    for(let j=0;j<6;j++) {
        const s=j%2?1:-1, h=.47+random()*.62, dx=s*(.18+Math.floor(j/2)*.17),z=random()*.32;
        const coral=j%2?0xff622d:0xff1966;
        bar(fan,coral,.073,[0,0,0],[dx,h*.57,z]);
        bar(fan,coral,.065,[dx,h*.57,z],[dx,h,z]);
        ball(fan,0xffa17c,dx,h,z,.067);
        bar(fan,coral,.045,[dx,h*.65,z],[dx+s*.15,h*.81,z-.1]);
        ball(fan,0xffc19f,dx+s*.15,h*.81,z-.1,.048);
    }
    for(let j=0;j<11;j++) {
        const a=tau*j/11;
        const leaf=group(rosette);
        leaf.rotation.y=a;
        ball(leaf,j%2?0x65d6aa:0xaedd53,.29,.38,0,.145,.57,.07).rotation.z=-.46-random()*.6;
    }
    for(let i=0;i<5;i++) {
        const arm=group(star);
        arm.rotation.y=tau*i/5;
        ball(arm,0xf46439,.18,.02,0,.22,.057,.086);
        for(let j=0;j<3;j++) ball(arm,0xffb547,.095+j*.09,.073,0,.024);
    }
    ball(star,0xff7633,0,.045,0,.16,.066,.16);
    const plantCount=quality.low ? 62 : quality.mobile ? 82 : 98;
    for(let i=0;i<plantCount;i++) {
        const a=random()*tau,r=3.6+random()*10.8;
        const x=r*cos(a),z=r*sin(a),y=sandY(x,z);
        if ((Math.abs(x)<2.2 && z>-5) || sites.some(([u,v])=>Math.hypot(x-u,z-v)<1.65)) continue;
        const k=.52+random()*.91;
        (i%3?plants:fans).push([x,y-.12,z,random()*tau,k]);
        for(let j=0;j<7;j++) {
            const dx=x+random()-.5,dz=z+random()-.5;
            fronds.push([dx,sandY(dx,dz)-.15,dz,random()*tau,.5+random(),k*(.7+random()*1.65),1,
                [0x06a782,0x46ce82,0x30bec0,0x88c95a][j%4]]);
        }
    }
    for(const [x,z] of sites) {
        for(const s of [-1,1]) {
            plants.push([x+s*1.17,sandY(x+s*1.17,z)-.07,z-.13,s,.76]);
            fans.push([x+s*1.59,sandY(x+s*1.59,z)-.09,z-.45,.3*s,.93]);
        }
    }
    for(let i=0;i<40;i++) {
        const x=random()*20-10,z=random()*20-10;
        stars.push([x,sandY(x,z)+.074,z,random()*tau,.6+random()*.57]);
    }
    scatter(bake(star),stars);
    scatter(bake(fan),fans);
    scatter(bake(rosette),plants);
    scatter(new T.Mesh(rock,new T.MeshStandardMaterial({flatShading:true})),stones);
    const shadow=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.012,.16,.19,.4*(1.-smoothstep(.08,.5,length(v-.5))));}`
    }));
    scatter(shadow,shade);
    const leaf=new T.PlaneGeometry(.29,1,1,8).translate(0,.5,0);
    const xyz=leaf.attributes.position;
    for(let i=0;i<xyz.count;i++) {
        const v=xyz.getY(i);
        xyz.setX(i,xyz.getX(i)*(.05+sin(v*3.14))+.14*sin(v*6.28));
    }
    const clock={value:0};
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
    mat.onBeforeCompile=s=>{
        s.uniforms.t=clock;
        s.vertexShader="uniform float t;\n"+s.vertexShader.replace("#include <begin_vertex>",
            "vec3 transformed=position; transformed.x+=.29*position.y*sin(t*1.4+instanceMatrix[3].x+position.y*2.);");
    };
    scatter(new T.Mesh(leaf,mat),fronds);
    return clock;
}

function equipment(player) {
    const head=player.getObjectByName("Head"), chest=player.getObjectByName("Chest") || player.getObjectByName("Spine");
    const mask=group(head || player,0,head?.199:1.13,head?.032:.06);
    const navy=0x123953, gold=0xffb533, mint=0x53f3d1;
    mesh(mask,new T.TorusGeometry(.33,.034,8,32),navy,0,0,-.05,1.09,1,1.13).rotation.x=Math.PI/2;
    mesh(mask,new T.TorusGeometry(.26,.026,10,44),gold,0,0,.295,1.16,.598,1);
    mesh(mask,new T.TorusGeometry(.26,.016,9,44),navy,0,0,.313,1.07,.547,1);
    ball(mask,new T.MeshPhongMaterial({color:0x89ffff,transparent:true,opacity:.19,depthWrite:false,shininess:94}),
        0,0,.304,.288,.146,.064);
    tube(mask,0xacffff,.008,[[-.213,.076,.334],[-.175,.095,.339],[-.129,.111,.337]]);
    for (const s of [-1,1]) {
        bar(mask,navy,.038,[s*.286,0,.288],[s*.352,.002,.016]);
        ball(mask,mint,s*.344,0,.06,.047,.078,.09);
    }
    ball(mask,navy,0,-.154,.24,.103,.088,.107);
    ball(mask,mint,0,-.152,.32,.071,.068,.048);
    tube(mask,navy,.031,[[0,-.156,.3],[.22,-.17,.323],[.386,-.18,.233],[.39,-.33,-.18],[.21,-.22,-.434]]);
    tube(mask,gold,.026,[[-.358,-.024,.032],[-.433,.015,.013],[-.445,.43,.018]]);
    bar(mask,0xff6737,.035,[-.445,.378,.018],[-.445,.456,.018]);
    const pack=group(chest || player,0,chest?.102:.68,-.245);
    for (const s of [-1,1]) {
        const x=.103*s;
        ball(pack,navy,x,0,0,.109,.314,.106);
        bar(pack,gold,.121,[x,-.208,0],[x,.208,0]);
        for (const y of [-.14,.14]) bar(pack,navy,.125,[x,y-.024,0],[x,y+.024,0]);
        bar(pack,mint,.061,[x,.3,0],[x,.357,0]);
        tube(pack,navy,.026,[[x,.14,0],[s*.16,.233,.194],[s*.172,.148,.383],[s*.173,-.13,.374],[x,-.15,.055]]);
    }
    const fins=[];
    for(const side of ["L","R"]) {
        const joint=player.getObjectByName("Foot."+side);
        const foot=joint || player.getObjectByName(side==="L"?"LeftFoot":"RightFoot");
        if(!foot) continue;
        const pivot=group(foot);
        if(joint) {
            // Foot axes in these CharacterKit rigs point down the leg.
            const bind = new T.Quaternion();
            player.getWorldQuaternion(bind);
            joint.getWorldQuaternion(pivot.quaternion).invert().multiply(bind);
        }
        const fin=group(pivot,0,-.085,.13);
        ball(fin,navy,0,0,0,.119,.063,.154);
        ball(fin,0x13d7c6,0,-.02,.163,.147,.035,.263);
        for(const s of [-1,1]) bar(fin,gold,.014,[s*.068,0,.016],[s*.121,0,.313]);
        fins.push(fin);
    }
    const gear=[mask,pack,...fins];
    return visible=>gear.forEach(o=>o.visible=visible);
}

function wildlife(scene,random,quality={}) {
    const fish=[];
    const scale=quality.low ? .68 : quality.mobile ? .84 : 1;
    for (const [kind,x,y,z,n] of [[0,-1.88,2.34,2.02,5],[1,2.4,2.6,.9,6],[2,-3.4,3.2,-5.4,6],
        [3,5,1.76,-4.2,5],[0,0,4.3,-8,7],[1,4.6,2.7,7.2,5],[3,-6,1.82,6,5],[2,-8,3.1,-.55,4]]) {
        for(let i=0;i<Math.max(2,Math.round(n*scale));i++) {
            const f=makeFish(scene,kind,quality);
            f.root.scale.setScalar(.64+random()*.71);
            fish.push({...f,x,y:y+.82*random(),z:z+1.6*random(),phase:i*tau/n,dir:kind%2?1:-1});
        }
    }
    // A single draw call for air rings and glints. The closest column follows the regulator.
    const count=196,coords=new T.BufferAttribute(new Float32Array(count*3),3);
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",coords);
    const bubbles=new T.Points(geo,new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`void main(){
            vec4 view=modelViewMatrix*vec4(position,1.);
            gl_PointSize=clamp(48./(-view.z),1.,22.);
            gl_Position=projectionMatrix*view;
        }`,
        fragmentShader:`void main(){
            vec2 q=gl_PointCoord-.5;
            float r=length(q);
            float edge=smoothstep(.31,.42,r)*(1.-smoothstep(.42,.5,r));
            float glow=1.-smoothstep(.06,.16,length(q+vec2(.19)));
            gl_FragColor=vec4(.70,1.,1.,.42*edge+.75*glow+.07*(1.-step(.39,r)));
        }`
    }));
    scene.add(bubbles);
    bubbles.frustumCulled=false;
    const sources=Array.from({length:count},(_,i)=>({x:9*sin(i%12*2.4),z:8*cos(i%12*2.4),phase:random(),rate:.08+.15*random()}));
    return (time,pos)=>{
        for(const f of fish) {
            const t=f.phase+time*.65*f.dir;
            f.root.position.set(f.x+2.08*sin(t),f.y+.24*sin(t*2+time*.54),f.z+.79*cos(t));
            const away=f.root.position.distanceTo(pos);
            if (away<1.68) f.root.position.y+=(1.68-away)*.89;
            f.root.rotation.set(0,Math.atan2(f.dir*.79*sin(t),2.08*f.dir*cos(t)),.09*cos(t*2),"YXZ");
            f.tail.rotation.y=.62*sin(time*10+f.phase);
        }
        sources.forEach(({x,z,phase,rate},i)=>{
            const close=i<13, t=(phase+time*(close?.42:rate))%1;
            const y=close?pos.y+.49+t*3:t*level;
            coords.setXYZ(i,(close?pos.x+.32:x)+.25*sin(8*t+i),y,(close?pos.z:z)+.23*cos(t*7+i));
        });
        coords.needsUpdate=true;
    };
}

function pearl(scene,x,z) {
    const y=sandY(x,z);
    const shell=group(scene,x,y+.11,z);
    const lid=group(shell,0,0,-.39);
    lid.rotation.x=-.98;
    for (let i=-5;i<=5;i++) {
        const rib=group(lid);
        rib.rotation.y=i*.185;
        ball(rib,i%2?0xff99ae:0xffc7b8,0,0,.44,.132,.104,.55);
    }
    ball(shell,0xca6295,0,0,.036,.75,.196,.56);
    ball(shell,0xffcfb9,0,.097,.06,.672,.146,.497);
    const gem=group(shell);
    ball(gem,new T.MeshStandardMaterial({color:0xfff9c8,emissive:0xffb953,emissiveIntensity:1.16,roughness:.2}),0,0,0,.253);
    const halo=mesh(gem,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,
        vertexShader:`varying vec2 v; void main(){v=uv;
            gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}`,
        fragmentShader:`varying vec2 v; void main(){
            float d=max(0.,1.-2.*length(v-.5));
            gl_FragColor=vec4(1.,.72,.23,d*d*.91);
        }`
    }));
    for (let i=0;i<5;i++) {
        const a=tau*i/5;
        const spark=group(gem,.44*cos(a),.41*sin(a),.13);
        ball(spark,0xffea68,0,0,0,.022,.099,.022);
        ball(spark,0xfff9d9,0,0,0,.075,.024,.024);
    }
    return {x,z,y,gem,halo,lid};
}

// A separate scene keeps the opaque lake surface, weather and town out of
// the underwater view. The original player and skeleton move between roots.
export function createDive(player,play,quality={}) {
    let seed=841;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const scene=new T.Scene();
    scene.fog=new T.FogExp2(0x177aa3,.061);
    scene.add(new T.HemisphereLight(0xc1faff,0x98c3c9,1.31));
    const sun=new T.DirectionalLight(0xfffbd8,2.1);
    sun.position.set(-6,9,4);
    scene.add(sun);
    // Pass the renderer quality through.  The previous call omitted this
    // argument even though garden() uses it for the instanced detail counts.
    // That raised a ReferenceError on the first dive click after partially
    // constructing the underwater scene, which looked like a frozen page.
    const clock=garden(scene,random,quality);
    water(scene,clock,quality);
    const swim=wildlife(scene,random,quality);
    const pearls=sites.map(([x,z])=>pearl(scene,x,z));
    const diver=group(scene),suit=group(diver),pos=diver.position;
    const gear=equipment(player);
    const look=V(),offset=V(),candidate=V();
    let found=0, pace=0;
    function blocked(p) {
        return arches.some(([x,z,k])=>{
            if(Math.abs(p.z-z)>1.34*k) return false;
            const side=Math.abs(p.x-x)/k,h=p.y/k;
            const radius=Math.hypot(side/3.56,(h-.3)/4.15);
            return (radius>.59 && radius<1.42) || (side>2.16 && side<5.55 && h<3.15);
        });
    }
    const gearPool = new Map(), buddies = [];
    const goal = V(), next = V(), ray = V(), delta = V();
    function free(p,buddy) {
        return Math.hypot(p.x,p.z)<11.15 && !blocked(p) && p.distanceToSquared(pos)>1.52 &&
            buddies.every(b=>b===buddy || b.frame.position.distanceToSquared(p)>1.52);
    }
    function swimTogether(dt,time,snap=false) {
        for (const [i,b] of buddies.entries()) {
            const {frame,body,r} = b, p = frame.position;
            const side = [-1,1,0][i], angle = diver.rotation.y;
            // Outside lanes for adults. The centre lane is ahead of the
            // leader and higher up, leaving room for fins and the camera.
            let foundSlot = false;
            for (let j=0;j<24;j++) {
                const a = angle + (j%2 ? -1 : 1)*Math.ceil(j/2)*tau/16;
                const across = side*(j<16 ? 1.72 : 2.28);
                const ahead = side ? .38 : (j<16 ? 1.86 : 2.52);
                goal.set(pos.x+cos(a)*across+sin(a)*ahead,
                    clamp(pos.y+(side ? .25 : .94)+.10*sin(time*1.8+i),1.35,6.52),
                    pos.z-sin(a)*across+cos(a)*ahead);
                if (free(goal,b)) { foundSlot = true; break; }
            }
            if (foundSlot) {
                const gap = p.distanceTo(goal);
                next.copy(p).lerp(goal,Math.min(1,dt*5.2/Math.max(.001,gap)));
                if (snap || gap>4.7 || !free(p,b)) p.copy(goal);
                else if (free(next,b)) { p.copy(next); b.stuck=0; }
                else if ((b.stuck+=dt)>.55) { p.copy(goal); b.stuck=0; }
            }
            frame.rotation.y=angle;
            body.rotation.x=suit.rotation.x+.045*sin(time*2+i);
            body.rotation.z=.065*sin(time*3.6+i*2);
            r.actor.animate(time+i*.65,dt,pace,false,0,null,0,"dive");
        }
    }
    function enter(guests=[]) {
        found=pace=clock.value=0;
        pos.set(0,2.04,guests.length ? 6.38 : 7.5);
        diver.rotation.y=Math.PI-.39;
        suit.rotation.set(.99,0,0);
        suit.position.y=0;
        suit.add(player);
        player.position.set(0,-.96,0);
        player.rotation.set(0,0,0);
        gear(true);
        for (const r of guests) {
            if (!gearPool.has(r)) {
                const frame=group(scene), body=group(frame);
                gearPool.set(r,{r,frame,body,equip:equipment(r.actor.root)});
            }
            const b=gearPool.get(r);
            buddies.push(b);
            b.stuck=0;
            b.body.add(r.actor.root);
            r.actor.root.position.set(0,-r.targetHeight*.72,0);
            r.actor.root.rotation.set(0,0,0);
            r.actor.root.visible=true;
            b.equip(true);
        }
        swimTogether(0,0,true);
        for (const p of pearls) p.gem.visible=true;
    }
    function update(dt,x,z,rise,yaw) {
        const time=clock.value+=dt;
        const strength=Math.hypot(x,z);
        const step=3.3*dt/Math.max(1,strength);
        pace=Math.min(1,strength+Math.abs(rise)*.35);
        candidate.copy(pos);
        const attempt=axis=>{
            if (Math.hypot(candidate.x,candidate.z)<10.85 && !blocked(candidate)) pos[axis]=candidate[axis];
            else candidate[axis]=pos[axis];
        };
        candidate.x+=(cos(yaw)*x-sin(yaw)*z)*step;
        attempt("x");
        candidate.z+=(-cos(yaw)*z-sin(yaw)*x)*step;
        attempt("z");
        candidate.y=clamp(pos.y+rise*dt*2.13,1.06,6.65);
        attempt("y");
        if (strength>.01) {
            const delta=yaw+Math.atan2(x,-z)-diver.rotation.y;
            diver.rotation.y+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*8));
        }
        suit.rotation.x=T.MathUtils.damp(suit.rotation.x,.99+.35*pace-rise*.35,7,dt);
        suit.rotation.z=.065*sin(time*3.6);
        suit.position.y=.065*sin(time*2.5);
        swimTogether(dt,time);
        swim(time,pos);
        for (const p of pearls) {
            p.lid.rotation.x=T.MathUtils.damp(p.lid.rotation.x,p.gem.visible?-.98:-.21,4,dt);
            if(!p.gem.visible) continue;
            p.gem.position.set(0,1.22+.11*sin(time*2+p.x),0);
            p.gem.rotation.y=.64*time;
            p.halo.scale.setScalar(1+.1*sin(time*3));
            const near = q => q.y<3.22 && (p.x-q.x)**2+(p.z-q.z)**2<1.79**2;
            if (near(pos) || buddies.some(b=>near(b.frame.position))) {
                p.gem.visible=false;
                found++;
                play(found===3?[523,659,784,1047,1319]:[659,988],.12,.08);
            }
        }
        return pace;
    }
    let closeUp=false;
    function cameraPose(camera,yaw,tilt,zoom,first) {
        player.visible=!first;
        const pitch=tilt-(first?.41:.12);
        offset.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
        look.copy(pos);
        if(first) {
            camera.position.copy(pos);
            look.addScaledVector(offset,-4);
        } else {
            // Frame the swimmer to one side so the first pearl stays visible.
            const side=buddies.length ? 0 : camera.aspect<.8?.40:.79;
            look.x+=cos(yaw)*side;
            look.z-=sin(yaw)*side;
            look.y+=.42;
            const reach=(buddies.length ? Math.max(5.6,3.22/camera.aspect) : camera.aspect<.8?5.53:4.86)*zoom;
            camera.position.copy(look);
            for(let d=.24;d<=reach+.01;d+=.12) {
                candidate.copy(look).addScaledVector(offset,d);
                if (blocked(candidate) || Math.hypot(candidate.x,candidate.z)>12.64) break;
                camera.position.copy(candidate);
            }
            camera.position.y=clamp(camera.position.y,.56,level-.18);
            closeUp=camera.position.distanceTo(look)<(closeUp?1.52:1.12);
            if(closeUp){
                player.visible=false;
                camera.position.copy(pos);
                look.copy(pos).addScaledVector(offset,-4);
            }
        }
        // Keep the leader visible when orbiting past a nearby swimmer.
        ray.subVectors(pos,camera.position);
        for (const b of buddies) {
            delta.subVectors(b.frame.position,camera.position);
            const t=clamp(delta.dot(ray)/Math.max(.001,ray.lengthSq()),0,1);
            b.r.actor.root.visible=delta.addScaledVector(ray,-t).lengthSq()>(b.r.actor.root.visible?.54:.79);
        }
        camera.lookAt(look);
    }
    function clue(yaw) {
        if(found===3) return "珍珠找齐啦！去看看鱼群吧";
        let closest=Infinity,angle=0;
        for(const p of pearls) {
            if (!p.gem.visible) continue;
            const distance=Math.hypot(p.x-pos.x,p.z-pos.z);
            if(distance<closest) {
                closest=distance;
                angle=Math.atan2(p.x-pos.x,pos.z-p.z)+yaw;
            }
        }
        const arrow=["↑","↗","→","↘","↓","↙","←","↖"][T.MathUtils.euclideanModulo(Math.round(angle*8/tau),8)];
        return "珍珠 "+found+" / 3　"+(pos.y>=3.22 && closest<3?"往下潜":arrow+" "+Math.ceil(closest)+" 米");
    }
    return {scene,enter,update,cameraPose,clue,
        leave(){
            gear(false);
            player.visible=true;
            for (const b of buddies) {
                b.equip(false);
                b.r.actor.root.visible=true;
                b.r.actor.root.removeFromParent();
            }
            closeUp=false;
            buddies.length=0;
        },
        get depth(){return (level-pos.y).toFixed(1);}
    };
}
