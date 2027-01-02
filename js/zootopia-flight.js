import { instanceParts } from "./zootopia-art.js?v=5";
const T = window.THREE;
const { clamp, damp, lerp, smoothstep } = T.MathUtils;

export const airfield = {
    hangarX: -13.6, hangarZ: 15.45, hangarWidth: 6.1, hangarDepth: 4.68,
    parkX: -11.25, runwayZ: 20.75, west: -22.6, east: -3.15, runwayWidth: 3.45
};
const runwayHeight = .057;
const cruiseHeight = 19;
export const airspace = { x: 115, z: 101 };
const teal = 0x3e776e, dark = 0x2e4c45, cream = 0xf5e3bb, red = 0xbd5960, gold = 0xcda460;

function onRunway(x, z) {
    return x >= airfield.west && x <= airfield.east && Math.abs(z - airfield.runwayZ) <= airfield.runwayWidth / 2;
}

export function airfieldWalkHeight(x, z) {
    const localX = Math.abs(x - airfield.hangarX), localZ = Math.abs(z - airfield.hangarZ);
    if (localX < airfield.hangarWidth / 2 && localZ < airfield.hangarDepth / 2) return .075;
    return onRunway(x, z) ? runwayHeight : 0;
}

export function clearOfHangarWalls(x, z) {
    const dx = Math.abs(x - airfield.hangarX), dz = z - airfield.hangarZ;
    const halfWidth = airfield.hangarWidth / 2, halfDepth = airfield.hangarDepth / 2;
    if (dx > halfWidth + .25 || Math.abs(dz) > halfDepth + .24) return true;
    if (dz > halfDepth - .32) return dx < 2.25;
    return dx < halfWidth - .38 && dz > -halfDepth + .44;
}

const halfWidth = airfield.hangarWidth / 2;
const halfDepth = airfield.hangarDepth / 2;
const hangarObstacles = [
    [-halfWidth - .08, 0, -halfDepth, -halfWidth + .20, 2.91, halfDepth],
    [halfWidth - .20, 0, -halfDepth, halfWidth + .08, 2.91, halfDepth],
    [-halfWidth, 0, -halfDepth, halfWidth, 2.91, -halfDepth + .27],
    [-halfWidth, 0, halfDepth - .11, -2.25, 2.91, halfDepth + .24],
    [2.25, 0, halfDepth - .11, halfWidth, 2.91, halfDepth + .24],
    [-halfWidth - .28, 2.72, -halfDepth - .27, halfWidth + .28, 4.15, halfDepth + .27]
].map(([x0, y0, z0, x1, y1, z1]) => new T.Box3(
    new T.Vector3(airfield.hangarX + x0, y0, airfield.hangarZ + z0),
    new T.Vector3(airfield.hangarX + x1, y1, airfield.hangarZ + z1)
));
const cameraRay = new T.Ray();
const hitPoint = new T.Vector3();

export function keepHangarOutsideCamera(aim, eye) {
    if (Math.abs(aim.x - airfield.hangarX) > 12 || Math.abs(aim.z - airfield.hangarZ) > 12 || aim.y > 4.2) return;
    cameraRay.origin.copy(aim);
    cameraRay.direction.subVectors(eye, aim).normalize();
    let distance = eye.distanceTo(aim);
    for (const obstacle of hangarObstacles) {
        if (cameraRay.intersectBox(obstacle, hitPoint)) distance = Math.min(distance, hitPoint.distanceTo(aim) - .20);
    }
    cameraRay.at(Math.max(.15, distance), eye);
}


