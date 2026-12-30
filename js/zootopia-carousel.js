import { instanceParts } from "./zootopia-art.js?v=5";
const T = window.THREE;
const fullTurn = Math.PI * 2;
const entrance = Math.PI / 2;
const rideSpeed = .52;
const gold = 0xd6a76a;
const ivory = 0xf4dfb8;
const teal = 0x40796d;
const darkTeal = 0x33574e;
const rose = 0xc58079;

export const carouselGround = { x: -5.88, z: 13.54, platform: 2.88, boardingX: -2.52 };

function makeHorse(kit, horse, coat, mane, blanket, goldMaterial) {
    const { mesh, bar } = kit;
    mesh(horse, "sphere", coat, 0, .91, -.07, .257, .285, .585, true);
    mesh(horse, "sphere", coat, 0, 1.01, .34, .243, .299, .28);
    mesh(horse, "sphere", coat, 0, 1.34, .405, .173, .407, .208).rotation.x = .31;
    mesh(horse, "sphere", coat, 0, 1.65, .61, .162, .213, .283, true).rotation.x = -.24;
    mesh(horse, "sphere", 0xe2ac91, 0, 1.56, .819, .145, .110, .122);
    for (const side of [-1, 1]) {
        mesh(horse, "sphere", coat, side * .082, 1.85, .487, .053, .144, .049).rotation.z = -side * .22;
        mesh(horse, "sphere", 0xce8f8f, side * .090, 1.86, .515, .025, .096, .022).rotation.z = -side * .22;
        mesh(horse, "sphere", 0x3e2e29, side * .144, 1.694, .699, .029, .038, .039);
        mesh(horse, "sphere", ivory, side * .163, 1.709, .704, .014, .015, .017);
        mesh(horse, "sphere", 0x9b6856, side * .094, 1.608, .900, .023, .018, .014);
        const x = side * .164;
        const near = .09 * side;
        bar(horse, [x,.86,.31], [x,.54,.42 + near], .085, coat);
        bar(horse, [x,.54,.42 + near], [x,.26 + near,.63 + near], .058, coat);
        mesh(horse, "rounded", mane, x, .265 + near, .627 + near, .122, .101, .15).rotation.x = .17;
        bar(horse, [x,.88,-.46], [x,.58,-.36 + near], .093, coat);
        bar(horse, [x,.58,-.36 + near], [x,.31 - near,-.63 + near], .061, coat);
        mesh(horse, "rounded", mane, x, .311 - near, -.631 + near, .128, .104, .149).rotation.x = -.31;
        bar(horse, [side * .164,1.57,.765], [side * .167,1.67,.557], .018, gold);
        // Split reins, brass bit, rosette and suspended stirrup.
        const bit = side*.178;
        mesh(horse,"bud",gold,bit,1.571,.756,.031,.044,.044);
        bar(horse,[bit,1.571,.756],[side*.21,1.38,.375],.014,0x663c30);
        bar(horse,[side*.21,1.38,.375],[side*.196,1.492,.112],.014,0x663c30);
        bar(horse,[side*.218,1.205,-.096],[side*.28,.812,-.052],.024,0x774634);
        for (const dz of [-.075,.075])
            bar(horse,[side*.28,.84,-.052],[side*.28,.747,dz-.052],.015,gold);
        mesh(horse,"rounded",gold,side*.28,.748,-.052,.108,.038,.184);
        for(let i=0;i<6;i++){
            const a=i*fullTurn/6;
            mesh(horse,"bud",blanket,side*.252,1.122+.078*Math.sin(a),.268+.078*Math.cos(a),.034,.052,.052);
        }
        mesh(horse,"bud",gold,side*.274,1.122,.268,.034,.061,.061);
    }
    for (let i = 0; i < 5; i++) {
        const lock = mesh(horse, "sphere", mane, Math.sin(i * .78) * .054, 1.64 - i * .118,
            .422 - i * .073, .151, .124, .115);
        lock.rotation.x = .37;
    }
    mesh(horse,"sphere",mane,0,1.812,.651,.137,.087,.139).rotation.x=.425;
    for (let i=0;i<5;i++)
        mesh(horse,"bud",gold,0,1.735-i*.125,.321-i*.076,.036,.036,.036);
    const tailCurve = new T.CatmullRomCurve3([
        new T.Vector3(0,.98,-.56), new T.Vector3(-.045,1.05,-.77), new T.Vector3(-.12,.91,-.94),
        new T.Vector3(-.145,.65,-1.05), new T.Vector3(-.105,.48,-.99)
    ]);
    mesh(horse, new T.TubeGeometry(tailCurve, 11, .076, 8), mane, 0, 0, 0, 1, 1, 1);
    mesh(horse, "rounded", blanket, 0, 1.125, -.19, .541, .188, .58);
    mesh(horse, "rounded", goldMaterial, 0, 1.183, -.19, .555, .072, .571);
    mesh(horse, "rounded", 0x805447, 0, 1.28, -.19, .236, .143, .41);
}

