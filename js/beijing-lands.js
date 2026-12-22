// Local coordinates face -Z from each boarding point. Only moving parts stay
// outside the land's static batch.
const T = window.THREE;
const pi = Math.PI;
const tau = 2 * pi;
const sides = [-1, 1];
const vec = ([x, y, z]) => new T.Vector3(x, y, z);
const route = points => new T.CatmullRomCurve3(points.map(vec), true);

export function buildLand(parent, kind, kit) {
    const build = {castle: castleHill, kungfu: riverTown, water: waterArena}[kind];
    const {blocks, update, camera} = build(parent, kit);
    return {
        blocks, update,
        camera(t, first, eye, target, up) {
            up.set(0, 1, 0);
            camera(t, first, eye, target, up);
            parent.localToWorld(eye);
            parent.localToWorld(target);
            up.transformDirection(parent.matrixWorld);
        }
    };
}

// Snow line and deep stone sills separate the village from the ridge.
function castleHill(root, kit) {
    const {group, box, cyl, beam, ball, sign, glow, batch} = kit;
    const stone = 0xb6a389, trim = 0xe2cba7, slate = 0x334764, iron = 0x252939;
    const snow = 0xf7fbff, brass = 0xffbb56, light = glow(0xffc870), pine = 0x205958;
    function tower(x, z, r, y, roof) {
        cyl(root, stone, x, (y+4)/2, z, r, r*1.08, y-4);
        cyl(root, trim, x, y-.13, z, r*1.14, r, .36);
        cyl(root, slate, x, y+roof*.11, z, r*.84, r*1.24, roof*.22);
        cyl(root, slate, x, y+roof*.61, z, .025, r*.86, roof*.78);
        cyl(root, brass, x, y+roof, z, .014, .069, .72, 6);
        for (let i=0; i<8; i++) {
            const angle = i*pi/4;
            const window = group(root, x+Math.sin(angle)*r, y-r*.78, z+Math.cos(angle)*r);
            window.rotation.y = angle;
            box(window, iron, 0,0,0, r*.27,r*.69,.09);
            box(window, light, 0,0,.046, r*.12,r*.5,.025);
        }
        if (r>1) {
            cyl(root, trim, x, y-1.44*r, z, r*1.08,r*1.09,.15);
            for (const s of sides) {
                const px = x+s*r*.93;
                cyl(root, stone, px,y-.41,z+.44*r, r*.21,r*.22,1.7,8);
                cyl(root, slate, px,y+1.45,z+.44*r, .025,r*.28,2.1,8);
            }
        }
    }
    function gable(parent, x, y, z, width, depth, color, white) {
        const half = width/2;
        box(parent, color, x,y,z, width/Math.SQRT2,width/Math.SQRT2,depth).rotation.z = pi/4;
        for (const s of sides) {
            const w = (half+.26)*Math.SQRT2;
            box(parent, slate, x+s*half/2,y+half/2,z, w,.25,depth+.54).rotation.z = -s*pi/4;
            if (white) box(parent, snow, x+s*half/2,y+half/2+.19,z, w,.18,depth+.61).rotation.z = -s*pi/4;
        }
    }
    // Staggered basalt buttresses below the great hall.
    cyl(root, 0x736e6a, 0,3,-19.3,9.9,12,6,11).scale.z *= .64;
    for (let i=0; i<27; i++) {
        const a = i*tau/27, h = 4.2+2.7*Math.cos(i*2.08)**2;
        const x = Math.sin(a)*10.2, z = Math.cos(a)*5.55-19.3;
        cyl(root, [0x78777a,0x948677,0x605f68][i%3], x,h/2,z,1.22,2.35,h,6).rotation.z = x*.018;
        if (i%2) cyl(root, pine,x,h,z,.85,1.12,.39,7);
    }
    for (const args of [[2.4,-19.8,2.6,15,7.6],[-2.8,-21.2,1.54,14,5.5],
        [-7.2,-20.6,1.16,11.2,4.6],[6.5,-18.7,1.61,12,5.6],[8.1,-16.1,.8,9.8,3.5],
        [3.8,-15.5,1.12,10.9,4.6],[-8.3,-15.7,.87,10.7,3.7]]) tower(...args);
    const hall = group(root, -3.2,5.1,-16.45);
    hall.rotation.y = pi/2;
    box(hall, stone, 0,2.8,0,4.4,5.6,8);
    gable(hall,0,5.6,0,4.4,8,stone,false);
    for (const s of sides) {
        for (let i=0; i<7; i++) {
            const z = (i-3)*1.15;
            box(hall, trim, s*2.26,2.76,z-.52, .42,5.85,.24);
            box(hall, iron, s*2.21,3.23,z, .14,3.27,.75);
            box(hall, light, s*2.28,3.23,z, .04,3.09,.45);
            box(hall, trim, s*2.31,3.23,z, .05,3.14,.066);
            cyl(hall, slate, s*2.26,6.11,z-.52,0,.26,.92,5);
        }
        for (const end of sides) tower(-3.2+s*4,-16.45+end*2.2,.42,11.87,2.17);
    }
    for (const s of sides) {
        for (let i=0; i<7; i++) {
            const x = s*(9.4+2.65*Math.sin(i*.51)), z = -10.5-i*2.53;
            const h = 3.7+Math.cos(i*2.27)*.93;
            for (let j=0; j<3; j++) {
                const r = (1.49-.32*j)*h*.24;
                cyl(root,pine,x,h*(.45+.28*j),z,.04,r,h*.67,7);
                cyl(root,snow,x,h*(.54+.28*j),z,0,r*.82,h*.55,7);
            }
        }
    }
    // Recessed black gate and pointed arch.
    box(root,stone,0,2.71,-12.26,5.2,5.42,1.76);
    for (const s of sides) {
        box(root,iron,s*.79,1.6,-11.31,1.56,3.2,.19);
        box(root,trim,s*1.68,1.62,-11.19,.27,3.24,.45);
        beam(root,trim,[s*1.68,3.24,-11.19],[0,4.91,-11.19],.15);
        cyl(root,slate,s*2.34,5.82,-11.74,0,.65,2.25,6);
        ball(root,light,s*2.06,2.3,-11,.15,.28,.15);
    }
    box(root,iron,0,3.14,-11.32,2.23,2.23,.16).rotation.z = pi/4;
    for (let i=-4; i<=4; i++) box(root,slate,i*.32,1.7,-11.18,.068,3.4,.09);
    sign(root,"禁忌之旅",0,4.68,-11,2.72,.78,"#472333");
    function house(x,z,y,yaw,facade,color) {
        const shop = group(root,x,0,z);
        shop.rotation.y = yaw;
        box(shop,facade,0,y/2,0,4.1,y,3.5);
        gable(shop,0,y,0,4.1,3.5,facade,true);
        box(shop,0x865749,.99,y+.87,-.52,.57,2.81,.65);
        box(shop,snow,.99,y+2.24,-.52,.72,.16,.78);
        box(shop,color,0,1.23,1.81,4.13,2.46,.33);
        box(shop,iron,0,1.02,2.02,.78,2.03,.16);
        for (const s of sides) {
            const u = s*1.18;
            box(shop,light,u,1.34,2,1.18,1.41,.17);
            for (const offset of [-.23,.23]) box(shop,color,u+offset,1.37,2.11,.066,1.5,.09);
            box(shop,color,u,1.58,2.11,1.25,.08,.09);
            box(shop,snow,u,.62,2.12,1.38,.094,.31);
            box(shop,iron,s*.52,y-.036,1.77,.74,1.33,.11);
            box(shop,light,s*.52,y-.036,1.84,.56,1.15,.08);
            box(shop,iron,s*.52,y-.036,1.88,.048,1.18,.05);
            box(shop,iron,s*.52,y-.036,1.88,.56,.07,.05);
        }
        box(shop,slate,0,2.59,2.02,4.28,.24,.64);
        box(shop,snow,0,2.73,2.04,4.3,.094,.66);
    }
    house(-4.91,-6.25,4.45,.21,0xc7a981,0x205458);
    house(-9.51,-6.67,5.18,.03,0xa98672,0x7c3542);
    house(4.85,-6.47,3.9,-.36,0xcdbaa3,0x384466);
    house(8.16,-10,4.76,-.36,0xb29684,0x316255);
    // Brass-trimmed steam engine with exposed coupling rods.
    const train = group(root,10.5,0,-6.68);
    train.rotation.y = -.21;
    const red = 0xbc2933;
    for (const s of sides) {
        box(train,iron,s*.72,.15,0,.13,.29,7.21);
        for (let i=-2; i<2; i++) {
            const z = i*1.39+.68;
            cyl(train,iron,s*.98,.85,z,.62,.62,.24).rotation.z = pi/2;
            cyl(train,red,s*1.13,.85,z,.46,.46,.09).rotation.z = pi/2;
            cyl(train,brass,s*1.22,.85,z,.14,.14,.12).rotation.z = pi/2;
        }
        box(train,trim,s*1.23,.72,0,.09,.14,4.4);
    }
    box(train,iron,0,1.27,0,2.5,.29,6.21);
    box(train,red,0,2.57,-1.87,2.52,2.4,2.4);
    box(train,iron,0,3.86,-1.87,2.81,.26,2.66);
    for (const s of sides) box(train,light,s*.69,3,-.65,.73,.92,.1);
    cyl(train,red,0,2.33,.92,1,1,3.36,20).rotation.x = pi/2;
    for (const z of [.23,1.53,2.6]) cyl(train,brass,0,2.33,z,1.033,1.033,.094,20).rotation.x = pi/2;
    cyl(train,iron,0,2.33,2.68,.94,.94,.16,20).rotation.x = pi/2;
    cyl(train,iron,0,3.66,1.91,.42,.29,.97);
    cyl(train,brass,0,4.13,1.91,.46,.46,.12);
    box(train,red,0,1.2,3.04,2.86,.44,.33);
    ball(train,light,0,2.38,2.83,.25);
    batch(root);
    const steam = Array.from({length:5}, () => ball(root,snow,0,0,0,.2));
    const vent = new T.Vector3(10.1,4.12,-4.81), drift = new T.Vector3(-.92,3,-1.6);
    const flight = new T.CatmullRomCurve3([
        [0,2.22,.2],[0,3.1,-6.6],[0,7.3,-10.3],[-5,9.1,-10.7],[-10,12.5,-12.3],
        [-12,14.3,-19.3],[-7.3,15.8,-25.8],[.5,19.1,-26.1],[7.4,20,-23.5],
        [11,17.3,-17.7],[8,13.9,-12.2],[1.8,11,-9.7],[-.9,7.9,-8],[0,3.1,-4],[0,2,.4]
    ].map(vec));
    const seat = group(root);
    box(seat,iron,0,0,0,2.36,.22,1.15);
    for (const s of sides) {
        box(seat,red,s*.53,.51,-.39,.95,1.09,.24);
        box(seat,red,s*.53,.21,.11,.95,.25,.79);
        box(seat,iron,s*.53,.51,-.54,.84,.93,.09);
        for (const side of sides) {
            const x = s*.53+side*.29;
            beam(seat,brass,[x,.98,-.31],[x,.94,.21],.058);
            beam(seat,iron,[x,.94,.21],[x,.38,.35],.074);
        }
        box(seat,brass,s*.53,.51,-.62,.35,.35,.11).rotation.z = pi/4;
        for (let i=0; i<3; i++) {
            box(seat,brass,s*(1.53-.16*i),.23-.087*i,.16-.23*i,1.18-.2*i,.086,.25).rotation.z = .31*s;
        }
    }
    batch(seat);
    const ahead = new T.Vector3(), castle = new T.Vector3(0,10.3,-18.7);
    const outward = new T.Vector3(), seatUp = new T.Vector3();
    return {
        blocks:[[0,-19.5,25,17],[-7.3,-7.4,10.2,7.6],[7.7,-7.2,11.25,8.4]],
        update(seconds, t) {
            steam.forEach((p,i)=>{
                const u = (seconds*.38+i/steam.length)%1;
                p.position.copy(vent).addScaledVector(drift,u);
                p.scale.setScalar(.48*Math.sin(pi*u)+.005);
            });
            seat.visible = t != null;
            if (!seat.visible) return;
            flight.getPointAt(t,seat.position);
            flight.getTangentAt(t,ahead);
            seat.lookAt(root.localToWorld(ahead.add(seat.position)));
            seat.rotateZ(-.33*Math.sin(tau*t));
        },
        camera(t,first,eye,target,up) {
            flight.getPointAt(t,eye);
            flight.getTangentAt(t,ahead);
            const bank = T.MathUtils.smoothstep(t,.13,.31)*(1-T.MathUtils.smoothstep(t,.76,.89));
            target.copy(eye).addScaledVector(ahead,first?4:.57);
            if (first) {
                // Offset from the local seat plane, including on the steep dive.
                seatUp.set(0,1,0).addScaledVector(ahead,-ahead.y).normalize();
                eye.addScaledVector(ahead,.54).addScaledVector(seatUp,1.42);
                target.addScaledVector(seatUp,1.25);
                target.lerp(castle,.32*bank);
            } else {
                outward.subVectors(eye,castle).normalize();
                eye.addScaledVector(outward,4.3*bank).addScaledVector(ahead,-4.7+2.1*bank);
                eye.y += 2.12;
                target.y += .35;
            }
            up.x = Math.sin(tau*t)*.11;
        }
    };
}

