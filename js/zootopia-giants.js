// Sea creatures, modelled from the family's photo. The nose is at -Z.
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
                    if(typeof tail==="function"){
                        shift.set(tail(vertices[i],vertices[i+1],vertices[i+2],phase),i);
                        continue;
                    }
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

// Longitudinal sections run from the inner mouth over the lips to the tail.
// Each profile row gives depth, half-width, half-height and height offset.
function loft(s,rows,paint,detail=4,n=40) {
    const curve=new T.CatmullRomCurve3(rows.map(([z,w,h])=>point(z,w,h)),false,"catmullrom",.45);
    s.grid(n,(rows.length-1)*detail,true,(u,v)=>{
        const t=v*(rows.length-1),i=min(rows.length-2,Math.floor(t)),p=curve.getPoint(v);
        const a=tau*u,y=(rows[i][3]||0)*(1-t+i)+(rows[i+1][3]||0)*(t-i);
        return paint(cos(a)*p.y,y+sin(a)*p.z,p.x,sin(a),t,a);
    });
}
function eye(s,x,y,z,r,iris,sign=0){
    const black=color(0x070b1d);
    s.knob(x,y,z,r,r,.86*r,black,0,16);
    s.knob(x+sign*.24*r,y,z-.42*r,r*.78,r*.78,.56*r,iris,0,14);
    s.knob(x+sign*.34*r,y,z-.78*r,r*.48,r*.51,.31*r,black,0,14);
    s.knob(x+(sign*.32-.14)*r,y+.29*r,z-1.04*r,.17*r,.17*r,.087*r,color(0xf6ffff));
}
function tooth(s,x,y,z,r,h){
    s.tube([[x,y,z],[x,y+h*.38,z-.02],[x*.988,y+h*.85,z+.016],[x*.98,y+h,z+.038]],
        [r,r*.88,r*.38,0],color(0xfff2d5),8);
}
function wiggle(mesh,phase){
    mesh.morphTargetInfluences[0]=sin(phase);
    mesh.morphTargetInfluences[1]=cos(phase);
}

// Bloop has a rolled, red inner lip, a ridged hide, flippers and flukes.
function bloop(root,mat){
    const s=surfaces(mat),back=color(0x686143),cream=color(0xe3d3a3),rose=color(0x99454b);
    const dark=color(0x240f28),chin=color(0xe9cc93);
    const contour=[
        [-.88,0,0],[-1.21,.93,1],[-2.4,1.7,1.69],[-3.85,2.14,2.1],
        [-4.42,2.28,2.22],[-4.6,2.44,2.37],[-4.52,2.61,2.56],[-4.15,2.81,2.79],
        [-3.33,2.96,3.04],[-2,2.87,3.04],[-.4,2.51,2.66],[1.4,2.04,2.03],
        [3.23,1.44,1.36,.06],[5.42,.76,.83,.24],[7.1,.43,.53,.32],[7.78,0,0,.32]
    ];
    loft(s,contour,(x,y,z,b,t,a)=>{
        const w=smoothstep(t,6,8)*(1-smoothstep(t,11,14));
        const r=.036*w*sin(7*z+1.21*cos(6*a)+.64*sin(12*a))+.015*w*cos(10*a+4*z);
        const c=t<5?mix(dark,rose,smoothstep(t,2.2,4.7)):
            mix(rose,mix(cream,back,.52+.52*b),smoothstep(t,5,6.54));
        const lip=1-smoothstep(t,6,9);
        return [x*(1+r-.058*b*lip),y*(1+r),z+.17*lip*b,c.multiplyScalar(1+3.3*r)];
    },8,64);
    s.grid(32,17,true,(u,v)=>{
        const a=tau*u,w=sin(v*PI)**.57;
        return [1.26*cos(a)*w,-1.47+.45*w*sin(a)-.19*cos(a*2)+.2*cos(v*PI),
            -3.99+v*2.17,mix(rose,dark,.83*v)];
    });
    for(const sign of [-1,1]){
        for(let i=-9;i<=9;i++){
            const a=1.1*i/9;
            tooth(s,(sign>0?2.14:2.31)*sin(a),sign*2.22*cos(a),-4.36+sign*.17*cos(a),
                .132, -sign*(.324+.066*cos(i*PI)));
        }
        s.knob(sign*2.05,1.78,-3.43,.72,.75,.69,back,0,20);
        s.knob(sign*2.09,1.81,-3.65,.555,.575,.51,chin,0,18);
        eye(s,sign*2.14,1.84,-3.982,.399,color(0x443a2b),sign);
        for(let j=0;j<6;j++){
            const a=.17*j-.4;
            s.knob(sign*2.83*cos(a),2.89*sin(a),-2.25+.43*sin(2*j),.152,.133,.24,
                j%2?cream:back);
        }
        s.grid(22,16,true,(u,v)=>{
            const a=tau*u;
            return [sign*(.02+3.33*v),.24+.8*v*v+.38*(1-v)*sin(a),
                7.5+1.45*v*v+1.08*cos(a)*(1-v*v),mix(back,cream,.42-.42*sin(a))];
        });
    }
    const body=s.mesh(root,true);
    const flippers=[-1,1].map(sign=>{
        const fin=surfaces(mat);
        fin.grid(20,19,true,(u,v)=>{
            const a=tau*u,r=pow(1-v,.56)*(.73+.72*sin(PI*v));
            return [sign*v*3.28,-1.23*sin(2.14*v)+.33*sin(a)*r,v*3.43+cos(a)*r,
                mix(back,cream,.54-.39*sin(a))];
        });
        const m=fin.mesh(root);m.position.set(sign*1.86,-1.12,-1.64);return m;
    });
    return (t,g)=>{
        wiggle(body,t*1.42);
        flippers.forEach((m,i)=>m.rotation.z=(i?1:-1)*(.18*sin(t*1.84)+g*.53));
        root.rotation.x=.072*sin(1.17*t)+.19*g;
        root.rotation.z=.066*cos(t)+g*.17*sin(t*6);
    };
}

