import {group,box,ball,drum,rod,wheel,tau} from "./zootopia-isles.js?v=6";
import {instanceParts} from "./zootopia-art.js?v=5";

// Same metre scale and +Z heading as the SUV. The centre seat, hand grips
// and footwell use the boy's existing seated rig without scaling the actor.
export function formula(scene){
    const root=group(scene),body=group(root),wheels=[],knuckles=[];
    const red=0xef3426,scarlet=0xb61a22,ivory=0xfff5de,amber=0xffbc24;
    const carbon=0x192638,rubber=0x18202b,alloy=0xb4c8d0;
    root.name="六一方程式赛车";
    root.visible=false;
    drum(body,0x465158,0,.065,0,1.12,.008,2.09);
    box(body,carbon,0,.224,-.04,1.46,.104,2.21);
    box(body,scarlet,0,.32,-.11,.92,.14,2.18);
    // Sloped, tapered nose with a centre stripe and a two-element front wing.
    const nose=group(root,0,.69,.49);
    nose.rotation.x=.25;
    for(const [z,w,h] of [[.28,.64,.323],[.77,.49,.266],[1.29,.361,.19]]){
        box(nose,red,0,0,z,w,h,.56);
        box(nose,ivory,0,h/2+.007,z,.097,.016,.55);
    }
    ball(nose,red,0,0,1.57,.182,.096,.134);
    box(body,carbon,0,.187,1.98,2.33,.076,.456);
    box(body,red,0,.269,1.892,2.24,.074,.285).rotation.x=.19;
    // Seat lip and the engine fairing taper away behind the driver's head.
    box(body,carbon,0,.535,-.271,.643,.214,.437);
    box(body,carbon,0,.784,-.504,.593,.524,.125).rotation.x=-.13;
    ball(body,red,0,.615,-1.234,.463,.414,.731);
    ball(body,scarlet,0,.819,-.975,.31,.46,.596);
    box(body,red,0,1.097,-.831,.367,.293,.368);
    box(body,carbon,0,1.1,-.642,.255,.174,.028);
    box(body,ivory,0,1.246,-.846,.115,.018,.322);
    box(body,carbon,0,.914,.466,.438,.133,.077);
    box(body,0x87f7ee,0,.915,.423,.275,.064,.012);
    const steering=wheel(root,0,.969,.076,.136);
    rod(body,carbon,[0,.967,.076],[0,.712,.488],.036);
    for(const side of [-1,1]){
        const x=side*.414;
        box(body,red,x,.626,-.058,.14,.474,1.14);
        box(body,ivory,x,.865,-.058,.145,.031,1.12);
        ball(body,red,side*.598,.507,-.142,.306,.253,.946);
        box(body,carbon,side*.631,.527,.582,.342,.192,.052);
        box(body,amber,side*.827,.432,-.164,.04,.074,1.08);
        rod(body,carbon,[x,.808,.358],[side*.675,.943,.261],.025);
        box(body,red,side*.699,.956,.263,.203,.114,.113);
        box(body,alloy,side*.699,.96,.202,.164,.081,.013);
        box(body,red,side*1.139,.321,1.981,.081,.262,.471);
        box(body,ivory,side*1.139,.46,1.983,.086,.028,.444);
        for(const z of [-1.369,1.312]){
            const rear=z<0,r=rear?.424:.388,thick=rear?.415:.336;
            const axle=group(root,side*1.022,r+.038,z);
            if(!rear)knuckles.push(axle);
            for(const a of [-1,1])for(const y of [.34,.554])
                rod(body,carbon,[side*.224,y,z+a*.31],[side*.898,r+.035,z],.028);
            const hub=group(axle);
            wheels.push(hub);
            const disc=(color,dx,size,width)=>{
                drum(hub,color,dx*side,0,0,size,width).rotation.z=Math.PI/2;
            };
            const d=thick*.5;
            disc(rubber,0,r,thick);
            disc(amber,d+.004,r*.858,.012);
            disc(rubber,d+.013,r*.79,.014);
            disc(alloy,d+.022,r*.58,.017);
            disc(carbon,d+.032,r*.481,.015);
            for(let k=0;k<7;k++){
                const a=tau*k/7;
                rod(hub,alloy,[side*(d+.046),0,0],[side*(d+.046),.207*Math.sin(a),.207*Math.cos(a)],.019);
            }
            disc(red,d+.054,.072,.042);
            instanceParts(hub);
        }
        rod(body,carbon,[.19*side,.447,-1.532],[.268*side,1.025,-1.958],.048);
        box(body,red,.894*side,1.026,-1.963,.07,.424,.466);
        box(body,carbon,.894*side,1.245,-1.963,.071,.035,.466);
        for(let k=0;k<5;k++)box(body,carbon,side*(.085+k*.128),.259,-1.826,.043,.19,.498);
    }
    // Rear wing with chequers and the park's car number, readable from behind.
    box(body,carbon,0,.886,-1.946,1.76,.07,.4);
    box(body,red,0,1.082,-2.032,1.738,.313,.147);
    box(body,ivory,0,1.246,-2.032,1.734,.021,.146);
    for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<5;i++){
        box(body,(i+j)%2?ivory:carbon,s*(.409+i*.085),1.002+.082*j,-2.11,.085,.082,.012);
    }
    for(const [i,bits] of ["111100111101111","010110010010111"].entries()){
        [...bits].forEach((bit,k)=>{
            if(bit==="1")box(body,ivory,.095-i*.19-(k%3-1)*.05,1.081+(2-Math.floor(k/3))*.05,-2.113,.051,.051,.012);
        });
    }
    const brakes=box(root,0xff2817,0,.498,-1.986,.186,.157,.036);
    brakes.visible=false;
    instanceParts(body);instanceParts(nose);
    return {root,steering,wheels,brakes,knuckles,boosters:[],seat:{x:0,y:.642,z:-.166,floor:.39}};
}

