// Three toys, modelled from the family's photo. The nose is at -Z.
// Batch connected surfaces by joint, so each fin or arm needs just one draw.
const T = window.THREE;
const { sin, cos, PI, pow, abs, max, min } = Math;
const { clamp, smoothstep } = T.MathUtils;
const tau = 2*PI;
const color = hex => new T.Color(hex);
const point = (...p) => new T.Vector3(...p);
const mix = (a,b,t) => a.clone().lerp(b,clamp(t,0,1));

function surfaces(material) {
    const vertices=[], colors=[], indices=[];
    function grid(cols,rows,closed,fn) {
        const base=vertices.length/3, stride=closed?cols:cols+1;
        for(let i=0;i<=rows;i++) for(let j=0;j<stride;j++) {
            const [x,y,z,c]=fn(j/cols,i/rows);
            vertices.push(x,y,z); colors.push(c.r,c.g,c.b);
            if(i===rows || j===cols)continue;
            const a=base+i*stride+j,b=base+i*stride+(j+1)%stride;
            indices.push(a,b,a+stride, b,b+stride,a+stride);
        }
    }
    function knob(x,y,z,rx,ry,rz,c,rough=0,n=10) {
        grid(n,6,true,(u,v)=>{
            const a=tau*u,b=PI*(v-.5),w=cos(b)*(1+rough*cos(5*a+z)*sin(4*b+x));
            return [x+rx*cos(a)*w,y+ry*sin(b),z+rz*sin(a)*w,c.clone().multiplyScalar(.8+.28*v)];
        });
    }
    // Sweep a tapered section through the elbow, finger or fin ray.
    function tube(path,radii,c,n=9) {
        const pts=path.map(p=>point(...p));
        const axis=pts.at(-1).clone().sub(pts[0]).normalize();
        const up=abs(axis.y)<.8?point(0,1,0):point(0,0,1);
        const rings=pts.map((p,i)=>{
            const d=pts[min(i+1,pts.length-1)].clone().sub(pts[max(0,i-1)]).normalize();
            const side=point().crossVectors(up,d).normalize();
            return [p,side,point().crossVectors(d,side)];
        });
        grid(n,pts.length-1,true,(u,v)=>{
            const i=Math.round(v*(pts.length-1)), [p,a,b]=rings[i],r=radii[i];
            const q=p.clone().addScaledVector(a,cos(tau*u)*r).addScaledVector(b,sin(tau*u)*r);
            return [q.x,q.y,q.z,Array.isArray(c)?c[i]:c];
        });
    }
    function mesh(parent,tail=false) {
        const g=new T.BufferGeometry();
        g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
        g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
        g.setIndex(indices);g.computeVertexNormals();
        if(tail){
            // Two quarter-cycle poses make a travelling wave. Plates and
            // flukes use the same displacement as the skin beneath them.
            g.morphTargetsRelative=true;
            g.morphAttributes.position=[0,PI/2].map(phase=>{
                const shift=new Float32Array(vertices.length);
                for(let i=0;i<vertices.length;i+=3){
                    const z=vertices[i+2],w=smoothstep(z,-.8,9),a=phase-z*.46;
                    shift[i]=w*1.55*sin(a);
                    shift[i+1]=w*(cos(a)*.87+.19*vertices[i]);
                }
                return new T.BufferAttribute(shift,3);
            });
        }
        const result=new T.Mesh(g,material);
        parent.add(result);
        return result;
    }
    return {grid,knob,tube,mesh};
}