// Both serpents have a continuous flexible core. Each scale overlaps the
// next collar and uses the same phase, so gaps never open at a bend.
function serpent(root,mat,hammer){
    const s=surfaces(mat);
    const shell=color(hammer?0x1a2939:0x536887),edge=color(hammer?0x4f7887:0xa6c3d4);
    const seam=color(hammer?0x070e1e:0x1e2e47),pearl=color(0x9df7ff);
    const path=z=>[1.57*sin(z*.72)*smoothstep(z,-.8,4),.44*sin(z*1.16),z];
    const width=z=>1.22-.088*(z+1);
    s.grid(22,58,true,(u,v)=>{
        const z=-1.67+v*10.48,[x,y]=path(z),a=tau*u,r=.87*width(z);
        return [x+r*cos(a),y+r*sin(a),z,seam];
    });
    for(let i=0;i<22;i++){
        const base=-1.38+i*.462;
        s.grid(24,7,true,(u,v)=>{
            const a=tau*u,b=sin(a),z=base+.53*v+.064*cos(3*a),[x,y]=path(z);
            const r=width(z)*(.88+.17*pow(sin(PI*v),.43)+.05*cos(4*a));
            const ridge=hammer?.24*pow(max(0,b),10)*v:0;
            return [x+r*cos(a),y+r*(b+ridge),z,mix(seam,mix(shell,edge,.19+.32*v+.16*b),min(1,5*sin(v*PI)))];
        });
    }
    const end=path(8.49);
    s.tube([end,path(9),path(9.53),path(10.03)],[.43,.35,.21,0],shell,14);
    if(hammer){
        // Long, squared lateral horns with an eye at each end.
        loft(s,[[-5.43,0,0],[-5.07,1.11,.54],[-4.66,2.65,.83],[-4.12,4.02,1.02],
            [-3.58,3.47,1.21],[-3,1.73,1.29],[-1.42,1.31,1.42],[-.71,.52,.69]],
            (x,y,z,b,t)=>[x,y*(1-.47*smoothstep(abs(x),.5,4)),z,
                mix(shell,edge,.24+.17*b+.18*cos(6*t))]);
        for(const sign of [-1,1]){
            s.tube([[1.26*sign,0,-4.28],[3.56*sign,.08,-4.2],[5.56*sign,.27,-4.4],
                [6.27*sign,.4,-4.54]],[.79,.55,.31,.36],shell,14);
            s.knob(6.33*sign,.4,-4.54,.38,.42,.42,edge);
            eye(s,sign*6.34,.42,-4.74,.234,pearl,sign);
            for(let j=0;j<2;j++){
                const z=-1+j*1.54;
                s.tube([[sign*.63,.34,z],[sign*1.28,.59,z+.2],[sign*2.76,1.76,z+1.56],
                    [sign*3.08,2.06,z+2.37],[sign*3.06,2.15,z+2.64]],
                    [.26,.25,.195,.13,0],[seam,shell,shell,edge,pearl],12);
            }
        }
        for(let i=0;i<6;i++){
            const z=-4.83+i*.6,h=.86+min(i*.21,.69);
            s.tube([[0,h-.38,z],[0,h,z+.21],[0,h+.24,z+.76]],[.26,.21,0],edge);
        }
        s.tube([[0,-.26,-5.13],[0,-.7,-5.52],[0,-1.18,-5.64]],[.28,.16,0],shell);
    }else{
        // Maja's flared mantle, six luminous lenses and curved smile.
        loft(s,[[-5.04,0,0],[-4.92,2.62,.75],[-4.39,4.01,1.17],[-3.73,4.67,1.32],
            [-3.06,4.36,1.53],[-2.17,2.81,1.37],[-1.04,1.37,1.04],[-.51,.71,.73]],
            (x,y,z,b,t)=>[x,y*(1-.74*pow(abs(x)/4.73,2))+.041*x*x,z+.026*x*x,
                mix(shell,edge,.35+.25*sin(t*4)+.22*b)],7,54);
        s.knob(0,-.55,-4.61,2.06,.96,.594,seam,0,32);
        // The smile wraps around the muzzle with the teeth set into both lips.
        for(const sign of [-1,1]){
            const lip=[],radii=[];
            for(let j=-16;j<=16;j++){
                const x=j*.091;
                lip.push([x,-.96+.41*x*x+sign*.215,-5.16+.1*x*x]);
                radii.push(.105-.043*(j/16)**4);
            }
            s.tube(lip,radii,color(0x552737));
        }
        for(let i=-10;i<=10;i++){
            const x=i*.135,curve=.41*x*x;
            for(const sign of [-1,1]){
                tooth(s,x,-.96+curve+sign*.176,-5.24+.1*x*x,.071,-sign*.167);
            }
        }
        for(let i=0;i<6;i++){
            const x=(i-2.5)*.551,y=.22+.173*x*x;
            s.knob(x,y,-5.01,.299,.311,.335,seam,0,14);
            s.knob(x,y,-5.16,.229,.23,.27,i%2?pearl:color(0x59cefa),0,14);
            s.knob(x-.046,y+.058,-5.41,.084,.081,.05,color(0xffffff));
        }
        for(let j=0;j<3;j++){
            const pts=[],radii=[];
            for(let i=-12;i<=12;i++){
                const x=i*(.27-.035*j),f=x*x;
                pts.push([x,.79+.27*j+.025*f+.12*cos(3*x),-4.79+.38*j+.071*f]);
                radii.push(.125*(1-pow(i/12,4)));
            }
            s.tube(pts,radii,edge);
        }
    }
    const spine=s.mesh(root,true);
    return (t,g)=>{
        wiggle(spine,t*(hammer?1.42:1.81)+g*.95);
        root.rotation.x=(hammer?-.115:.024)+.09*cos(t*1.36)+g*.13;
        root.rotation.z=.097*sin(t*1.47)+g*.18*sin(t*5);
    };
}

