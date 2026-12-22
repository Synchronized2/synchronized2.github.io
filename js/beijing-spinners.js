const T = window.THREE;
const tau = Math.PI * 2;
const iron = 0x203145, brass = 0xe7a542, pearl = 0xffefca, aqua = 0x36c9c1;
const jade = 0x198573, red = 0xbe3329, gold = 0xffcf52, amber = 0xff8e1c;
const themes = {
    bee:     {title:"大黄蜂回旋机", floor:0x53768b, edge:iron, band:gold, speed:.66, duration:19},
    swirl:   {title:"超萌漩漩涡", floor:0x5dd7df, edge:0x136590, band:pearl, speed:.51, duration:24},
    lantern: {title:"灯影传奇", floor:0x94452f, edge:0x562b35, band:brass, speed:.34, duration:25},
    cups:    {title:"炫转武侠", floor:0xeeb779, edge:0x79342d, band:jade, speed:.48, duration:21}
};

function platform(root, kit, style) {
    const {box, cyl, group, glow, sign} = kit;
    const {title, edge, band, floor} = style;
    cyl(root,edge,0,.16,0,5.73,5.86,.32,48);
    cyl(root,band,0,.33,0,5.72,5.72,.09,48);
    cyl(root,floor,0,.39,0,5.52,5.52,.08,48);
    const lamp = glow(band);
    for (let i=0; i<48; i++) {
        const ray = group(root);
        ray.rotation.y = tau*i/48;
        box(ray,i%2 ? band : edge,0,.432,5.32,.38,.015,.19).rotation.y = -.36;
        box(ray,lamp,0,.19,5.797,.32,.076,.036);
    }
    box(root,edge,0,.47,5.71,3.71,.77,.23);
    box(root,band,0,.88,5.71,3.82,.069,.27);
    sign(root,title,0,.49,5.84,3.59,.63,"#273246","#ffecad");
}

function passenger(car, kit, y, shirt, hat = false) {
    const {box, ball, beam, cyl} = kit;
    const skin = 0xfbc29c;
    box(car,shirt,0,y+.31,-.15,.47,.62,.34);
    ball(car,skin,0,y+.79,-.12,.25,.267,.241);
    ball(car,0x402a27,0,y+.867,-.175,.265,.248,.244);
    if (hat) {
        cyl(car,0xff8629,0,y+.996,-.121,.2,.29,.196,10);
        box(car,0xff8629,0,y+.92,.123,.391,.045,.298);
    }
    for (const s of [-1,1]) {
        box(car,iron,s*.093,y+.786,.112,.035,.054,.016);
        beam(car,shirt,[s*.24,y+.48,-.13],[s*.31,y+.32,.15],.09);
        beam(car,skin,[s*.31,y+.32,.15],[s*.24,y+.4,.39],.069);
    }
}

function sportsCar(car, kit, tint) {
    const {box, cyl} = kit;
    box(car,iron,0,.225,0,1.05,.26,1.6);
    box(car,tint,0,.471,0,1.17,.33,1.64);
    box(car,tint,0,.639,.565,1.15,.19,.52).rotation.x = .17;
    box(car,iron,0,.747,.562,.19,.046,.53).rotation.x = .17;
    box(car,iron,0,.733,-.41,.93,.6,.23).rotation.x = -.15;
    box(car,iron,0,.87,-.789,1.33,.073,.19);
    for (const s of [-1,1]) {
        box(car,iron,s*.43,.728,-.782,.051,.264,.06);
        box(car,tint,s*.537,.716,-.022,.121,.254,1.15);
        box(car,0x92ffff,s*.383,.537,.826,.298,.124,.044);
        box(car,0xe03120,s*.375,.522,-.83,.321,.079,.05);
        for (const z of [-.52,.52]) {
            cyl(car,iron,s*.57,.246,z,.237,.237,.189,10).rotation.z = Math.PI/2;
            cyl(car,0xb2c6cd,s*.679,.246,z,.125,.125,.042,8).rotation.z = Math.PI/2;
        }
    }
}

