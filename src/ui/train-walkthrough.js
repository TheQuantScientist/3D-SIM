(() => {
  const PANTOGRAPH_GLB_BASE64 = '__PANTOGRAPH_GLB_BASE64__';
  const BOGIE_GLB_BASE64 = '__BOGIE_GLB_BASE64__';
  const DELLNER_COUPLER_GLB_BASE64 = '__DELLNER_COUPLER_GLB_BASE64__';
  const ENGINE_GLB_BASE64 = '__ENGINE_GLB_BASE64__';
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
  let inspectionViewWasPaused = null;
  let inspectionViewPreviousXray = null;
  let hiddenCouplerObstructions = [];
  let hiddenDieselCoach = null;
  let previousMode = 'overview';
  let previousXray = 0;
  let previousInsets = null;
  let wasSimulationPaused = true;
  let hiddenCabSeat = [];
  let hiddenCoachExterior = null;
  let nativeSetCutaway = null;
  let coachTransition = null;

  function applyAzumaLivery(car) {
    const material = car.shell?.material;
    const uniforms = material?.userData?.u;
    if (!uniforms || typeof material.onBeforeCompile !== 'function') {
      console.error('The Azuma exterior livery shader is unavailable.');
      return;
    }

    const colors = {
      cWhite: '#edf0f2',
      cPurple: '#e3e5e7',
      cPurpleDk: '#b51f30',
      cPurpleCab: '#a0182c',
      cAmber: '#edbd24',
      cSafetyYellow: '#f3c51a',
      cRoof: '#d4d8db',
      cDoor: '#d9dde1',
    };
    for (const [name, color] of Object.entries(colors)) {
      const uniform = uniforms[name];
      if (!uniform?.value?.isColor) {
        console.error(`The Azuma exterior livery is missing its ${name} color uniform.`);
        return;
      }
      uniform.value.set(color);
    }

    if (!material.userData.azumaRedBandPatched) {
      const originalCompile = material.onBeforeCompile;
      material.onBeforeCompile = function (shader, renderer) {
        originalCompile(shader, renderer);
        const bandColor = 'col = mix(col, cPurple, band);';
        const bandStart = 'float bandU0 = drv > 0.5 ? 6.9 : -1.0;';
        const bandRange = 'float band = aaf(max(2.0 - y, y - 2.82)) * aaf(bandU0 - u);';
        const lowerBody = 'col = mix(col, cPurpleDk, aaf(1.03 - y));';
        const roofLine = 'col = mix(col, cAmber, aaf(abs(y - 3.262) - 0.013) * (1.0 - roofM));';
        if (
          !shader.fragmentShader.includes(bandColor)
          || !shader.fragmentShader.includes(bandStart)
          || !shader.fragmentShader.includes(bandRange)
          || !shader.fragmentShader.includes(lowerBody)
          || !shader.fragmentShader.includes(roofLine)
        ) {
          console.error('The Azuma exterior livery shader no longer matches the expected color zones.');
          return;
        }
        shader.fragmentShader = shader.fragmentShader
          .replace(bandColor, 'col = mix(col, cPurpleDk, band);')
          .replace(bandStart, 'float bandU0 = drv > 0.5 ? 6.9 : 0.0;')
          .replace(bandRange, 'float band = aaf(max(2.04 - y, y - 2.78)) * aaf(bandU0 - u);')
          .replace(lowerBody, 'col = mix(col, cWhite, aaf(1.03 - y));')
          .replace(roofLine, 'col = mix(col, cWhite, aaf(abs(y - 3.262) - 0.013) * (1.0 - roofM));');
      };
      const originalProgramCacheKey = material.customProgramCacheKey.bind(material);
      material.customProgramCacheKey = () => `${originalProgramCacheKey()}:azuma-center-red-band`;
      material.userData.azumaRedBandPatched = true;
      material.needsUpdate = true;
    }
  }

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
    const Vector3 = cylinder.position.constructor;
    const Geometry = box.geometry.constructor;
    const BufferAttribute = box.geometry.attributes.position.constructor;
    const instancedSample = car.interior.children.find((child) => child.isInstancedMesh);
    if (!instancedSample) {
      console.error('The existing train interior does not expose reusable instanced geometry.');
      return null;
    }
    const InstancedMesh = instancedSample.constructor;
    const Dummy = car.interior.constructor;
    const geometries = new Map();
    const materials = new Map();
    const roundedGeometry = (size, radius = 0.04, segments = 5) => {
      const key = `${size.join(',')}:${radius}:${segments}`;
      if (geometries.has(`rounded:${key}`)) return geometries.get(`rounded:${key}`);
      const half = size.map((value) => value / 2);
      const positions = [];
      const indices = [];
      const faces = [
        {axis: 0, sign: 1, u: 1, v: 2},
        {axis: 0, sign: -1, u: 2, v: 1},
        {axis: 1, sign: 1, u: 2, v: 0},
        {axis: 1, sign: -1, u: 0, v: 2},
        {axis: 2, sign: 1, u: 0, v: 1},
        {axis: 2, sign: -1, u: 1, v: 0},
      ];
      for (const {axis, sign, u, v} of faces) {
        const offset = positions.length / 3;
        for (let i = 0; i <= segments; i++) {
          for (let j = 0; j <= segments; j++) {
            const point = [0, 0, 0];
            point[axis] = sign * half[axis];
            point[u] = -half[u] + (2 * half[u] * i) / segments;
            point[v] = -half[v] + (2 * half[v] * j) / segments;
            const inner = point.map((value, k) =>
              Math.max(-half[k] + radius, Math.min(half[k] - radius, value)),
            );
            const delta = point.map((value, k) => value - inner[k]);
            const length = Math.hypot(...delta) || 1;
            positions.push(...inner.map((value, k) => value + (delta[k] / length) * radius));
          }
        }
        for (let i = 0; i < segments; i++) {
          for (let j = 0; j < segments; j++) {
            const a = offset + i * (segments + 1) + j;
            const b = a + segments + 1;
            const c = a + 1;
            const d = b + 1;
            indices.push(a, b, c, b, d, c);
          }
        }
      }
      const geometry = new Geometry();
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      geometries.set(`rounded:${key}`, geometry);
      return geometry;
    };
    cabKit = {
      Vector3,
      roundedBoxGeometry: roundedGeometry,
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
      boxInstances(group, name, size, material, placements, tags = null) {
        if (!placements.length) return null;
        const mesh = new InstancedMesh(this.boxGeometry(size), material, placements.length);
        const dummy = new Dummy();
        mesh.name = name;
        if (tags) mesh.userData.tags = tags;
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
        return mesh;
      },
      cylinderInstances(group, name, radius, height, material, placements, segments = 12, tags = null) {
        if (!placements.length) return null;
        const mesh = new InstancedMesh(this.cylinderGeometry(radius, height, segments), material, placements.length);
        const dummy = new Dummy();
        mesh.name = name;
        if (tags) mesh.userData.tags = tags;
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
        return mesh;
      },
      material(color, options = {}) {
        const key = `${color}:${JSON.stringify(options)}`;
        if (!materials.has(key)) materials.set(key, new Material({color, roughness: 0.55, ...options}));
        return materials.get(key);
      },
    };
    return cabKit;
  }

  function hardwareBox(kit, parent, name, size, position, material, tag) {
    const mesh = kit.mesh(kit.boxGeometry(size), material, name, position);
    mesh.userData.tags = [tag];
    parent.add(mesh);
    return mesh;
  }

  function hardwareBoxInstances(kit, parent, name, size, placements, material, tag) {
    return kit.boxInstances(parent, name, size, material, placements, [tag]);
  }

  function hardwareCylinderInstances(kit, parent, name, radius, height, placements, material, segments, tag) {
    return kit.cylinderInstances(parent, name, radius, height, material, placements, segments, [tag]);
  }

  function buildPassengerSeatDetail(car, kit) {
    if (car.interior.userData.azumaPassengerSeatDetail) return;

    const upholstery = kit.material('#8d1d32', {roughness: 0.82});
    const upholsteryLight = kit.material('#a62b42', {roughness: 0.78});
    const upholsteryDark = kit.material('#641321', {roughness: 0.82});
    const shell = kit.material('#252a30', {roughness: 0.55, metalness: 0.08});
    const frame = kit.material('#515960', {roughness: 0.48, metalness: 0.44});

    const candidates = car.interior.children.filter((mesh) => {
      if (!mesh.isInstancedMesh || !mesh.instanceMatrix || mesh.count < 5) return false;
      if (mesh.geometry?.type !== 'BufferGeometry') return false;
      mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox;
      return bounds &&
        bounds.max.y - bounds.min.y > 0.65 &&
        bounds.max.x - bounds.min.x < 0.9 &&
        bounds.max.z - bounds.min.z < 0.8;
    });

    const matrices = new Map();
    for (const mesh of candidates) {
      const source = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i++) {
        const values = Array.from(source.slice(i * 16, i * 16 + 16));
        const key = `${values[12].toFixed(3)},${values[13].toFixed(3)},${values[14].toFixed(3)}`;
        if (!matrices.has(key)) matrices.set(key, values);
      }
      mesh.visible = false;
    }
    if (!matrices.size) {
      console.error(`Coach ${car.v.coach} has no passenger seat transforms to rebuild.`);
      return;
    }

    const seats = [...matrices.values()];
    const addSeatPart = (name, dimensions, radius, material, position, rotation = [0, 0, 0]) => {
      const geometry = kit.roundedBoxGeometry(dimensions, radius);
      const mesh = new (candidates[0].constructor)(geometry, material, seats.length);
      mesh.name = name;
      mesh.userData.tags = ['seat'];
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const matrix = new candidates[0].matrix.constructor();
      const dummy = new DummyObject();
      const offset = new kit.Vector3();
      const localRotation = new dummy.rotation.constructor(...rotation);
      const localQuaternion = new dummy.quaternion.constructor().setFromEuler(localRotation);
      seats.forEach((values, index) => {
        matrix.fromArray(values);
        dummy.position.setFromMatrixPosition(matrix);
        dummy.quaternion.setFromRotationMatrix(matrix);
        offset.set(...position).applyQuaternion(dummy.quaternion);
        dummy.position.add(offset);
        dummy.quaternion.multiply(localQuaternion);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      car.interior.add(mesh);
    };

    const DummyObject = car.interior.constructor;
    addSeatPart('Seat cushions · rolled front edge', [0.56, 0.17, 0.45], 0.075, upholstery, [0.02, 0.44, 0]);
    addSeatPart('Seat cushion piping', [0.55, 0.055, 0.11], 0.045, upholsteryLight, [0.22, 0.40, 0]);
    addSeatPart('Sculpted upholstered backrests', [0.15, 0.78, 0.52], 0.065, upholstery, [-0.19, 0.84, 0], [0, 0, -0.10]);
    addSeatPart('Widened upper backrest panels', [0.12, 0.42, 0.50], 0.06, upholsteryLight, [-0.20, 1.13, 0], [0, 0, -0.08]);
    addSeatPart('Raised headrests', [0.20, 0.30, 0.56], 0.085, upholstery, [-0.20, 1.34, 0], [0, 0, -0.08]);
    addSeatPart('Headrest side wings', [0.20, 0.35, 0.13], 0.06, upholstery, [-0.18, 1.30, -0.22], [0, 0, -0.08]);
    addSeatPart('Headrest side wings', [0.20, 0.35, 0.13], 0.06, upholstery, [-0.18, 1.30, 0.22], [0, 0, -0.08]);
    addSeatPart('Lumbar upholstery panels', [0.025, 0.22, 0.40], 0.04, upholsteryDark, [-0.105, 0.65, 0]);
    for (let seam = 0; seam < 3; seam++) {
      addSeatPart('Horizontal backrest trim', [0.012, 0.012, 0.34], 0.005, upholsteryLight, [-0.112, 0.91 - seam * 0.12, 0]);
    }
    addSeatPart('Seat shell side bolsters', [0.40, 0.48, 0.10], 0.04, shell, [-0.01, 0.38, -0.25]);
    addSeatPart('Seat shell side bolsters', [0.40, 0.48, 0.10], 0.04, shell, [-0.01, 0.38, 0.25]);
    addSeatPart('Armrest supports', [0.09, 0.30, 0.08], 0.035, shell, [0.04, 0.58, -0.36]);
    addSeatPart('Armrest supports', [0.09, 0.30, 0.08], 0.035, shell, [0.04, 0.58, 0.36]);
    addSeatPart('Soft rounded armrests', [0.50, 0.11, 0.16], 0.05, shell, [0.03, 0.73, -0.38], [0, 0, -0.035]);
    addSeatPart('Soft rounded armrests', [0.50, 0.11, 0.16], 0.05, shell, [0.03, 0.73, 0.38], [0, 0, 0.035]);
    addSeatPart('Seat pedestals', [0.10, 0.34, 0.28], 0.035, frame, [0.02, 0.18, 0]);
    addSeatPart('Seat mounting feet', [0.46, 0.07, 0.38], 0.03, frame, [0.05, 0.04, 0]);

    car.interior.userData.azumaPassengerSeatDetail = true;
  }

  function hardwareCylinder(kit, parent, name, radius, height, position, material, axis, tag, segments = 14) {
    const mesh = kit.mesh(kit.cylinderGeometry(radius, height, segments), material, name, position);
    mesh.quaternion.setFromUnitVectors(
      new kit.Vector3(0, 1, 0),
      new kit.Vector3(...axis).normalize(),
    );
    mesh.userData.tags = [tag];
    parent.add(mesh);
    return mesh;
  }

  function hardwareRod(kit, parent, name, from, to, radius, material, tag) {
    const start = new kit.Vector3(...from);
    const delta = new kit.Vector3(...to).sub(start);
    const length = delta.length();
    if (length < 0.001) return null;
    const mesh = kit.mesh(
      kit.cylinderGeometry(radius, 1, 10),
      material,
      name,
      start.clone().addScaledVector(delta, 0.5).toArray(),
    );
    mesh.quaternion.setFromUnitVectors(new kit.Vector3(0, 1, 0), delta.normalize());
    mesh.scale.y = length;
    mesh.userData.tags = [tag];
    parent.add(mesh);
    return mesh;
  }

  function buildDetailedBogie(bogie, kit, material) {
    const group = bogie.group;
    if (group.userData.azumaMechanicalDetail) return;

    hardwareBox(kit, group, 'Bogie bolster plate — schematic', [0.72, 0.12, 1.8], [0, 1.08, 0], material.bogie, 'bogie');
    const axleboxHousings = [];
    const bearingCovers = [];
    const liftingPlates = [];
    const temperatureSensors = [];
    const airSpringRibs = [];
    for (const side of [-1, 1]) {
      for (const axleX of [-1.35, 1.35]) {
        axleboxHousings.push({position: [axleX, 0.48, side * 0.99]});
        bearingCovers.push({position: [axleX, 0.48, side * 1.17], rotation: [Math.PI / 2, 0, 0]});
        liftingPlates.push({position: [axleX, 0.68, side * 0.96]});
        temperatureSensors.push({position: [axleX + 0.25, 0.64, side * 1.12]});
      }

      for (const y of [0.89, 0.94, 0.99, 1.04]) {
        airSpringRibs.push({position: [0, y, side]});
      }

      hardwareRod(kit, group, 'Yaw damper', [-0.28, 0.76, side * 0.78], [-0.98, 0.73, side * 1.12], 0.05, material.brightSteel, 'bogie');
      hardwareRod(kit, group, 'Yaw damper', [0.28, 0.76, side * 0.78], [0.98, 0.73, side * 1.12], 0.05, material.brightSteel, 'bogie');
      hardwareRod(kit, group, 'Anti-roll bar arm', [-0.82, 0.35, side * 0.82], [-0.82, 0.55, side * 0.98], 0.035, material.steel, 'bogie');
    }

    hardwareBoxInstances(kit, group, 'Bogie axlebox housings', [0.4, 0.3, 0.3], axleboxHousings, material.bogie, 'bogie');
    hardwareCylinderInstances(kit, group, 'Axlebox bearing covers', 0.135, 0.07, bearingCovers, material.brightSteel, 18, 'bogie');
    hardwareBoxInstances(kit, group, 'Bogie lifting plates', [0.2, 0.07, 0.28], liftingPlates, material.steel, 'bogie');
    hardwareBoxInstances(kit, group, 'Wheel bearing temperature sensors', [0.14, 0.13, 0.12], temperatureSensors, material.sensor, 'bogie');
    hardwareCylinderInstances(kit, group, 'Secondary air spring ribs', 0.315, 0.025, airSpringRibs, material.brightSteel, 20, 'bogie');
    hardwareRod(kit, group, 'Anti-roll bar cross-shaft', [-0.82, 0.35, -0.82], [-0.82, 0.35, 0.82], 0.035, material.steel, 'bogie');
    group.userData.azumaMechanicalDetail = true;
  }

  function buildRealisticBogie(bogie, kit, material) {
    const group = bogie.group;

    if (group.userData.azumaRealisticBogie) return;

    group.userData.azumaRealisticBogie = true;

    const originalChildren = [...group.children];

    loadBogieGlb()
      .then((scene) => {
        const model = scene.clone(true);
        model.traverse((object) => {
          if (!object.isMesh) return;

          console.log('Bogie mesh:', object.name);
        });
        model.name = 'Realistic Bogie GLB';

        // Cần hiệu chỉnh theo kích thước thực tế của file GLB.
        model.scale.set(4, 4, 4);
        model.rotation.set(0, 0, 0);
        const wheelsetPivots = ['pivot_wheelset_01', 'pivot_wheelset_02'].map((name) =>
          model.getObjectByName(name),
        );
        if (wheelsetPivots.some((pivot) => !pivot)) {
          console.error(`Bogie GLB for coach ${bogie.car?.v?.coach ?? 'unknown'} is missing wheelset pivots.`);
          group.userData.azumaRealisticBogie = false;
          return;
        }
        model.traverse((object) => {
          if (!object.isMesh) return;

          const name = object.name.toLowerCase();

          let color = '#282a2b';

          if (/wheel|axle|bearing|tripo_part_(2|3|12|20)/i.test(name)) {
            color = '#343a40';
          } else if (/spring|suspension|damper/i.test(name)) {
            color = '#62696d';
          } else if (/brake|disc/i.test(name)) {
            color = '#3a3d3f';
          } else if (/frame|chassis|bogie/i.test(name)) {
            color = '#16181a';
          }

          object.material = kit.material(color, {
            metalness: 0.12,
            roughness: 0.82,
            side: 2
          });

          object.castShadow = true;
          object.receiveShadow = true;
        });

        group.add(model);
        group.userData.azumaWheelsetPivots = wheelsetPivots;
        const axleRotation = bogie.axles?.[0]?.rotation?.z;
        if (Number.isFinite(axleRotation)) {
          wheelsetPivots.forEach((pivot) => {
            pivot.rotation.z = axleRotation;
          });
        }

        // Chỉ ẩn Bogie cũ sau khi model mới load thành công.
        originalChildren.forEach((child) => {
          child.visible = false;
        });
      })
      .catch((error) => {
        console.error('Bogie GLB loading failed:', error);
        group.userData.azumaRealisticBogie = false;
      });
  }

  function bindRealisticBogieWheelAnimation() {
    const train = app.train;
    if (train.update.azumaRealisticWheelSync) return;

    const update = train.update;
    const updateWithWheelSync = function (...args) {
      const result = update.apply(this, args);
      train.cars.forEach((car) => {
        car.bogies.forEach((bogie) => {
          const pivots = bogie.group.userData.azumaWheelsetPivots;
          if (!pivots) return;

          const axleRotation = bogie.axles?.[0]?.rotation?.z;
          if (!Number.isFinite(axleRotation)) {
            if (!bogie.group.userData.azumaWheelAxisErrorReported) {
              console.error(`Bogie wheel rotation is unavailable for coach ${car.v.coach}.`);
              bogie.group.userData.azumaWheelAxisErrorReported = true;
            }
            return;
          }

          pivots.forEach((pivot) => {
            pivot.rotation.z = axleRotation;
          });
        });
      });
      return result;
    };

    updateWithWheelSync.azumaRealisticWheelSync = true;
    train.update = updateWithWheelSync;
  }

  function buildDetailedEngine(car, kit, material, powerpackGroup) {
    if (powerpackGroup.userData.azumaEngineGlb) return powerpackGroup.userData.azumaEngineGlb;

    const proceduralNames = [
      'V12 diesel engine crankcase',
      'Diesel oil sump',
      'Cylinder bank cover',
      'Diesel cylinder heads',
      'Diesel intake plenum',
    ];
    const proceduralEngine = powerpackGroup.children.filter((child) =>
      proceduralNames.some((name) => child.name?.includes(name)),
    );
    const setProceduralVisible = (visible) => {
      proceduralEngine.forEach((child) => {
        child.visible = visible;
      });
    };

    const glbGroup = new car.root.constructor();
    glbGroup.name = 'MTU 12V1600 R-family engine — Tripo GLB';
    glbGroup.position.set(-0.78, 0.38, 0);
    glbGroup.userData.tags = ['gu', 'engine', 'mtu'];
    powerpackGroup.add(glbGroup);
    powerpackGroup.userData.azumaEngineGlb = glbGroup;

    loadEngineGlb().then((scene) => {
      const model = scene.clone(true);
      model.name = 'MTU 12V1600 engine — Tripo realistic exterior';
      const tintEngineMaterial = (sourceMaterial) => {
        const tintedMaterial = sourceMaterial.clone();
        const engineMetal = material.pantographArm;
        if (tintedMaterial.color) tintedMaterial.color.copy(engineMetal.color);
        tintedMaterial.roughness = engineMetal.roughness;
        tintedMaterial.metalness = engineMetal.metalness;
        return tintedMaterial;
      };

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      model.updateMatrixWorld(true);
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        object.userData.tags = [...(object.userData.tags || []), 'engine'];
        object.material = Array.isArray(object.material)
          ? object.material.map(tintEngineMaterial)
          : tintEngineMaterial(object.material);
        object.geometry.computeBoundingBox();
        const bounds = object.geometry.boundingBox;
        if (!bounds) return;
        const points = [
          [bounds.min.x, bounds.min.y, bounds.min.z],
          [bounds.max.x, bounds.min.y, bounds.min.z],
          [bounds.min.x, bounds.max.y, bounds.min.z],
          [bounds.max.x, bounds.max.y, bounds.min.z],
          [bounds.min.x, bounds.min.y, bounds.max.z],
          [bounds.max.x, bounds.min.y, bounds.max.z],
          [bounds.min.x, bounds.max.y, bounds.max.z],
          [bounds.max.x, bounds.max.y, bounds.max.z],
        ];
        points.forEach(([x, y, z]) => {
          const p = new kit.Vector3(x, y, z).applyMatrix4(object.matrixWorld);
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
          minZ = Math.min(minZ, p.z);
          maxZ = Math.max(maxZ, p.z);
        });
      });

      const rawSize = {
        x: maxX - minX,
        y: maxY - minY,
        z: maxZ - minZ,
      };
      const targetSize = {x: 1.871, y: 1.327, z: 1.228};
      if (![rawSize.x, rawSize.y, rawSize.z].every((value) => Number.isFinite(value) && value > 0)) {
        throw new Error('The engine GLB has no measurable mesh bounds.');
      }

      const scale = {
        x: targetSize.x / rawSize.x,
        y: targetSize.y / rawSize.y,
        z: targetSize.z / rawSize.z,
      };
      model.scale.set(scale.x, scale.y, scale.z);
      model.position.set(
        -((minX + maxX) * 0.5) * scale.x,
        -(minY * scale.y),
        -((minZ + maxZ) * 0.5) * scale.z,
      );
      glbGroup.add(model);
      setProceduralVisible(false);
      glbGroup.userData.loadedSize = targetSize;
      glbGroup.userData.sourceSize = rawSize;
      console.info('Loaded the realistic 12V1600 engine GLB.', {rawSize, targetSize});
    }).catch((error) => {
      console.error('The realistic 12V1600 engine GLB could not be loaded.', error);
      glbGroup.removeFromParent();
      powerpackGroup.userData.azumaEngineGlb = null;
      setProceduralVisible(true);
    });

    return glbGroup;
  }

  function buildDieselPowerpack(car, kit, material) {
    if (car.under.userData.azumaDieselPowerpack) return;
    const envelope = car.under.children.find(
      (child) => child.isMesh && child.userData.tags?.includes('gu') && child.geometry.type === 'BoxGeometry',
    );
    if (!envelope) {
      console.error(`Coach ${car.v.coach} has no generator-unit envelope to replace.`);
      return;
    }

    envelope.visible = false;
    const group = new car.root.constructor();
    group.name = 'Underframe diesel generator unit — reference-based schematic';
    group.position.x = envelope.position.x;
    group.userData.tags = ['gu', 'power'];
    car.under.add(group);

    hardwareBox(kit, group, 'Powerpack mounting frame', [5.45, 0.12, 1.72], [0, 0.24, 0], material.frame, 'gu');
    const mounts = [];
    for (const x of [-2.25, -1.15, 1.15, 2.25]) {
      for (const z of [-0.62, 0.62]) {
        mounts.push({position: [x, 0.37, z]});
      }
    }
    hardwareCylinderInstances(kit, group, 'Vibration isolation mounts', 0.095, 0.16, mounts, material.rubber, 12, 'gu');

    hardwareBox(kit, group, 'V12 diesel engine crankcase — schematic', [2.65, 0.54, 1.02], [-0.78, 0.6, 0], material.casing, 'gu');
    hardwareBox(kit, group, 'Diesel oil sump', [2.42, 0.15, 1.08], [-0.78, 0.27, 0], material.frame, 'gu');
    const cylinderHeads = [];
    for (const side of [-1, 1]) {
      hardwareBox(kit, group, 'Cylinder bank cover', [2.42, 0.16, 0.38], [-0.78, 0.88, side * 0.28], material.casing, 'gu');
      for (let cylinderIndex = 0; cylinderIndex < 6; cylinderIndex++) {
        cylinderHeads.push({position: [-1.82 + cylinderIndex * 0.4, 0.98, side * 0.28]});
      }
    }
    hardwareCylinderInstances(kit, group, 'Diesel cylinder heads', 0.09, 0.08, cylinderHeads, material.brightSteel, 12, 'gu');
    hardwareBox(kit, group, 'Diesel intake plenum', [2.12, 0.07, 0.24], [-0.78, 0.96, 0], material.steel, 'gu');
    buildDetailedEngine(car, kit, material, group);

    hardwareBox(kit, group, 'Generator housing', [1.2, 0.62, 0.9], [1.7, 0.62, 0], material.casing, 'gu');
    hardwareCylinder(kit, group, 'Generator rotor casing', 0.29, 1.08, [1.7, 0.62, 0], material.brightSteel, [1, 0, 0], 'gu', 20);
    const generatorFins = [];
    for (let fin = 0; fin < 8; fin++) {
      generatorFins.push({position: [1.2 + fin * 0.14, 0.62, 0]});
    }
    hardwareBoxInstances(kit, group, 'Generator cooling fins', [0.035, 0.46, 0.92], generatorFins, material.frame, 'gu');

    hardwareBox(kit, group, 'Radiator core', [0.64, 0.68, 0.32], [-2.48, 0.62, 0.56], material.casing, 'gu');
    const radiatorFins = [];
    for (let fin = 0; fin < 8; fin++) {
      radiatorFins.push({position: [-2.75 + fin * 0.075, 0.62, 0.75]});
    }
    hardwareBoxInstances(kit, group, 'Radiator fins', [0.035, 0.58, 0.07], radiatorFins, material.brightSteel, 'gu');
    hardwareCylinder(kit, group, 'Radiator fan hub', 0.22, 0.08, [-2.48, 0.62, 0.79], material.frame, [0, 0, 1], 'gu', 18);
    const fanBlades = [];
    for (let blade = 0; blade < 4; blade++) {
      fanBlades.push({position: [-2.48, 0.62, 0.84], rotation: [0, 0, (blade * Math.PI) / 2]});
    }
    hardwareBoxInstances(kit, group, 'Radiator fan blades', [0.09, 0.3, 0.04], fanBlades, material.steel, 'gu');

    hardwareBox(kit, group, 'Diesel fuel tank — capacity schematic', [1.18, 0.36, 0.72], [-2.42, 0.38, -0.52], material.casing, 'gu');
    const tankStraps = [];
    for (const z of [-0.87, -0.17]) {
      tankStraps.push({position: [-2.42, 0.4, z]});
    }
    hardwareBoxInstances(kit, group, 'Fuel tank retaining straps', [0.07, 0.44, 0.08], tankStraps, material.steel, 'gu');

    hardwareBox(kit, group, 'Power control cabinet', [0.82, 0.62, 0.4], [2.32, 0.62, -0.54], material.frame, 'gu');
    const cabinetVents = [];
    for (let vent = 0; vent < 6; vent++) {
      cabinetVents.push({position: [2.32, 0.42 + vent * 0.065, -0.76]});
    }
    hardwareBoxInstances(kit, group, 'Cabinet ventilation louvres', [0.58, 0.025, 0.04], cabinetVents, material.brightSteel, 'gu');

    hardwareCylinder(kit, group, 'Exhaust silencer', 0.14, 1.12, [0.38, 0.82, 0.58], material.steel, [1, 0, 0], 'gu', 18);
    hardwareRod(kit, group, 'Diesel exhaust pipe', [-1.9, 0.88, 0.52], [-1.55, 0.96, 0.52], 0.035, material.steel, 'gu');
    hardwareRod(kit, group, 'Diesel exhaust pipe', [-1.55, 0.96, 0.52], [-0.4, 0.96, 0.52], 0.035, material.steel, 'gu');
    hardwareRod(kit, group, 'Diesel exhaust pipe', [-0.4, 0.96, 0.52], [-0.05, 0.82, 0.58], 0.035, material.steel, 'gu');
    hardwareRod(kit, group, 'Diesel fuel line', [-2.05, 0.55, -0.52], [-1.5, 0.5, -0.42], 0.025, material.fuel, 'gu');
    hardwareRod(kit, group, 'Diesel fuel line', [-1.5, 0.5, -0.42], [-0.4, 0.5, -0.42], 0.025, material.fuel, 'gu');
    hardwareRod(kit, group, 'Diesel fuel line', [-0.4, 0.5, -0.42], [-0.2, 0.78, -0.34], 0.025, material.fuel, 'gu');
    car.under.userData.azumaDieselPowerpack = group;
  }

  function getWorldBounds(root, kit) {
    root.updateWorldMatrix(true, true);
    const bounds = {
      min: [Infinity, Infinity, Infinity],
      max: [-Infinity, -Infinity, -Infinity],
    };
    const point = new kit.Vector3();
    root.traverse((object) => {
      if (!object.isMesh || !object.geometry) return;
      object.geometry.computeBoundingBox();
      const box = object.geometry.boundingBox;
      if (!box) return;
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            point.set(x, y, z).applyMatrix4(object.matrixWorld);
            const values = [point.x, point.y, point.z];
            for (let axis = 0; axis < 3; axis++) {
              bounds.min[axis] = Math.min(bounds.min[axis], values[axis]);
              bounds.max[axis] = Math.max(bounds.max[axis], values[axis]);
            }
          }
        }
      }
    });
    if (bounds.min.some((value) => !Number.isFinite(value))) {
      throw new Error(`Object ${root.name || '(unnamed)'} has no measurable mesh geometry.`);
    }
    return bounds;
  }

  function getShellEndProfile(shell, endX, kit) {
    shell.updateWorldMatrix(true, true);
    let nearestDistance = Infinity;
    let bottomY = Infinity;
    let topY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const point = new kit.Vector3();

    shell.traverse((object) => {
      if (!object.isMesh || !object.geometry?.attributes?.position) return;
      const positions = object.geometry.attributes.position;
      for (let index = 0; index < positions.count; index++) {
        point.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld);
        const distance = Math.abs(point.x - endX);
        if (distance < nearestDistance - 1e-7) {
          nearestDistance = distance;
          bottomY = point.y;
          topY = point.y;
          minZ = point.z;
          maxZ = point.z;
        } else if (Math.abs(distance - nearestDistance) <= 1e-7) {
          bottomY = Math.min(bottomY, point.y);
          topY = Math.max(topY, point.y);
          minZ = Math.min(minZ, point.z);
          maxZ = Math.max(maxZ, point.z);
        }
      }
    });

    if (![nearestDistance, bottomY, topY, minZ, maxZ].every(Number.isFinite)) {
      throw new Error(`Could not measure the coach shell connection end at x=${endX}.`);
    }
    return {bottomY, topY, centerZ: (minZ + maxZ) / 2, width: maxZ - minZ};
  }

  function setGroupWorldPose(parent, group, position, yaw, kit) {
    parent.updateWorldMatrix(true, false);
    group.position.copy(position);
    parent.worldToLocal(group.position);

    const parentRotation = new group.quaternion.constructor();
    parent.getWorldQuaternion(parentRotation);
    const worldRotation = new group.quaternion.constructor()
      .setFromAxisAngle(new kit.Vector3(0, 1, 0), yaw);
    group.quaternion.copy(parentRotation.invert().multiply(worldRotation));
  }

  function getIntercarCouplerPlacements(cars, kit) {
    const coaches = cars.map((car) => {
      if (!car.shell?.isObject3D) {
        throw new Error(`Coach ${car.v.coach} has no measurable outer shell for coupler placement.`);
      }
      const bounds = getWorldBounds(car.shell, kit);
      return {
        car,
        bounds,
        centerX: (bounds.min[0] + bounds.max[0]) / 2,
      };
    }).sort((a, b) => a.centerX - b.centerX);

    const placements = [];
    for (let index = 0; index < coaches.length - 1; index++) {
      const left = coaches[index];
      const right = coaches[index + 1];
      const leftEndX = left.bounds.max[0];
      const rightEndX = right.bounds.min[0];
      const gapLength = rightEndX - leftEndX;
      if (!Number.isFinite(gapLength) || gapLength <= 0) {
        console.error(`Coach shells ${left.car.v.coach} and ${right.car.v.coach} overlap; skipping their Dellner coupler.`);
        continue;
      }

      const leftProfile = getShellEndProfile(left.car.shell, leftEndX, kit);
      const rightProfile = getShellEndProfile(right.car.shell, rightEndX, kit);
      const centerX = (leftEndX + rightEndX) / 2;
      const centerZ = (leftProfile.centerZ + rightProfile.centerZ) / 2;
      const bottomY = Math.max(leftProfile.bottomY, rightProfile.bottomY);
      const topY = Math.min(leftProfile.topY, rightProfile.topY);
      if (topY <= bottomY) {
        console.error(`Coach shells ${left.car.v.coach} and ${right.car.v.coach} have no shared vertical coupler area.`);
        continue;
      }
      const yaw = left.centerX < right.centerX ? Math.PI : 0;
      const couplerHeight = bottomY + (topY - bottomY) * 0.2;

      placements.push({
        carrier: right.car,
        leftCarrier: left.car,
        leftEndX,
        rightEndX,
        centerX,
        centerY: couplerHeight,
        centerZ,
        bottomY,
        topY,
        connectionWidth: Math.min(leftProfile.width, rightProfile.width),
        gapLength,
        yaw,
      });
    }
    return placements;
  }

  function buildCouplerEndShield(car, placement, worldX, side, kit, material) {
    const shield = new car.root.constructor();
    shield.name = `Dellner coach-end shield — ${side}`;
    shield.visible = false;
    const plateWidth = placement.connectionWidth - 0.12;
    const frameBottom = placement.bottomY + 0.04;
    const frameTop = placement.topY - 0.04;
    const plateCenterY = (frameBottom + frameTop) / 2;
    const plateHeight = frameTop - frameBottom;
    const openingHeight = Math.min(
      0.72,
      plateHeight * 0.45,
      2 * (placement.centerY - frameBottom - 0.05),
    );
    const openingWidth = Math.min(0.5, plateWidth * 0.45);
    if (plateWidth <= 0.05 || plateHeight <= 0.05 || openingHeight <= 0.05 || openingWidth <= 0.05) {
      console.error(`Invalid Dellner shield dimensions for coach ${car.v.coach}.`);
      return null;
    }

    const openingBottom = placement.centerY - openingHeight / 2;
    const openingTop = placement.centerY + openingHeight / 2;
    const bottomHeight = openingBottom - frameBottom;
    const topHeight = frameTop - openingTop;
    const sideWidth = (plateWidth - openingWidth) / 2;
    const addPanel = (name, height, width, y, z) => {
      if (height <= 0.02 || width <= 0.02) return;
      hardwareBox(
        kit,
        shield,
        name,
        [0.06, height, width],
        [0, y - plateCenterY, z],
        material.couplerShield,
        'coupler',
      );
    };

    addPanel('Lower Dellner shield panel', bottomHeight, plateWidth, (frameBottom + openingBottom) / 2, 0);
    addPanel('Upper Dellner shield panel', topHeight, plateWidth, (openingTop + frameTop) / 2, 0);
    addPanel('Left Dellner shield panel', openingHeight, sideWidth, placement.centerY, -(openingWidth + sideWidth) / 2);
    addPanel('Right Dellner shield panel', openingHeight, sideWidth, placement.centerY, (openingWidth + sideWidth) / 2);
    hardwareBox(
      kit,
      shield,
      'Dellner shield sealed center panel',
      [0.06, openingHeight, openingWidth],
      [0, placement.centerY - plateCenterY, -0.42],
      material.couplerShield,
      'coupler',
    );

    const seal = 0.055;
    hardwareBox(
      kit,
      shield,
      'Dellner rubber pass-through seal',
      [0.08, openingHeight, seal],
      [0, placement.centerY - plateCenterY, -(openingWidth / 2 - seal / 2)],
      material.rubber,
      'coupler',
    );
    hardwareBox(
      kit,
      shield,
      'Dellner rubber pass-through seal',
      [0.08, openingHeight, seal],
      [0, placement.centerY - plateCenterY, openingWidth / 2 - seal / 2],
      material.rubber,
      'coupler',
    );
    hardwareBox(
      kit,
      shield,
      'Dellner rubber pass-through seal',
      [0.08, seal, openingWidth],
      [0, placement.centerY - plateCenterY - (openingHeight / 2 - seal / 2), 0],
      material.rubber,
      'coupler',
    );
    hardwareBox(
      kit,
      shield,
      'Dellner rubber pass-through seal',
      [0.08, seal, openingWidth],
      [0, placement.centerY - plateCenterY + (openingHeight / 2 - seal / 2), 0],
      material.rubber,
      'coupler',
    );
    for (const xDirection of [-1, 1]) {
      for (const yDirection of [-1, 1]) {
        hardwareCylinder(
          kit,
          shield,
          'Coach-end cover fastener',
          0.022,
          0.018,
          [
            0.042,
            yDirection * (plateHeight / 2 - 0.07),
            xDirection * (plateWidth / 2 - 0.07),
          ],
          material.brightSteel,
          [1, 0, 0],
          'coupler',
          12,
        );
      }
    }

    setGroupWorldPose(
      car.under,
      shield,
      new kit.Vector3(worldX, plateCenterY, placement.centerZ),
      0,
      kit,
    );
    car.under.add(shield);
    return shield;
  }

  function buildDellnerCoupler(car, kit, material, x, direction, location, placement = null) {
    const couplers = car.under.userData.azumaDellnerCouplers || (car.under.userData.azumaDellnerCouplers = {});
    if (couplers[location]) return couplers[location];
    const group = new car.root.constructor();
    const isIntercarCoupler = location === 'inter-car connection';
    group.name = `Dellner 10 automatic coupler — ${location}${isIntercarCoupler ? '' : '; detail schematic'}`;
    if (placement) {
      group.userData.dellnerPlacement = placement;
      setGroupWorldPose(
        car.under,
        group,
        new kit.Vector3(placement.centerX, placement.centerY, placement.centerZ),
        placement.yaw,
        kit,
      );
    } else {
      group.position.set(x, 0.76, 0);
      if (direction < 0) group.rotation.y = Math.PI;
    }
    group.userData.tags = ['coupler'];
    car.under.add(group);

    hardwareBox(kit, group, 'Coupler drawbar', [0.94, 0.18, 0.28], [0, 0, 0], material.frame, 'coupler');
    hardwareBox(kit, group, 'Coupler draft gear housing', [0.44, 0.32, 0.48], [-0.2, 0.03, 0], material.casing, 'coupler');
    hardwareCylinder(kit, group, 'Coupler draft gear barrel', 0.16, 0.72, [-0.12, 0.02, 0], material.steel, [1, 0, 0], 'coupler', 16);
    hardwareBox(kit, group, 'Automatic coupler head', [0.38, 0.38, 0.54], [0.28, 0.05, 0], material.brightSteel, 'coupler');
    hardwareCylinder(kit, group, 'Coupler locking face', 0.2, 0.12, [0.52, 0.05, 0], material.frame, [1, 0, 0], 'coupler', 18);
    hardwareCylinder(kit, group, 'Coupler central socket', 0.105, 0.13, [0.6, 0.05, 0], material.rubber, [1, 0, 0], 'coupler', 16);

    for (const side of [-1, 1]) {
      hardwareBox(kit, group, 'Coupler jaw arm', [0.42, 0.09, 0.12], [0.1, -0.18, side * 0.22], material.frame, 'coupler');
      hardwareCylinder(kit, group, 'Coupler jaw pivot', 0.06, 0.18, [0.18, -0.16, side * 0.22], material.steel, [0, 1, 0], 'coupler', 12);
      hardwareCylinder(kit, group, 'Coupler buffer', 0.105, 0.38, [-0.26, -0.16, side * 0.28], material.rubber, [1, 0, 0], 'coupler', 14);
      hardwareRod(kit, group, 'Coupler connection hose', [-0.24, -0.12, side * 0.3], [-0.08, -0.28, side * 0.3], 0.025, material.rubber, 'coupler');
      hardwareRod(kit, group, 'Coupler connection hose', [-0.08, -0.28, side * 0.3], [0.2, -0.28, side * 0.3], 0.025, material.rubber, 'coupler');
      hardwareRod(kit, group, 'Coupler connection hose', [0.2, -0.28, side * 0.3], [0.34, -0.14, side * 0.3], 0.025, material.rubber, 'coupler');
    }
    if (isIntercarCoupler) {
      if (!placement) {
        console.error('Inter-car Dellner coupler is missing geometry-derived coach connection points.');
        return null;
      }
      const fallbackBounds = getWorldBounds(group, kit);
      const fallbackPosition = group.getWorldPosition(new kit.Vector3());
      fallbackPosition.y += placement.centerY - (fallbackBounds.min[1] + fallbackBounds.max[1]) / 2;
      setGroupWorldPose(car.under, group, fallbackPosition, placement.yaw, kit);
      group.userData.azumaCoachEndShields = [
        buildCouplerEndShield(
          placement.leftCarrier,
          placement,
          placement.leftEndX + 0.04,
          'left',
          kit,
          material,
        ),
        buildCouplerEndShield(
          placement.carrier,
          placement,
          placement.rightEndX - 0.04,
          'right',
          kit,
          material,
        ),
      ].filter(Boolean);
      loadDellnerCouplerGlb()
        .then((scene) => {
          const model = new group.constructor();
          model.name = 'Dellner Coupler GLB';
          model.add(scene.clone(true));
          const sourceBounds = getWorldBounds(model, kit);
          const sourceSize = sourceBounds.max.map((value, axis) => value - sourceBounds.min[axis]);
          if (sourceSize[1] >= Math.max(sourceSize[0], sourceSize[2])) {
            throw new Error('Dellner GLB has no distinct horizontal longitudinal axis.');
          }
          model.rotation.y = sourceSize[2] > sourceSize[0] ? Math.PI / 2 : 0;
          const bounds = getWorldBounds(model, kit);
          const size = bounds.max.map((value, axis) => value - bounds.min[axis]);
          const center = bounds.min.map((value, axis) => (value + bounds.max[axis]) / 2);
          const scale = placement.gapLength / size[0];
          if (!Number.isFinite(scale) || scale <= 0) {
            throw new Error(`Invalid Dellner fit scale for the ${placement.gapLength} m coach gap.`);
          }
          model.scale.setScalar(scale);
          model.position.set(-center[0] * scale, -center[1] * scale, -center[2] * scale);
          model.traverse((object) => {
            if (!object.isMesh) return;
            object.material = kit.material('#343a40', {
              metalness: 0.22,
              roughness: 0.78,
              side: 2,
            });
            object.castShadow = true;
            object.receiveShadow = true;
          });

          const modelCenter = new kit.Vector3(
            placement.centerX,
            placement.centerY,
            placement.centerZ,
          );
          setGroupWorldPose(car.under, group, modelCenter, placement.yaw, kit);
          group.add(model);
          group.userData.azumaRealisticCoupler = model;
          group.children.forEach((child) => {
            if (child !== model) child.visible = false;
          });
        })
        .catch((error) => {
          console.error(`Dellner coupler GLB loading failed for ${location}.`, error);
        });
    }
    couplers[location] = group;
    return group;
  }

  function buildTrainHardware() {
    const kit = getCabKit(app.train.cars[0]);
    if (!kit) return;
    const material = {
      bogie: kit.material('#68747b', {roughness: 0.68, metalness: 0.28}),
      frame: kit.material('#414c54', {roughness: 0.75, metalness: 0.22}),
      rubber: kit.material('#30373b', {roughness: 0.85}),
      steel: kit.material('#8c979d', {roughness: 0.48, metalness: 0.34}),
      brightSteel: kit.material('#a5afb4', {roughness: 0.4, metalness: 0.34}),
      casing: kit.material('#77838a', {roughness: 0.58, metalness: 0.25}),
      couplerShield: kit.material('#737d82', {roughness: 0.66, metalness: 0.42}),
      sensor: kit.material('#3e484e', {roughness: 0.76}),
      fuel: kit.material('#b77b48', {roughness: 0.6, metalness: 0.12}),
      pantographFrame: kit.material('#2f363a', {roughness: 0.58, metalness: 0.52}),
      pantographSteel: kit.material('#4b5357', {roughness: 0.42, metalness: 0.68}),
      pantographArm: kit.material('#566064', {roughness: 0.48, metalness: 0.60}),
      pantographLink: kit.material('#3f474b', {roughness: 0.54, metalness: 0.54}),
      pantographInsulator: kit.material('#4d5254', {roughness: 0.64, metalness: 0.08}),
      pantographCarbon: kit.material('#171b1d', {roughness: 0.78}),
      pantographRecess: kit.material('#202529', {roughness: 0.74, metalness: 0.22}),
    };

    app.train.cars.forEach((car) => {
      car.bogies.forEach((bogie) => buildRealisticBogie(bogie, kit, material));
      if (car.v.gu) buildDieselPowerpack(car, kit, material);
      if (car.driving) buildDellnerCoupler(car, kit, material, -0.58, -1, 'cab nose');
      buildDetailedPantograph(car, kit, material);
    });
    getIntercarCouplerPlacements(app.train.cars, kit).forEach((placement) => {
      buildDellnerCoupler(
        placement.carrier,
        kit,
        material,
        0,
        1,
        'inter-car connection',
        placement,
      );
    });
  }

  function focusDellnerCoupler() {
    const position = new app.train.cars[0].under.position.constructor();
    const couplers = app.train.cars.flatMap((car) => {
      const group = car.under.userData.azumaDellnerCouplers?.['inter-car connection'];
      if (!group) return [];
      group.getWorldPosition(position);
      return [{group, x: position.x, y: position.y, z: position.z}];
    });
    if (!couplers.length) {
      console.error('No inter-car Dellner couplers are available to focus.');
      return;
    }

    if (inspectionViewWasPaused === null) {
      inspectionViewWasPaused = app.S.paused;
      inspectionViewPreviousXray = app.view.xrayTarget;
    }
    if (!app.S.paused) app.S.cmd.pause();
    restoreDieselCoach();

    const targetX = app.rig.cur.tx;
    const coupler = couplers.reduce((nearest, candidate) =>
      Math.abs(candidate.x - targetX) < Math.abs(nearest.x - targetX) ? candidate : nearest,
    );
    hideCouplerScreens(coupler.x);
    const shields = coupler.group.userData.azumaCoachEndShields || [];
    if (shields.length === 2) {
      shields.forEach((shield) => {
        hiddenCouplerObstructions.push({object: shield, visible: shield.visible, focusVisible: true});
        shield.visible = true;
      });
    } else {
      console.error('Both Dellner coach-end shields are required for the close-up view.');
    }
    app.view.xrayTarget = 0;
    app.rig.focus({
      tx: coupler.x,
      ty: coupler.y,
      tz: coupler.z,
      az: 0,
      el: 0,
      d: 2.0,
      fov: 32,
    });
  }

  function focusDieselPowerpack() {
    const car = coachFor('C');
    const powerpack = car?.under.userData.azumaDieselPowerpack;
    if (!car || !powerpack) {
      console.error('The diesel powerpack in coach C is unavailable.');
      return;
    }
    const kit = getCabKit(car);
    if (!kit) return;

    const bounds = getWorldBounds(powerpack, kit);
    const center = bounds.min.map((value, axis) => (value + bounds.max[axis]) / 2);
    const size = bounds.max.map((value, axis) => value - bounds.min[axis]);
    const distance = Math.max(4.4, Math.max(...size) * 0.9);
    if (![...center, ...size, distance].every(Number.isFinite) || distance <= 0) {
      console.error('Could not measure the diesel powerpack in coach C for camera framing.');
      return;
    }

    if (inspectionViewWasPaused === null) {
      inspectionViewWasPaused = app.S.paused;
      inspectionViewPreviousXray = app.view.xrayTarget;
    }
    if (!app.S.paused) app.S.cmd.pause();
    restoreCouplerScreens();
    restoreDieselCoach();
    hiddenDieselCoach = {
      car,
      body: car.body.visible,
      roof: car.roofG.visible,
      interior: car.interior.visible,
    };
    car.body.visible = false;
    car.roofG.visible = false;
    car.interior.visible = false;
    app.view.xrayTarget = 0;
    app.rig.focus({
      tx: center[0],
      ty: center[1],
      tz: center[2],
      az: 0,
      el: -5,
      d: distance,
      fov: 36,
    });
  }

  function hideCouplerScreens(couplerX) {
    bindCouplerScreenVisibility();
    restoreCouplerScreens();
    const gangway = app.train.gangways?.reduce((nearest, candidate) => {
      const position = candidate.getWorldPosition(new candidate.position.constructor());
      const nearestPosition = nearest?.getWorldPosition(new nearest.position.constructor());
      return !nearest || Math.abs(position.x - couplerX) < Math.abs(nearestPosition.x - couplerX)
        ? candidate
        : nearest;
    }, null);
    if (gangway) {
      hiddenCouplerObstructions.push({object: gangway, visible: gangway.visible});
      gangway.visible = false;
    } else {
      console.error('The inter-coach gangway screen for the selected Dellner coupling is unavailable.');
    }

    const ordered = app.train.cars
      .map((car) => ({car, x: app.train.carCentre(car.v.id).x}))
      .sort((a, b) => a.x - b.x);
    let nearestPair = null;
    let nearestDistance = Infinity;
    for (let index = 0; index < ordered.length - 1; index++) {
      const midpoint = (ordered[index].x + ordered[index + 1].x) / 2;
      const distance = Math.abs(midpoint - couplerX);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestPair = [ordered[index], ordered[index + 1]];
      }
    }
    if (!nearestPair) {
      console.error('Could not find the coach pair for the selected Dellner coupling.');
      return;
    }

    const [left, right] = nearestPair;
    for (const [entry, direction] of [[left, 1], [right, -1]]) {
      const door = doorAtWorldEnd(entry.car, direction);
      if (!door) {
        console.error(`The inter-car screen for coach ${entry.car.v.coach} is unavailable.`);
        continue;
      }
      const name = `Automatic inter-car sliding doors ${door.localEnd}`;
      let screen = null;
      entry.car.interior.traverse((object) => {
        if (object.name === name) screen = object;
      });
      if (!screen) {
        console.error(`Could not find ${name} on coach ${entry.car.v.coach}.`);
        continue;
      }
      hiddenCouplerObstructions.push({object: screen, visible: screen.visible});
      screen.visible = false;
    }
  }

  function bindCouplerScreenVisibility() {
    const train = app.train;
    if (train.update.azumaCouplerScreenSync) return;

    const update = train.update;
    const updateWithCouplerScreenSync = function (...args) {
      const result = update.apply(this, args);
      hiddenCouplerObstructions.forEach(({object, focusVisible = false}) => {
        object.visible = focusVisible;
      });
      return result;
    };

    updateWithCouplerScreenSync.azumaCouplerScreenSync = true;
    train.update = updateWithCouplerScreenSync;
  }

  function restoreCouplerScreens() {
    for (const {object, visible} of hiddenCouplerObstructions) {
      object.visible = visible;
    }
    hiddenCouplerObstructions = [];
  }

  function restoreSimulationAfterInspectionView() {
    restoreCouplerScreens();
    restoreDieselCoach();
    if (inspectionViewPreviousXray !== null) {
      app.view.xrayTarget = inspectionViewPreviousXray;
      inspectionViewPreviousXray = null;
    }
    if (inspectionViewWasPaused === null) return;
    const wasPaused = inspectionViewWasPaused;
    inspectionViewWasPaused = null;
    if (!wasPaused && app.S.paused) app.S.cmd.pause();
  }

  function restoreDieselCoach() {
    if (!hiddenDieselCoach) return;
    const {car, body, roof, interior} = hiddenDieselCoach;
    car.body.visible = body;
    car.roofG.visible = roof;
    car.interior.visible = interior;
    hiddenDieselCoach = null;
  }

  let bogieGlbPromise;

  async function loadBogieGlb() {
    if (!bogieGlbPromise) {
      bogieGlbPromise = (async () => {
        const [{GLTFLoader}, {MeshoptDecoder}] = await Promise.all([
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/loaders/GLTFLoader.js'),
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);

        const binary = atob(BOGIE_GLB_BASE64);
        const bytes = new Uint8Array(binary.length);

        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        return new Promise((resolve, reject) => {
          loader.parse(bytes.buffer, '', (gltf) => resolve(gltf.scene), reject);
        });
      })();
    }

    return bogieGlbPromise;
  }

  let dellnerCouplerGlbPromise;

  async function loadDellnerCouplerGlb() {
    if (!dellnerCouplerGlbPromise) {
      dellnerCouplerGlbPromise = (async () => {
        const [{GLTFLoader}, {MeshoptDecoder}] = await Promise.all([
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/loaders/GLTFLoader.js'),
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);

        const binary = atob(DELLNER_COUPLER_GLB_BASE64);
        const bytes = new Uint8Array(binary.length);

        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        return new Promise((resolve, reject) => {
          loader.parse(bytes.buffer, '', (gltf) => resolve(gltf.scene), reject);
        });
      })();
    }

    return dellnerCouplerGlbPromise;
  }

  let pantographGlbPromise;
  let engineGlbPromise;

  async function loadPantographGlb() {
    if (!pantographGlbPromise) {
      pantographGlbPromise = (async () => {
        const [{GLTFLoader}, {MeshoptDecoder}] = await Promise.all([
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/loaders/GLTFLoader.js'),
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const binary = atob(PANTOGRAPH_GLB_BASE64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const gltf = await new Promise((resolve, reject) =>
          loader.parse(bytes.buffer, '', resolve, reject),
        );
        return gltf.scene;
      })();
    }
    return pantographGlbPromise;
  }

  async function loadEngineGlb() {
    if (!engineGlbPromise) {
      engineGlbPromise = (async () => {
        const [{GLTFLoader}, {MeshoptDecoder}] = await Promise.all([
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/loaders/GLTFLoader.js'),
          import('https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const binary = atob(ENGINE_GLB_BASE64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        const gltf = await new Promise((resolve, reject) =>
          loader.parse(bytes.buffer, '', resolve, reject),
        );
        return gltf.scene;
      })();
    }
    return engineGlbPromise;
  }

  function buildDetailedPantograph(car, kit, material) {
    const pantograph = car.panto;
    if (!pantograph?.group || car.roofG.userData.azumaDetailedPantograph) return;

    const oldGroup = pantograph.group;
    oldGroup.visible = false;
    const group = new car.roofG.constructor();
    group.name = 'Single-arm pantograph — realistic GLB';
    group.position.copy(oldGroup.position);
    group.rotation.copy(oldGroup.rotation);
    group.scale.copy(oldGroup.scale);
    group.userData.tags = ['pantograph'];
    car.roofG.add(group);
    car.roofG.userData.azumaDetailedPantograph = group;

    let model;
    const setHeight = () => {
      if (!model) return;
      const extension = Math.max(0, Math.min(1, app.view?.pantoUp ?? 1));
      model.scale.y = 0.31 + 2.99 * extension;
    };
    const originalSetHeight = pantograph.setHeight;
    pantograph.setHeight = (height) => {
      originalSetHeight(height);
      setHeight(height);
    };
    group.userData.setHeight = setHeight;

    const recessOuter = kit.mesh(
      kit.roundedBoxGeometry([2.55, 0.24, 1.55], 0.07),
      material.pantographRecess,
      'Pantograph roof recess',
      [0, -0.12, 0],
    );
    recessOuter.userData.tags = ['pantograph'];
    group.add(recessOuter);
    const recessInner = kit.mesh(
      kit.roundedBoxGeometry([2.22, 0.12, 1.22], 0.05),
      material.pantographFrame,
      'Pantograph roof recess inner',
      [0, -0.20, 0],
    );
    recessInner.userData.tags = ['pantograph'];
    group.add(recessInner);

    loadPantographGlb().then((scene) => {
      model = scene.clone(true);
      model.name = 'Pantograph realistic GLB';
      model.scale.set(2.3, 3.3, 2.75);
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.material = material.pantographSteel;
        object.castShadow = true;
        object.receiveShadow = true;
      });
      group.add(model);
      setHeight(1.71);
    }).catch((error) => {
      console.error('The realistic pantograph GLB could not be loaded.', error);
      car.roofG.remove(group);
      car.roofG.userData.azumaDetailedPantograph = null;
      pantograph.setHeight = originalSetHeight;
      buildProceduralPantograph(car, kit, material);
    });
  }

  function buildProceduralPantograph(car, kit, material) {
    const pantograph = car.panto;
    if (!pantograph?.group || car.roofG.userData.azumaDetailedPantograph) return;

    const oldGroup = pantograph.group;
    oldGroup.visible = false;
    const group = new car.roofG.constructor();
    group.name = 'Single-arm pantograph — detailed linkage assembly';
    group.position.copy(oldGroup.position);
    group.rotation.copy(oldGroup.rotation);
    group.scale.copy(oldGroup.scale);
    group.userData.tags = ['pantograph'];
    car.roofG.add(group);
    car.roofG.userData.azumaDetailedPantograph = group;

    const addBox = (name, size, position, surface = material.pantographFrame) =>
      hardwareBox(kit, group, name, size, position, surface, 'pantograph');
    const addCylinder = (name, radius, height, position, surface, axis = [0, 1, 0]) =>
      hardwareCylinder(kit, group, name, radius, height, position, surface, axis, 'pantograph', 16);
    const movingRods = [];
    const movingRod = (name, from, to, radius, surface) => {
      const mesh = hardwareRod(kit, group, name, [0, 0, 0], [0, 1, 0], radius, surface, 'pantograph');
      movingRods.push({mesh, from, to});
      return mesh;
    };
    const poseRod = (mesh, from, to) => {
      const start = new kit.Vector3(...from);
      const delta = new kit.Vector3(...to).sub(start);
      mesh.position.copy(start.addScaledVector(delta, 0.5));
      mesh.quaternion.setFromUnitVectors(new kit.Vector3(0, 1, 0), delta.clone().normalize());
      mesh.scale.y = delta.length();
    };

    for (const z of [-0.43, 0.43]) {
      addBox('Insulator base longitudinal rail', [1.82, 0.08, 0.09], [0, 0.2, z]);
    }
    for (const x of [-0.68, 0.68]) {
      addBox('Insulator base cross rail', [0.09, 0.08, 0.92], [x, 0.2, 0]);
    }
    hardwareRod(kit, group, 'Insulator base diagonal brace', [-0.6, 0.25, -0.35], [0.6, 0.25, 0.35], 0.022, material.pantographSteel, 'pantograph');
    hardwareRod(kit, group, 'Insulator base diagonal brace', [-0.6, 0.25, 0.35], [0.6, 0.25, -0.35], 0.022, material.pantographSteel, 'pantograph');

    for (const x of [-0.68, 0.68]) {
      for (const z of [-0.43, 0.43]) {
        addBox('Insulator foot plate', [0.25, 0.045, 0.24], [x, 0.27, z]);
        addCylinder('Insulator lower socket', 0.115, 0.08, [x, 0.33, z], material.pantographSteel);
        for (let rib = 0; rib < 5; rib++) {
          addCylinder('Ribbed ceramic insulator', 0.085 - rib * 0.004, 0.035, [x, 0.39 + rib * 0.055, z], material.pantographInsulator);
        }
        addCylinder('Insulator upper cap', 0.075, 0.06, [x, 0.68, z], material.pantographSteel);
      }
    }

    for (const z of [-0.43, 0.43]) {
      addBox('Pantograph chassis longitudinal channel', [1.62, 0.1, 0.09], [0, 0.75, z]);
    }
    for (const x of [-0.69, 0.69]) {
      addBox('Pantograph chassis cross channel', [0.1, 0.1, 0.86], [x, 0.75, 0]);
    }
    hardwareRod(kit, group, 'Pantograph chassis diagonal tie', [-0.56, 0.81, -0.31], [0.56, 0.81, 0.31], 0.026, material.pantographSteel, 'pantograph');
    hardwareRod(kit, group, 'Pantograph chassis diagonal tie', [-0.56, 0.81, 0.31], [0.56, 0.81, -0.31], 0.026, material.pantographSteel, 'pantograph');
    for (const x of [-0.69, 0.69]) {
      addBox('Support stand crosshead', [0.16, 0.07, 0.96], [x, 0.82, 0]);
      for (const z of [-0.43, 0.43]) {
        addCylinder('Main arm pivot bearing', 0.09, 0.16, [x, 0.9, z], material.pantographSteel, [0, 0, 1]);
        addCylinder('Main arm pivot pin', 0.035, 0.21, [x, 0.9, z], material.pantographFrame, [0, 0, 1]);
      }
    }

    const hingeA = -0.67;
    const hingeB = 0.67;
    const kneeX = 0.1;
    const headX = 1.24;
    for (const z of [-0.43, 0.43]) {
      movingRod('Lower arm', () => [hingeA, 0.9, z], (kneeY) => [kneeX, kneeY, z], 0.06, material.pantographSteel);
      movingRod('Upper arm', (kneeY) => [kneeX, kneeY, z], (_kneeY, headY) => [headX, headY - 0.08, z], 0.066, material.pantographArm);
      movingRod('Link arm', () => [hingeB, 0.9, z * 0.72], (_kneeY, headY) => [headX, headY - 0.16, z * 0.72], 0.032, material.pantographLink);
      movingRod('Stabilizer link', () => [0.48, 0.42, z * 0.6], (kneeY) => [-0.38, kneeY - 0.22, z * 0.6], 0.024, material.pantographSteel);
      movingRod('Pneumatic actuator casing', () => [0.48, 0.38, z * 0.3], (kneeY) => [-0.38, kneeY - 0.25, z * 0.3], 0.044, material.rubber);
      movingRod('Pneumatic actuator piston', () => [0.48, 0.38, z * 0.3], (kneeY) => [-0.23, kneeY - 0.15, z * 0.3], 0.019, material.pantographSteel);
      for (let coil = 0; coil < 8; coil++) {
        addCylinder(
          'Pantograph return spring coil',
          0.052,
          0.028,
          [-0.44 + coil * 0.075, 0.99, z * 0.58],
          material.pantographFrame,
          [1, 0, 0],
        );
      }
      for (const [x, y, name] of [[hingeA, 0.9, 'Main hinge'], [hingeB, 0.9, 'Linkage hinge']]) {
        addCylinder(`${name} pin`, 0.045, 0.2, [x, y, z], material.pantographSteel, [0, 0, 1]);
      }
    }

    movingRod('Knee cross shaft', (kneeY) => [kneeX, kneeY, -0.48], (kneeY) => [kneeX, kneeY, 0.48], 0.036, material.pantographFrame);
    movingRod('Stabilizer cross tie', () => [0.48, 0.42, -0.34], () => [0.48, 0.42, 0.34], 0.026, material.pantographLink);
    movingRod('Collector head shaft', (_kneeY, headY) => [headX, headY - 0.08, -0.48], (_kneeY, headY) => [headX, headY - 0.08, 0.48], 0.034, material.pantographFrame);

    const headBeam = addBox('Pantograph head bracket and collector plank', [0.18, 0.08, 2.08], [headX, 0.9, 0], material.pantographSteel);
    const contactStrips = [-0.05, 0.05].map((x) =>
      addBox('Carbon contact strip', [0.045, 0.035, 1.9], [headX + x, 0.97, 0], material.pantographCarbon),
    );
    const horns = [];
    for (const side of [-1, 1]) {
      horns.push(movingRod(
        'Collector horn lower curve',
        (_kneeY, headY) => [headX, headY, side * 0.82],
        (_kneeY, headY) => [headX + 0.08, headY + 0.12, side * 0.94],
        0.024,
        material.pantographSteel,
      ));
      horns.push(movingRod(
        'Collector horn curved tip',
        (_kneeY, headY) => [headX + 0.08, headY + 0.12, side * 0.94],
        (_kneeY, headY) => [headX + 0.23, headY + 0.02, side * 1.02],
        0.02,
        material.pantographSteel,
      ));
      horns.push(movingRod(
        'Collector horn return',
        (_kneeY, headY) => [headX + 0.23, headY + 0.02, side * 1.02],
        (_kneeY, headY) => [headX + 0.27, headY - 0.13, side * 1.04],
        0.017,
        material.pantographCarbon,
      ));
    }
    const headSaddles = [-0.43, 0.43].map((z) =>
      addBox('Collector head support bracket', [0.12, 0.08, 0.18], [headX, 0.84, z], material.pantographFrame),
    );

    const setHeight = (height) => {
      const extension = Math.max(0, Math.min(1, (height - 0.16) / 1.55));
      const kneeY = 0.9 + extension * 0.42;
      const headY = 0.94 + extension * 0.76;
      for (const link of movingRods) {
        poseRod(link.mesh, link.from(kneeY, headY), link.to(kneeY, headY));
      }
      headBeam.position.y = headY;
      contactStrips[0].position.y = headY + 0.06;
      contactStrips[1].position.y = headY + 0.06;
      headSaddles[0].position.y = headY - 0.12;
      headSaddles[1].position.y = headY - 0.12;
    };

    const originalSetHeight = pantograph.setHeight;
    pantograph.setHeight = (height) => {
      originalSetHeight(height);
      setHeight(height);
    };
    group.userData.setHeight = setHeight;
    setHeight(1.71);
  }

  function buildAccessibleRestroom(car, group, kit) {
    if (car.v.coach !== 'A' && car.v.coach !== 'E') return;

    const side = -1;
    const centerX = car.len / 2 + 2.5;
    const doorWidth = 2.08;
    const wallZ = side * 1.19;
    const faceZ = side * 1.1;
    const wall = kit.material('#eeede8', {roughness: 0.78});
    const metal = kit.material('#b7bdc1', {roughness: 0.38, metalness: 0.62});
    const door = kit.material('#bfc3c4', {roughness: 0.72, metalness: 0.02});
    const sign = kit.material('#e8eeed', {roughness: 0.7});
    const icon = kit.material('#183b4b', {roughness: 0.6});
    const panel = kit.material('#30383e', {roughness: 0.52});
    const addRound = (name, size, radius, position, material, rotation = [0, 0, 0]) => {
      const mesh = kit.mesh(kit.roundedBoxGeometry(size, radius), material, name, position, rotation);
      group.add(mesh);
      return mesh;
    };
    const addCylinder = (name, radius, height, position, material) => {
      const mesh = kit.mesh(kit.cylinderGeometry(radius, height, 16), material, name, position, [Math.PI / 2, 0, 0]);
      group.add(mesh);
      return mesh;
    };

    addRound('Accessible toilet vestibule wall', [4.08, 1.3, 0.085], 0.025, [centerX, 2.42, wallZ], wall);
    for (const x of [centerX - doorWidth / 2 - 0.06, centerX + doorWidth / 2 + 0.06]) {
      addRound('Toilet door surround upright', [0.12, 2.08, 0.14], 0.035, [x, 2.24, faceZ], metal);
    }
    addRound('Toilet door header', [doorWidth + 0.24, 0.12, 0.14], 0.035, [centerX, 3.35, faceZ], wall);
    addRound('Toilet door threshold', [2.28, 0.1, 0.16], 0.035, [centerX, 1.29, faceZ], metal);

    const segmentCount = 9;
    const segmentWidth = doorWidth / segmentCount;
    for (let i = 0; i < segmentCount; i++) {
      const t = (i / (segmentCount - 1)) * 2 - 1;
      const bulge = 0.11 * (1 - t * t);
      const x = centerX + (i - (segmentCount - 1) / 2) * segmentWidth;
      const z = side * (1.12 - bulge);
      const angle = t * 0.065;
      addRound(
        'Curved sliding accessible toilet door',
        [segmentWidth + 0.018, 1.88, 0.07],
        0.024,
        [x, 2.32, z],
        door,
        [0, angle, 0],
      );
      addRound(
        'Stainless toilet door kick plate',
        [segmentWidth + 0.018, 0.16, 0.085],
        0.018,
        [x, 1.45, z],
        metal,
        [0, angle, 0],
      );
    }

    const signZ = side * 0.94;
    const signX = centerX;
    addRound('Accessible toilet pictogram plaque', [0.82, 0.4, 0.055], 0.045, [signX, 3.05, signZ], sign);
    const iconZ = signZ - side * 0.036;
    const pictogramBox = (name, size, position, rotation = [0, 0, 0]) => {
      const mesh = kit.mesh(kit.boxGeometry(size), icon, name, position, rotation);
      group.add(mesh);
    };
    addCylinder('Accessible toilet pictogram head', 0.055, 0.03, [signX - 0.13, 3.145, iconZ], icon);
    pictogramBox('Accessible toilet pictogram torso', [0.075, 0.14, 0.025], [signX - 0.13, 3.035, iconZ]);
    pictogramBox('Wheelchair pictogram seat', [0.2, 0.045, 0.025], [signX - 0.015, 2.99, iconZ]);
    pictogramBox('Wheelchair pictogram footrest', [0.12, 0.04, 0.025], [signX + 0.11, 2.91, iconZ]);
    addCylinder('Wheelchair pictogram wheel', 0.06, 0.025, [signX + 0.11, 2.91, iconZ], icon);

    const controlX = centerX + doorWidth / 2 + 0.28;
    const controlZ = side * 0.97;
    addRound('Accessible toilet door control panel', [0.29, 1.08, 0.09], 0.055, [controlX, 2.25, controlZ], panel);
    addCylinder('Toilet door control button', 0.065, 0.05, [controlX, 2.58, side * 0.91], metal);
    addCylinder('Toilet door lock button', 0.061, 0.05, [controlX, 2.34, side * 0.91], panel);
    addCylinder('Toilet door open button', 0.078, 0.05, [controlX, 2.06, side * 0.91], kit.material('#e5bd36', {roughness: 0.48}));
    addCylinder('Toilet door close button', 0.078, 0.05, [controlX, 1.82, side * 0.91], kit.material('#e5bd36', {roughness: 0.48}));
    addRound('Toilet vestibule grab rail', [0.055, 0.78, 0.06], 0.026, [centerX + 1.54, 2.27, side * 0.89], metal);

    const room = new car.interior.constructor();
    room.name = 'Accessible toilet room fittings';
    const bowl = kit.mesh(kit.cylinderGeometry(0.19, 0.36, 16), kit.material('#e8e9e5', {roughness: 0.42}), 'Accessible toilet bowl', [centerX - 0.48, 1.38, side * 0.55]);
    const cistern = kit.mesh(kit.boxGeometry([0.16, 0.48, 0.48]), wall, 'Toilet cistern', [centerX - 0.83, 1.65, side * 0.55]);
    const basin = kit.mesh(kit.roundedBoxGeometry([0.5, 0.13, 0.38], 0.06), kit.material('#f3f3ef', {roughness: 0.34}), 'Accessible washbasin', [centerX + 0.55, 1.93, side * 0.55]);
    const grab = kit.mesh(kit.roundedBoxGeometry([0.06, 0.62, 0.06], 0.025), metal, 'Accessible toilet grab rail', [centerX + 0.78, 1.75, side * 0.55]);
    room.add(bowl, cistern, basin, grab);
    group.add(room);
  }

  function createIntercarDoor(car, kit, parent, x, localEnd, glass) {
    const frame = kit.material('#aeb6ba', {roughness: 0.48, metalness: 0.44});
    const panel = kit.material('#e9e9e5', {roughness: 0.76});
    const structure = new car.interior.constructor();
    structure.name = `Automatic inter-car sliding doors ${localEnd}`;
    const addBox = (name, size, position, material) => {
      const mesh = kit.mesh(kit.boxGeometry(size), material, name, position);
      structure.add(mesh);
    };

    addBox('Inter-car door header', [0.09, 0.12, 1.08], [x, 3.2, 0], frame);
    addBox('Inter-car door threshold', [0.09, 0.055, 1.08], [x, 1.22, 0], frame);
    const leaves = [];
    for (const side of [-1, 1]) {
      const leaf = new car.interior.constructor();
      leaf.position.set(0, 0, side * 0.235);
      const body = kit.mesh(
        kit.roundedBoxGeometry([0.055, 1.84, 0.47], 0.035),
        panel,
        'Automatic inter-car door leaf',
        [x, 2.25, 0],
      );
      const glazing = kit.mesh(
        kit.roundedBoxGeometry([0.03, 0.47, 0.3], 0.02),
        glass,
        'Inter-car door vision panel',
        [x - 0.035, 2.53, 0],
      );
      const stile = kit.mesh(
        kit.boxGeometry([0.035, 1.74, 0.035]),
        frame,
        'Inter-car door inner stile',
        [x - 0.038, 2.25, side * -0.19],
      );
      leaf.add(body, glazing, stile);
      structure.add(leaf);
      leaves.push({group: leaf, side, homeZ: side * 0.235});
    }

    parent.add(structure);
    return {localEnd, leaves, progress: 0, target: 0};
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
    const windowGlass = kit.material('#43545d', {
      roughness: 0.15,
      metalness: 0.04,
      transparent: true,
      opacity: 0.985,
      depthWrite: false,
      side: 2,
    });
    const ceiling = kit.material('#eeede8', {roughness: 0.84, side: 2});
    const lowerHeight = 0.58;
    const upperHeight = 0.42;
    const windowHeight = 0.7;
    const windowWidth = 0.9;
    const windowY = 2.42;
    const wallZ = 1.235;
    const windowStart = 1.8;
    const windowPitch = 3.35;
    const restroomCoach = car.v.coach === 'A' || car.v.coach === 'E';
    const restroomSide = -1;
    const restroomCentreX = car.len / 2 + 2.5;
    const restroomStart = restroomCentreX - 2.07;
    const restroomEnd = restroomCentreX + 2.07;
    const windowOpeningBottom = 1.77;
    const windowOpeningTop = 3.07;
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
      const centres = restroomCoach && side === restroomSide
        ? windowCentres.filter((u) => u + windowWidth / 2 < restroomStart || u - windowWidth / 2 > restroomEnd)
        : windowCentres;
      centres.forEach((u, index) => {
        panes.push({position: [u, windowY, z]});
        heads.push({position: [u, windowY + windowHeight / 2 + 0.035, z]});
        sills.push({position: [u, windowY - windowHeight / 2 - 0.035, z]});
        jambs.push({position: [u - windowWidth / 2 - 0.035, windowY, z]});
        jambs.push({position: [u + windowWidth / 2 + 0.035, windowY, z]});
        if (index < centres.length - 1) {
          piers.push({position: [(u + centres[index + 1]) / 2, windowY, z]});
        }
      });

      const lowerInfillHeight = Math.max(0, windowY - windowHeight / 2 - windowOpeningBottom);
      const upperInfillHeight = Math.max(0, windowOpeningTop - windowY - windowHeight / 2);
      const pierHeight = windowHeight + lowerInfillHeight + upperInfillHeight;
      const firstLeft = centres[0] - windowWidth / 2;
      const firstEndWidth = Math.max(0.1, firstLeft - 0.18);
      const lastRight = centres[centres.length - 1] + windowWidth / 2;
      const lastEndWidth = Math.max(0.1, car.len - 0.18 - lastRight);
      if (lowerInfillHeight > 0) {
        kit.boxInstances(
          group,
          `Window lower infill ${side}`,
          [windowWidth, lowerInfillHeight, 0.09],
          wallInset,
          centres.map((u) => ({position: [u, windowOpeningBottom + lowerInfillHeight / 2, z]})),
        );
      }
      if (upperInfillHeight > 0) {
        kit.boxInstances(
          group,
          `Window upper infill ${side}`,
          [windowWidth, upperInfillHeight, 0.09],
          wallInset,
          centres.map((u) => ({position: [u, windowOpeningTop - upperInfillHeight / 2, z]})),
        );
      }
      kit.boxInstances(group, `Window panes ${side}`, [windowWidth, windowHeight, 0.025], windowGlass, panes);
      kit.boxInstances(group, `Window headers ${side}`, [windowWidth + 0.14, 0.07, 0.075], wall, heads);
      kit.boxInstances(group, `Window sills ${side}`, [windowWidth + 0.16, 0.09, 0.11], trim, sills);
      kit.boxInstances(group, `Window jambs ${side}`, [0.07, windowHeight + 0.14, 0.075], wall, jambs);
      kit.boxInstances(group, `Window wall piers ${side}`, [windowPitch - windowWidth, pierHeight, 0.09], wallInset, piers);
      addBox(
        `Window end wall ${side} low`,
        [firstEndWidth, pierHeight, 0.09],
        [0.18 + firstEndWidth / 2, windowY, z],
        wallInset,
      );
      addBox(
        `Window end wall ${side} high`,
        [lastEndWidth, pierHeight, 0.09],
        [lastRight + lastEndWidth / 2, windowY, z],
        wallInset,
      );
    }

    buildAccessibleRestroom(car, group, kit);
    const endWall = kit.material('#e9e8e3', {roughness: 0.74, side: 2});
    const endPanels = [];
    const cabEndPanels = [];
    const endHeaders = [];
    const intercarDoors = {};
    for (const x of [0.18, car.len - 0.18]) {
      const cabWindshield = car.driving && x < car.len / 2;
      for (const z of cabWindshield ? [-1.05, 1.05] : [-0.88, 0.88]) {
        (cabWindshield ? cabEndPanels : endPanels).push({position: [x, 2.27, z]});
      }
      if (!cabWindshield) {
        endHeaders.push({position: [x, 3.17, 0]});
        const localEnd = x < car.len / 2 ? 'low' : 'high';
        intercarDoors[localEnd] = createIntercarDoor(car, kit, group, x, localEnd, windowGlass);
      }
    }
    kit.boxInstances(group, 'Coach end wall panels', [0.09, 2.05, 0.72], endWall, endPanels);
    kit.boxInstances(group, 'Cab end wall panels', [0.09, 2.05, 0.42], endWall, cabEndPanels);
    kit.boxInstances(group, 'Coach end wall headers', [0.09, 0.56, 2.48], endWall, endHeaders);
    group.userData.intercarDoors = intercarDoors;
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

  function openCoach(code, cab = false, entry = null) {
    if (!entry) coachTransition = null;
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
    let restroomYaw = null;
    let cameraStartX = entry ? entry.worldX : cabSeat ? cabSeat.x : centre.x - 4.5;
    if (!entry && !cab && (car.v.coach === 'A' || car.v.coach === 'E')) {
      const restroomX = car.len / 2 + 2.5;
      const restroomSide = -1;
      const worldPoint = (x, z) => car.interior.localToWorld(
        new car.interior.position.constructor(x, 0, z),
      );
      const doorWorld = worldPoint(restroomX, 0);
      const approachWorld = worldPoint(restroomX - 1.5, 0);
      const sideWorld = worldPoint(restroomX, restroomSide);
      cameraStartX = approachWorld.x;
      restroomYaw = Math.atan2(sideWorld.z - doorWorld.z, doorWorld.x - approachWorld.x);
    }
    app.rig.enterInterior({
      x: cameraStartX + 4.5,
      minX: centre.x - limit,
      maxX: centre.x + limit,
    });
    if (cab) {
      const turnToCab = car.flip ? 0 : Math.PI / WALK_DRAG_RADIANS_PER_PIXEL;
      app.rig.drag(turnToCab, CAB_LOOK_DOWN_RADIANS / WALK_DRAG_RADIANS_PER_PIXEL);
    } else if (entry?.direction < 0) {
      app.rig.drag(Math.PI / WALK_DRAG_RADIANS_PER_PIXEL, 0);
    } else if (restroomYaw !== null) {
      app.rig.drag(restroomYaw / WALK_DRAG_RADIANS_PER_PIXEL, 0);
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

  function doorAtWorldEnd(car, direction) {
    const enclosure = car.interior.userData.walkthroughEnclosure;
    const highEndWorldDirection = car.flip ? -1 : 1;
    const localEnd = direction === highEndWorldDirection ? 'high' : 'low';
    return enclosure?.userData.intercarDoors?.[localEnd] || null;
  }

  function adjacentCoach(car, direction) {
    const ordered = app.train.cars
      .map((candidate) => ({car: candidate, x: app.train.carCentre(candidate.v.id).x}))
      .sort((a, b) => a.x - b.x);
    const index = ordered.findIndex((entry) => entry.car === car);
    return ordered[index + direction]?.car || null;
  }

  function beginCoachTransition(from, to, direction, automatic) {
    const fromDoor = doorAtWorldEnd(from, direction);
    const toDoor = doorAtWorldEnd(to, -direction);
    if (!fromDoor || !toDoor) {
      console.error(`The inter-car doorway between coaches ${from.v.coach} and ${to.v.coach} is unavailable.`);
      return;
    }
    coachTransition = {from, to, direction, automatic, fromDoor, toDoor};
  }

  function updateWalkthrough(dt) {
    const step = Math.min(Math.max(dt, 0), 0.1);
    const openDoors = new Set();
    const current = active && !activeCab ? coachFor(activeCoach) : null;
    const worldX = app.rig.cur.tx;

    if (coachTransition?.automatic) {
      const centre = app.train.carCentre(coachTransition.from.v.id);
      const limit = coachTransition.from.len / 2 - 1.15;
      const boundary = centre.x + coachTransition.direction * limit;
      if (Math.abs(worldX - boundary) > 2.35) coachTransition = null;
    }

    if (current && !coachTransition) {
      const centre = app.train.carCentre(current.v.id);
      const limit = current.len / 2 - 1.15;
      for (const direction of [-1, 1]) {
        const next = adjacentCoach(current, direction);
        const boundary = centre.x + direction * limit;
        if (next && Math.abs(worldX - boundary) <= 2.15) {
          beginCoachTransition(current, next, direction, true);
          break;
        }
      }
    }

    if (coachTransition) {
      openDoors.add(coachTransition.fromDoor);
      openDoors.add(coachTransition.toDoor);
    }

    for (const car of app.train.cars) {
      const doors = Object.values(car.interior.userData.walkthroughEnclosure?.userData.intercarDoors || {});
      for (const door of doors) {
        door.target = openDoors.has(door) ? 1 : 0;
        const delta = Math.min(step * 3.2, Math.abs(door.target - door.progress));
        door.progress += Math.sign(door.target - door.progress) * delta;
        door.leaves.forEach(({group, side, homeZ}) => {
          group.position.z = homeZ + side * 0.56 * door.progress;
        });
      }
    }

    if (!coachTransition) return;
    const transition = coachTransition;
    const centre = app.train.carCentre(transition.from.v.id);
    const limit = transition.from.len / 2 - 1.15;
    const boundary = centre.x + transition.direction * limit;
    const atDoor = Math.abs(worldX - boundary) <= 0.18;
    const doorsReady = transition.fromDoor.progress >= 0.98 && transition.toDoor.progress >= 0.98;
    if (!doorsReady || (transition.automatic && !atDoor)) return;

    const nextCentre = app.train.carCentre(transition.to.v.id);
    const nextLimit = transition.to.len / 2 - 1.15;
    const entryX = nextCentre.x - transition.direction * nextLimit + transition.direction * 1.35;
    coachTransition = null;
    openCoach(transition.to.v.coach, false, {worldX: entryX, direction: transition.direction});
  }

  function moveCoach(step) {
    if (coachTransition) return;
    const coaches = app.train.cars.map((car) => car.v.coach);
    const index = coaches.indexOf(activeCoach);
    const nextIndex = Math.max(0, Math.min(coaches.length - 1, index + step));
    if (nextIndex === index) return;
    const from = coachFor(coaches[index]);
    const to = coachFor(coaches[nextIndex]);
    const direction = Math.sign(
      app.train.carCentre(to.v.id).x - app.train.carCentre(from.v.id).x,
    );
    beginCoachTransition(from, to, direction, false);
  }

  function mount() {
    root = document.querySelector('.ui');
    const rail = root?.querySelector('.rail');
    const views = root?.querySelector('.views');
    if (!root || !rail || !views || !app?.train?.carCentre || !app?.rig?.enterInterior) {
      console.error('The Azuma walkthrough could not attach to the existing train scene.');
      return;
    }
    bindRealisticBogieWheelAnimation();
    app.train.cars.forEach(applyAzumaLivery);
    const passengerSeatKit = getCabKit(app.train.cars[0]);
    if (passengerSeatKit) {
      app.train.cars.forEach((car) => {
        buildPassengerSeatDetail(car, passengerSeatKit);
      });
    }
    app.train.cars.filter((car) => car.driving).forEach(buildCabDetail);
    buildTrainHardware();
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
    const couplerButton = document.createElement('button');
    couplerButton.className = 'coupler-launch';
    couplerButton.type = 'button';
    couplerButton.title = 'Focus on the Dellner coupling between coaches';
    couplerButton.setAttribute('aria-label', 'View the Dellner coupling between coaches');
    couplerButton.textContent = 'Dellner';
    views.appendChild(couplerButton);
    const dieselButton = document.createElement('button');
    dieselButton.className = 'diesel-launch';
    dieselButton.type = 'button';
    dieselButton.title = 'Focus on the diesel powerpack in Coach C';
    dieselButton.setAttribute('aria-label', 'View the diesel engine in Coach C');
    dieselButton.textContent = 'Diesel C';
    views.appendChild(dieselButton);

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

    app.ui.beforeStep = updateWalkthrough;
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

      if (inspectionViewWasPaused !== null && !element.matches('.coupler-launch, .diesel-launch')) {
        if (element.matches('[data-act="pause"], [data-act="hold"], [data-act="estop"]')) {
          inspectionViewWasPaused = true;
        } else {
          restoreSimulationAfterInspectionView();
        }
      }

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
      if (element.matches('.coupler-launch')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        focusDellnerCoupler();
        return;
      }
      if (element.matches('.diesel-launch')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        focusDieselPowerpack();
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
      if (inspectionViewWasPaused !== null && /^[0-9]$/.test(event.key)) {
        restoreSimulationAfterInspectionView();
      }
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