function body(root,mat,rock,wing) {
    const s=surfaces(mat);
    const back=color(rock?0x975435:wing?0xad4b29:0x466682);
    const side=color(rock?0xe5a461:wing?0xe38b4f:0xa3c4d1);
    const belly=color(rock?0xfad39c:wing?0xffda98:0xe0ede1);
    const deep=color(0x050920),fold=color(rock?0x673849:wing?0x723b41:0x3a4463);
    const rim=color(rock?0xffc380:wing?0xffb97d:0xbcdbea);
    const width=wing?2.55:rock?1.95:2.16,height=wing?1.44:rock?1.96:2.16;
    // A continuous curved tunnel folds back over the rolled lip into the
    // flanks. Ring radii are relative to the different mouth proportions.
    const profile=[
        [-.45,0,0],[-.8,.18,.16],[-1.55,.46,.47],[-2.85,.69,.67],[-3.76,.79,.78],
        [-4.13,.831,.82],[-4.28,.872,.87],[-4.32,.93,.93],[-4.22,.986,.98],
        [-3.95,1,1],[-3.46,.995,1],[-2.35,1.033,1.06],[-.92,1.035,1.08],
        [.48,.97,1.03],[2.13,.81,.84],[3.76,.594,.64],[5.5,.38,.41],[6.83,.215,.24],
        [7.87,wing?.166:.105,wing?.137:.1],[8.54,0,0]
    ];
    const path=new T.CatmullRomCurve3(profile.map(p=>point(...p)),false,"catmullrom",.43);
    function skin(a,t){
        const p=path.getPoint(t/(profile.length-1)),b=sin(a),l=cos(a);
        const lip=1-smoothstep(t,8,15),front=smoothstep(t,0,6)*lip;
        const facets=rock?.036*sin(7*a+t)+.024*cos(12*a-2*t):.009*cos(4*a+.4*t);
        const w=1+facets*lip+.025*cos(5*a)*front;
        const x=width*p.y*l*w*(1-.095*front*b);
        const y=height*p.z*b*w+.26*smoothstep(t,9,15)+.28*smoothstep(t,16,19);
        const z=p.x+front*(.22*b-.13*l*l+.059*sin(3*a));
        return [x,y,z];
    }
    s.grid(52,76,true,(u,v)=>{
        const a=tau*u,t=v*19,[x,y,z]=skin(a,t),b=sin(a);
        let c;
        if(t<=6) {
            const r=smoothstep(t,.55,6);
            c=mix(deep,fold,r*r*(.91+.09*sin(7*t+cos(5*a))));
            c=mix(c,rim,.54*smoothstep(t,5,6));
        } else {
            const mottling=sin(4*a+2*z)*cos(7*a-z)*.033+.023*cos(11*a+4*z);
            c=mix(side,back,smoothstep(b+mottling,-.2,.85));
            c=mix(c,belly,1-smoothstep(b+mottling,-.83,-.13));
            c=mix(c,rim,1-smoothstep(t,7,10));
            const bars=pow(.5+.5*sin(5.6*z+3*b+2*sin(2*a)),5)*smoothstep(t,10,14);
            c.multiplyScalar(1+mottling-(rock?.26:.105)*bars);
        }
        return [x,y,z,c];
    });
    if(rock){
        // Overlapping rows of sandstone scutes, including the crown and tail.
        for(let j=-3;j<=3;j++)for(let i=0;i<10;i++){
            const t=10.86+i*.72+.37*(abs(j)%2);
            const a=PI*.5+j*.428+.06*sin(i*4+j);
            const [x,y,z]=skin(a,t),r=(1-.62*smoothstep(t,13,17))*(1+.18*sin(3*i+j));
            const c=mix(back,side,.23+.43*abs(sin(4*i+2*j)));
            s.knob(x*1.018,y*1.021,z,.48*r,.35*r,.61*r,c,.226,8);
            if((i+j)%3===0)s.knob(x+.17*r,y+.22*r,z+.07,.22*r,.19*r,.25*r,rim,.14,7);
        }
    }
    for(const sign of [-1,1]){
        const edge=color(wing?0x813c34:0x486a86);
        if(!rock)for(let i=0;i<3;i++){
            const z=-2.69+i*.52;
            const arc=[],ridge=[];
            for(let j=0;j<=6;j++){
                const v=j/6,b=.43-v*.69;
                const x=width*sign*(1.027+.014*i)*Math.sqrt(1-b*b);
                arc.push([x,b*height,z+.28*sin(PI*v)]);
                ridge.push([x*1.006,b*height,z+.28*sin(PI*v)+.12]);
            }
            s.tube(arc,[0,.07,.092,.095,.081,.058,0],edge);
            s.tube(ridge,[0,.047,.078,.094,.076,.04,0],side);
        }
        for(let i=0;i<26;i++){
            const a=.31+.12*sin(i*1.56)+.115*sin(i*.5);
            const [x,y,z]=skin(sign===1?a:PI-a,11.73+i*.231);
            const r=.045+.052*pow(cos(i*7),2);
            s.knob(x,y,z,r,r*.76,r*1.21,rock?belly:wing?color(0xffde7e):color(0x98fffb),0,6);
        }
        if(wing){
            // Forked, cambered whale flukes with a notch at the centre.
            s.grid(26,16,true,(u,v)=>{
                const a=u*tau, chord=.94*(1-v*v)+.05;
                return [sign*(.01+3.1*v),.51+v*v*.58+.22*sin(a)*(1-v),
                    8.14+1.65*v*v+.12*sin(PI*v)+chord*cos(a),
                    mix(back,belly,.5+.25*sin(a)+.16*cos(26*v))];
            });
        }
    }
    return s.mesh(root,true);
}

