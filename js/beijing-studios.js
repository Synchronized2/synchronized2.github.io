// Enclosed motion simulators. Keep the sets inside the buildings and draw
// only the shell or the performance, never both.
const T = window.THREE;
const tau = 2*Math.PI;
const sides = [-1,1];
const smooth = T.MathUtils.smoothstep;

export function buildStudio(parent, kind, kit) {
    const exterior = kit.group(parent);
    const stage = kit.group(parent);
    const build = kind === "lab" ? laboratory : reactor;
    const ride = build(exterior,stage,kit);
    stage.visible = false;
    return {
        duration: ride.duration,
        blocks:[[0,-9,16,12]],
        update(seconds,t) {
            stage.visible = t != null;
            exterior.visible = !stage.visible;
            if (stage.visible) ride.update(t);
            else ride.outside(seconds);
        },
        camera(t,first,eye,target,up) {
            up.set(0,1,0);
            ride.camera(t,first,eye,target,up);
            parent.localToWorld(eye);
            parent.localToWorld(target);
            up.transformDirection(parent.matrixWorld);
        }
    };
}

function reactor(root, room, kit) {
    const {box, cyl, beam, group, sign, glow, batch} = kit;
    const dark = 0x1a2535, steel = 0x455873, panel = 0x818fa0, gold = 0xffb829;
    const neon = glow(0x56f8ff), red = glow(0xff4426), glass = glow(0x184961);
    box(root,steel,0,3.54,-9.97,15.81,7.08,9.95);
    box(root,dark,0,6.96,-9.73,15.95,.32,10.3);
    box(root,dark,0,3.51,-4.74,9.86,6.71,.89);
    box(root,steel,0,2.07,-4.19,6.41,4.14,.39);
    for (let i=0;i<10;i++) box(root,panel,0,.25+i*.38,-3.98,6.21,.31,.12);
    for (const s of sides) {
        for (let j=0;j<3;j++) {
            const z = -6.8-j*3.2;
            box(root,panel,s*7.92,3.45,z,.15,5.83,2.83);
            for (let k=0;k<4;k++) box(root,dark,s*7.98,4.51+k*.26,z,.04,.16,2.23);
        }
        box(root,dark,s*6.55,3.08,-4.41,2.74,6.16,1.49);
        for (let j=0;j<4;j++) {
            const y = j*1.48+.83;
            box(root,steel,s*6.55,y,-3.69,2.36,1.26,.41);
            box(root,glass,s*6.55,y+.16,-3.46,2.11,.73,.13);
            box(root,neon,s*6.55,y-.29,-3.45,1.93,.07,.14);
        }
        box(root,panel,s*4.16,3.34,-3.81,1.22,6.61,.95).rotation.z = -s*.26;
        box(root,dark,s*4.16,3.34,-3.3,.78,6.61,.17).rotation.z = -s*.26;
        box(root,neon,s*4.16,3.34,-3.21,.14,6.45,.1).rotation.z = -s*.26;
        for (let j=0;j<6;j++) {
            box(root,gold,s*(1+j*.39),1.15,-3.87,.23,.65,.11).rotation.z = s*.51;
        }
        box(root,steel,s*5,7.58,-8.1,4.5,1.14,4.11);
        for(let j=0;j<7;j++) box(root,dark,s*5,8.18,-9.52+.45*j,3.82,.16,.21);
        cyl(root,dark,s*6.89,8.52,-12.3,.08,.16,3.09,8);
        cyl(root,red,s*6.89,10.13,-12.3,.12,.12,.27,8);
    }
    box(root,steel,0,6.08,-4.18,10.27,2.46,1.31);
    box(root,dark,0,6.23,-3.5,10.39,2.36,.31);
    sign(root,"变形金刚：火种源争夺战",0,6.34,-3.31,9.82,1.66,"#192737","#d2fdff");
    box(root,gold,0,4.58,-4.16,7.36,.23,1.32);
    batch(root);
    const array = group(root,0,7.1,-9.28);
    cyl(array,steel,0,.84,0,.51,.92,1.68);
    box(array,dark,0,2.02,0,4.67,1.57,.36);
    for (const s of sides) {
        for (let i=0;i<5;i++) box(array,i===0?red:panel,0,1.52+i*.26,.21*s,4.21,.12,.19);
    }
    batch(array);

    // A moving road bed in a closed launch tube. Perspective rings form
    // a vanishing point, even with the small set depth available.
    const deck = glow(0x192539), wall = glow(0x132134), edge = glow(0x314156);
    box(room,deck,0,.11,-9,15.9,.22,11.97);
    box(room,wall,0,3.59,-14.91,15.95,7.14,.17);
    box(room,wall,0,7.11,-9,15.9,.18,11.97);
    box(room,wall,0,3.59,-3.06,15.95,7.14,.11);
    for(const s of sides) {
        box(room,wall,7.88*s,3.59,-9,.21,7.14,11.97);
        box(room,glass,6.11*s,3.59,-9,.26,7.14,11.97);
        box(room,neon,5.44*s,.26,-9,.067,.046,11.95);
        for (let i=0;i<2;i++) box(room,glass,2.3*s*(i+1),.23,-9,.027,.016,11.96);
    }
    for (let j=0;j<9;j++) {
        const r = 5.5*.74**j, z = -14.79+.04*j;
        for (let i=0;i<8;i++) {
            const a = tau*i/8;
            box(room,j%3?glass:neon,Math.sin(a)*r,2.58+Math.cos(a)*r*.64,z,r*.71,.064,.041).rotation.z = -a;
        }
    }
    batch(room);
    const ribs = Array.from({length:5},(_,j)=>{
        const rib = group(room);
        for (const s of sides) {
            box(rib,edge,s*5.96,2.32,0,.64,4.55,.47);
            box(rib,j%2?red:neon,s*5.61,2.32,0,.068,3.86,.13);
            box(rib,edge,s*4.62,5.31,0,.57,3.58,.52).rotation.z = s*.89;
            box(rib,glass,s*1.71,.235,0,.099,.013,1.11);
            box(rib,j%2?glow(gold):neon,s*5.28,.238,0,.13,.026,1.19);
        }
        box(rib,neon,0,6.48,0,6.53,.071,.24);
        return batch(rib);
    });
    const buggy = group(room);
    box(buggy,dark,0,.47,0,1.83,.48,2.55);
    box(buggy,glow(0xb43e21),0,.77,-.69,1.73,.27,1.44);
    box(buggy,edge,0,.9,-.26,1.62,.39,.31);
    for(const s of sides) {
        for(const z of [-.85,.85]) {
            cyl(buggy,dark,s*.96,.42,z,.41,.41,.29).rotation.z = Math.PI/2;
            cyl(buggy,glass,s*1.12,.42,z,.22,.22,.06).rotation.z = Math.PI/2;
        }
        box(buggy,glow(gold),s*.73,.74,0,.27,.26,2.59);
        box(buggy,red,s*.56,.62,1.29,.57,.16,.11);
        box(buggy,neon,s*.47,.96,-.93,.086,.061,.78);
        beam(buggy,edge,[s*.58,.92,.32],[s*.58,1.36,.85],.088);
    }
    box(buggy,glass,0,1.31,.86,1.34,.17,.17);
    batch(buggy);
    const crystal = group(room);
    box(crystal,neon,0,0,0,.76,.76,.76);
    for (const s of sides) for (const a of sides) {
        box(crystal,glass,.43*s,.43*a,0,.075,.075,.97);
        box(crystal,glass,.43*s,0,.43*a,.075,.97,.075);
        box(crystal,glass,0,.43*s,.43*a,.97,.075,.075);
    }
    batch(crystal);
    const pulse = group(room);
    for (let i=0; i<16; i++) {
        const a = tau*i/16;
        box(pulse,neon,Math.sin(a),Math.cos(a),0,.35,.028,.14).rotation.z = -a;
    }
    batch(pulse);
    const xAt = t=>1.69*Math.sin(t*tau*2.5)*Math.sin(t*Math.PI);
    const lift = t=>Math.sin(t*tau*3)**12*.59;
    return {
        duration:16,
        outside(seconds) { array.rotation.y = seconds*.83; },
        update(t) {
            const chase = smooth(t,.66,.931);
            const burst = smooth(t,.88,.99);
            ribs.forEach((rib,i)=>{rib.position.z = -14.91+((i/5+t*14.3)%1)*11.75;});
            buggy.position.set(xAt(t),.23+lift(t),-7.82);
            buggy.rotation.set(.06*Math.sin(t*tau*6),-.14*Math.cos(t*tau*2.5),-.062*Math.sin(t*tau*2.5));
            crystal.position.set(xAt(t+.041)*(1-chase)+xAt(t)*chase,2.05+.47*Math.sin(t*tau*4),-12.8+3.65*chase);
            crystal.rotation.set(t*tau*3,t*tau*4,t*tau);
            crystal.scale.setScalar(1-burst);
            pulse.position.copy(crystal.position);
            pulse.scale.setScalar(.77+burst*5.4);
            pulse.visible = burst<1;
        },
        camera(t,first,eye,target,up) {
            const x = xAt(t);
            eye.set(x*(first?1:.72),first?1.73+lift(t):2.91+lift(t)*.34,first?-7.7:-3.88);
            target.set(xAt(t+.031),first?1.66:1.04,-11.8);
            up.x = .096*Math.sin(t*tau*2.5);
        }
    };
}