// Open-top wedge body with creased shoulders. Build the painted shell in
// one buffer, including the scoops, engine cover and sculpted wheel arches.
export function goldenSpyder(scene){
    const T=window.THREE,root=group(scene),trim=group(root);
    const gold=0xffbc21,sun=0xffdd62,ochre=0xd8840d,carbon=0x17202d,black=0x101621;
    const alloy=0xb5c1c8,led=0xf7ffff,red=0xff3028;
    const positions=[],colors=[],wheels=[],knuckles=[];
    root.visible=false;root.name="黄金版兰博基尼";
    function panel(color,a,b,c,d){
        const shade=new T.Color(color);
        for(const p of d?[a,b,c,a,c,d]:[a,b,c]){
            positions.push(...p);colors.push(shade.r,shade.g,shade.b);
        }
    }
    drum(trim,0x445058,0,.065,0,1.258,.01,2.23);
    box(trim,carbon,0,.256,-.04,2.037,.134,3.83);
    box(trim,black,0,.384,-.163,1.66,.116,1.53);
    box(trim,carbon,0,.819,.566,1.74,.232,.221);
    box(trim,0x39dadd,.423,.887,.449,.313,.108,.017);
    box(trim,carbon,0,.595,-.103,.132,.26,.81);
    box(trim,ochre,0,.749,-.089,.108,.033,.558);
    for(const s of [-1,1]){
        const v=(x,y,z)=>[s*x,y,z];
        // Front and rear deck profiles share the same shoulder line.
        for(const [z1,z2,w1,w2,y1,y2] of [[2.18,1.58,.91,1.125,.605,.899],
            [1.58,.663,1.125,1.041,.899,.968],[-.542,-1.42,1.065,1.132,1.028,.995],
            [-1.42,-2.035,1.132,1.018,.995,.912]]){
            panel(gold,v(0,y1-.046,z1),v(.754*w1,y1,z1),v(.754*w2,y2,z2),v(0,y2-.046,z2));
            panel(sun,v(.754*w1,y1,z1),v(w1,y1-.067,z1),v(w2,y2-.067,z2),v(.754*w2,y2,z2));
            panel(ochre,v(w1,y1-.067,z1),v(w1-.056,.291,z1),v(w2-.056,.291,z2),v(w2,y2-.067,z2));
        }
        panel(gold,v(.773,.968,.663),v(1.041,.901,.663),v(1.065,.961,-.542),v(.803,1.028,-.542));
        panel(gold,v(1.041,.901,.663),v(1.006,.29,.663),v(1.03,.29,-.542),v(1.065,.961,-.542));
        panel(black,v(1.063,.414,.32),v(1.086,.882,-.714),v(1.097,.394,-.856));
        panel(ochre,v(1.082,.434,.31),v(1.096,.341,-.82),v(1.086,.316,.75));
        box(trim,carbon,1.042*s,.275,-.02,.111,.079,1.948);
        // Gold-rimmed bucket seats, buttresses and the swept windscreen.
        const x=s*.418;
        box(trim,black,x,.586,-.156,.646,.184,.427);
        box(trim,carbon,x,.91,-.448,.559,.52,.112).rotation.x=-.118;
        box(trim,carbon,x,1.154,-.497,.358,.161,.114);
        for(const k of [-1,1]){
            rod(trim,gold,[x+k*.289,.677,-.37],[x+k*.246,1.083,-.443],.027);
            rod(trim,ochre,[x+k*.15,.693,-.381],[x+k*.15,1.057,-.421],.014);
        }
        panel(gold,v(.184,1.013,-.572),v(.417,1.239,-.597),v(.571,1.008,-1.545));
        panel(sun,v(.417,1.239,-.597),v(.846,1.013,-.591),v(.571,1.008,-1.545));
        rod(trim,gold,v(.884,.95,.69),v(.755,1.303,.221),.043);
        rod(trim,carbon,v(.941,.959,.435),v(1.125,1.041,.293),.028);
        ball(trim,sun,1.137*s,1.07,.287,.121,.061,.115);
        box(trim,alloy,1.137*s,1.078,.191,.165,.069,.021);
        // Vents, forked running lights and the black diffuser.
        panel(black,v(.297,.613,2.132),v(.897,.826,1.746),v(.841,.592,2.163));
        for(const p of [v(.407,.63,2.108),v(.848,.797,1.818),v(.821,.622,2.126)])
            rod(trim,led,v(.706,.69,2.033),p,.022);
        panel(ochre,v(0,.56,2.18),v(.91,.604,2.18),v(.905,.263,2.18),v(0,.27,2.18));
        panel(black,v(.223,.502,2.192),v(.889,.554,2.192),v(.715,.285,2.192),v(.439,.285,2.192));
        panel(gold,v(0,.87,-2.035),v(1.018,.91,-2.035),v(.955,.288,-2.035),v(0,.269,-2.035));
        box(trim,black,s*.506,.696,-2.043,.996,.259,.041);
        for(let i=0;i<3;i++){
            const u=.451+i*.172;
            for(const h of [-1,1])rod(trim,red,v(u,.707,-2.076),v(u+.102,.71+h*.073,-2.076),.021);
            rod(trim,red,v(u-.07,.707,-2.076),v(u,.707,-2.076),.018);
        }
        box(trim,black,s*.446,.378,-2.069,.875,.248,.122);
        for(let j=0;j<4;j++)box(trim,carbon,s*(.368+j*.157),.27,-2.137,.04,.185,.206);
        for(const [color,r,z] of [[alloy,.117,-2.162],[black,.083,-2.181]])
            drum(trim,color,s*.169,.465,z,r,.055).rotation.x=Math.PI/2;
        for(const z of [-1.313,1.314]){
            const hub=group(root,s*1.04,.428,z),rim=group(hub);
            if(z>0)knuckles.push(hub);
            wheels.push(rim);
            const disk=(color,dx,r,w)=>{drum(rim,color,s*dx,0,0,r,w).rotation.z=Math.PI/2;};
            disk(black,0,.39,.31);disk(alloy,.159,.291,.019);disk(carbon,.176,.259,.018);
            disk(gold,.207,.068,.04);
            for(let i=0;i<5;i++)for(const b of [-1,1]){
                const a=i*tau/5;
                rod(rim,sun,v(.196,.079*Math.sin(a),.079*Math.cos(a)),
                    v(.196,.275*Math.sin(a+.27*b),.275*Math.cos(a+.27*b)),.019);
            }
            instanceParts(rim);
            for(let i=-4;i<4;i++){
                const a=.385*i,b=a+.385;
                const arch=(t,r)=>v(1.126,.426+r*Math.cos(t),z+r*Math.sin(t));
                panel(gold,arch(a,.414),arch(a,.47),arch(b,.47),arch(b,.414));
            }
        }
    }
    for(let j=0;j<6;j++)box(trim,carbon,0,1.036-.012*j,-.781-.149*j,.692+j*.076,.044,.092).rotation.x=-.135;
    box(trim,carbon,0,.233,2.118,1.989,.063,.275);
    box(trim,sun,0,.95,-2.029,2.046,.062,.137);
    box(trim,carbon,0,1.309,.221,1.534,.045,.058);
    const glass=new T.Mesh(new T.PlaneGeometry(1.606,.584),new T.MeshStandardMaterial({
        color:0x679fbb,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide}));
    glass.position.set(0,1.123,.457);glass.rotation.x=-.918;root.add(glass);
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    root.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.25,side:T.DoubleSide})));
    const brakes=box(root,red,0,.65,-2.082,.584,.066,.033);
    brakes.visible=false;
    const steering=wheel(root,.418,1.005,.192,.136);
    rod(trim,carbon,[.418,1.003,.192],[.418,.808,.527],.034);
    instanceParts(trim);
    return {root,wheels,knuckles,brakes,steering,boosters:[],seat:{x:.418,y:.678,z:-.054,floor:.444}};
}