function arm(parent,mat,rock) {
    const s=surfaces(mat),f=surfaces(mat);
    const c=color(rock?0xbf7c46:0x8caec2),h=color(rock?0xffce84:0xc0e3e9);
    const dark=color(rock?0x8a4a2c:0x547693);
    const r=rock?1.24:1;
    s.tube([[-.45,0,0],[0,0,0],[.62,.14,0],[1.3,.46,.02],[2.24,.86,.09],[3,1.1,.13],[3.48,1.14,.13]],
        [.76,.67,.5,.4,.36,.46,.1].map(n=>n*r),[dark,c,c,h,c,c,dark],16);
    s.knob(3,1.1,.13,.56*r,.54*r,.53*r,c,rock?.15:0,15);
    const shoulder=s.mesh(parent);
    shoulder.position.set(1.76,.04,-1.41);
    f.tube([[0,.13,0],[.07,-.36,-.03],[.26,-1.1,-.11],[.39,-1.75,-.23],[.46,-2.43,-.39],[.48,-2.76,-.53]],
        [.32,.38,.30,.28,.4,.54].map(n=>n*r),[dark,c,c,c,h,c],15);
    f.knob(.5,-2.78,-.52,.59*r,.31,.56,c);
    // Webbing, knuckle pads and separate rounded fingertips.
    f.grid(24,7,false,(u,v)=>{
        const a=(u-.5)*2.26;
        const l=v*(1.14+.09*cos(8*PI*u));
        return [.51+l*sin(a),-2.61-.58*v-.06*sin(a*3),-.54-l*cos(a),mix(c,h,v)];
    });
    for(let j=-2;j<=2;j++){
        const a=j*.56,l=1.37-.085*abs(j);
        const tip=[.5+l*sin(a),-3.22,-.54-l*cos(a)];
        f.tube([[.5+.25*sin(a),-2.73,-.6],[.5+.76*sin(a),-2.94,-.54-.76*cos(a)],tip],
            [.23,.151*r,.109*r],[c,c,h]);
        f.knob(...tip,.123*r,.116,.147*r,h,0,8);
    }
    if(rock)for(let i=0;i<18;i++){
        const a=2.41*i,v=i/18,b=.47+.13*sin(i*4);
        f.knob(.44*v+b*cos(a),.15-2.9*v,b*sin(a)-v*.4,.293,.326,.275,
            i%2?dark:h,.21,7);
    }
    const elbow=f.mesh(shoulder);
    elbow.position.set(3,1.1,.13);
    return (t,signal)=>{
        shoulder.rotation.z=.055+.17*sin(t)+signal*.46;
        shoulder.rotation.y=.29*sin(t-.76);
        elbow.rotation.x=-.2+.34*sin(t-1.4);
        elbow.rotation.z=.16*cos(t)+signal*(.38+.27*sin(6*t));
    };
}