function laboratory(root,room,kit) {
    const {box,ball,cyl,beam,sign,glow,batch,group} = kit;
    const lead = 0x314452, brass = 0xd59748, slate = 0x455769, cream = 0xffe8af;
    const cyan = glow(0x77f9ff), yellow = glow(0xffcd24), ink = glow(0x273d52);
    const teal = glow(0x286d80), blue = glow(0x4a9bb8), lamp = glow(0xffe389);
    function banana(p,x,y,z,scale) {
        const b = group(p,x,y,z);
        b.scale.setScalar(scale);
        for(let i=0;i<6;i++) {
            const a = (i-2.5)*.32;
            const r = .16-.032*Math.abs(i-2.5);
            cyl(b,yellow,Math.sin(a),1-Math.cos(a),0,r,r+.016,.38,7).rotation.z = a-Math.PI/2;
        }
        for(const s of sides) cyl(b,ink,s*.83,.47,0,.059,.058,.19,6).rotation.z = -s*.54;
        return b;
    }
    // A narrow industrial house with a high mansard roof between two wings.
    box(root,0x8394a2,0,3.16,-9.93,15.85,6.32,9.96);
    box(root,lead,0,6.32,-9.89,15.95,.25,10.07);
    box(root,slate,0,3.73,-8.34,6.91,7.46,8.43);
    box(root,brass,0,7.53,-8.41,7.64,.31,9.03);
    box(root,lead,0,8.17,-8.41,5.14,5.14,8.62).rotation.z = Math.PI/4;
    for (const s of sides) {
        box(root,slate,s*2.17,9.74,-8.41,5.92,.31,9.28).rotation.z = -s*.81;
        cyl(root,lead,s*5.78,8.25,-9.42,.74,1.17,4.12,10);
        cyl(root,brass,s*5.78,10.34,-9.42,.96,.87,.42,10);
        box(root,0x648097,5.52*s,2.64,-4.82,3.83,5.23,1.73);
        box(root,brass,5.52*s,5.46,-4.89,4.3,.38,2.35);
        for (let k=0;k<3;k++) {
            box(root,lead,s*5.52,1.16+1.32*k,-3.88,3.46,1.29,.36);
            for (let j=-1;j<=1;j++) box(root,lamp,s*5.52+.97*j,1.16+1.32*k,-3.68,.81,.86,.14);
        }
        for (let k=0;k<5;k++) {
            box(root,lead,7.94*s,3.56,-6.26-k*1.87,.07,3.06,1.56);
            box(root,lamp,7.96*s,3.56,-6.26-k*1.87,.07,2.47,1.19);
        }
        box(root,lead,s*1.07,1.84,-3.94,2.1,3.65,.45);
        box(root,brass,s*1.07,1.84,-3.7,1.89,3.45,.12);
        cyl(root,lead,s*1.07,2.33,-3.58,.62,.62,.25).rotation.x = Math.PI/2;
        cyl(root,cyan,s*1.07,2.33,-3.41,.45,.45,.12).rotation.x = Math.PI/2;
        cyl(root,brass,s*2.92,2.48,-3.77,.21,.34,4.76);
        ball(root,lamp,s*2.92,3.69,-3.34,.25);
        for (const j of [-1,0,1]) box(root,cream,s*(2.1+j*.49),6.48,-4.08,.34,1.11,.23);
    }
    cyl(root,lead,0,9.13,-3.99,1.64,1.64,.51,24).rotation.x = Math.PI/2;
    cyl(root,brass,0,9.13,-3.64,1.33,1.33,.24,24).rotation.x = Math.PI/2;
    cyl(root,lead,0,9.13,-3.47,1.15,1.15,.11,24).rotation.x = Math.PI/2;
    banana(root,0,8.91,-3.31,1.07).rotation.z = .26;
    box(root,lead,0,5.27,-3.61,8.84,1.91,.47);
    sign(root,"神偷奶爸小黄人闹翻天",0,5.26,-3.34,8.55,1.7,"#245275","#ffdd46");
    cyl(root,lead,0,12.16,-7,.062,.15,2.22,8);
    ball(root,cyan,0,13.29,-7,.27);
    batch(root);
    const steam = [];
    for (const s of sides) for (let j=0;j<3;j++) steam.push(ball(root,cream,s*5.78,10.5,-9.42,.41));

    // The launch pad is surrounded by experimental pistons and a fruit sorter.
    box(room,teal,0,3.61,-14.91,15.96,7.21,.16);
    box(room,teal,0,3.61,-3.09,15.96,7.21,.16);
    box(room,ink,0,7.1,-9,15.98,.25,11.97);
    box(room,ink,0,.06,-9,15.98,.12,11.97);
    for(let i=-4;i<=4;i++) {
        for(let j=0;j<6;j++) box(room,(i+j)%2?blue:teal,i*1.74,.14,-4-j*1.95,1.69,.06,1.89);
        box(room,cyan,i*1.74,6.91,-9,.11,.08,11.54);
    }
    for(const s of sides){
        box(room,teal,s*7.86,3.61,-9,.21,7.21,11.98);
        for (let j=0;j<5;j++){
            const z = -4.68-j*1.99;
            cyl(room,ink,s*7.13,3.61,z,.53,.53,6.9);
            cyl(room,cyan,s*7.13,3.61,z,.56,.56,3.68);
            for (const y of [1.61,5.63]) cyl(room,yellow,s*7.13,y,z,.64,.64,.27);
        }
        box(room,ink,s*5.54,3.49,-14.59,3.4,5.76,.62);
        for (let k=0;k<6;k++) {
            box(room,blue,s*5.54,1.31+k*.79,-14.24,2.97,.57,.19);
            box(room,k%2?lamp:cyan,s*5.54,1.31+k*.79,-14.09,1.96,.21,.13);
        }
        for (const x of [1.52,3.19]){
            cyl(room,ink,s*x,1.42,-12.83,.78,.78,2.59);
            cyl(room,yellow,s*x,2.54,-12.83,.81,.81,.32);
        }
    }
    sign(room,"香蕉动力实验室",0,5.98,-14.1,7.61,1.42,"#193f62","#ffdf5d");
    cyl(room,ink,0,.46,-8.36,2.06,2.31,.61,16);
    cyl(room,yellow,0,.74,-8.36,1.91,2.25,.11,16);
    batch(room);
    const pistons = [];
    for (const x of [-3.19,-1.52,1.52,3.19]){
        const press = group(room,x,2.71,-12.83);
        cyl(press,blue,0,-1.18,0,.5,.5,2.63);
        cyl(press,cyan,0,.15,0,.67,.67,.26);
        banana(press,0,.57,0,.75).rotation.z = x*.19;
        pistons.push(batch(press));
    }
    // Flatten the orbit in depth to keep fruit clear of both seats and lens.
    const sorter = group(room,0,3.83,-10.71);
    sorter.scale.z = .31;
    const fruits = group(sorter);
    for(let i=0;i<10;i++) {
        const a=tau*i/10;
        const b = banana(fruits,4.45*Math.sin(a),Math.sin(a*3)*.87,4.45*Math.cos(a),.66);
        b.rotation.set(.3,a,.6);
    }
    batch(fruits);
    const spring = group(room,0,.76,-8.36);
    for (let i=0;i<40;i++) {
        const node = j=>[Math.sin(tau*j/10)*.73,j/40,Math.cos(tau*j/10)*.73];
        beam(spring,cyan,node(i),node(i+1),.065);
    }
    batch(spring);
    const pad = group(room,0,0,-8.36);
    cyl(pad,blue,0,0,0,1.79,1.44,.35,16);
    cyl(pad,yellow,0,.18,0,1.81,1.81,.13,16);
    box(pad,ink,0,.44,0,2.61,.36,1.12);
    for(const s of sides){
        box(pad,teal,s*.61,.96,.41,1.04,1.18,.36);
        box(pad,blue,s*.61,1.03,.63,.93,.75,.16);
    }
    box(pad,ink,0,.66,-.94,2.13,.47,.24);
    box(pad,cyan,0,.76,-.81,1.42,.081,.069);
    batch(pad);
    function height(t) {
        return 1.16+2.21*Math.abs(Math.sin(t*tau*3))**1.42;
    }
    return {
        duration:15,
        outside(seconds) {
            steam.forEach((p,j)=>{
                const k=(j/3+seconds*.47)%1;
                p.position.y=10.55+2.42*k;
                p.position.z=-9.42-k;
                p.scale.setScalar(.48*Math.sin(k*Math.PI)+.012);
            });
        },
        update(t) {
            pistons.forEach((p,i)=>{ p.position.y = 2.7+1.83*Math.sin(t*tau*3+i*.77)**2; });
            fruits.rotation.y=t*tau*2;
            sorter.position.y=3.67+.61*Math.sin(t*tau*3);
            pad.position.y=height(t);
            pad.rotation.z=.17*Math.sin(t*tau*3);
            spring.scale.y=pad.position.y-.76;
        },
        camera(t,first,eye,target,up) {
            eye.set(first?-.51:1.84*Math.sin(t*tau),first?height(t)+1.69:height(t)*.53+3.43,first?-8.47:-3.73);
            target.set(0,first?3.84:height(t)+.72,first?-13.29:-9.67);
            up.x=first?-.17*Math.sin(t*tau*3):0;
        }
    };
}