// A compact, toy-like tank for solo driving. It uses the same metre scale and
// seat contract as the F1 and golden sports car, so changing form never
// changes the rider's body scale or camera framing.
export function tank(scene){
    const root=group(scene),body=group(root),wheels=[],knuckles=[];
    const olive=0x73855d,light=0xb2b38b,shadow=0x4a5947,dark=0x202823,
        metal=0x596557,rubber=0x1d211e,red=0xd26a58,glass=0x6f9084;
    root.name="六一坦克";
    root.visible=false;
    // Hull and angled glacis, keeping the main battle tank's long low profile.
    box(body,dark,0,.18,0,2.68,.20,4.82);
    box(body,shadow,0,.43,-.08,2.42,.40,4.28);
    box(body,olive,0,.72,-.14,2.20,.43,3.52);
    const glacis=box(body,light,0,.91,1.46,2.14,.25,1.12);glacis.rotation.x=-.23;
    const rearDeck=box(body,shadow,0,.91,-1.56,2.12,.25,.82);rearDeck.rotation.x=.15;
    box(body,metal,0,1.04,-.31,1.28,.12,1.74);
    // Side skirts and a continuous dark track bed.
    for(const side of [-1,1]){
        const x=side*1.34;
        box(body,rubber,x,.53,0,.38,.92,4.52);
        box(body,shadow,x,.82,0,.405,.13,4.32);
        box(body,shadow,x,.24,0,.405,.13,4.30);
        for(let i=-7;i<=7;i++){
            const z=i*.285;
            box(body,i%2?olive:light,x,.97,z,.42,.075,.22);
            box(body,i%2?olive:light,x,.095,z,.42,.075,.22);
        }
        // Six road wheels plus enlarged idler and drive sprocket.
        for(const [z,r] of [[-1.94,.46],[-1.22,.36],[-.58,.36],[.08,.36],[.74,.36],[1.38,.36],[1.94,.46]]){
            const hub=group(root,x,.51,z),rim=group(hub);
            const disc=(color,dx,rr,w)=>{drum(rim,color,dx*side,0,0,rr,w).rotation.z=Math.PI/2;};
            disc(rubber,0,r,.23);disc(light,.145,r*.78,.05);disc(metal,.18,r*.43,.032);
            for(let spoke=0;spoke<8;spoke++){
                const a=tau*spoke/8;
                rod(rim,shadow,[side*.202,0,0],[side*.202,.20*Math.sin(a),.20*Math.cos(a)],.018);
            }
            wheels.push(hub);
            if(Math.abs(z)>1.8)knuckles.push(hub);
        }
    }
    // Low turret ring, faceted turret block and broad side armour.
    const turret=group(root,0,1.12,.02);
    drum(turret,shadow,0,0,0,.88,.18);
    box(turret,olive,0,.23,-.02,1.62,.52,1.70);
    box(turret,light,0,.48,.72,1.35,.18,.42).rotation.x=-.16;
    box(turret,shadow,0,.48,-.74,1.35,.18,.38).rotation.x=.16;
    for(const side of [-1,1]){
        box(turret,light,side*.82,.29,-.03,.12,.42,1.36);
        box(turret,metal,side*.91,.16,-.03,.08,.22,1.13);
        for(const z of [-.42,.05,.52])box(turret,shadow,side*.91,.40,z,.035,.08,.24);
    }
    // Long gun, mantlet and the small coaxial gun above the turret.
    drum(turret,metal,0,.28,.72,.27,.24);
    rod(turret,shadow,[0,.29,.83],[0,.29,2.86],.135);
    rod(turret,light,[0,.29,2.78],[0,.29,3.05],.16);
    drum(turret,metal,0,.28,3.03,.18,.16);
    rod(turret,dark,[.32,.72,.17],[.32,.72,.72],.035);
    box(turret,glass,0,.59,-.05,.34,.08,.45);
    drum(turret,shadow,0,.57,-.08,.29,.12);
    // Commander cupola, machine gun, stowage and twin radio aerials.
    drum(turret,metal,0,.68,-.30,.25,.13);
    rod(turret,dark,[0,.72,-.30],[0,.72,.25],.035);
    box(turret,light,.42,.57,-.43,.26,.14,.52);
    box(turret,light,-.42,.57,-.43,.26,.14,.52);
    for(const side of [-1,1]){
        rod(turret,dark,[side*.48,.55,-.60],[side*.48,.55,-1.08],.045);
        box(turret,metal,side*.56,.45,-.98,.20,.17,.52);
        rod(turret,dark,[side*.52,.73,-.48],[side*.52,1.56,-.48],.018);
    }
    const steering=wheel(root,0,1.02,.20,.14);
    rod(body,dark,[0,1.02,.20],[0,.78,.45],.035);
    for(const side of [-1,1]){
        const x=side*.99;
        box(body,rubber,x,.51,0,.25,.72,3.28);
        box(body,metal,x,.51,0,.07,.48,3.04);
        for(const z of [-1.22,-.61,0,.61,1.22]){
            const hub=group(root,x,.51,z);
            const disc=(color,dx,r,w)=>{drum(hub,color,dx*side,0,0,r,w).rotation.z=Math.PI/2;};
            disc(rubber,0,.30,.20);disc(light,.125,.22,.035);disc(metal,.15,.11,.026);
            wheels.push(hub);
            if(Math.abs(z)>1)knuckles.push(hub);
        }
    }
    // Rear exhausts and soft lamps finish the vehicle without adding controls.
    box(body,dark,0,.50,-2.34,2.10,.16,.14);
    for(const x of [-.62,.62]){
        drum(body,metal,x,.58,-2.39,.13,.12);
        box(body,red,x,.60,-2.46,.24,.12,.035);
    }
    const brakes=box(root,red,0,.54,-2.46,.42,.12,.035);brakes.visible=false;
    instanceParts(body);instanceParts(turret);
    return {root,steering,wheels,knuckles,brakes,boosters:[],seat:{x:0,y:.72,z:-.20,floor:.43}};
}
