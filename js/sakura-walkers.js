(function () {
    'use strict';

    window.SakuraWalkers = function ({ THREE, world, add, box, ball, mat, lowPower }) {
        const skin = mat(0xffca9f);
        const cheek = mat(0xe99186);
        const hair = mat(0x583839);
        const hairHighlight = mat(0x724848);
        const eye = mat(0x382d39);
        const cream = mat(0xfff7e8);
        const shirt = mat(0xeb5754);
        const shorts = mat(0xffaf82);
        const shortsHem = mat(0xffc19a);
        const pin = mat(0xffda79);
        const shoe = mat(0xaa4d52);
        const fur = mat(0xfffbf4);
        const earLining = mat(0xf0cbd3);
        const mint = mat(0x74bfaa);
        const mintShadow = mat(0x509383);
        const leashMaterial = mat(0x945c61);
        const boy = new THREE.Group();
        const dog = new THREE.Group();
        boy.name = '散步的小男孩';
        dog.name = '小白狗';
        world.add(boy, dog);

        function group(parent, x = 0, y = 0, z = 0) {
            const pivot = new THREE.Group();
            pivot.position.set(x, y, z);
            parent.add(pivot);
            return pivot;
        }

        function smile(parent, points, radius) {
            const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
            add(parent, new THREE.TubeGeometry(curve, 10, radius, 5, false), eye);
        }

        const childBody = group(boy);
        box(childBody, shirt, 0, .85, 0, .53, .51, .34, .14);
        ball(childBody, shirt, 0, .82, .04, .272, .246, .174);
        box(childBody, shorts, 0, .581, -.01, .49, .19, .325, .078);
        ball(childBody, skin, 0, 1.105, 0, .104, .111, .102);
        box(childBody, cream, .105, .879, .202, .119, .024, .013, .006).rotation.z = -.10;
        box(childBody, shortsHem, .108, .845, .201, .088, .057, .013, .012).rotation.z = -.10;
        ball(childBody, pin, .103, .866, .214, .016, .014, .012);

        const head = group(childBody, 0, 1.47, .005);
        ball(head, skin, 0, 0, .018, .421, .397, .349);
        ball(head, skin, 0, -.136, .075, .361, .254, .299);
        ball(head, hair, -.026, .165, -.102, .432, .302, .328).rotation.z = .10;
        ball(head, hair, -.321, .148, .041, .122, .215, .186).rotation.z = -.14;
        ball(head, hair, .317, .151, .037, .105, .193, .157).rotation.z = .20;
        ball(head, hair, -.145, .268, .162, .301, .144, .229).rotation.z = .27;
        ball(head, hair, .094, .294, .148, .283, .133, .204).rotation.z = -.27;
        ball(head, hairHighlight, .103, .27, .281, .244, .094, .095).rotation.z = -.30;
        ball(head, hair, -.153, .226, .293, .207, .104, .112).rotation.z = .30;
        ball(head, hair, -.254, .16, .25, .137, .093, .117).rotation.z = .61;
        box(head, pin, .276, .221, .337, .104, .032, .029, .014).rotation.z = -.45;
        box(head, cheek, .292, .184, .33, .067, .024, .022, .008).rotation.z = -.45;

        for (const side of [-1, 1]) {
            ball(head, skin, side * .383, -.026, .065, .084, .094, .073);
            ball(head, cheek, side * .408, -.026, .122, .035, .052, .014);
            ball(head, eye, side * .132, -.027, .344, .044, .059, .021);
            ball(head, cream, side * .132 - .013, -.009, .363, .013, .015, .006);
            ball(head, cheek, side * .231, -.119, .314, .061, .033, .012).rotation.y = side * .24;
            const brow = ball(head, hair, side * .133, .074, .351, .061, .015, .014);
            brow.rotation.z = side * -.105;
        }
        ball(head, skin, 0, -.092, .365, .04, .032, .037);
        smile(head, [[-.063, -.152, .356], [0, -.18, .36], [.066, -.151, .355]], .013);

        const legs = [-1, 1].map(side => {
            const leg = group(childBody, side * .125, .62, -.01);
            box(leg, shorts, 0, -.079, 0, .214, .216, .262, .067);
            box(leg, shortsHem, 0, -.172, 0, .208, .066, .253, .031);
            ball(leg, skin, 0, -.247, 0, .067, .141, .074);
            ball(leg, cream, 0, -.354, 0, .072, .075, .079);
            const foot = group(leg, 0, -.427, .034);
            box(foot, shoe, 0, -.015, .029, .176, .127, .251, .055);
            box(foot, cream, 0, -.068, .029, .18, .038, .253, .018);
            box(foot, shortsHem, 0, .043, .055, .118, .022, .04, .01);
            return { leg, foot };
        });

        function arm(side) {
            ball(childBody, shirt, side * .246, .991, .004, .116, .129, .131).rotation.z = side * .25;
            const upper = ball(childBody, skin, 0, 0, 0, .06, .1, .067);
            const lower = ball(childBody, skin, 0, 0, 0, .058, .1, .061);
            const hand = group(childBody);
            ball(hand, skin, 0, 0, 0, .074, .085, .068);
            ball(hand, skin, -side * .043, .011, .042, .033, .053, .031);
            return {
                upper, lower, hand,
                shoulder: new THREE.Vector3(side * .262, .994, .01),
                elbow: new THREE.Vector3(),
                wrist: new THREE.Vector3()
            };
        }

        const freeArm = arm(-1);
        const leashArm = arm(1);
        const childLeash = group(leashArm.hand, .021, -.05, .044);
        const dogBody = group(dog);
        ball(dogBody, fur, 0, .37, -.114, .251, .243, .445);
        ball(dogBody, fur, 0, .4, .124, .242, .262, .24);
        ball(dogBody, fur, 0, .353, -.345, .234, .203, .234);
        ball(dogBody, mintShadow, 0, .51, .18, .231, .071, .234).rotation.x = .24;

        const bandanaShape = new THREE.Shape();
        bandanaShape.moveTo(-.166, .065);
        bandanaShape.quadraticCurveTo(0, .016, .119, .067);
        bandanaShape.quadraticCurveTo(.109, -.022, .054, -.119);
        bandanaShape.quadraticCurveTo(.032, -.15, .008, -.127);
        bandanaShape.quadraticCurveTo(-.093, -.065, -.166, .065);
        const bandana = new THREE.ExtrudeGeometry(bandanaShape, {
            depth: .018, bevelEnabled: true, bevelSize: .013, bevelThickness: .013, bevelSegments: 3, curveSegments: 6, steps: 1
        });
        add(dogBody, bandana, mint, 0, .443, .378).rotation.x = -.24;
        ball(dogBody, cream, .027, .396, .414, .024, .024, .01);
        const dogLeash = group(dogBody, -.218, .546, .202);
        ball(dogLeash, pin, 0, 0, 0, .037, .027, .035);

        const dogHead = group(dogBody, 0, .612, .285);
        ball(dogHead, fur, 0, .053, .026, .242, .193, .214);
        ball(dogHead, fur, 0, -.019, .16, .169, .115, .117);
        ball(dogHead, fur, -.085, .21, .044, .093, .076, .093).rotation.z = -.46;
        ball(dogHead, fur, .023, .226, .025, .101, .081, .102).rotation.z = -.31;
        ball(dogHead, fur, .111, .206, .016, .084, .064, .08).rotation.z = -.42;
        ball(dogHead, eye, 0, .018, .271, .051, .035, .025);
        ball(dogHead, cream, -.013, .028, .291, .016, .01, .006);
        smile(dogHead, [[-.052, -.045, .257], [0, -.058, .269], [.054, -.043, .255]], .008);

        const ears = [-1, 1].map(side => {
            ball(dogHead, eye, side * .091, .072, .224, .029, .039, .015);
            ball(dogHead, cream, side * .091 - .009, .083, .236, .009, .011, .005);
            ball(dogHead, earLining, side * .146, -.003, .206, .044, .025, .012).rotation.y = side * .4;
            const ear = group(dogHead, side * .192, .104, -.013);
            ball(ear, fur, side * .042, -.086, .004, .084, .139, .103);
            ball(ear, earLining, side * .05, -.097, .093, .045, .078, .026);
            return { ear, side };
        });

        const paws = [-1, 1].flatMap(side => [-1, 1].map(end => {
            const paw = group(dogBody, side * .144, .266, end === 1 ? .14 : -.333);
            ball(paw, fur, 0, -.083, .007, .071, .122, .079);
            ball(paw, fur, 0, -.202, .049, .087, .06, .105);
            return { paw, phase: side === end ? 0 : Math.PI };
        }));

        const tail = group(dogBody, 0, .404, -.453);
        ball(tail, fur, 0, .102, -.073, .093, .166, .102).rotation.x = -.43;
        ball(tail, fur, .016, .228, -.108, .099, .105, .093);

        const leashSegments = lowPower ? 10 : 16;
        const leashSides = 6;
        const leashVertices = new THREE.BufferAttribute(new Float32Array((leashSegments + 1) * leashSides * 3), 3);
        const leashIndices = [];
        for (let segment = 0; segment < leashSegments; segment += 1) {
            for (let side = 0; side < leashSides; side += 1) {
                const current = segment * leashSides + side;
                const next = segment * leashSides + (side + 1) % leashSides;
                leashIndices.push(current, current + leashSides, next, next, current + leashSides, next + leashSides);
            }
        }
        const leashGeometry = new THREE.BufferGeometry();
        leashGeometry.setAttribute('position', leashVertices.setUsage(THREE.DynamicDrawUsage));
        leashGeometry.setIndex(leashIndices);
        const leash = add(world, leashGeometry, leashMaterial);
        leash.frustumCulled = false;

        const up = new THREE.Vector3(0, 1, 0);
        const direction = new THREE.Vector3();
        const start = new THREE.Vector3();
        const end = new THREE.Vector3();
        const center = new THREE.Vector3();
        const lateral = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const vertex = new THREE.Vector3();

        function poseSegment(part, from, to) {
            direction.subVectors(to, from);
            part.position.copy(from).addScaledVector(direction, .5);
            part.scale.y = direction.length() * .54 + .025;
            part.quaternion.setFromUnitVectors(up, direction.normalize());
        }

        function poseArm(armature) {
            poseSegment(armature.upper, armature.shoulder, armature.elbow);
            poseSegment(armature.lower, armature.elbow, armature.wrist);
            armature.hand.position.copy(armature.wrist);
            armature.hand.quaternion.copy(armature.lower.quaternion);
        }

        function updateLeash(time, wind) {
            world.worldToLocal(childLeash.getWorldPosition(start));
            world.worldToLocal(dogLeash.getWorldPosition(end));
            direction.subVectors(end, start);
            lateral.crossVectors(direction, up).normalize();
            const sway = Math.sin(time * 5) * (.019 + wind * .076);
            for (let segment = 0; segment <= leashSegments; segment += 1) {
                const u = segment / leashSegments;
                const sag = .71 * u * (1 - u);
                center.lerpVectors(start, end, u).addScaledVector(lateral, Math.sin(Math.PI * u) * sway);
                center.y -= sag;
                normal.copy(direction);
                normal.y += .71 * (2 * u - 1);
                normal.crossVectors(lateral, normal).normalize();
                for (let side = 0; side < leashSides; side += 1) {
                    const angle = side * Math.PI * 2 / leashSides;
                    vertex.copy(center).addScaledVector(lateral, .017 * Math.cos(angle)).addScaledVector(normal, .017 * Math.sin(angle));
                    leashVertices.setXYZ(segment * leashSides + side, vertex.x, vertex.y, vertex.z);
                }
            }
            leashVertices.needsUpdate = true;
            leashGeometry.computeVertexNormals();
        }

        const lerp = THREE.MathUtils.lerp;

        function update(time, _dt, wind) {
            const path = time * .223;
            const pace = time * 6.6;
            const trot = pace * 1.44;
            const forward = Math.cos(path);
            const heading = Math.tanh(forward * 2.4) * .98;
            const travel = .32 + .68 * Math.abs(forward);
            boy.position.set(Math.sin(path) * 3.05 - .86, .40, 2.73 + .27 * Math.sin(path * 2));
            boy.rotation.y = heading;
            dog.position.set(boy.position.x + 1.02 + .09 * Math.sin(pace / 2), .40, boy.position.z + .26 + .08 * Math.sin(path));
            dog.rotation.y = heading * .86 + Math.sin(time * 1.7) * .13;
            childBody.position.y = -.011 + .019 * Math.cos(pace * 2) * travel;
            head.rotation.z = -.07 * wind + .02 * Math.sin(pace);
            head.rotation.y = .10 * Math.sin(time * 1.4) - heading * .3;
            for (const [index, { leg, foot }] of legs.entries()) {
                const stride = Math.sin(pace + index * Math.PI);
                leg.rotation.x = .40 * stride * travel;
                leg.position.y = .533 + .06 * Math.max(0, -stride) * travel;
                foot.rotation.x = -leg.rotation.x * .74;
            }

            const reach = wind * wind * (3 - 2 * wind);
            freeArm.elbow.set(lerp(-.31, -.492, reach), lerp(.82, 1.24, reach), .058 - Math.sin(pace) * .078 * (1 - reach));
            freeArm.wrist.set(lerp(-.326, -.338, reach), lerp(.657, 1.65, reach), lerp(.056 - Math.sin(pace) * .12, .215, reach));
            leashArm.elbow.set(.306, .824, .087 + .023 * Math.sin(pace));
            leashArm.wrist.set(.349, .746 + .015 * Math.cos(pace), .236 + .022 * Math.sin(pace));
            poseArm(freeArm);
            poseArm(leashArm);

            dogBody.position.y = .014 + .013 * Math.cos(trot * 2) * travel;
            dogHead.rotation.z = .027 * Math.sin(trot) - .073 * wind;
            dogHead.rotation.y = -.22 * heading + .08 * Math.sin(time * 1.9);
            for (const { paw, phase } of paws) {
                const swing = Math.sin(trot + phase);
                paw.rotation.x = swing * .39 * travel;
                paw.position.y = .266 + .035 * Math.max(0, -swing) * travel;
            }
            tail.rotation.y = .55 * Math.sin(trot * 1.78);
            tail.rotation.z = .17 * Math.sin(trot * 1.78 + .4);
            for (const { ear, side } of ears) {
                ear.rotation.z = side * (.2 + .085 * Math.cos(trot + side)) + wind * (.50 + .23 * Math.sin(14 * time + side));
                ear.rotation.x = wind * (.47 + .19 * Math.cos(11 * time + side)) + .075 * Math.sin(trot);
            }
            updateLeash(time, wind);
        }

        update(0, 0, 0);
        return { boy, dog, update };
    };
})();