function riverTown(root, kit) {
    const {group, box, cyl, beam, ball, sign, glow, batch} = kit;
    const red = 0xb4352b, coral = 0xea5130, wood = 0x69342b, wall = 0xf4d997;
    const jade = 0x17645d, dark = 0x193b45, gold = 0xffb836;
    const lamp = glow(0xff9e30), amber = glow(0xffca5c);
    function lantern(p,x,y,z,r) {
        ball(p,lamp,x,y,z,r,r*1.25,r);
        cyl(p,red,x,y,z,r*1.018,r*1.018,.63*r,10);
        for (const s of sides) cyl(p,gold,x,y+s*r*1.16,z,r*.47,r*.47,r*.24,8);
        cyl(p,red,x,y-r*1.63,z,r*.12,r*.23,.71*r,6);
    }
    // Layered roof courses, hip tiles and upturned corners.
    function roof(p, y, w, d, h) {
        const ring = (step) => {
            const t = step/4;
            return [(w-(d-.28)*t)*.5, y+h*t**1.47, (d-(d-.28)*t)*.5];
        };
        for (let i=0; i<4; i++) {
            const [x,b,z] = ring(i), [r,a,v] = ring(i+1);
            const rise = a-b, slope = Math.atan2(rise,z-v), length = Math.hypot(rise,z-v);
            for (const s of sides) {
                box(p,i%2?jade:0x25796e,0,(a+b)/2,s*(z+v)/2,x+r+.13,.19,length+.075).rotation.x = s*slope;
                box(p,jade,s*(x+r)/2,(a+b)/2,0,length+.075,.19,z+v+.13).rotation.z = -s*slope;
                for (const side of sides) beam(p,gold,[s*x,b+.05,side*z],[s*r,a+.05,side*v],.137);
            }
            box(p,dark,0,a-.31,0,r*2,.56,v*2);
        }
        for (const s of sides) {
            for (const side of sides) beam(p,gold,[s*w/2,y+.05,side*d/2],[s*(w/2+.34),y+.58,side*(d/2+.34)],.137);
            beam(p,gold,[s*(w-d)/2,y+h,0],[s*((w-d)/2+.5),y+h+.41,0],.15);
        }
        box(p,red,0,y-.1,0,w,.21,d);
        box(p,gold,0,y+.016,0,w+.04,.086,d+.04);
        box(p,gold,0,y+h+.09,0,w-d+.44,.18,.3);
    }
    function pavilion(x,z,levels,yaw) {
        const p = group(root,x,0,z);
        p.rotation.y = yaw;
        box(p,0xa5795d,0,.43,0,7.64,.86,5.18);
        for (let i=0; i<levels; i++) {
            const y = .82+3.85*i;
            const w = 7.42-i*.78;
            box(p,wall,0,y+1.61,0,w-.18,3.22,4.23-i*.38);
            for (const s of sides) {
                const face = group(p);
                face.rotation.y = s>0 ? 0 : pi;
                const front = 2.23-i*.19;
                box(face,red,0,y+.15,front,w+.28,.24,.47);
                box(face,wood,0,y+2.32,front,w+.27,.33,.43);
                box(face,jade,0,y+2.63,front,w+.36,.32,.42);
                for (let j=-1; j<=1; j++) {
                    const px = j*w*.31;
                    box(face,wood,px,y+1.24,front,w*.263,1.83,.16);
                    box(face,amber,px,y+1.39,front+.12,w*.216,1.21,.14);
                    box(face,red,px,y+1.39,front+.23,w*.228,.071,.12);
                    for (const side of sides) box(face,red,px+side*.25,y+1.39,front+.23,.071,1.25,.12);
                }
                for (let j=-1.5; j<=1.5; j++) {
                    cyl(face,coral,j*w*.31,y+1.41,front+.21,.15,.17,2.82,8);
                    cyl(face,gold,j*w*.31,y+2.33,front+.21,.23,.21,.17,8);
                }
                for (const side of sides) lantern(face,side*w*.45,y+2,front+.72,.33);
            }
            roof(p,y+2.88,w+1.1,5.8-i*.38,1.72);
        }
    }
    box(root,0x26888a,0,.08,-12.48,13.62,.16,18.93);
    for (const s of sides) {
        box(root,0xd9b587,s*11.26,.31,-12.49,9.93,.62,18.94);
        box(root,wood,s*6.26,.34,-12.49,.25,.68,18.94);
        pavilion(s*10.28,-8.21,s>0?1:2,-s*.49);
        pavilion(s*11,-16.7,s>0?3:2,-s*1.25);
        for (let i=0; i<10; i++) {
            const z = -3.42-1.91*i;
            cyl(root,red,s*6.36,.99,z,.12,.13,1.11,8);
            ball(root,gold,s*6.36,1.57,z,.15);
            if (i%3===1) lantern(root,s*6.01,1.16,z,.24);
        }
        for (const y of [.97,1.35]) box(root,red,s*6.36,y,-12.05,.1,.1,17.34);
    }
    // The ceremonial gate frames the boat launch.
    const gate = group(root,0,0,-5.84);
    for (const s of sides) {
        for (const x of [4.36,7.5]) {
            cyl(gate,red,x*s,2.92,0,.29,.33,5.65);
            cyl(gate,0xb1a28b,x*s,.63,0,.55,.62,1.15,8);
            for (const y of [1.24,4.56,5.66]) cyl(gate,gold,x*s,y,0,.38,.38,.21);
            lantern(gate,x*s,4.35,.75,.44);
        }
        roof(group(gate,s*6,0,0),5.32,4.93,2.48,1.1);
    }
    box(gate,wood,0,5.38,0,15.8,1.57,.41);
    box(gate,jade,0,6.39,0,9.36,.93,.52);
    box(gate,gold,0,4.61,0,15.86,.11,.59);
    roof(gate,6.97,10.5,4.17,1.41);
    sign(gate,"功夫熊猫盖世之地",0,5.76,.39,6.85,1.42,"#73222a","#ffdf73");
    for (const s of sides) {
        box(root,wood,s*6.82,4.2,-21.21,12.15,8.4,1.36);
        for (let i=1; i<=4; i++) cyl(root,coral,s*i*1.41,4.32,-20.49,.15,.16,8,8);
    }
    roof(group(root,0,0,-19.3),8.51,13.48,4.1,2);
    box(root,red,0,4.23,-21.2,4.14,8.46,1.42);
    for (const [r,c,z] of [[3.33,gold,-20.24],[3.06,dark,-20.11],[2.9,red,-19.99]]) {
        cyl(root,c,0,4.34,z,r,r,.17,32).rotation.x = pi/2;
    }
    sign(root,"功 夫",0,4.36,-19.84,4.38,2.41,"#b4352b","#ffdf73");
    for (let i=0; i<3; i++) {
        const z = -10.31-i*4.1;
        for (let j=-4; j<=4; j++) {
            const x = j*1.32, y = 5.21+j*j*.073;
            lantern(root,x,y,z,.31);
            if (j<4) beam(root,wood,[x,y+.39,z],[x+1.32,5.6+(j+1)**2*.073,z],.025);
        }
    }
    for (let i=0; i<30; i++) {
        const x = Math.sin(i*47)*5.84, z = -4.2-(i%11)*1.47;
        box(root,i%3?0x4ea699:0x98d6b8,x,.167,z,.33+.43*Math.cos(i)**2,.012,.071);
    }
    batch(root);
    const boat = group(root);
    cyl(boat,0x763c28,0,.31,0,1.17,.79,.61,10).scale.z *= 1.34;
    cyl(boat,gold,0,.65,0,1.18,1.18,.12,10).scale.z *= 1.34;
    cyl(boat,0xb06934,0,.73,0,1.04,1.04,.09,10).scale.z *= 1.33;
    for (const s of sides) {
        box(boat,wood,0,.87,.51*s,1.64,.2,.37);
        box(boat,red,s*.97,.92,0,.17,.39,1.24);
    }
    batch(boat);
    const path = route([[0,.17,-5.07],[-2.84,.17,-7.79],[-3.16,.17,-13.44],
        [-2.21,.17,-16.28],[.94,.17,-17.17],[3.27,.17,-14.21],[2.53,.17,-8.44]]);
    const forward = new T.Vector3();
    return {
        blocks:[[0,-12.51,32.7,19]],
        update(seconds,t) {
            path.getPointAt(t||0,boat.position);
            path.getTangentAt(t||0,forward);
            boat.position.y += .04*Math.sin(seconds*3);
            boat.rotation.set(0,Math.atan2(forward.x,forward.z),.038*Math.sin(seconds*2.51),"YXZ");
        },
        camera(t,first,eye,target) {
            path.getPointAt(first?t:(t+.912)%1,eye);
            eye.y += first?1.85:3.44;
            path.getPointAt(t,target);
            path.getTangentAt(t,forward);
            target.addScaledVector(forward,first?4:.61);
            target.y += first?2.82:1.09;
        }
    };
}