// Eight radially arranged, plated arms. The tips bend in travelling
// waves, while the bases remain attached to the mantle.
function kraken(root,mat){
    const s=surfaces(mat),skin=color(0x202236),rib=color(0x645a78),shadow=color(0x0b0c21);
    const silver=color(0x939db4);
    const head=[[-1.85,0,0,-.57],[-1.44,.82,.71,-.56],[-.7,1.4,1.21,-.27],
        [.25,1.62,1.53,.21],[1.26,1.21,1.77,.8],[2.43,.76,1.27,1.66],[3.84,0,0,3.48]];
    loft(s,head,(x,y,z,b,t,a)=>{
        const r=1+.12*cos(6*a);
        return [x*r,y+.146*cos(6*a),z,mix(skin,silver,.085+.23*pow(abs(cos(3*a)),8))];
    },9,48);
    for(const sign of [-1,1]){
        s.knob(sign*.85,.13,-1.24,.641,.66,.526,rib);
        eye(s,sign*.87,.12,-1.52,.526,color(0x58b4c8),sign);
        s.tube([[sign*.32,.48,-1.52],[sign*.72,.78,-1.26],[sign*1.28,1.18,-.71],
            [sign*1.4,1.88,.53],[sign*.54,2.71,2.5],[0,3.49,3.84]],
            [.041,.152,.29,.32,.21,0],[rib,skin,skin,rib,skin,silver],8);
    }
    s.mesh(root);
    const arms=surfaces(mat);
    for(let i=0;i<8;i++){
        const a=tau*(i+.5)/8,sign=i%2?1:-1;
        const center=v=>{
            const theta=a+sign*.19*sin(v*4.04)+.14*v;
            const r=.7+6.31*v;
            return [r*sin(theta),-.71-.82*v+.54*sin(v*5.3+i),r*cos(theta)];
        };
        const radius=v=>.643-.44*v;
        const axis=Array.from({length:27},(_,j)=>center(j/26));
        arms.tube(axis,axis.map((_,j)=>radius(j/26)*.78),shadow);
        for(let j=0;j<10;j++){
            const v=j/10,w=radius(v);
            const pts=[0,.14,.59,.78,1].map(d=>center(v+.1*d));
            arms.tube(pts,[.87*w,1.15*w,w,1.17*w,.77*w],[skin,rib,skin,skin,shadow],8);
            const [x,y,z]=pts[2];
            arms.tube([[x,y+w*.72,z],[x,y+1.47*w,z+.11]],[w*.49,0],rib,6);
            arms.knob(x,y-.89*w,z,w*.45,.115,w*.45,silver,0,6);
        }
        arms.tube([center(.96),center(1.02),center(1.13)],[.24,.297,0],[rib,skin,silver],8);
    }
    const limbs=arms.mesh(root,(x,y,z,a)=>{
        const r=Math.hypot(x,z),v=smoothstep(r,1,7.8),k=a+r*1.02+Math.atan2(x,z)*3;
        return [v*.38*cos(k),v*.98*sin(k),v*.42*cos(k)];
    });
    return (t,g)=>{
        wiggle(limbs,1.93*t+g*sin(6*t));
        root.rotation.x=-.078+.068*sin(t*1.4)+.16*g;
        root.rotation.z=.065*cos(t*1.39)+g*.15*sin(t*4);
    };
}