export function buildCarousel(outside, kit, glowing, planks) {
    const { group, mesh, batch, bar } = kit;
    const { x, z, platform, boardingX } = carouselGround;
    const root = group(outside, x, 0, z);
    const rotor = group(root);
    const trim = new T.MeshStandardMaterial({ color: gold, roughness: .57, metalness: .19 });
    mesh(root, "cylinder", 0xaaa195, 0, .026, 0, 3.19, .112, 3.19);
    mesh(root, "cylinder", 0xc2a57c, 0, .078, 0, 3.11, .045, 3.11);
    mesh(rotor, "cylinder", darkTeal, 0, .205, 0, platform, .27, platform, true);
    mesh(rotor, "cylinder", planks[2], 0, .335, 0, platform - .016, .069, platform - .016);
    const rim = new T.TorusGeometry(platform - .035, .034, 7, 72).rotateX(Math.PI / 2);
    for (const y of [.14, .329, .365]) mesh(rotor, rim, trim, 0, y, 0, 1, 1, 1);
    for (let i = 0; i < 48; i++) {
        const a = i * fullTurn / 48;
        const dx = Math.sin(a), dz = Math.cos(a);
        batch(rotor, "box", 0x986c52, dx * 1.75, .372, dz * 1.75, .014, .012, 2.10, a);
        batch(rotor, "sphere", i % 2 ? trim : rose, dx * platform, .227, dz * platform, .042, .045, .038);
    }
    for (const [y,radius,height,color] of [[.48,.67,.23,teal],[.65,.56,.12,trim],[2.15,.39,3.06,rose],[3.69,.61,.24,teal]]) {
        mesh(rotor, "cylinder", color, 0, y, 0, radius, height, radius, true);
    }
    for (let i = 0; i < 8; i++) {
        const a = i * fullTurn / 8;
        const dx = Math.sin(a), dz = Math.cos(a);
        const inset = mesh(rotor, "rounded", ivory, dx * .398, 2.12, dz * .398, .20, 1.74, .044);
        inset.rotation.y = a;
        batch(rotor, "sphere", glowing, dx * .48, 3.18, dz * .48, .069, .098, .069);
    }

    const profile = [[2.99,3.73],[3.02,3.87],[2.83,4.01],[2.36,4.16],[1.69,4.36],[1.08,4.60],[.64,4.84],[.23,5.03],[0,5.07]]
        .map(([radius,y]) => new T.Vector2(radius, y));
    const stripes = [0xd34b56,0xffe6ad,0x388e90,0xffe6ad];
    const roofMats = stripes.map(color => new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .89 }));
    const panelAngle = fullTurn / 12;
    const roofPanel = new T.LatheGeometry(profile, 7, 0, panelAngle);
    const eave = new T.TorusGeometry(2.98, .067, 8, 84).rotateX(Math.PI / 2);
    for (const y of [3.72,3.88]) mesh(root, eave, trim, 0, y, 0, 1, 1, 1);
    mesh(root, "cylinder", darkTeal, 0, 3.789, 0, 2.966, .146, 2.966);
    for (let i = 0; i < 12; i++) {
        const angle = i * panelAngle;
        mesh(root, roofPanel, roofMats[i % 4], 0, 0, 0, 1, 1, 1, true).rotation.y = angle;
        const a = angle + panelAngle / 2;
        for(let j=-2;j<=2;j++){
            const b = a + j*.092;
            const height = 3.497+.034*j*j;
            batch(root,"sphere",j===0?glowing:ivory,Math.sin(b)*2.91,height,Math.cos(b)*2.91,.055,.061,.055);
            bar(root,[2.91*Math.sin(b),height,2.91*Math.cos(b)],[2.91*Math.sin(b),3.725,2.91*Math.cos(b)],.009,gold);
        }
        const badge = mesh(root, "rounded", i % 2 ? rose : teal, Math.sin(a) * 2.983, 3.77,
            Math.cos(a) * 2.983, .64, .253, .085);
        badge.rotation.y = a;
        batch(root, "sphere", trim, Math.sin(a) * 3.017, 3.769, Math.cos(a) * 3.017, .071, .075, .071);
        const rib = new T.CatmullRomCurve3(profile.slice(1, -1).map(p =>
            new T.Vector3(Math.sin(angle) * p.x, p.y + .016, Math.cos(angle) * p.x)));
        mesh(root, new T.TubeGeometry(rib, 12, .023, 5), ivory, 0, 0, 0, 1, 1, 1);
    }
    mesh(root, "cylinder", trim, 0, 5.083, 0, .22, .13, .22);
    mesh(root, "sphere", trim, 0, 5.24, 0, .141, .165, .141);
    for (let i = 0; i < 36; i++) {
        const a = fullTurn * i / 36;
        batch(root, "sphere", glowing, Math.sin(a) * 2.939, 3.625, Math.cos(a) * 2.939, .065, .077, .065);
    }
    for (const dz of [-.78,.78]) {
        const dx = boardingX - x + .25;
        mesh(root, "rod", teal, dx, .54, dz, .062, 1.08, .062);
        mesh(root, "sphere", glowing, dx, 1.126, dz, .097, .109, .097);
        bar(root, [dx - .40,.73,dz], [dx + .20,.73,dz], .039, trim);
    }
    mesh(root, "rounded", planks[1], 3.13, .061, 0, .49, .126, 1.29, true);
    mesh(root, "rounded", planks[2], 2.989, .125, 0, .35, .12, 1.29, true);

    const palettes = [
        [0xf2dbb4,0xa96d55,0xc28284],[0xc89469,0x64473e,0x608e86],[0xece3cb,0xa5a18b,0xc79166],
        [0xb88565,0x735345,0x91a999],[0xd6beb1,0x94758a,0xab8caf],[0xe9bd8c,0xaa6d4d,0x87a093]
    ];
    const mounts = palettes.map(([coat, mane, saddle], i) => {
        const angle = entrance + i * fullTurn / palettes.length;
        const station = group(rotor, Math.sin(angle) * 2.09, 0, Math.cos(angle) * 2.09);
        station.rotation.y = angle - Math.PI / 2;
        mesh(station, "rod", trim, 0, 2.001, .431, .045, 3.27, .045);
        mesh(station, "sphere", trim, 0, 3.592, .431, .10, .117, .10);
        const horse = group(station, 0, .40, 0);
        makeHorse(kit, horse, coat, mane, saddle, trim);
        instanceParts(horse);
        return { horse, seat: group(horse, 0, 1.34, -.185), view: group(horse, .125, 2.02, .31) };
    });

    instanceParts(root);
    instanceParts(rotor);
    let angle = 0, speed = 0, stop = null;
    return {
        root, rider: mounts[0], seats: mounts.map(mount => mount.seat),
        get angle() { return rotor.rotation.y; },
        get returning() { return stop !== null; },
        stopAtEntrance() {
            const distance = angle === 0 ? 0 : fullTurn - angle;
            const duration = T.MathUtils.clamp(Math.abs(distance) / 1.18 + .53, .8, 5.9);
            const tangent = distance > 0 ? Math.min(1.35, speed * duration / distance) : 0;
            stop = { start: angle, distance, duration, elapsed: 0, tangent };
        },
        update(dt) {
            let arrived = false;
            if (stop) {
                stop.elapsed += dt;
                const t = Math.min(1, stop.elapsed / stop.duration);
                const eased = t * t * (3 - 2 * t) + stop.tangent * t * (1 - t) ** 2;
                angle = stop.start + stop.distance * eased;
                speed = stop.distance / stop.duration * (6 * t * (1 - t) + stop.tangent * (1 - t) * (1 - 3 * t));
                if (t === 1) {
                    arrived = true;
                    angle = speed = 0;
                    stop = null;
                }
            } else {
                speed = T.MathUtils.damp(speed, rideSpeed, 2.2, dt);
                angle = (angle + speed * dt) % fullTurn;
            }
            rotor.rotation.y = angle === 0 ? 0 : -angle;
            const lift = T.MathUtils.smoothstep(Math.abs(speed), 0, rideSpeed);
            for (const [i, { horse }] of mounts.entries()) {
                const phase = angle * 4 + i * 1.17;
                horse.position.y = .414 + Math.sin(phase) * .167 * lift;
                horse.rotation.x = -.047 * Math.cos(phase) * lift;
            }
            return arrived;
        }
    };
}