function fin(parent,mat) {
    const f=surfaces(mat);
    const root=color(0xa54634),edge=color(0xffcc77),web=color(0xea8540);
    function sail(u,v) {
        const a=-.85+2.11*u,L=(4.68+.45*sin(PI*u)-.46*u)*v;
        return [L*cos(a*.87),v*(.65+.95*sin(PI*u)+.115*cos(tau*10*u))+.74*v*v,
            L*sin(a)+1.36*u-.23];
    }
    f.grid(80,12,false,(u,v)=>{
        const p=sail(u,v*(1-.064*pow(sin(10*PI*u),2)*v));
        const c=mix(root,web,v+.13*cos(10*tau*u));
        return [...p,mix(c,edge,smoothstep(v,.78,.98))];
    });
    for(let i=0;i<=10;i++){
        const pts=Array.from({length:8},(_,j)=>sail(i/10,j/7));
        f.tube(pts,[.15,.114,.098,.092,.08,.073,.047,.012],i%2?web:edge,6);
        f.knob(...sail(i/10,.78),.105,.097,.081,edge,0,7);
    }
    const wing=f.mesh(parent);
    wing.position.set(1.98,-.14,-1.26);
    return (t,signal)=>{
        wing.rotation.z=-.12+.39*sin(t)+signal*.38*sin(t*3);
        wing.rotation.y=-.25+.13*cos(t);
        wing.rotation.x=.15*sin(t-.8);
    };
}

function creature(scene,name,i) {
    const root=new T.Group();
    root.name=name;
    scene.add(root);
    const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
        specular:i===1?0x100805:0x101721,shininess:i===1?11:25});
    const spine=body(root,mat,i===1,i===2);
    const limbs=[-1,1].map(sign=>{
        const side=new T.Group();
        side.scale.x=sign;root.add(side);
        return i===2?fin(side,mat):arm(side,mat,i===1);
    });
    function swim(t,greeting){
        const phase=t*[1.14,.81,1.58][i]+i;
        const beat=phase+greeting*sin(phase*4)*.53;
        spine.morphTargetInfluences[0]=sin(beat);
        spine.morphTargetInfluences[1]=cos(beat);
        limbs[0](beat,greeting);
        limbs[1](beat+(i===2?0:.78),greeting*.4);
        root.rotation.x=.05*cos(phase)+.065*greeting-(i===2?.115:0);
        root.rotation.z=.055*sin(phase)+greeting*.12*sin(phase*3);
    }
    return {root,swim};
}