// Airfoil cross sections are swept along the span. Raised seams follow the
// camber, including the curved tips and the centre cutout above the cockpit.
function airfoil(span, chord, upper) {
    const positions = [], colors = [], indices = [];
    const chordSteps = 24, steps = 64;
    const tint = new T.Color();
    for (let i = 0; i <= steps; i++) {
        const u = i / steps * 2 - 1, edge = Math.abs(u);
        const tip = Math.sqrt(1 - smoothstep(edge, .84, 1) * .988);
        const stripe = edge >= .86 || (edge > .76 && edge < .8);
        for (let j = 0; j < chordSteps; j++) {
            const a = j / chordSteps * Math.PI * 2;
            const c = Math.cos(a);
            const relief = upper ? .36 * (1 - smoothstep(edge, 0, .27)) : 0;
            const z = c * tip * chord * .5 - .085 * edge ** 2 + relief * (.5 - .5*c);
            const y = .05 * edge ** 2 + tip * (.072*Math.sin(a)*(.95+.27*c) + .026*(1-c*c));
            positions.push(u*span*.5, y, z);
            tint.setHex(stripe ? 0xd74837 : c > .93 ? 0xedac41 : 0xffebbc);
            if (i % 4 === 0) tint.multiplyScalar(.87);
            colors.push(tint.r,tint.g,tint.b);
            if (i === steps) continue;
            const p = i*chordSteps+j, q = i*chordSteps+(j+1)%chordSteps;
            indices.push(p,p+chordSteps,q,q,p+chordSteps,q+chordSteps);
        }
    }
    const surface = new T.BufferGeometry();
    surface.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    surface.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    surface.setIndex(indices);
    surface.computeVertexNormals();
    return surface;
}

function dressPlane(plane, kit, glowing, rotor) {
    const {mesh, bar, group} = kit;
    const part = (...args) => mesh(plane,...args);
    const ink = 0x173749, brass = 0xf0b350, enamel = 0x197780;
    const collar = (z,r,d,color) => part("cylinder",color,0,.8,z,r,d,r).rotation.x = Math.PI/2;
    collar(1.16,.495,.078,brass);
    collar(1.48,.406,.048,cream);
    collar(-1.36,.213,.09,red);
    collar(-1.23,.247,.055,cream);
    for(let i=0;i<9;i++) {
        const a=i*Math.PI*2/9;
        const x=Math.sin(a), y=Math.cos(a);
        part("rod",ink,.238*x,.80+.238*y,1.61,.048,.18,.055).rotation.z=-a;
        part("sphere",brass,.30*x,.8+.30*y,1.64,.037,.037,.025);
    }
    for(const s of [-1,1]) {
        for (let j=0;j<5;j++){
            const x=s*(.539-j*.008);
            part("rounded",ink,x,.891,.562+j*.104,.049,.188,.047).rotation.x=-.22;
        }
        for (const y of [.735,.786]){
            const line = new T.CatmullRomCurve3([[-1.72,.116],[-1.16,.238],[-.72,.439],[-.13,.556],[.54,.536],[1.13,.486]]
                .map(([z,x])=>new T.Vector3(x*s,y,z)));
            part(new T.TubeGeometry(line,28,.018,5),y>.75?cream:brass,0,0,0,1,1,1);
        }
        part("sphere",enamel,s*.80,.345,.556,.147,.19,.403,true);
        part("sphere",red,s*.80,.371,.704,.15,.162,.273);
        part("cylinder",brass,s*.897,.246,.55,.083,.027,.083).rotation.z=Math.PI/2;
        part("sphere",glowing,s*2.44,3.11,.32,.062,.044,.064);
        bar(plane,[s*.88,.713,.02],[s*1.64,3.038,.77],.011,ink);
        bar(plane,[s*1.5,.745,.71],[s*1.02,3.02,.18],.011,ink);
        part("sphere",cream,s*.055,1.34,-1.64,.019,.13,.131);
        part("sphere",enamel,s*.071,1.34,-1.64,.012,.081,.081);
    }
    mesh(rotor,"sphere",0xf06539,0,0,.115,.113,.113,.107);
    const sweep = mesh(rotor,new T.RingGeometry(.20,.75,36),new T.MeshBasicMaterial({
        color:0xfbd788, transparent:true, opacity:.11, side:T.DoubleSide, depthWrite:false
    }),0,0,.011,1,1,1);
    sweep.visible = false;
    // The three gauges face aft, with needles linked to the flight controller.
    const dash = group(plane,-.438,1.895,.639);
    dash.rotation.x = -.29;
    dash.scale.setScalar(.8);
    mesh(dash,"rounded",ink,0,0,0,.762,.232,.083);
    const needles = [];
    for (const x of [-.214,0,.214]) {
        for (const [r,z,c] of [[.096,-.047,brass],[.082,-.055,0xfff4cf]]) {
            mesh(dash,"cylinder",c,x,0,z,r,.013,r).rotation.x=Math.PI/2;
        }
        for (let i=-3;i<4;i++) {
            const a=i*.69;
            mesh(dash,"box",ink,x+Math.sin(a)*.064,Math.cos(a)*.064,-.063,.008,.018,.004).rotation.z=-a;
        }
        const pivot = group(dash,x,0,-.067);
        mesh(pivot,"rounded",red,0,.026,0,.011,.063,.005);
        mesh(pivot,"bud",ink,0,0,0,.014,.014,.009);
        needles.push(pivot);
    }
    instanceParts(plane);
    instanceParts(dash);
    return {needles,sweep};
}