function teaCup(car, kit, tint) {
    const {cyl, beam, box} = kit;
    cyl(car,brass,0,.093,0,.51,.62,.186);
    cyl(car,tint,0,.47,0,.884,.478,.68,16);
    cyl(car,pearl,0,.768,0,.868,.819,.068,16);
    cyl(car,brass,0,.84,0,.9,.9,.079,16);
    cyl(car,0x532726,0,.886,0,.831,.831,.022,16);
    cyl(car,brass,0,.979,.391,.053,.053,.214,8);
    cyl(car,pearl,0,1.079,.39,.177,.177,.059);
    for (let i=0; i<8; i++) {
        const a = i*tau/8;
        const tile = box(car,pearl,.731*Math.sin(a),.56,.731*Math.cos(a),.19,.19,.055);
        tile.rotation.set(-.54,a,.785,"YXZ");
    }
    const arc = [[.77,.712,0],[1.113,.796,0],[1.187,.554,0],[.979,.286,0],[.55,.268,0]];
    for (let i=1; i<arc.length; i++) beam(car,brass,arc[i-1],arc[i],.067);
}

function teaPot(root, kit) {
    const {ball, cyl, beam} = kit;
    cyl(root,brass,0,.625,0,.62,.75,.4);
    ball(root,jade,0,1.47,0,.94,.876,.94);
    cyl(root,pearl,0,1.6,0,.945,.954,.18,24);
    cyl(root,brass,0,2.17,0,.674,.674,.086);
    cyl(root,jade,0,2.31,0,.27,.654,.215);
    ball(root,brass,0,2.5,0,.159);
    beam(root,jade,[.42,1.3,0],[1.15,1.957,0],.181);
    cyl(root,brass,1.13,1.95,0,.193,.178,.092).rotation.z = -.834;
    const arc = [[-.55,1.98,0],[-1.048,2,0],[-1.214,1.68,0],[-1.041,1.268,0],[-.65,1.192,0]];
    for (let i=1; i<arc.length; i++) beam(root,jade,arc[i-1],arc[i],.09);
}

function turbine(root, kit) {
    const {box, cyl, group, glow} = kit;
    const light = glow(0x70ecff);
    cyl(root,iron,0,1.545,0,.6,1.02,2.2);
    for (let i=0; i<12; i++) {
        const rib = group(root);
        rib.rotation.y = tau*i/12;
        box(rib,i%3 ? gold : light,0,1.5,.787,.19,1.5,.082).rotation.x = -.187;
    }
    for (let i=0; i<3; i++) cyl(root,i===1 ? light : iron,0,2.61+i*.119,0,.773,.773,.129);
    cyl(root,gold,0,3.088,0,.491,.77,.284);
    cyl(root,iron,0,3.292,0,.196,.29,.129);
}

// Three turntables counter-rotate under the cars. The cups have an additional
// spindle of their own, so the seat and the table follow different headings.
function turntables(root, kit, bee) {
    const {group, cyl, batch} = kit;
    const tables = [], cars = [];
    const palette = bee ? [gold,amber,0xffd935] : [red,jade,0x265b86];
    const hub = group(root);
    if (bee) turbine(hub, kit);
    else teaPot(hub, kit);
    batch(hub);
    const carousel = group(root,0,.435,0);
    for (let i=0; i<3; i++) {
        const phase = i*tau/3;
        const table = group(carousel,3.355*Math.sin(phase),0,3.355*Math.cos(phase));
        cyl(table,bee ? iron : brass,0,.031,0,2.316,2.352,.062,30);
        cyl(table,bee ? 0x668697 : 0x983b2e,0,.087,0,2.204,2.204,.056,30);
        cyl(table,bee ? gold : brass,0,.2,0,.28,.417,.25);
        batch(table);
        tables.push(table);
        for (let j=0; j<3; j++) {
            const angle = j*tau/3;
            const car = group(table,1.31*Math.sin(angle),.127,1.31*Math.cos(angle));
            car.rotation.y = angle - Math.PI/2;
            const tint = palette[(i+j)%3];
            if (bee) sportsCar(car,kit,tint);
            else teaCup(car,kit,tint);
            if (j===1) passenger(car,kit,bee ? .585 : .79,[0x3288ef,0xff9954,0xffedbc][i]);
            batch(car);
            cars.push(car);
        }
    }
    return {
        seat:cars[0], eyeHeight:bee ? 1.41 : 1.59,
        spin(angle) {
            carousel.rotation.y = angle;
            tables.forEach((table,i) => table.rotation.y = -angle*(bee ? 2.62 : 2.19) + i*.54);
            if (!bee) cars.forEach((car,i) => car.rotation.y = angle*2.86 + i*tau/3);
        }
    };
}