function cosmicRay(root,mat){
    const s=surfaces(mat),coral=color(0xfc4848),red=color(0xc11c3b),glow=color(0xff996e);
    loft(s,[[-4.78,0,0],[-4.49,.61,.87],[-3.76,.94,1.49],[-2.68,1,1.64],[-1.55,.84,1.28],
        [-.18,.63,.92],[1.41,.39,.52],[4.92,.16,.23],[7.17,0,0]],
        (x,y,z,b,t)=>[x,y,z,mix(mix(red,coral,.37+.51*b),glow,pow(.5+.5*cos(t*1.38),4)*.24)],6,36);
    for(const sign of [-1,1]){
        eye(s,sign*.737,.36,-4.1,.246,color(0xffbd4e),sign);
        s.tube([[0,-.28,-4.84],[sign*.54,-.27,-4.59],[sign*.8,-.18,-4.28],[sign*.93,.02,-3.74]],
            [.061,.073,.052,0],color(0x8d2039));
        s.tube([[sign*.39,0,-3.97],[sign*.96,.02,-3.37],[sign*1.26,.036,-1.03],[sign*.92,.074,1.44]],
            [.21,.23,.115,0],[glow,coral,red,red]);
        // Swept vertical sails, broad at the root, drawn out to fine points.
        s.grid(34,29,true,(u,v)=>{
            const a=tau*u,w=1-v;
            const start=-4.54+2.94*v+1.74*v*v;
            const end=.14+2.77*pow(w,3.6);
            const z=start+(end-start)*(.5+.5*cos(a));
            const y=sign*(.43+4.26*v);
            return [.84*sin(a)*pow(w,1.36),y,z,mix(mix(red,coral,.55+.44*v),glow,pow(.5-.5*cos(a),8))];
        });
    }
    const ray=s.mesh(root,(x,y,z,a)=>{
        const v=smoothstep(abs(y),.8,5);
        return [v*1.23*sin(a+y*.36)+1.51*smoothstep(z,0,7)*cos(a-z*.62),-.31*v*cos(a),v*.34*cos(a)];
    });
    return (t,g)=>{
        wiggle(ray,t*2.01+g*1.3);
        root.rotation.x=.085*sin(t)+.18*g*sin(5*t);
        root.rotation.z=.15*cos(t*1.18)+g*.32*sin(t*4);
    };
}


