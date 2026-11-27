(function () {
  'use strict';

  window.SakuraProps = function (kit) {
    const { THREE, world, add, box, ball, mat, lowPower } = kit;
    const wheelSegments = lowPower ? 12 : 20;
    const shellSegments = lowPower ? 24 : 32;
    const wheelTire = mat(0x3c435c);
    const wheelRim = mat(0x8997b5, { metalness: .24 });
    const wheelHub = mat(0xe8a4b1);
    const warmWhite = mat(0xffefd9);
    const deepBlue = mat(0x2d507c);
    const glass = mat(0x5396c8, { roughness: .32, metalness: .13 });
    const glassGlint = mat(0x9bd3e2, { roughness: .45 });
    const train = new THREE.Group();
    const wheels = [];
    train.position.z = -.95;
    world.add(train);

    const profile = [
      [-3.22, .88, .09, .19], [-3.15, .95, .24, .37], [-2.96, 1.01, .39, .52],
      [-2.63, 1.09, .49, .63], [-2.24, 1.23, .64, .71], [-1.81, 1.42, .86, .77],
      [-1.44, 1.51, .95, .81], [-.99, 1.54, .99, .83],
      [7.46, 1.54, .99, .83], [7.83, 1.51, .95, .81], [8.22, 1.42, .86, .77],
      [8.65, 1.23, .64, .71], [9.05, 1.09, .49, .63], [9.38, 1.01, .39, .52],
      [9.56, .95, .24, .37], [9.63, .88, .09, .19]
    ];
    const shellPink = new THREE.Color(0xee86a4);
    const roofPink = new THREE.Color(0xffc4d0);
    const skirtPink = new THREE.Color(0xda6f8f);

    function shellPoint(section, angle, clearance) {
      const [x, height, vertical, width] = section;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      return [
        x,
        height + Math.sign(cosine) * Math.pow(Math.abs(cosine), .50) * (vertical + clearance),
        Math.sign(sine) * Math.pow(Math.abs(sine), .46) * (width + clearance)
      ];
    }

    function trainShell(angles, clearance = 0, paint = false) {
      const points = [];
      const faces = [];
      const colors = [];
      const stride = angles.length;
      const color = new THREE.Color();
      profile.forEach((section, ring) => {
        angles.forEach((angle, corner) => {
          points.push(...shellPoint(section, angle, clearance));
          if (paint) {
            const vertical = Math.cos(angle);
            color.copy(shellPink);
            color.lerp(roofPink, THREE.MathUtils.smoothstep(vertical, .35, .82));
            color.lerp(skirtPink, THREE.MathUtils.smoothstep(-vertical, .40, .84));
            colors.push(color.r, color.g, color.b);
          }
          if (ring && corner) {
            const i = ring * stride + corner;
            faces.push(i - stride - 1, i - stride, i - 1, i - stride, i, i - 1);
          }
        });
      });
      if (paint) {
        const tail = points.length / 3;
        const cab = tail + 1;
        const lastRing = (profile.length - 1) * stride;
        points.push(profile[0][0], profile[0][1], 0, profile.at(-1)[0], profile.at(-1)[1], 0);
        colors.push(shellPink.r, shellPink.g, shellPink.b, shellPink.r, shellPink.g, shellPink.b);
        for (let i = 1; i < stride; i++) {
          faces.push(tail, i, i - 1, cab, lastRing + i - 1, lastRing + i);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      if (paint) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      if (paint) {
        const normals = geometry.attributes.normal;
        for (let ring = 0; ring < profile.length; ring++) {
          const first = ring * stride;
          const last = first + stride - 1;
          const smooth = new THREE.Vector3().fromBufferAttribute(normals, first)
            .add(new THREE.Vector3().fromBufferAttribute(normals, last)).normalize();
          normals.setXYZ(first, smooth.x, smooth.y, smooth.z);
          normals.setXYZ(last, smooth.x, smooth.y, smooth.z);
        }
      }
      return geometry;
    }

    const sectionAngles = Array.from({ length: shellSegments + 1 }, (_, i) => Math.PI * 2 * i / shellSegments);
    add(train, trainShell(sectionAngles, 0, true), mat(0xffffff, { vertexColors: true, roughness: .55 }));
    const orange = mat(0xf28d52, { roughness: .48 });
    const creamStripe = mat(0xffdeac);
    add(train, trainShell([1.63, 1.68], .014), creamStripe);
    add(train, trainShell([1.69, 1.88, 2.07], .016), orange);
    add(train, trainShell([Math.PI * 2 - 1.68, Math.PI * 2 - 1.63], .014), creamStripe);
    add(train, trainShell([Math.PI * 2 - 2.07, Math.PI * 2 - 1.88, Math.PI * 2 - 1.69], .016), orange);

    const windowPositions = [-.65, .22, 1.09, 1.96, 3.52, 4.39, 5.26, 6.13];
    const doorRim = mat(0xd86f93);
    const door = mat(0xf49db3);
    const sill = mat(0xeeaec5);
    for (const side of [-1, 1]) {
      for (const x of windowPositions) {
        box(train, deepBlue, x, 1.91, side * .813, .73, .47, .07, .11);
        box(train, glass, x, 1.913, side * .848, .62, .36, .035, .08);
        const reflection = box(train, glassGlint, x - .16, 1.978, side * .869, .19, .041, .014, .006);
        reflection.rotation.z = .42;
      }
      for (const x of [2.78, 6.92]) {
        box(train, doorRim, x, 1.56, side * .791, .60, 1.34, .10, .13);
        box(train, door, x, 1.56, side * .834, .53, 1.24, .054, .10);
        box(train, deepBlue, x, 1.88, side * .868, .32, .44, .045, .06);
        box(train, glass, x, 1.89, side * .892, .24, .35, .022, .045);
        box(train, orange, x, 1.14, side * .869, .48, .11, .024, .01);
        box(train, warmWhite, x + .15, 1.45, side * .871, .07, .065, .028, .012);
      }
      for (const x of [-1.38, 7.74]) {
        const frame = box(train, deepBlue, x, 1.973, side * .758, .77, .51, .085, .12);
        const pane = box(train, glass, x, 1.981, side * .804, .66, .40, .034, .10);
        const pitch = x < 0 ? .16 : -.16;
        frame.rotation.z = pitch;
        pane.rotation.z = pitch;
      }
      box(train, sill, 3.26, .58, side * .748, 8.16, .06, .05, .015);
    }

    function windshieldPanel(end, rows, center, clearance, material) {
      const points = [];
      const faces = [];
      const columns = 7;
      rows.forEach(([cabX, halfWidth], row) => {
        const x = end > 0 ? cabX : 6.41 - cabX;
        const next = profile.findIndex(section => section[0] >= x);
        const sectionA = profile[next - 1];
        const sectionB = profile[next];
        const amount = THREE.MathUtils.inverseLerp(sectionA[0], sectionB[0], x);
        const section = sectionA.map((value, index) => THREE.MathUtils.lerp(value, sectionB[index], amount));
        for (let column = 0; column < columns; column++) {
          const z = center + (2 * column / (columns - 1) - 1) * halfWidth;
          const angle = Math.asin(Math.sign(z) * Math.pow(Math.abs(z) / section[3], 1 / .46));
          points.push(x, shellPoint(section, angle, 0)[1] + clearance, z);
          if (row && column) {
            const i = row * columns + column;
            const upperLeft = i - columns - 1;
            const upperRight = i - columns;
            const lowerLeft = i - 1;
            if (end > 0) faces.push(upperLeft, upperRight, lowerLeft, upperRight, i, lowerLeft);
            else faces.push(upperLeft, lowerLeft, upperRight, upperRight, lowerLeft, i);
          }
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      add(train, geometry, material).castShadow = false;
    }

    function windshield(end) {
      windshieldPanel(end, [[7.91, .43], [7.97, .56], [8.22, .554], [8.51, .519], [8.68, .458], [8.73, .35]], 0, .025, deepBlue);
      windshieldPanel(end, [[7.983, .397], [8.04, .487], [8.22, .48], [8.51, .447], [8.62, .391], [8.659, .325]], 0, .039, glass);
      windshieldPanel(end, [[8.079, .111], [8.134, .114]], -.239, .055, glassGlint);
      windshieldPanel(end, [[7.992, .016], [8.22, .016], [8.51, .016], [8.657, .016]], .031, .055, deepBlue);
      const carNose = end > 0 ? 9.31 : -2.90;
      const lightPink = mat(0xfcd6c7, { emissive: 0xffb776, emissiveIntensity: .2 });
      for (const side of [-1, 1]) {
        ball(train, doorRim, carNose, 1.055, side * .444, .15, .10, .095);
        ball(train, lightPink, carNose + end * .04, 1.065, side * .479, .11, .068, .056);
      }
      box(train, sill, carNose + end * .15, .79, 0, .25, .12, .42, .045);
    }

    windshield(-1);
    windshield(1);
    box(train, wheelTire, 3.22, .43, 0, 10, .22, 1.18, .09);
    const tireGeometry = new THREE.CylinderGeometry(.212, .212, .17, wheelSegments);
    const rimGeometry = new THREE.CylinderGeometry(.145, .145, .177, wheelSegments);
    const hubGeometry = new THREE.CylinderGeometry(.058, .058, .202, wheelSegments);
    for (const x of [-1.96, -1.38, 2.39, 2.97, 6.58, 7.16]) {
      for (const side of [-1, 1]) {
        const axle = new THREE.Group();
        axle.position.set(x, .27, side * .53);
        axle.rotation.x = Math.PI / 2;
        train.add(axle);
        const wheel = new THREE.Group();
        axle.add(wheel);
        add(wheel, tireGeometry, wheelTire);
        add(wheel, rimGeometry, wheelRim);
        add(wheel, hubGeometry, wheelHub);
        box(wheel, wheelHub, .11, side * .091, 0, .073, .014, .045, .006);
        wheels.push(wheel);
      }
    }

    function paintedLabel(width, height, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      paint(context);
      const texture = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
      else texture.encoding = THREE.sRGBEncoding;
      texture.anisotropy = lowPower ? 2 : 4;
      return texture;
    }

    const sign = new THREE.Group();
    sign.position.set(-2.9, .4, 1.15);
    world.add(sign);
    const signBlue = mat(0x376ca4, { roughness: .45 });
    const signEdge = mat(0x76a6c7);
    for (const x of [-1.17, 1.17]) {
      box(sign, signBlue, x, 1.60, 0, .12, 3.19, .14, .045);
      box(sign, signEdge, x, .115, 0, .32, .21, .31, .07);
      box(sign, signBlue, x, 3.94, 0, .18, .14, .21, .055);
    }
    box(sign, deepBlue, 0, 3.41, 0, 3.72, 1.16, .28, .14);
    box(sign, signEdge, 0, 3.43, .124, 3.59, 1.04, .104, .12);
    box(sign, signBlue, 0, 3.43, .171, 3.47, .92, .082, .10);
    const signLettering = paintedLabel(1024, 256, (context) => {
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#fff8e7';
      context.font = 'bold 76px Arial, sans-serif';
      context.fillText('SAKURA SHINKANSEN', 512, 94, 940);
      context.font = '600 46px Arial, sans-serif';
      context.fillStyle = '#e6f7ff';
      context.fillText('HAPPINESS STARTING', 512, 174, 880);
      context.fillStyle = '#f9afc1';
      for (const x of [154, 870]) {
        for (let i = 0; i < 5; i++) {
          const angle = i / 5 * Math.PI * 2 - Math.PI / 2;
          context.beginPath();
          context.ellipse(x + Math.cos(angle) * 10, 174 + Math.sin(angle) * 10, 8, 5, angle, 0, Math.PI * 2);
          context.fill();
        }
      }
    });
    const signFace = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: signLettering, emissiveMap: signLettering, emissive: 0xe8f8ff,
      emissiveIntensity: .15, roughness: .5, transparent: true, alphaTest: .08, depthWrite: false
    });
    const lettering = add(sign, new THREE.PlaneGeometry(3.33, .83), signFace, 0, 3.43, .218);
    lettering.castShadow = false;
    const noteAnchor = new THREE.Object3D();
    noteAnchor.position.set(.93, 3.92, .34);
    sign.add(noteAnchor);

    const machine = new THREE.Group();
    machine.position.set(-6.1, .4, 1.35);
    world.add(machine);
    const machinePink = mat(0xea83a7);
    const machineBlush = mat(0xf9bbd1);
    const machineTrim = mat(0xffd6e2);
    const slot = mat(0x54446b);
    const shelf = mat(0xb5d5e4);
    const screen = mat(0x52728f, { emissive: 0x86dfff, emissiveIntensity: .14 });
    box(machine, machinePink, 0, 1.08, 0, 1.29, 2.16, .83, .14);
    box(machine, machineBlush, 0, 1.1, .355, 1.19, 2.02, .20, .12);
    box(machine, machineTrim, 0, 2.005, .444, 1.06, .22, .045, .06);
    const machineLettering = paintedLabel(512, 128, (context) => {
      context.fillStyle = '#78466c';
      context.font = 'bold 57px Arial, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('SAKURA SODA', 256, 65, 457);
    });
    const machineTitle = add(machine, new THREE.PlaneGeometry(.93, .22), new THREE.MeshBasicMaterial({
      map: machineLettering, transparent: true, alphaTest: .10, depthWrite: false
    }), 0, 2.006, .471);
    machineTitle.castShadow = false;
    box(machine, machineTrim, -.094, 1.38, .451, .859, .994, .101, .085);
    box(machine, deepBlue, -.094, 1.38, .493, .744, .88, .052, .06);
    box(machine, shelf, -.094, 1.38, .52, .692, .83, .025, .045);
    box(machine, deepBlue, .442, 1.62, .466, .218, .35, .086, .039);
    box(machine, screen, .442, 1.649, .512, .157, .222, .039, .028);
    box(machine, warmWhite, .441, 1.398, .492, .155, .071, .053, .014);
    box(machine, slot, .444, 1.399, .519, .088, .024, .014, .006);
    ball(machine, glassGlint, .443, 1.215, .51, .066, .066, .047);
    box(machine, slot, -.075, .526, .463, .81, .36, .115, .065);
    box(machine, machineTrim, -.075, .387, .518, .76, .072, .114, .028);
    box(machine, machinePink, 0, .14, .377, 1.05, .12, .18, .035);

    const productGlass = [mat(0xf79fbb), mat(0x9adbd0), mat(0xffd69e), mat(0xa4cfee)];
    const productLid = mat(0xfff2dc);
    const productLabel = mat(0xffe3eb);
    const productBottle = new THREE.CylinderGeometry(.046, .054, .106, 8);
    const productCap = new THREE.CylinderGeometry(.029, .030, .037, 8);
    const productBand = new THREE.CylinderGeometry(.049, .052, .044, 8);
    for (let row = 0; row < 3; row++) {
      const height = 1.118 + row * .255;
      box(machine, warmWhite, -.091, height - .074, .544, .656, .036, .065, .01);
      for (let column = 0; column < 4; column++) {
        const x = -.327 + column * .154;
        const product = productGlass[(row * 3 + column) % productGlass.length];
        add(machine, productBottle, product, x, height, .572);
        add(machine, productBand, productLabel, x, height - .014, .572);
        add(machine, productCap, productLid, x, height + .061, .572);
        box(machine, deepBlue, x, height - .092, .581, .082, .022, .014, .006);
      }
    }
    const bottle = new THREE.Group();
    bottle.position.set(-.075, .663, .608);
    bottle.visible = false;
    machine.add(bottle);
    const bottleBase = bottle.position.clone();
    add(bottle, new THREE.CylinderGeometry(.069, .071, .19, 12), productGlass[0]);
    ball(bottle, productGlass[0], 0, .085, 0, .066, .045, .066);
    add(bottle, new THREE.CylinderGeometry(.040, .040, .050, 12), productLid, 0, .133, 0);
    add(bottle, new THREE.CylinderGeometry(.073, .074, .067, 12), productLabel, 0, -.018, 0);
    ball(bottle, machinePink, 0, -.018, .071, .027, .026, .008);

    return { train, wheels, sign, signFace, machine, screen, bottle, bottleBase, noteAnchor };
  };
})();
