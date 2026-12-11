(() => {
  const CAB_EYE_X = 4.55;
  const CAB_LOOK_DOWN_RADIANS = Math.PI / 6;
  const WALK_EYE_HEIGHT = 2.8;
  const WALK_DRAG_RADIANS_PER_PIXEL = 0.003;
  let cabKit;
  let app;
  let root;
  let nav;
  let active = false;
  let activeCoach = null;
  let activeCab = false;
  let previousMode = 'overview';
  let previousXray = 0;
  let previousInsets = null;
  let wasSimulationPaused = true;
  let hiddenCabSeat = [];
  let hiddenCoachExterior = null;
  let nativeSetCutaway = null;

  function getCabKit(car) {
    if (cabKit) return cabKit;
    const meshes = car.interior.children.filter((child) => child.isMesh);
    const box = meshes.find((mesh) => mesh.geometry.type === 'BoxGeometry');
    const cylinder = meshes.find((mesh) => mesh.geometry.type === 'CylinderGeometry');
    if (!box || !cylinder) {
      console.error('The existing train interior does not expose reusable cab geometry.');
      return null;
    }

    const Mesh = box.constructor;
    const BoxGeometry = box.geometry.constructor;
    const CylinderGeometry = cylinder.geometry.constructor;
    const Material = box.material.constructor;
    const instancedSample = car.interior.children.find((child) => child.isInstancedMesh);
    if (!instancedSample) {
      console.error('The existing train interior does not expose reusable instanced geometry.');
      return null;
    }
    const InstancedMesh = instancedSample.constructor;
    const Dummy = car.interior.constructor;
    const geometries = new Map();
    const materials = new Map();
    cabKit = {
      mesh(geometry, material, name, position, rotation = [0, 0, 0]) {
        const mesh = new Mesh(geometry, material);
        mesh.name = name;
        mesh.position.set(...position);
        mesh.rotation.set(...rotation);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
      },
      boxGeometry(size) {
        const key = size.join(',');
        if (!geometries.has(`box:${key}`)) geometries.set(`box:${key}`, new BoxGeometry(...size));
        return geometries.get(`box:${key}`);
      },
      cylinderGeometry(radius, height, segments = 12) {
        const key = `${radius}:${height}:${segments}`;
        if (!geometries.has(`cylinder:${key}`)) {
          geometries.set(`cylinder:${key}`, new CylinderGeometry(radius, radius, height, segments));
        }
        return geometries.get(`cylinder:${key}`);
      },
      boxInstances(group, name, size, material, placements) {
        if (!placements.length) return;
        const mesh = new InstancedMesh(this.boxGeometry(size), material, placements.length);
        const dummy = new Dummy();
        mesh.name = name;
        placements.forEach(({position, rotation = [0, 0, 0]}, index) => {
          dummy.position.set(...position);
          dummy.rotation.set(...rotation);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      },
      material(color, options = {}) {
        const key = `${color}:${JSON.stringify(options)}`;
        if (!materials.has(key)) materials.set(key, new Material({color, roughness: 0.55, ...options}));
        return materials.get(key);
      },
    };
    return cabKit;
  }

  function buildWalkthroughEnclosure(car) {
    if (car.interior.userData.walkthroughEnclosure) return;
    const kit = getCabKit(car);
    if (!kit) return;

    const group = new car.interior.constructor();
    group.name = 'Windowed walkthrough enclosure';
    const addBox = (name, size, position, material) => {
      const mesh = kit.mesh(kit.boxGeometry(size), material, name, position);
      group.add(mesh);
    };
    const wall = kit.material('#f0efea', {roughness: 0.76, side: 2});
    const wallInset = kit.material('#e0e0dc', {roughness: 0.72, side: 2});
    const trim = kit.material('#c7ccd0', {roughness: 0.55, metalness: 0.12, side: 2});
    const windowGlass = kit.material('#a9d2e6', {
      roughness: 0.15,
      metalness: 0.04,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: 2,
    });
    const ceiling = kit.material('#eeede8', {roughness: 0.84, side: 2});
    const lowerHeight = 0.58;
    const upperHeight = 0.42;
    const windowHeight = 1.16;
    const windowWidth = 2.35;
    const windowY = 2.36;
    const wallZ = 1.235;
    const windowStart = 1.8;
    const windowPitch = 3.35;
    const windowCentres = [];
    for (let u = windowStart; u < car.len - 1.4; u += windowPitch) windowCentres.push(u);

    addBox(
      'Walkthrough ceiling',
      [Math.max(1, car.len - 0.32), 0.12, 2.48],
      [car.len / 2, 3.54, 0],
      ceiling,
    );
    for (const side of [-1, 1]) {
      const z = side * wallZ;
      const longPanels = (y, height, material, name) => kit.boxInstances(
        group,
        name,
        [Math.max(1, car.len - 0.36), height, 0.09],
        material,
        [{position: [car.len / 2, y, z]}],
      );
      longPanels(1.48, lowerHeight, wall, `Side wall lower panel ${side}`);
      longPanels(3.28, upperHeight, wall, `Side wall upper panel ${side}`);

      const panes = [];
      const heads = [];
      const sills = [];
      const jambs = [];
      const piers = [];
      windowCentres.forEach((u, index) => {
        panes.push({position: [u, windowY, z]});
        heads.push({position: [u, windowY + windowHeight / 2 + 0.035, z]});
        sills.push({position: [u, windowY - windowHeight / 2 - 0.035, z]});
        jambs.push({position: [u - windowWidth / 2 - 0.035, windowY, z]});
        jambs.push({position: [u + windowWidth / 2 + 0.035, windowY, z]});
        if (index < windowCentres.length - 1) {
          piers.push({position: [(u + windowCentres[index + 1]) / 2, windowY, z]});
        }
      });

      const firstLeft = windowCentres[0] - windowWidth / 2;
      const firstEndWidth = Math.max(0.1, firstLeft - 0.18);
      piers.push({position: [0.18 + firstEndWidth / 2, windowY, z]});
      const lastRight = windowCentres[windowCentres.length - 1] + windowWidth / 2;
      const lastEndWidth = Math.max(0.1, car.len - 0.18 - lastRight);
      piers.push({position: [lastRight + lastEndWidth / 2, windowY, z]});

      kit.boxInstances(group, `Window panes ${side}`, [windowWidth, windowHeight, 0.025], windowGlass, panes);
      kit.boxInstances(group, `Window headers ${side}`, [windowWidth + 0.14, 0.07, 0.075], wall, heads);
      kit.boxInstances(group, `Window sills ${side}`, [windowWidth + 0.16, 0.09, 0.11], trim, sills);
      kit.boxInstances(group, `Window jambs ${side}`, [0.07, windowHeight + 0.14, 0.075], wall, jambs);
      kit.boxInstances(group, `Window wall piers ${side}`, [windowPitch - windowWidth, windowHeight, 0.09], wallInset, piers);
    }

    const endWall = kit.material('#e9e8e3', {roughness: 0.74, side: 2});
    const endPanels = [];
    const cabEndPanels = [];
    const endHeaders = [];
    const endGlazing = [];
    for (const x of [0.18, car.len - 0.18]) {
      const cabWindshield = car.driving && x < car.len / 2;
      for (const z of cabWindshield ? [-1.05, 1.05] : [-0.88, 0.88]) {
        (cabWindshield ? cabEndPanels : endPanels).push({position: [x, 2.27, z]});
      }
      if (!cabWindshield) {
        endHeaders.push({position: [x, 3.17, 0]});
        endGlazing.push({position: [x, 2.22, 0]});
      }
    }
    kit.boxInstances(group, 'Coach end wall panels', [0.09, 2.05, 0.72], endWall, endPanels);
    kit.boxInstances(group, 'Cab end wall panels', [0.09, 2.05, 0.42], endWall, cabEndPanels);
    kit.boxInstances(group, 'Coach end wall headers', [0.09, 0.56, 2.48], endWall, endHeaders);
    kit.boxInstances(group, 'Gangway door glazing', [0.025, 1.82, 0.92], windowGlass, endGlazing);
    car.interior.add(group);
    car.interior.userData.walkthroughEnclosure = group;
  }

  function buildCabDetail(car) {
    if (!car.driving || car.interior.userData.azumaCabDetail) return;
    const kit = getCabKit(car);
    if (!kit) return;

    const originalDesk = new Set(['2.75:2b2f35', '3.05:2b2f35']);
    for (const mesh of car.interior.children) {
      if (!mesh.isMesh || mesh.geometry.type !== 'BoxGeometry') continue;
      const key = `${mesh.position.x.toFixed(2)}:${mesh.material.color?.getHexString()}`;
      if (originalDesk.has(key) || (mesh.position.x.toFixed(2) === '2.95' && mesh.material.color?.getHexString() === '0a1420')) {
        mesh.visible = false;
      }
    }

    const addBox = (name, size, position, material, rotation) => {
      const mesh = kit.mesh(kit.boxGeometry(size), material, name, position, rotation);
      car.interior.add(mesh);
      return mesh;
    };
    const addCylinder = (name, radius, height, position, material, rotation = [0, 0, 0], segments = 12) => {
      const mesh = kit.mesh(kit.cylinderGeometry(radius, height, segments), material, name, position, rotation);
      car.interior.add(mesh);
      return mesh;
    };

    const shell = kit.material('#f0efea', {roughness: 0.78});
    const shellShade = kit.material('#d9d9d5', {roughness: 0.72});
    const desk = kit.material('#45484d', {roughness: 0.65});
    const deskTop = kit.material('#5b5e63', {roughness: 0.58});
    const fascia = kit.material('#292c31', {roughness: 0.62});
    const bezel = kit.material('#171a1e', {roughness: 0.45});
    const screen = kit.material('#07121b', {roughness: 0.36, emissive: '#133247', emissiveIntensity: 0.22});
    const screenGlow = kit.material('#285067', {roughness: 0.6, emissive: '#17374c', emissiveIntensity: 0.38});
    const steel = kit.material('#b8bdc1', {roughness: 0.36, metalness: 0.55});
    const white = kit.material('#f2f1ec', {roughness: 0.4});
    const red = kit.material('#d72845', {roughness: 0.42, emissive: '#4b0713', emissiveIntensity: 0.18});
    const yellow = kit.material('#edc629', {roughness: 0.5});
    const blue = kit.material('#3189c4', {roughness: 0.42});
    const green = kit.material('#49a878', {roughness: 0.48});
    const glass = kit.material('#b9d1de', {roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.12, depthWrite: false});
    const darkGlass = kit.material('#192027', {roughness: 0.2, metalness: 0.08});

    addBox('Cab windshield glass', [0.045, 1.35, 2.34], [0.9, 3.08, 0], glass);
    addBox('Cab windshield lower sill', [0.25, 0.16, 2.56], [0.98, 2.34, 0], shellShade);
    addBox('Cab windshield header', [0.27, 0.22, 2.58], [0.98, 3.78, 0], shell);
    for (const z of [-1.23, -0.78, 0, 0.78, 1.23]) {
      addBox(`Cab windshield mullion ${z}`, [0.19, 1.42, z === -1.23 || z === 1.23 ? 0.18 : 0.035], [0.96, 3.08, z], shell);
    }
    for (const side of [-1, 1]) {
      addBox(`Cab side window ${side}`, [0.72, 1.18, 0.035], [1.55, 3.04, side * 1.23], glass);
      addBox(`Cab side pillar ${side}`, [0.48, 1.64, 0.2], [1.54, 3.06, side * 1.12], shell);
      addBox(`Cab side panel ${side}`, [0.62, 0.38, 0.22], [2.16, 2.28, side * 1.12], shellShade);
    }

    addBox('Wraparound console worktop', [1.14, 0.09, 2.62], [2.66, 2.105, 0], deskTop);
    addBox('Console lower fascia', [0.12, 0.61, 2.52], [2.95, 2.48, 0], fascia);
    addBox('Console upper brow', [0.2, 0.1, 2.48], [2.86, 2.84, 0], deskTop);
    for (const side of [-1, 1]) {
      addBox(`Console support ${side}`, [0.98, 0.76, 0.48], [2.62, 1.68, side * 0.91], desk);
      addBox(`Console wing top ${side}`, [0.78, 0.08, 0.5], [2.56, 2.15, side * 1.02], deskTop, [side * 0.11, 0, 0]);
      addBox(`Console wing face ${side}`, [0.14, 0.52, 0.48], [2.94, 2.47, side * 1.02], fascia, [0, side * 0.2, 0]);
    }

    const screenPanel = (name, z, width, height, y, glowBars = true) => {
      addBox(`${name} bezel`, [0.075, height + 0.12, width + 0.12], [3.045, y, z], bezel);
      addBox(`${name} display`, [0.025, height, width], [3.09, y, z], screen);
      if (glowBars) {
        for (let row = 0; row < 3; row++) {
          const barWidth = width * (row === 0 ? 0.62 : 0.78);
          addBox(`${name} data line ${row + 1}`, [0.012, 0.012, barWidth], [3.108, y - height * 0.28 + row * 0.085, z - width * 0.02], screenGlow);
        }
      }
    };
    screenPanel('Centre train display', 0, 0.78, 0.39, 2.53);
    screenPanel('Left cab display', -0.84, 0.43, 0.32, 2.55);
    screenPanel('Right cab display', 0.78, 0.4, 0.3, 2.57);

    const faceRotation = [0, 0, Math.PI / 2];
    const dial = (name, y, z, radius) => {
      addCylinder(`${name} bezel`, radius, 0.055, [3.085, y, z], bezel, faceRotation, 20);
      addCylinder(`${name} face`, radius * 0.72, 0.02, [3.12, y, z], steel, faceRotation, 20);
      addBox(`${name} needle`, [0.012, 0.012, radius * 1.12], [3.137, y + radius * 0.08, z], red, [0.25, 0, 0]);
    };
    dial('Main pressure gauge', 2.72, -0.53, 0.105);
    dial('Speed gauge', 2.72, -0.22, 0.105);
    dial('System gauge', 2.72, -0.83, 0.082);

    const buttonColors = [white, yellow, red, blue, green];
    const buttonRows = [
      {y: 2.72, z: [-1.12, -0.96, -0.39, -0.07, 0.39, 0.56, 0.96, 1.12]},
      {y: 2.34, z: [-1.12, -0.96, -0.75, -0.55, -0.36, 0.39, 0.57, 0.76, 0.96, 1.12]},
    ];
    let buttonIndex = 0;
    for (const row of buttonRows) {
      for (const z of row.z) {
        const color = buttonColors[(buttonIndex * 3 + Math.floor(Math.abs(z) * 5)) % buttonColors.length];
        addCylinder(`Cab control button ${++buttonIndex} socket`, 0.055, 0.035, [3.09, row.y, z], bezel, faceRotation);
        addCylinder(`Cab control button ${buttonIndex}`, 0.035, 0.045, [3.125, row.y, z], color, faceRotation);
      }
    }

    addCylinder('Emergency stop collar', 0.09, 0.04, [3.11, 2.82, 0.98], yellow, faceRotation, 16);
    addCylinder('Emergency stop', 0.062, 0.07, [3.15, 2.82, 0.98], red, faceRotation, 16);

    for (const [index, z] of [0.57, 0.9].entries()) {
      addBox(`Controller base ${index + 1}`, [0.3, 0.075, 0.26], [3.18, 2.2, z], bezel);
      addCylinder(`Controller stem ${index + 1}`, 0.035, 0.34, [3.2, 2.4, z], steel, [0, 0, -0.18], 10);
      addBox(`Controller grip ${index + 1}`, [0.13, 0.1, 0.19], [3.24, 2.58, z], white, [0, 0, -0.12]);
      addCylinder(`Handset cradle ${index + 1}`, 0.045, 0.23, [3.15, 2.35, 1.13 + index * 0.14], steel, [0, 0, Math.PI / 2], 12);
      addBox(`Handset grip ${index + 1}`, [0.12, 0.21, 0.13], [3.16, 2.51, 1.13 + index * 0.14], white, [0, 0, -0.12]);
    }

    addBox('Footwell panel', [0.08, 0.4, 1.12], [3.05, 1.57, 0], desk);
    addBox('Footwell step', [0.52, 0.14, 1.2], [3.46, 1.28, 0], deskTop);
    addBox('Foot switch housing', [0.2, 0.2, 0.2], [3.15, 1.6, 0], bezel);
    addCylinder('Foot switch', 0.07, 0.08, [3.24, 1.6, 0], yellow, faceRotation, 16);

    car.interior.userData.azumaCabDetail = true;
  }

  function coachFor(id) {
    return app.train.cars.find((car) => car.v.id === id || car.v.coach === id);
  }

  function restoreCabSeat() {
    hiddenCabSeat.forEach(({mesh, visible}) => {
      mesh.visible = visible;
    });
    hiddenCabSeat = [];
  }

  function hideCabSeat(car) {
    hiddenCabSeat = car.interior.children
      .filter((mesh) => mesh.isMesh && mesh.geometry.type === 'BufferGeometry' && Math.abs(mesh.position.x - 3.9) < 0.02)
      .map((mesh) => ({mesh, visible: mesh.visible}));
    hiddenCabSeat.forEach(({mesh}) => {
      mesh.visible = false;
    });
  }

  function restoreCoachExterior() {
    if (!hiddenCoachExterior) return;
    const {car, body, roof, interior, bodyChildren} = hiddenCoachExterior;
    car.body.visible = body;
    car.roofG.visible = roof;
    car.interior.visible = interior;
    bodyChildren.forEach(({mesh, visible}) => {
      mesh.visible = visible;
    });
    hiddenCoachExterior = null;
  }

  function enterWindowedCoach(car) {
    buildWalkthroughEnclosure(car);
    hiddenCoachExterior = {
      car,
      body: car.body.visible,
      roof: car.roofG.visible,
      interior: car.interior.visible,
      bodyChildren: car.body.children
        .filter((mesh) => mesh !== car.interior)
        .map((mesh) => ({mesh, visible: mesh.visible})),
    };
    hiddenCoachExterior.bodyChildren.forEach(({mesh}) => {
      mesh.visible = false;
    });
    car.roofG.visible = false;
    car.interior.visible = true;
  }

  function renderNavigation() {
    nav.querySelector('[data-walk-label]').textContent = activeCab
      ? `Driver cab · Coach ${activeCoach}`
      : `Coach ${activeCoach} · passenger saloon`;
    nav.querySelectorAll('[data-walk-coach]').forEach((button) => {
      button.setAttribute('aria-pressed', String(!activeCab && button.dataset.walkCoach === activeCoach));
      button.classList.toggle('active', !activeCab && button.dataset.walkCoach === activeCoach);
    });
    nav.querySelectorAll('[data-walk-cab]').forEach((button) => {
      button.setAttribute('aria-pressed', String(activeCab && button.dataset.walkCab === activeCoach));
      button.classList.toggle('active', activeCab && button.dataset.walkCab === activeCoach);
    });
  }

  function openCoach(code, cab = false) {
    const car = coachFor(code);
    if (!car) {
      console.error(`The Azuma formation has no coach ${code}.`);
      return;
    }
    if (cab && !car.driving) {
      console.error(`Coach ${car.v.coach} has no driver cab.`);
      return;
    }

    restoreCabSeat();
    restoreCoachExterior();
    if (cab) hideCabSeat(car);
    if (!active) {
      previousMode = app.ui.st.mode === 'devices' ? 'overview' : app.ui.st.mode;
      previousXray = app.view.xrayTarget;
      previousInsets = {...app.stage.inset};
      wasSimulationPaused = app.S.paused;
      if (!wasSimulationPaused) app.S.cmd.pause();
    }
    active = true;
    activeCoach = car.v.coach;
    activeCab = cab;
    enterWindowedCoach(car);

    if (app.ui.tour.running) app.ui.tour.stop();
    app.ui.tour.touch();
    app.ui.st.car = car.v.id;
    app.ui.st.devCar = car.v.id;
    app.ui.setMode('vehicles');
    app.view.xrayTarget = 0;
    app.train.setCutaway(0, car.flip ? -1 : 1);

    const centre = app.train.carCentre(car.v.id);
    const limit = car.len / 2 - 1.15;
    const cabLocalX = car.flip ? CAB_EYE_X : car.len - CAB_EYE_X;
    const cabSeat = cab ? app.train.worldOf(car.v.id, {x: cabLocalX, y: WALK_EYE_HEIGHT, z: 0}) : null;
    app.rig.enterInterior({
      x: cabSeat ? cabSeat.x + 4.5 : centre.x,
      minX: centre.x - limit,
      maxX: centre.x + limit,
    });
    if (cab) {
      const turnToCab = car.flip ? 0 : Math.PI / WALK_DRAG_RADIANS_PER_PIXEL;
      app.rig.drag(turnToCab, CAB_LOOK_DOWN_RADIANS / WALK_DRAG_RADIANS_PER_PIXEL);
    }

    root.classList.add('walkthrough-active');
    app.stage.setInsets({l: 0, r: 0, t: 0, b: 0});
    nav.hidden = false;
    renderNavigation();
  }

  function exitWalkthrough() {
    if (!active) return;
    restoreCabSeat();
    restoreCoachExterior();
    active = false;
    app.rig.setView('hero');
    app.ui.setMode(previousMode);
    app.view.xrayTarget = previousXray;
    app.train.setCutaway(previousXray, activeCoach === 'E' ? 1 : -1);
    if (previousInsets) app.stage.setInsets(previousInsets);
    if (!wasSimulationPaused) app.S.cmd.pause();
    root.classList.remove('walkthrough-active');
    nav.hidden = true;
    activeCab = false;
    app.ui.tour.touch();
  }

  function moveCoach(step) {
    const coaches = app.train.cars.map((car) => car.v.coach);
    const index = coaches.indexOf(activeCoach);
    const next = coaches[(index + step + coaches.length) % coaches.length];
    openCoach(next);
  }

  function mount() {
    root = document.querySelector('.ui');
    const rail = root?.querySelector('.rail');
    if (!root || !rail || !app?.train?.carCentre || !app?.rig?.enterInterior) {
      console.error('The Azuma walkthrough could not attach to the existing train scene.');
      return;
    }
    app.train.cars.filter((car) => car.driving).forEach(buildCabDetail);
    app.train.cars.forEach(buildWalkthroughEnclosure);
    nativeSetCutaway = app.train.setCutaway.bind(app.train);
    app.train.setCutaway = (amount, side) => {
      nativeSetCutaway(amount, side);
      if (!active) return;
      const car = coachFor(activeCoach);
      if (!car) return;
      car.body.visible = true;
      car.body.children.forEach((mesh) => {
        mesh.visible = mesh === car.interior;
      });
      car.roofG.visible = false;
      car.interior.visible = true;
    };

    const removeCatalogueEntries = () => {
      root.querySelectorAll('.panel .sec').forEach((section) => {
        const heading = section.querySelector('h3');
        if (heading?.textContent.trim().startsWith('Devices on this car')) section.remove();
      });
      root.querySelectorAll('[data-mode="devices"], [data-act="device"], [data-act="devjump"], [data-act="devjump-sys"]')
        .forEach((element) => element.remove());
    };
    removeCatalogueEntries();
    const walkButton = document.createElement('button');
    walkButton.className = 'walk-launch';
    walkButton.type = 'button';
    walkButton.title = 'Enter the selected coach and walk around';
    walkButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M7 17l2-7 3-2 3 2 2 7M9 10l-2-2 2-3 3-1 3 2M12 8v4"></path><circle cx="12" cy="3" r="1"></circle></svg><span>Walk</span>';
    rail.prepend(walkButton);

    nav = document.createElement('nav');
    nav.className = 'walk-nav';
    nav.hidden = true;
    nav.setAttribute('aria-label', 'Train walkthrough navigation');
    nav.innerHTML = `
      <div class="walk-nav-heading">
        <b data-walk-label></b>
        <div class="walk-nav-instructions" aria-label="Hướng dẫn di chuyển">
          <span><kbd>W</kbd> tiến <kbd>S</kbd> lùi</span>
          <span><kbd>A</kbd>/<kbd>D</kbd> sang ngang</span>
          <span>Kéo chuột để nhìn</span>
          <span><kbd>←</kbd>/<kbd>→</kbd> đổi toa · <kbd>Esc</kbd> thoát</span>
        </div>
      </div>
      <div class="walk-nav-controls">
        <div class="walk-coaches" aria-label="Passenger coaches">
          ${['A', 'B', 'C', 'D', 'E'].map((coach) => `<button type="button" data-walk-coach="${coach}" aria-label="Enter Coach ${coach}">${coach}</button>`).join('')}
        </div>
        <span class="walk-divider" aria-hidden="true"></span>
        <div class="walk-cabs" aria-label="Driver cabs">
          <button type="button" data-walk-cab="A">Cab A</button>
          <button type="button" data-walk-cab="E">Cab E</button>
        </div>
        <button class="walk-exit" type="button" data-walk-exit>Exit</button>
      </div>`;
    root.appendChild(nav);

    app.ui.beforeStep = () => {};
    if (app.ui.tour.running) app.ui.tour.stop();
    app.ui.tour.touch();

    const observer = new MutationObserver(() => {
      removeCatalogueEntries();
    });
    observer.observe(root, {childList: true, subtree: true});

    const canvas = document.getElementById('gl');
    let canvasPointer = null;
    canvas.addEventListener('pointerdown', (event) => {
      canvasPointer = {id: app.ui.st.car, mode: app.ui.st.mode, x: event.clientX, y: event.clientY};
    }, true);
    canvas.addEventListener('pointerup', (event) => {
      const start = canvasPointer;
      canvasPointer = null;
      if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 5) return;
      if (app.ui.st.mode !== 'vehicles' || (start.mode === 'vehicles' && start.id === app.ui.st.car)) return;
      const car = coachFor(app.ui.st.car);
      if (car) openCoach(car.v.coach);
    });

    root.addEventListener('click', (event) => {
      const target = event.target;
      if (target.closest('.hot.dev, [data-act="device"], [data-act="devjump"], [data-act="devjump-sys"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      const element = target.closest('button, [data-act="car"], .hot.car');
      if (!element) return;

      if (element.matches('[data-walk-exit]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        exitWalkthrough();
        return;
      }
      if (element.matches('[data-walk-coach]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openCoach(element.dataset.walkCoach);
        return;
      }
      if (element.matches('[data-walk-cab]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openCoach(element.dataset.walkCab, true);
        return;
      }
      if (element.matches('.walk-launch')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const selected = coachFor(app.ui.st.car) || app.train.cars[0];
        openCoach(selected.v.coach);
        return;
      }
      if (element.closest('[data-mode="devices"], [data-act="tour"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      const card = element.closest('.formation .car[data-id], [data-act="car"][data-id]');
      const hotspot = element.closest('.hot.car');
      const car = card ? coachFor(card.dataset.id) : hotspot ? coachFor(hotspot.querySelector('.d b')?.textContent.trim()) : null;
      if (car) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openCoach(car.v.coach);
      }
    }, true);

    document.addEventListener('keydown', (event) => {
      if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        exitWalkthrough();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        moveCoach(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        moveCoach(-1);
      }
    }, true);
  }

  function waitForRuntime() {
    if (window.APP?.ready) {
      app = window.APP;
      mount();
      return;
    }
    if (!window.__azumaWalkthroughWaitUntil) window.__azumaWalkthroughWaitUntil = Date.now() + 20000;
    if (Date.now() > window.__azumaWalkthroughWaitUntil) {
      console.error('Timed out waiting for the Azuma train scene.');
      return;
    }
    setTimeout(waitForRuntime, 80);
  }

  waitForRuntime();
})();