// A deeper bowl beyond the course, with a dark seabed fading into the
// water. Batched separately so it replaces the far more detailed race track.
function basin(scene){
    const group=new T.Group();
    group.position.z=40;
    scene.add(group);
    const bed=surfaces(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    const sand=color(0x17657b),dark=color(0x084361),lit=color(0x369997);
    bed.grid(96,64,true,(u,v)=>{
        const a=tau*u,r=75*v,x=r*cos(a),z=r*sin(a);
        const ripple=sin(x+.46*sin(z))+cos(z*1.15+.7*sin(x)),q=ripple*ripple;
        const y=-.5+.075*ripple+smoothstep(r,8,21)*(.5+.66*sin(8*a+r*.4));
        return [x,y,z,mix(mix(sand,dark,smoothstep(r,7,22)),lit,.053*q)];
    });
    bed.mesh(group);
    const reef=surfaces(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    for(let i=0;i<43;i++){
        const a=i*2.4,d=i<24?16+4*sin(i*8.6):30+3*cos(i);
        const x=cos(a)*d,z=sin(a)*d;
        const h=i<24?1.69+1.43*cos(i*15):6+5*sin(i*4);
        const c=mix(color(0x102d50),color(0x156275),.44+.32*sin(i));
        reef.knob(x,-1.1,z,5,h+1.2,5,c,.19,13);
        if(i>=24)continue;
        for(let j=0;j<5;j++){
            const b=j*2.23,r=1.2+.56*cos(j+i);
            const dx=x+cos(b)*2.1,dz=z+sin(b)*1.85;
            reef.knob(dx,h-.68,dz,r,.7*r,r*.8,c,.25,8);
            const coral=mix(color(0xbf4a7e),color(0xff9b54),.5+.48*sin(i+2*j));
            if(j%2){
                for(let k=-1;k<=1;k++){
                    const l=.99+.54*sin(i*7+j+k);
                    reef.tube([[dx,h-.3,dz],[dx+k*.36,h+l*.6,dz+.23*k],[dx+.43*k,h+l,dz+.33*k]],
                        [.13,.083,.035],coral,6);
                }
            }else{
                const length=1.16+1.02*cos(i*2+j);
                for(let k=-1;k<=1;k++){
                    reef.grid(2,7,false,(u,v)=>{
                        const w=sin(PI*v),p=u-.5;
                        return [dx+.47*sin(v*5+j)+.65*k*v+.41*w*p,h-.58+(length+1)*v,
                            dz+.27*sin(PI*v+k)+.13*w*abs(p),mix(color(0x195961),color(0x3fe4ad),v)];
                    });
                }
            }
        }
    }
    reef.mesh(group);
    const flecks=[];
    for(let i=1;i<380;i++){
        const r=8+22*abs(sin(i*33));
        flecks.push(r*sin(i*8.31),2+16*abs(sin(i*1.17)),r*cos(i*8.31));
    }
    const dust=new T.BufferGeometry();
    dust.setAttribute("position",new T.Float32BufferAttribute(flecks,3));
    const plankton=new T.Points(dust,new T.PointsMaterial({color:0x9aeaff,
        size:.087,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}));
    group.add(plankton);
    return {group,plankton};
}

// Faint shafts and a school of bubbles are shared by all three encounters.
function water(scene) {
    const beams=new T.Group();
    const geo=new T.BufferGeometry(),v=[],c=[],idx=[];
    const tint=color(0x65d7ec);
    for(let i=0;i<22;i++){
        const a=tau*i/22,x=27*sin(a),z=27*cos(a),w=2.7+2.12*sin(i*5.2);
        const base=v.length/3;
        for(let row=0;row<2;row++)for(let col=-1;col<=1;col++){
            const d=col*w*(row?1:2.05);
            v.push(x+cos(a)*d+row*20,row*74,z-sin(a)*d);
            const b=col===0?row*1.24:0;
            c.push(tint.r*b,tint.g*b,tint.b*b);
        }
        for(let j=base;j<base+2;j++)idx.push(j,j+1,j+3,j+3,j+1,j+4);
    }
    geo.setAttribute("position",new T.Float32BufferAttribute(v,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(c,3));geo.setIndex(idx);
    beams.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.16})));
    scene.add(beams);
    const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
        new T.MeshPhongMaterial({color:0x62eaff,specular:0xffffff,shininess:25,
            transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}),44);
    bubbles.frustumCulled=false;
    scene.add(bubbles);
    const m=new T.Matrix4(),p=point();
    return (x,z,t,who,age)=>{
        beams.position.set(x,0,z);
        beams.rotation.y=.09*sin(.23*t);
        bubbles.visible=!!who && age<2.1;
        if(!bubbles.visible)return;
        for(let i=0;i<bubbles.count;i++){
            const a=i*2.4,f=clamp((age-i*.013)/1.45,0,1),r=1.2+f*3.75;
            p.set(r*cos(a),r*sin(a)*.77+3*f*f,-4.42-2*f);
            p.applyQuaternion(who.quaternion).add(who.position);
            const size=(.052+.12*abs(sin(i*13)))*sin(PI*f);
            m.makeScale(size,size,size).setPosition(p);
            bubbles.setMatrixAt(i,m);
        }
        bubbles.instanceMatrix.needsUpdate=true;
    };
}