function seaPod(car, kit, tint) {
    const {ball, box, beam} = kit;
    ball(car,tint,0,.406,0,.768,.484,.995);
    ball(car,pearl,0,.281,.055,.714,.34,.978);
    ball(car,iron,0,.702,-.078,.548,.208,.622);
    box(car,tint,0,.899,-.56,.97,.66,.203).rotation.x = -.11;
    for (const s of [-1,1]) {
        ball(car,tint,s*.716,.38,-.22,.274,.093,.34).rotation.y = s*.47;
        ball(car,tint,s*.208,.693,-.949,.148,.142,.328).rotation.y = -s*.575;
        ball(car,pearl,s*.372,.557,.768,.147);
        ball(car,iron,s*.404,.57,.861,.078);
        beam(car,brass,[s*.492,.47,.41],[s*.49,.977,.47],.045);
    }
    beam(car,pearl,[-.49,.977,.47],[.49,.977,.47],.048);
}

function lightHouse(root, kit) {
    const {cyl, glow, ball} = kit;
    cyl(root,0x1974a7,0,.81,0,1.11,1.39,.764,20);
    for (let i=0; i<6; i++) {
        const radius = .998 - i*.069;
        cyl(root,i%2 ? pearl : 0xe94f35,0,1.484+i*.598,0,radius-.069,radius,.601,18);
    }
    cyl(root,iron,0,4.828,0,.929,.884,.179);
    cyl(root,glow(0xffdf88),0,5.36,0,.543,.57,.938);
    cyl(root,red,0,6.07,0,.078,.887,.527);
    ball(root,gold,0,6.428,0,.179);
}

function silkPod(car, kit, tint) {
    const {cyl, beam, ball} = kit;
    cyl(car,brass,0,.08,0,.693,.606,.16);
    cyl(car,tint,0,.389,0,.919,.7,.498,10);
    cyl(car,brass,0,.676,0,.92,.92,.082,10);
    cyl(car,0x562b35,0,.719,0,.858,.858,.029,10);
    cyl(car,brass,0,2.18,0,.974,.974,.079,10);
    cyl(car,tint,0,2.38,0,.4,.967,.338,10);
    cyl(car,brass,0,2.6,0,.238,.41,.144,10);
    for (let i=0; i<6; i++) {
        const a = (i+.5)*tau/6;
        const x=.835*Math.sin(a), z=.835*Math.cos(a);
        beam(car,brass,[x,.68,z],[x,2.178,z],.033);
        ball(car,0xffbc51,x,2.023,z,.082,.187,.082);
    }
}

function pavilion(root, kit) {
    const {cyl, beam, ball, glow} = kit;
    const lamp = glow(0xffcd64);
    cyl(root,red,0,3.847,0,.615,1.05,6.83);
    for (let i=0; i<7; i++) cyl(root,brass,0,.808+i,0,1.097-.063*i,1.12-.063*i,.124);
    cyl(root,0x632d2b,0,7.33,0,5.229,5.09,.25,16);
    cyl(root,brass,0,7.49,0,5.436,5.386,.157,16);
    cyl(root,0xb33925,0,8.158,0,1.103,5.4,1.224,16);
    cyl(root,brass,0,8.847,0,1.22,1.22,.175,16);
    cyl(root,red,0,9.334,0,.14,1.377,.838,16);
    ball(root,brass,0,9.943,0,.246);
    for (let i=0; i<16; i++) {
        const a=i*tau/16, x=Math.sin(a), z=Math.cos(a);
        beam(root,brass,[x*1.053,8.776,z*1.053],[x*5.41,7.589,z*5.41],.045);
        ball(root,lamp,x*5.048,7.057,z*5.048,.128,.258,.128);
    }
}