function waterArena(root, kit) {
    const {group, box, cyl, beam, ball, sign, glow, batch} = kit;
    const steel = 0x333b42, rust = 0xac4e30, ochre = 0xca772e, oil = 0x476467;
    const yellow = 0xffb53a, rope = 0xe9cc88, foam = glow(0xccfff4);
    box(root,0x279a9c,0,.13,-12.49,25.8,.26,18.94);
    for (let j=0; j<50; j++) {
        box(root,j%3?0x43b6b0:0x76dad0,10.71*Math.sin(j*5),.27,-4.6-j%17,
            .18+1.13*Math.cos(j)**2,.012,.09);
    }
    for (const s of sides) {
        box(root,steel,12.28*s,.63,-12.42,1.38,1.27,18.74);
        for (let j=0; j<6; j++) {
            const z = -4-j*3;
            cyl(root,steel,s*11.75,1.39,z,.13,.13,2.3,7);
            cyl(root,yellow,s*11.75,2.4,z,.13,.13,.26,7);
            cyl(root,rust,s*12.4,1.91,z-.56,.43,.43,1.24);
            for (const y of [1.6,2.21]) cyl(root,steel,s*12.4,y,z-.56,.45,.45,.08);
        }
        box(root,rope,s*11.75,2.14,-11.5,.047,.06,15);
    }
    // Patched sheet piling, catwalks and the two launch towers.
    for (let j=-20; j<=20; j++) {
        const h = 5.54+Math.sin(j*.47)+Math.sin(j*81)*.41;
        const x = .61*j;
        box(root,[rust,oil,ochre,0x88735d,0x926144][Math.abs(j%5)],x,h/2,-20.8,.63,h,.36);
        box(root,steel,x-.29,h/2,-20.58,.07,h,.13);
    }
    for (const s of sides) {
        const p = group(root,7.33*s,0,-17.64), h = s>0?8:10;
        for (const side of sides) {
            for (const d of sides) cyl(p,steel,side*1.62,h/2,d*1.41,.14,.2,h,6);
            for (let i=0; i<3; i++) {
                beam(p,i%2?rust:steel,[-1.62*side,h*i/3,1.36],[1.62*side,h*(i+1)/3,1.36],.102);
                beam(p,rust,[1.62*side,h*i/3,-1.36],[1.62*side,h*(i+1)/3,1.36],.11);
            }
            cyl(p,yellow,side*1.21,h+.84,.98,.05,.05,1.62,6);
        }
        for (let i=1; i<=3; i++) box(p,ochre,0,h*i/3,0,3.84,.22,3.52);
        box(p,oil,0,h-.83,1.43,3.17,1.57,.18);
        cyl(p,oil,0,h+.85,-.32,.91,.91,1.6);
        cyl(p,rust,0,h+1.62,-.32,.94,.94,.17);
        box(p,yellow,0,h+1.58,1.03,3,.12,.14);
        for (let i=0; i<10; i++) box(p,rope,1.29,.52+i*.53,1.64,.61,.068,.11);
        for (const x of [.96,1.62]) box(p,steel,x,2.73,1.64,.068,5.46,.073);
        box(root,rust,s*6.9,.84,-17.18,9.5,1.58,4.53);
        for (let j=0; j<6; j++) {
            const x = s*(2.9+j*1.51);
            cyl(root,steel,x,1.08,-14.81,.46,.46,.24).rotation.x = pi/2;
            cyl(root,ochre,x,1.08,-14.67,.26,.26,.11).rotation.x = pi/2;
        }
    }
    box(root,steel,0,5.19,-17.2,12.4,.31,1.57);
    for (let i=-7; i<=7; i++) box(root,steel,i*.74,5.72,-16.61,.078,1.12,.11);
    box(root,yellow,0,6.23,-16.61,11.07,.11,.13);
    sign(root,"未来水世界",0,4.55,-16.13,7.13,1.67,"#613527","#ffe3a9");
    for (const s of sides) {
        beam(root,steel,[s*4.4,.22,-15.72],[s*4.4,5.35,-16.82],.24);
        box(root,oil,s*1.51,1.35,-18.11,2.81,2.31,2.24);
        cyl(root,steel,s*10.52,3.82,-18.53,.74,.84,7.6,8);
        for (const y of [3,5,7.51]) cyl(root,rust,s*10.52,y,-18.53,.83,.89,.27,8);
    }
    batch(root);
    const boat = group(root);
    ball(boat,steel,0,.13,0,.83,.45,1.55);
    ball(boat,0xe95421,0,.34,.18,.77,.4,1.49);
    box(boat,steel,0,.75,-.21,.82,.29,1.18);
    beam(boat,steel,[0,.38,.62],[0,1.07,.41],.105);
    box(boat,steel,0,1.04,.44,.91,.14,.15);
    ball(boat,yellow,0,.62,1,.43,.13,.4);
    batch(boat);
    const wake = group(root);
    for (const s of sides) {
        for (let j=0; j<4; j++) {
            const x = s*(.68+.26*j);
            ball(wake,foam,x,.01,-.56-.53*j,.21,.11+.036*j,.46).rotation.y = -s*.42;
        }
    }
    batch(wake);
    const bursts = sides.map(s=>{
        const jet = group(root,s*10.52,7.62,-18.53);
        for (let i=0; i<7; i++) {
            const height = i===0 ? 4 : 1.86+Math.sin(i*2.4);
            const x = Math.sin(i)*.44;
            cyl(jet,glow(i%2?0xff6422:0xffc539),x,height/2,Math.cos(i)*.5,.03,.45,height,7).rotation.z = -x;
        }
        return batch(jet);
    });
    const sprays = sides.map(s=>{
        const spray = group(root,s*9.33,.21,-12.54);
        for (let i=0; i<4; i++) {
            for (let j=1; j<=9; j++) {
                const v = j*.1, k = (i-1.5)*v;
                ball(spray,foam,-s*v*2.91+k,14*v*(1-v),.78*k,.087,.21,.074);
            }
        }
        return batch(spray);
    });
    const chase = route([[-7,.3,-6],[0,.3,-9],[5,.3,-12],[8.5,.3,-9],[6,.32,-5.46],
        [0,.31,-8.13],[-5,.31,-12],[-8.74,.31,-9]]);
    const forward = new T.Vector3();
    function follow(t,v) {
        chase.getPointAt(t,v);
        v.y += 1.38*Math.max(0,Math.cos(tau*(2*t-.27)))**8;
    }
    return {
        blocks:[[0,-12.5,25.9,19]],
        update(seconds,t) {
            const u = t ?? (seconds/14)%1;
            follow(u,boat.position);
            chase.getTangentAt(u,forward);
            const a = tau*(2*u-.27);
            boat.rotation.set(.46*Math.sin(a)*Math.max(0,Math.cos(a))**4,
                Math.atan2(forward.x,forward.z),-.2*Math.sin(tau*u),"YXZ");
            wake.position.set(boat.position.x,.27,boat.position.z);
            wake.rotation.y = boat.rotation.y;
            wake.scale.y = .65+.28*Math.sin(seconds*14)+boat.position.y*.74;
            bursts.forEach((jet,i)=>{
                jet.scale.y = .012+Math.max(0,Math.cos(tau*(u*4+i*.5)))**4*(.87+.13*Math.sin(seconds*38));
                sprays[i].scale.y = Math.max(.02,.77+.36*Math.sin(seconds*5+i));
            });
        },
        camera(t,first,eye,target) {
            follow(t,target);
            chase.getTangentAt(t,forward);
            if (first) {
                eye.copy(target);
                eye.y += 1.68;
                target.addScaledVector(forward,4.72);
                target.y += 1.06;
            } else {
                eye.set(target.x*.28,4.72+.77*Math.sin(t*tau),1.13);
                target.y += 1.84;
            }
        }
    };
}