export function buildAirfield(parent, kit, glowing, planks) {
    const { group, mesh, batch, bar } = kit;
    const { hangarX, hangarZ, hangarWidth, hangarDepth, parkX, runwayZ, east, west, runwayWidth } = airfield;
    const end = hangarDepth / 2;
    const hangar = group(parent, hangarX, 0, hangarZ);
    const wood = 0x9f7860;
    const frame = 0x7c5c48;
    mesh(hangar, "box", 0xa68e6f, 0, .016, 0, hangarWidth, .118, hangarDepth);
    mesh(hangar, "rounded", 0xb9a487, 0, .03, end + .15, 4.58, .07, .35);
    for (let i = 0; i < 15; i++) {
        batch(hangar, "box", planks[i % 4], (i - 7) * .40, .072, -.008, .393, .012, hangarDepth - .06);
    }
    mesh(hangar, "box", wood, 0, 1.47, -end + .08, hangarWidth, 2.94, .18, true);
    for (const side of [-1, 1]) {
        const x = side * (hangarWidth / 2 - .09);
        mesh(hangar, "box", wood, x, 1.45, 0, .18, 2.90, hangarDepth, true);
        mesh(hangar, "box", frame, x - side * .10, 1.46, end - .12, .27, 2.92, .24, true);
        mesh(hangar, "box", frame, x - side * .10, 1.46, -end + .13, .24, 2.92, .25);
        for (let i = 0; i < 8; i++) {
            batch(hangar, "box", i % 2 ? 0xb38b6b : 0xbc9476, x + side * .101, .26 + i * .315, 0, .035, .294, hangarDepth);
        }
        const shutter = mesh(hangar, "rounded", teal, side * 2.60, 1.31, end + .08, .72, 2.56, .13, true);
        shutter.rotation.y = side * -.24;
        for (const y of [.26, 2.42]) mesh(hangar, "box", gold, side * 2.59, y, end + .152, .60, .079, .08);
        mesh(hangar, "rounded", dark, side * 2.34, 1.27, end + .15, .043, .22, .07);
        mesh(hangar, "rounded", frame, side * 1.92, 2.23, -end + .21, .86, .93, .14);
        mesh(hangar, "box", glowing, side * 1.92, 2.23, -end + .291, .67, .71, .018);
        mesh(hangar, "box", frame, side * 1.92, 2.23, -end + .309, .047, .72, .036);
        mesh(hangar, "box", frame, side * 1.92, 2.23, -end + .31, .68, .05, .036);
        const roof = group(hangar, side * 1.67, 3.45, 0);
        roof.rotation.z = -side * .342;
        mesh(roof, "rounded", dark, 0, 0, 0, 3.54, .18, hangarDepth + .67, true);
        for (let i = 0; i < 13; i++) {
            batch(roof, "roofBoard", [0x416f66, 0x4b796e, 0x517d72][i % 3], 0, .10,
                (i - 6) * .406, 3.49, .048, .393);
            batch(roof, "box", dark, 0, .136, (i - 6) * .406 + .194, 3.51, .045, .047);
        }
    }
    mesh(hangar, "rounded", dark, 0, 4.053, 0, .19, .14, hangarDepth + .72);
    const gable = new T.Shape().moveTo(-3.15, 2.78).lineTo(3.15, 2.78).lineTo(0, 3.95).closePath();
    const gableMaterial = new T.MeshStandardMaterial({ color: wood, side: T.DoubleSide, roughness: .92 });
    const gableGeometry = new T.ShapeGeometry(gable);
    for (const z of [-end + .11, end - .09]) {
        mesh(hangar, gableGeometry, gableMaterial, 0, 0, z - .03, 1, 1, 1);
        bar(hangar, [-3.05, 2.83, z], [3.05, 2.83, z], .12, frame);
        bar(hangar, [-3.2, 2.90, z], [0, 3.99, z], .12, frame);
        bar(hangar, [3.2, 2.90, z], [0, 3.99, z], .12, frame);
    }
    const sign = document.createElement("canvas");
    sign.width = 512;
    sign.height = 144;
    const paint = sign.getContext("2d");
    paint.fillStyle = "#365b51";
    paint.fillRect(0, 0, sign.width, sign.height);
    paint.strokeStyle = "#dec48f";
    paint.lineWidth = 5;
    paint.strokeRect(9, 9, 494, 126);
    paint.fillStyle = "#fff2c9";
    paint.font = 'bold 66px "Microsoft YaHei", sans-serif';
    paint.textAlign = "center";
    paint.textBaseline = "middle";
    paint.fillText("風鈴飛行站", 256, 73);
    const signTexture = new T.CanvasTexture(sign);
    signTexture.encoding = T.sRGBEncoding;
    const signMaterial = new T.MeshStandardMaterial({ map: signTexture, roughness: .85 });
    mesh(hangar, "rounded", frame, 0, 3.04, end + .115, 2.78, .81, .15);
    mesh(hangar, new T.PlaneGeometry(2.65, .746), signMaterial, 0, 3.04, end + .196, 1, 1, 1);
    for (const x of [-1.65, 1.65]) {
        mesh(hangar, "rod", gold, x, 2.69, end + .18, .052, .29, .053);
        mesh(hangar, "sphere", glowing, x, 2.54, end + .18, .102, .128, .106);
    }
    const bench = group(hangar, 1.25, .078, -end + .60);
    mesh(bench, "rounded", frame, 0, .74, 0, 2.43, .15, .82);
    for (const x of [-1, 1]) for (const z of [-.28, .28]) mesh(bench, "box", frame, x, .37, z, .14, .73, .14);
    mesh(bench, "rounded", red, -.44, .97, 0, .78, .34, .45);
    mesh(bench, "rounded", cream, -.44, 1.16, 0, .25, .07, .065);
    for (const x of [.34, .64, .92]) {
        mesh(bench, "cylinder", teal, x, .91, -.04, .098, .18, .098);
        mesh(bench, "cylinder", gold, x, 1.01, -.04, .103, .046, .103);
    }
    for (const [x, z, size] of [[-1.91, -1.66, .79], [-2.23, -.96, .62], [-1.91, -1.66, .49]]) {
        const y = size === .49 ? .79 : 0;
        mesh(hangar, "rounded", 0xb2885b, x, .078 + y + size / 2, z, size, size, size);
        for (const offset of [-.30, .30]) mesh(hangar, "box", frame, x + size * offset, .078 + y + size / 2,
            z + size / 2, .08, size * .91, .03);
    }

    const runway = group(parent, (west + east) / 2, 0, runwayZ);
    const length = east - west;
    mesh(runway, "rounded", 0xa39570, 0, .018, 0, length + .24, .067, runwayWidth + .14);
    mesh(runway, "rounded", 0x8f9a67, 0, .041, 0, length, .034, runwayWidth);
    for (let i = 0; i < 10; i++) {
        const x = (i - 4.5) * 1.88;
        batch(runway, "box", cream, x, .062, 0, .92, .009, .096);
        for (const z of [-1.82, 1.82]) {
            batch(runway, "cylinder", dark, x, .081, z, .083, .135, .083);
            batch(runway, "sphere", glowing, x, .165, z, .062, .073, .062);
        }
    }
    for (const x of [-length / 2 + .47, length / 2 - .47]) {
        for (let i = -3; i <= 3; i++) batch(runway, "box", cream, x, .062, i * .36, .47, .009, .15);
    }
    const windsock = group(parent, hangarX - 3.80, 0, runwayZ - 2.04);
    mesh(windsock, "rod", frame, 0, 1.41, 0, .057, 2.82, .057, true);
    mesh(windsock, "sphere", gold, 0, 2.86, 0, .105, .105, .105);
    const sleeve = group(windsock, .12, 2.68, 0);
    for (let i = 0; i < 5; i++) {
        const cloth = new T.CylinderGeometry(.20 - i * .022, .178 - i * .022, .21, 16, 1, true);
        const material = new T.MeshStandardMaterial({ color: i % 2 ? cream : red, roughness: .91, side: T.DoubleSide });
        const piece = mesh(sleeve, cloth, material, (i + .5) * .208, 0, 0, 1, 1, 1);
        piece.rotation.z = Math.PI / 2;
    }

    const plane = group(parent, parkX, runwayHeight, runwayZ);
    plane.rotation.y = Math.PI / 2;
    const profile = [[0,-1.92],[.13,-1.66],[.23,-1.17],[.43,-.72],[.55,-.13],[.53,.54],[.48,1.15],[.37,1.50],[0,1.53]];
    const body = new T.LatheGeometry(profile.map(([r,z]) => new T.Vector2(r,z)), 32).rotateX(Math.PI / 2);
    mesh(plane, body, 0x177983, 0, .797, 0, 1, 1, 1, true);
    const cowl = new T.CylinderGeometry(.369, .464, .40, 32).rotateX(Math.PI / 2);
    mesh(plane, cowl, 0xdc4632, 0, .80, 1.36, 1, 1, 1, true);
    const rim = new T.TorusGeometry(.372, .027, 10, 32);
    mesh(plane, rim, gold, 0, .8, 1.55, 1, 1, 1);
    mesh(plane, "sphere", dark, 0, .80, 1.545, .337, .337, .058);
    for (let i = 0; i < 9; i++) {
        const a = i * Math.PI * 2 / 9;
        mesh(plane, "sphere", 0x8d806f, Math.sin(a) * .243, .80 + Math.cos(a) * .243, 1.58, .049, .049, .031);
    }
    const rotor = group(plane, 0, .80, 1.66);
    for (const side of [-1, 1]) {
        const blade = mesh(rotor, "rounded", 0x7c4936, side * .385, 0, 0, .76, .125, .057);
        blade.rotation.x = side * .23;
        mesh(rotor, "rounded", cream, side * .707, 0, 0, .13, .11, .053);
    }
    mesh(rotor, "sphere", gold, 0, 0, .023, .147, .147, .128);
    // Four real passenger mounts in two rows. The player uses seats[0] and
    // followers use the remaining mounts, so every visible character has a
    // physical position instead of being stacked on the pilot's lap.
    // A continuous cockpit tub supports the rear row over the tapered fuselage.
    mesh(plane, "rounded", teal, 0, 1.10, -.368, 1.856, .468, 2.154, true);
    mesh(plane, "rounded", dark, 0, 1.34, -.368, 1.79, .058, 2.1);
    const seats = [];
    for (const z of [.045,-.998]) {
        for (const x of [-.438,.438]) {
            seats.push(group(plane, x, 1.79, z));
            mesh(plane, "rounded", 0xa45733, x, 1.575, z-.06, .74,.43,.36);
            mesh(plane, "rounded", 0x733823, x, 1.93, z-.293, .74,.58,.102).rotation.x=-.12;
            mesh(plane, "rounded", cream, x, 2.18, z-.319, .618,.124,.128);
            for (const dx of [-.13,0,.13])
                mesh(plane,"rounded",0xc27c4d,x+dx,1.952,z-.24,.094,.32,.026).rotation.x=-.12;
        }
    }
    const windscreen = new T.MeshStandardMaterial({ color: 0x92dce4, transparent: true, opacity: .41, roughness: .25, depthWrite: false });
    mesh(plane,"rounded",windscreen,0,1.877,.81,1.808,.69,.035).rotation.x=-.32;
    for (const x of [-.896,0,.896]) bar(plane,[x,1.55,.92],[x,2.204,.702],.018,gold);
    bar(plane,[-.9,2.204,.702],[.9,2.204,.702],.022,gold);
    for (const s of [-1,1]) {
        mesh(plane,"rounded",teal,s*.901,1.492,-.368,.087,.397,2.154);
        mesh(plane,"rounded",gold,s*.901,1.691,-.368,.097,.047,2.154);
        mesh(plane,"rounded",cream,s*.93,1.056,-.368,.026,.068,1.942);
        for (let i=0;i<10;i++) mesh(plane,"bud",gold,s*.932,1.161,.519-i*.193,.014,.022,.022);
        bar(plane,[s*.45,.83,-.79],[s*.635,1.03,-1.19],.04,teal);
        bar(plane,[s*.52,.68,-.445],[s*.876,.68,-.445],.042,gold);
    }
    const view = group(plane, -.438, 2.414, .353);
    const silk = new T.MeshStandardMaterial({vertexColors:true,roughness:.62,side:T.DoubleSide});
    for (const [height, span, z] of [[.68, 4.34, .31], [3.06, 4.96, .39]]) {
        mesh(plane, airfoil(span,1.06,height>1), silk, 0,height,z,1,1,1,true);
        for (const side of [-1, 1]) {
            mesh(plane, "cylinder", red, side * 1.47, height + .124, z, .186, .014, .186);
            mesh(plane, "cylinder", cream, side * 1.47, height + .134, z, .101, .011, .101);
            mesh(plane, "cylinder", teal, side * 1.47, height + .144, z, .050, .008, .050);
        }
    }
    mesh(plane, airfoil(2.09,.61,false), silk, 0, .83, -1.50, 1, 1, 1);
    const fin = mesh(plane, "sphere", 0xd74032, 0, 1.16, -1.58, .067, .51, .349, true);
    fin.rotation.x = -.27;
    for (const side of [-1, 1]) {
        const x = side * 1.52;
        for (const z of [.078, .69]) bar(plane, [x,.74,z], [x * 1.09,3.00,z + .078], .035, gold, true);
        bar(plane, [x,.74,.078], [x * 1.09,3.00,.75], .013, dark);
        bar(plane, [side * .81,1.08,.811], [side * .982,3.00,.78], .030, teal);
        bar(plane, [side * .31,.57,.47], [side * .78,.25,.55], .052, gold);
        const tire = new T.CylinderGeometry(.256, .256, .155, 24).rotateZ(Math.PI / 2);
        mesh(plane, tire, 0x3d3e3b, side * .80, .246, .55, 1, 1, 1, true);
        mesh(plane, "sphere", cream, side * .882, .246, .55, .031, .103, .103);
    }
    bar(plane, [0,.66,-1.47], [0,.16,-1.58], .039, gold);
    mesh(plane, "sphere", 0x3d3e3b, 0, .118, -1.59, .07, .12, .12);
    const [pilotSeat, frontPassengerSeat, rearLeftSeat, rearRightSeat] = seats;
    const flightDetails = dressPlane(plane,kit,glowing,rotor);
    // Keep the original biplane art available as one switchable group. Seats
    // and the cockpit camera remain shared by both aircraft forms.
    const legacy = new T.Group();
    legacy.name = "风铃双翼机外壳";
    while (plane.children.length) legacy.add(plane.children[0]);
    plane.add(legacy);
    const cabin = new T.Group();
    cabin.name = "飞机座舱";
    plane.add(cabin);
    for (const passengerSeat of seats) cabin.add(passengerSeat);
    cabin.add(view);

    // Stylised J-16 inspired silhouette. This is an original low-poly
    // children’s attraction model, built from primitives rather than copied
    // source artwork. The twin engines, swept wings and twin fins make the
    // alternate form readable from the ground and in flight.
    const fighter = new T.Group();
    fighter.name = "歼16形态";
    plane.add(fighter);
    const grey = 0x607184, greyLight = 0x9caab4, navy = 0x263747, glowBlue = 0x7fd9e8;
    const rounded = (color,x,y,z,sx,sy,sz) => mesh(fighter,"rounded",color,x,y,z,sx,sy,sz,true);
    rounded(navy,0,.79,-.03,.56,.39,2.62);
    rounded(grey,0,.91,.62,.43,.21,1.70).rotation.x=-.10;
    const nose = mesh(fighter,new T.ConeGeometry(.06,.94,16),greyLight,0,.83,1.83,1,1,1,true);
    nose.rotation.x=Math.PI/2;
    const canopy = rounded(0x83c4d2,0,1.14,.47,.31,.13,.72);
    canopy.material.transparent=true;canopy.material.opacity=.62;canopy.material.depthWrite=false;
    for(const side of [-1,1]){
        const wing=rounded(grey,side*.82,.76,.12,1.28,.055,.92);
        wing.rotation.y=side*.25;
        const edge=rounded(greyLight,side*1.46,.73,-.18,.42,.036,.35);
        edge.rotation.y=side*.35;
        const engine=new T.CylinderGeometry(.19,.24,1.46,16).rotateX(Math.PI/2);
        mesh(fighter,engine,navy,side*.30,.71,-1.24,1,1,1,true);
        mesh(fighter,new T.CylinderGeometry(.13,.15,.04,16).rotateX(Math.PI/2),glowBlue,side*.30,.71,-1.98,1,1,1);
        const fin=rounded(navy,side*.39,1.15,-1.07,.06,.50,.40);
        fin.rotation.z=side*.22;
        rounded(greyLight,side*.92,.70,-1.46,.44,.05,.33).rotation.y=side*.28;
        rounded(greyLight,side*.53,.84,1.16,.31,.045,.31).rotation.y=side*.36;
        rounded(0xd9e7ea,side*.94,.80,.18,.06,.018,.42).rotation.y=side*.25;
    }
    rounded(0xd9e7ea,0,.995,1.20,.08,.025,.31);
    instanceParts(fighter);
    fighter.visible=false;
    function setShape(shape="classic"){
        const j16=shape==="j16";
        legacy.visible=!j16;
        fighter.visible=j16;
        plane.userData.aircraftShape=j16?"歼16":"风铃双翼机";
        return plane.userData.aircraftShape;
    }
    setShape("classic");
    return { plane, seat: pilotSeat, seats, pilotSeat, frontPassengerSeat, rearLeftSeat, rearRightSeat,
        view, rotor, sleeve, setShape, get shape(){return plane.userData.aircraftShape;}, ...flightDetails };
}