// One set of articulated models for both the train and the close-up view.
// A manual selection always stays put until the visitor resumes the tour.
export function buildGiants(scene,land) {
    const animals=["食海者","岩甲巨兽","翼鳍巨兽"].map((name,i)=>creature(scene,name,i));
    const light=new T.DirectionalLight(0xc7eeff,.74);
    light.position.set(-5,7,-8);
    scene.add(light);
    const spray=water(scene),ray=new T.Raycaster();
    const fog=new T.Fog(0x065375,14,42);
    scene.fog=fog;
    let reef,selected,from,close,paused,age,time,azimuth,distance,dir;
    const last=animals.length-1;
    const duration=3.8,dwell=12;
    function reset(){
        selected=from=time=0;
        paused=close=false;
        dir=1;
        age=3;azimuth=0;distance=1;
    }
    function select(i,manual){
        from=manual?i:selected;
        selected=i;
        age=3;time=0;azimuth=0;distance=1;
        if(i===0||i===last)dir=i===0?1:-1;
        if(manual)paused=true;
    }
    function inspect(){
        close=!close;
        from=selected;
        time=0;age=3;azimuth=0;distance=1;
    }
    function tap(ndc,cam){
        ray.setFromCamera(ndc,cam);
        const hit=animals.findIndex(({root})=>root.visible && ray.intersectObject(root,true).length);
        if(hit<0)return false;
        if(!close){
            select(hit,true);
            inspect();
        }
        age=0;
        return true;
    }
    function frame(o,rig){
        const cam=o.camera,t=o.t,inside=close&&!o.view;
        age+=o.dt;
        if(!close&&!paused&&!o.view){
            time+=o.dt;
            if(from!==selected&&time>=duration){from=selected;time=0;}
            else if(from===selected&&time>=dwell)select(selected+dir,false);
        }
        if(inside){
            azimuth+=o.x*o.dt*1.44;
            distance=clamp(distance-o.y*o.dt*.52,.72,1.43);
        }
        const focus=animals[selected].root;
        const label=focus.name+" "+(selected+1)+"/"+animals.length;
        const tips=inside?"拖动环看 · 推摇杆拉近 · 点巨兽打招呼":o.view?"拖动看家人":
            paused?"已暂停 · 点巨兽近看":"观光车自动停靠 · 点巨兽近看";
        const status=[tips,from!==selected?"前往"+label:label,false];
        if(o.skipPose)return status;
        land.visible=!inside;
        rig.visible=!inside;
        if(inside){
            reef??=basin(scene);
            reef.plankton.rotation.y=t*.035;
            reef.plankton.position.y=1.12*sin(t*.47);
        }
        if(reef)reef.group.visible=inside;
        light.intensity=inside?1.05:.72;
        const x=26*(from+(selected-from)*smoothstep(time,0,duration));
        rig.position.set(x,.441,-2.7);
        const target=inside?focus:null;
        animals.forEach(({root,swim},i)=>{
            root.visible=inside?root===focus:!o.view&&abs(x-i*26)<31;
            if(!root.visible)return;
            const phase=.59*t+i;
            root.rotation.y=(i===2?-.64:.52)+(inside?.13:.44)*sin(phase);
            // A forked tail sweeps past the body on the left of bay III.
            root.scale.setScalar(inside?1:(i===2?.94:1.17));
            if(inside){
                root.position.set(0,10.26+.34*sin(t*1.04+i),40);
            }else{
                const drift=i===2?.72+.51*sin(phase):1.08*sin(phase);
                root.position.set(i*26+drift,7.63+.36*sin(t*.95+i),13.86+.34*cos(phase));
            }
            swim(t,inside&&age<2?sin(PI*age/2):0);
        });
        spray(inside?0:x,inside?40:14,t,target,age);
        if(inside){
            const a=azimuth+o.yaw,h=clamp(o.pitch+.085,.05,1.1);
            const fit=max(8.18,10.12/cam.aspect)/Math.tan(cam.fov*PI/360);
            const d=max(11.4,fit*clamp(o.zoom*distance,.72,1.46));
            const center=9.26;
            const cx=1.01*sin(focus.rotation.y),cz=40+1.01*cos(focus.rotation.y);
            fog.near=d-1.8;fog.far=d+26;
            cam.position.set(cx-d*sin(a)*cos(h),center+d*sin(h),cz-d*cos(a)*cos(h));
            cam.lookAt(cx,center,cz);
        }else if(o.view){
            // Keep the lens on the dry side of the glass in family view.
            const a=o.yaw+.28,h=clamp(o.pitch+.19,.35,1);
            const r=clamp((cam.aspect<.84?5.63:4.36)*o.zoom,3.92,5.93);
            fog.near=8;fog.far=32;
            cam.position.set(x+sin(a)*r,1.64+Math.tan(h)*r,cos(a)*r-2.7);
            cam.lookAt(x,1.63,-2.7);
        }else{
            const narrow=cam.aspect<.84;
            const d=min(20,max(narrow?13:12.7,9.65/cam.aspect-7)*clamp(o.zoom,.94,1.33));
            const a=clamp(.148+o.yaw,-.59,.59);
            const y=clamp(5.14+5*(o.pitch-.33),4.19,6.45);
            fog.near=d+12;fog.far=d+32;
            cam.position.set(x-d*sin(a),y,-2.7-d*cos(a));
            cam.lookAt(x,4.51,10.3);
        }
        cam.updateMatrixWorld();
        return status;
    }
    return {reset,inspect,frame,tap,
        get close(){return close;},get paused(){return paused;},
        pause(){paused=!paused;},
        next(){select((selected+1)%animals.length,true);}
    };
}