export const bays=[
    {name:"吞海者",accent:0x78ffff,yaw:.52,scale:1.17},
    {name:"陆食者",accent:0xffb865,yaw:.52,scale:1.17},
    {name:"食天者",accent:0xff8287,yaw:-.64,scale:.94},
    {name:"布鲁普",accent:0xc7ed79,yaw:-.54,scale:1.04,dx:1,dz:-1,sculpt:bloop},
    {name:"玛雅",accent:0x85cfff,yaw:.39,scale:1.01,sculpt:(r,m)=>serpent(r,m,false)},
    {name:"利维坦",accent:0x69ebca,yaw:-.41,scale:.99,dz:-.31,sculpt:(r,m)=>serpent(r,m,true)},
    {name:"克拉肯",accent:0xd8a1ff,yaw:.18,scale:1.02,fit:10.23,focusZ:0,focusY:9.51,sculpt:kraken},
    {name:"宇宙红鱼",accent:0xff9679,yaw:1.08,scale:.84,sculpt:cosmicRay},
];
function creature(scene,{name,sculpt},i) {
    const root=new T.Group();
    root.name=name;
    scene.add(root);
    root.visible=false;
    // Allocate geometry only on the first approach, and reuse it on return.
    let animate;
    function swim(t,g){
        if(!animate){
            const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
                specular:i===1?0x100805:0x101721,shininess:i===1?11:25});
            animate=sculpt?sculpt(root,mat):eater(root,mat,i);
        }
        animate(t,g);
    }
    return {root,swim};
}
function eater(root,mat,i){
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
    return swim;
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
export function buildGiants(scene,land,display) {
    const animals=bays.map((spec,i)=>creature(scene,spec,i));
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
            const nearby=abs(x-i*26)<31;
            display(i,nearby&&!inside);
            root.visible=inside?root===focus:!o.view&&nearby;
            if(!root.visible)return;
            const phase=.59*t+i;
            root.rotation.y=bays[i].yaw+(inside?.13:i<4?.44:.25)*sin(phase);
            // A forked tail sweeps past the body on the left of bay III.
            root.scale.setScalar(inside?1:bays[i].scale);
            if(inside){
                root.position.set(0,10.26+.34*sin(t*1.04+i),40);
            }else{
                const drift=i===2?.72+.51*sin(phase):1.08*sin(phase);
                root.position.set(i*26+drift+(bays[i].dx??0),7.63+.36*sin(t*.95+i),
                    13.86+.34*cos(phase)+(bays[i].dz??0));
            }
            swim(t,inside&&age<2?sin(PI*age/2):0);
        });
        spray(inside?0:x,inside?40:14,t,target,age);
        if(inside){
            const a=azimuth+o.yaw,h=clamp(o.pitch+.085,.05,1.1);
            const bay=bays[selected];
            const fit=max(bay.fit??8.18,10.12/cam.aspect)/Math.tan(cam.fov*PI/360);
            const d=max(11.4,fit*clamp(o.zoom*distance,.72,1.46));
            const center=bay.focusY??(selected>=3?10.17:9.26),offset=bay.focusZ??1.01;
            const cx=offset*sin(focus.rotation.y),cz=40+offset*cos(focus.rotation.y);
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
        next(delta=1){select((selected+delta+animals.length)%animals.length,true);}
    };
}