function elevators(root, kit, lantern) {
    const {group, cyl, beam, batch} = kit;
    const hub = group(root);
    if (lantern) pavilion(hub,kit);
    else lightHouse(hub,kit);
    batch(hub);
    const carousel = group(root), pods = [];
    const tints = lantern ? [red,0xff762d,jade,0xdb3b2a] : [0x278ad5,0xf98832,aqua,0xff6997];
    for (let i=0; i<8; i++) {
        const radial = group(carousel);
        radial.rotation.y = i*tau/8;
        const car = group(radial);
        car.rotation.y = Math.PI/2;
        const tint = tints[i%tints.length];
        if (lantern) silkPod(car,kit,tint);
        else seaPod(car,kit,tint);
        if (i%2) passenger(car,kit,lantern ? .648 : .803,i%4===1 ? 0x3887ef : gold);
        batch(car);
        const link = group(radial);
        if (lantern) {
            link.position.z = 4.174;
            cyl(link,brass,0,.5,0,.055,.055,1,8);
        } else {
            link.position.set(0,1.02,.827);
            for (const side of [-1,1]) {
                beam(link,pearl,[side*.228,0,0],[side*.228,0,3.737],.091);
            }
        }
        batch(link);
        pods.push({car,link});
    }
    return {
        seat:pods[0].car, eyeHeight:lantern ? 1.48 : 1.6,
        spin(angle,lift) {
            carousel.rotation.y = angle;
            pods.forEach(({car,link},i) => {
                const wave = .48 + .43*Math.sin(angle*2.8 + i*1.57);
                const level = i===0 && lift!=null ? T.MathUtils.clamp(lift,0,1) : wave;
                if (lantern) {
                    car.position.set(0,.63+3.38*level,4.174);
                    link.position.y = car.position.y+2.63;
                    link.scale.y = 7.25-link.position.y;
                } else {
                    // A fixed length arm follows a circular arc. Keep the bowl
                    // level at the far hinge while it rises towards the tower.
                    const tilt = -.051+level*.895;
                    link.rotation.x = -tilt;
                    car.position.set(0,1.02+3.737*Math.sin(tilt),.827+3.737*Math.cos(tilt));
                }
            });
        }
    };
}

export function buildSpinner(parent, kind, kit) {
    const style = themes[kind];
    const base = kit.group(parent);
    platform(base,kit,style);
    kit.batch(base);
    const ride = kind==="bee" || kind==="cups" ? turntables(parent,kit,kind==="bee")
        : elevators(parent,kit,kind==="lantern");
    const guest = kit.group(ride.seat);
    passenger(guest,kit,ride.eyeHeight-.808,0x3387d9,true);
    kit.batch(guest);
    let angle = 0;
    function update(seconds, progress, lift) {
        if (progress == null) guest.visible = false;
        angle = seconds*style.speed;
        ride.spin(angle,progress==null ? null : lift);
    }
    function camera(t, first, eye, target, up) {
        guest.visible = !first;
        if (first) {
            ride.seat.localToWorld(eye.set(0,ride.eyeHeight,.04));
            ride.seat.localToWorld(target.set(0,ride.eyeHeight-.76,4.3));
        } else {
            const h = ride.seat.position.y;
            const x = Math.sin(angle-.37), z = Math.cos(angle-.37);
            ride.seat.localToWorld(target.set(0,.82,0));
            parent.localToWorld(eye.set(x*9.44,5.36+h*.57,z*9.44));
        }
        up.set(0,1,0).transformDirection(parent.matrixWorld);
    }
    update(0,null);
    return {duration:style.duration, update, camera};
}