export function createFlight({ plane, rotor, sleeve, needles, sweep }) {
    const { parkX, runwayZ } = airfield;
    const position = plane.position;
    const tangent = new T.Vector3();
    let phase = "parked", heading = Math.PI / 2, pitch = 0, bank = 0;
    let destination = null;
    let curve, duration = 0, time = 0;

    function flyRoute(points, nextPhase, speed, endTime) {
        curve = new T.CatmullRomCurve3([position.clone(), ...points.map(p => new T.Vector3(...p))]);
        duration = endTime ?? Math.max(5, curve.getLength() / speed);
        time = 0;
        phase = nextPhase;
    }

    function depart() {
        flyRoute([[-8, runwayHeight, runwayZ], [-5.1, runwayHeight, runwayZ], [-2.4, .48, runwayZ],
            [1.8, 3.8, runwayZ], [7.3, 9.7, runwayZ], [13.8, cruiseHeight, runwayZ], [19, cruiseHeight + .4, runwayZ]],
        "takeoff", 1, 6.4);
    }

    function returnHome() {
        destination = null;
        const { x, y, z } = position;
        const ahead = [x + Math.sin(heading) * 5, y, z + Math.cos(heading) * 5];
        flyRoute([ahead, [-44, cruiseHeight + 3, 25], [-33, 16, runwayZ], [-26, 10, runwayZ],
            [-22.8, 5.4, runwayZ], [-18.7, 1.30, runwayZ], [-15.9, runwayHeight, runwayZ], [parkX, runwayHeight, runwayZ]],
        "landing", 14);
    }

    function update(dt, elapsed, horizontal, vertical) {
        sleeve.rotation.z = -.17 + Math.sin(elapsed * 3.2) * .12;
        sleeve.rotation.y = Math.sin(elapsed * 1.25) * .27;
        if (phase === "parked" || dt === 0) return null;
        const previous = heading;
        let tiltTarget = -vertical * .19;
        let event = null;
        if (phase === "cruise") {
            if (horizontal) destination = null;
            const {x,z} = position;
            const edge = Math.hypot(x/airspace.x, z/airspace.z);
            const steer = angle => clamp(Math.atan2(Math.sin(angle-heading), Math.cos(angle-heading))*2, -1, 1);
            let input = -horizontal;
            if (destination) {
                const dx = destination.x - x, dz = destination.z - z;
                // Blend an approach into a clockwise sightseeing orbit.
                const offset = Math.atan2(17, Math.hypot(dx,dz)-21);
                input = steer(Math.atan2(dx,dz) - offset);
            }
            const correction = smoothstep(edge, .83, .97);
            heading += lerp(input, steer(Math.atan2(-x,-z)), correction) * 1.18 * dt;
            const speed = destination ? 11.5 : 10.4;
            position.x += Math.sin(heading) * speed * dt;
            position.z += Math.cos(heading) * speed * dt;
            position.y = clamp(position.y + vertical * 6.2 * dt, cruiseHeight, 43);
        } else {
            time = Math.min(duration, time + dt);
            const t = time / duration;
            const progress = phase === "takeoff" ? .18 * t + .82 * t * t : t + .66 * t * (1 - t);
            curve.getPointAt(progress, position);
            position.y = Math.max(runwayHeight, position.y);
            curve.getTangentAt(progress, tangent);
            heading = Math.atan2(tangent.x, tangent.z);
            tiltTarget = -Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)) * .48;
            if (t === 1) {
                phase = phase === "takeoff" ? "cruise" : "parked";
                event = phase;
            }
        }
        const turn = Math.atan2(Math.sin(heading - previous), Math.cos(heading - previous));
        bank = damp(bank, clamp(-turn / dt * .38, -.54, .54), 5.7, dt);
        pitch = damp(pitch, tiltTarget, 5.7, dt);
        if (event === "parked") {
            position.set(parkX, runwayHeight, runwayZ);
            heading = Math.PI / 2;
            pitch = bank = 0;
            rotor.rotation.z = .12;
        } else {
            rotor.rotation.z += dt * 29;
        }
        sweep.visible = phase !== "parked";
        needles[0].rotation.z = bank*1.5;
        needles[1].rotation.z = position.y * .095 - 2.07;
        needles[2].rotation.z = heading;
        plane.rotation.set(pitch, heading, bank, "YXZ");
        return event;
    }

    return { depart, returnHome, update,
        navigate(place) { destination = place; },
        get destination() { return destination; },
        get phase() { return phase; }, get heading() { return heading; } };
}
