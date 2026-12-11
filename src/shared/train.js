import * as THREE from 'three';
import {MODEL_DATABASE, SIMULATION_PARAMETERS, formationFor} from './data.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const V3 = THREE.Vector3;
const BODY_WIDTH = 2.82;
const BODY_HEIGHT = 2.58;
const BODY_FLOOR = 0.82;
const BODY_CENTRE_Y = BODY_FLOOR + BODY_HEIGHT / 2;
const ROOF_HEIGHT = BODY_FLOOR + BODY_HEIGHT;
const VISUAL_GAP = 0.42;
const WHEEL_RADIUS_VISUAL = 0.42;
const WHEEL_TRACK_VISUAL = 0.76;
const BOGIE_WHEEL_GEOMETRY = new THREE.CylinderGeometry(WHEEL_RADIUS_VISUAL, WHEEL_RADIUS_VISUAL, 0.16, 28);
const BOGIE_AXLE_GEOMETRY = new THREE.CylinderGeometry(0.09, 0.09, 1.58, 16);
const BOGIE_DISC_GEOMETRY = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 20);
const BOGIE_HUB_GEOMETRY = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16);
const HUB_FASTENER_GEOMETRY = new THREE.SphereGeometry(0.025, 6, 6);
const AIR_SPRING_RIB_GEOMETRY = new THREE.TorusGeometry(0.224, 0.022, 6, 20);
const PRIMARY_COIL_RING_GEOMETRY = new THREE.TorusGeometry(0.11, 0.018, 6, 16);

const MATERIALS = {
  body: new THREE.MeshPhysicalMaterial({color: '#d9dde1', roughness: 0.48, metalness: 0.3, envMapIntensity: 0.55}),
  bodyLight: new THREE.MeshStandardMaterial({color: '#edf0f2', roughness: 0.62, metalness: 0.12}),
  red: new THREE.MeshStandardMaterial({color: '#bb1236', roughness: 0.42, metalness: 0.08}),
  yellow: new THREE.MeshStandardMaterial({color: '#f3c51a', roughness: 0.42, metalness: 0.04}),
  glass: new THREE.MeshPhysicalMaterial({color: '#173243', roughness: 0.18, metalness: 0.18, transparent: true, opacity: 0.54, envMapIntensity: 0.65}),
  darkGlass: new THREE.MeshPhysicalMaterial({color: '#15232d', roughness: 0.2, metalness: 0.16, transparent: true, opacity: 0.24}),
  frame: new THREE.MeshStandardMaterial({color: '#39424c', roughness: 0.7, metalness: 0.28}),
  bogieFrame: new THREE.MeshStandardMaterial({color: '#737d83', roughness: 0.64, metalness: 0.38}),
  rubber: new THREE.MeshStandardMaterial({color: '#242a31', roughness: 0.88}),
  airSpring: new THREE.MeshStandardMaterial({color: '#485157', roughness: 0.82, metalness: 0.05}),
  steel: new THREE.MeshStandardMaterial({color: '#969fa9', roughness: 0.36, metalness: 0.76}),
  wheel: new THREE.MeshStandardMaterial({color: '#899196', roughness: 0.52, metalness: 0.34}),
  powerpackCasing: new THREE.MeshStandardMaterial({color: '#7d888e', roughness: 0.55, metalness: 0.34}),
  rail: new THREE.MeshStandardMaterial({color: '#818a92', roughness: 0.38, metalness: 0.82}),
  sleeper: new THREE.MeshStandardMaterial({color: '#59616a', roughness: 0.86}),
  floor: new THREE.MeshStandardMaterial({color: '#c4c6c5', roughness: 0.86}),
  seat: new THREE.MeshStandardMaterial({color: '#3e4852', roughness: 0.82}),
  seatFirst: new THREE.MeshStandardMaterial({color: '#812a42', roughness: 0.79}),
  seatAccent: new THREE.MeshStandardMaterial({color: '#bf203f', roughness: 0.72}),
  facility: new THREE.MeshStandardMaterial({color: '#58a6aa', roughness: 0.67}),
  light: new THREE.MeshBasicMaterial({color: '#f8e6a4'}),
  redLight: new THREE.MeshBasicMaterial({color: '#d71d36'}),
  equipment: new THREE.MeshStandardMaterial({color: '#4d5862', roughness: 0.66, metalness: 0.28}),
  accent: new THREE.MeshStandardMaterial({color: '#eb9635', roughness: 0.56, metalness: 0.16}),
};

function box(parent, size, position, material, name = '') {
  const mesh = new THREE.Mesh(BOX, material);
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, length, position, material, axis = UP, name = '') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 12), material);
  mesh.position.set(...position);
  mesh.quaternion.setFromUnitVectors(UP, axis);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function setBetween(mesh, from, to) {
  const a = new V3(...from);
  const b = new V3(...to);
  const delta = b.clone().sub(a);
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(UP, delta.clone().normalize());
  mesh.scale.y = delta.length();
}

function sourceCoachLength(code, formationCars) {
  if (code === 'DPTS') return SIMULATION_PARAMETERS.geometry.five_car_lengths_mm[0] / 1000;
  if (code === 'DPTF') return SIMULATION_PARAMETERS.geometry.five_car_lengths_mm[4] / 1000;
  if (code === 'MS' || code === 'MC') {
    return SIMULATION_PARAMETERS.geometry.five_car_lengths_mm[code === 'MS' ? 1 : 3] / 1000;
  }
  if (formationCars === 5) return 25;
  return 25;
}

function fiveCarCoachFacts() {
  return MODEL_DATABASE.coaches.five_car_vehicle_data.value;
}

function buildWindows(parent, length) {
  const count = Math.max(4, Math.floor((length - 6.4) / 1.65));
  const windows = new THREE.InstancedMesh(BOX, MATERIALS.glass, count * 2);
  const temp = new THREE.Object3D();
  let i = 0;
  for (const side of [-1, 1]) {
    for (let n = 0; n < count; n++) {
      const x = -length / 2 + 3.8 + (n * (length - 7.6)) / Math.max(1, count - 1);
      temp.position.set(x, BODY_CENTRE_Y + 0.34, side * (BODY_WIDTH / 2 + 0.012));
      temp.scale.set(0.96, 0.72, 0.035);
      temp.updateMatrix();
      windows.setMatrixAt(i++, temp.matrix);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  windows.name = 'Visual estimate — window rhythm is not dimensioned';
  parent.add(windows);
  return windows;
}

function buildSeats(parent, length, seatCounts, exact) {
  const positions = [];
  const addClass = (kind, count, perRow) => {
    const rows = Math.ceil(count / perRow);
    const firstX = -length / 2 + 3.1;
    const usable = Math.max(1, length - 6.2);
    const pitch = usable / Math.max(1, rows);
    let remaining = count;
    for (let row = 0; row < rows; row++) {
      const onRow = Math.min(perRow, remaining);
      remaining -= onRow;
      for (let seat = 0; seat < onRow; seat++) {
        const side = seat < Math.ceil(onRow / 2) ? -1 : 1;
        const local = seat < Math.ceil(onRow / 2) ? seat : seat - Math.ceil(onRow / 2);
        const seatCountOnSide = side < 0 ? Math.ceil(onRow / 2) : Math.floor(onRow / 2);
        const z = side * (0.34 + local * 0.36);
        const x = firstX + row * pitch + pitch * 0.4;
        positions.push({x, z, kind});
        if (seatCountOnSide === 0) continue;
      }
    }
  };
  if (seatCounts) {
    addClass('first', seatCounts.first ?? 0, 3);
    addClass('standard', seatCounts.standard ?? 0, 4);
  } else {
    addClass('standard', exact ? 0 : 20, 4);
  }

  for (const kind of ['standard', 'first']) {
    const selected = positions.filter((p) => p.kind === kind);
    if (!selected.length) continue;
    const material = kind === 'first' ? MATERIALS.seatFirst : MATERIALS.seat;
    const bases = new THREE.InstancedMesh(BOX, material, selected.length);
    const backs = new THREE.InstancedMesh(BOX, MATERIALS.seatAccent, selected.length);
    const temp = new THREE.Object3D();
    selected.forEach((seat, index) => {
      temp.position.set(seat.x, BODY_FLOOR + 0.26, seat.z);
      temp.scale.set(0.48, 0.12, 0.32);
      temp.rotation.y = Math.PI;
      temp.updateMatrix();
      bases.setMatrixAt(index, temp.matrix);
      temp.position.set(seat.x + 0.19, BODY_FLOOR + 0.54, seat.z);
      temp.scale.set(0.12, 0.56, 0.34);
      temp.updateMatrix();
      backs.setMatrixAt(index, temp.matrix);
    });
    bases.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    bases.castShadow = backs.castShadow = true;
    bases.name = `${kind} seat bases${exact ? '' : ' — representative layout'}`;
    parent.add(bases, backs);
  }
  return positions.length;
}

function buildInterior(parent, length, code, facts, exact, hasCab) {
  const floor = box(parent, [length - 0.4, 0.1, BODY_WIDTH - 0.18], [0, BODY_FLOOR, 0], MATERIALS.floor, 'Passenger floor');
  const interior = new THREE.Group();
  interior.name = 'Passenger interior — schematic layout';
  parent.add(interior);
  const counts = exact ? facts?.seats : null;
  buildSeats(interior, length, counts, exact);

  const details = facts?.facilities ?? [];
  if (hasCab) {
    box(interior, [1.15, 0.72, 0.72], [-length / 2 + 1.1, BODY_FLOOR + 0.55, 0], MATERIALS.frame, 'Representative cab desk');
    box(interior, [0.12, 0.38, 0.6], [-length / 2 + 0.48, BODY_FLOOR + 1.2, 0], MATERIALS.darkGlass, 'Cab display (schematic)');
  }
  if (details.some((item) => /toilet/i.test(item))) {
    box(interior, [1.7, 1.8, 1.0], [length / 2 - 1.6, BODY_FLOOR + 0.9, BODY_WIDTH * 0.52], MATERIALS.facility, 'Toilet location — schematic');
  }
  if (details.some((item) => /bicycle/i.test(item))) {
    box(interior, [1.2, 1.4, 0.58], [length / 2 - 3.3, BODY_FLOOR + 0.7, -BODY_WIDTH * 0.5], MATERIALS.accent, 'Bicycle storage — schematic');
  }
  if (details.some((item) => /retail|kitchen/i.test(item))) {
    box(interior, [2.4, 1.6, 0.8], [length / 2 - 2.2, BODY_FLOOR + 0.8, 0], MATERIALS.facility, 'Service area — schematic');
  }
  floor.visible = true;
  return interior;
}

function buildNose(parent, length, direction) {
  const noseLength = 4.1;
  const frontX = direction * (length / 2);
  const rings = [
    {d: 0.08, width: 0.3, height: 0.28, y: 1.75},
    {d: 0.55, width: 0.72, height: 0.74, y: 1.86},
    {d: 1.6, width: 1.1, height: 1.08, y: 2.03},
    {d: noseLength, width: BODY_WIDTH / 2, height: BODY_HEIGHT / 2, y: BODY_CENTRE_Y},
  ];
  const segments = 20;
  const vertices = [];
  const indices = [];
  for (const ring of rings) {
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      vertices.push(
        frontX - direction * ring.d,
        ring.y + Math.sin(a) * ring.height,
        Math.cos(a) * ring.width,
      );
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < segments; i++) {
      const a = r * (segments + 1) + i;
      const b = a + segments + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shell = new THREE.Mesh(geometry, MATERIALS.body);
  shell.castShadow = true;
  shell.receiveShadow = true;
  shell.name = 'Rounded wedge nose — visual estimate from supplied photos';
  parent.add(shell);

  const windscreen = box(
    parent,
    [0.12, 0.76, 1.72],
    [frontX - direction * 0.83, 2.74, 0],
    MATERIALS.glass,
    'Swept windscreen — visual estimate',
  );
  windscreen.rotation.z = direction * -0.15;
  box(parent, [0.18, 1.22, 1.92], [frontX - direction * 0.08, 1.31, 0], MATERIALS.yellow, 'Yellow cab front — visual reference');
  const lamps = [
    box(parent, [0.15, 0.14, 0.42], [frontX - direction * 0.13, 2.04, -0.72], MATERIALS.light, 'Headlamp'),
    box(parent, [0.15, 0.14, 0.42], [frontX - direction * 0.13, 2.04, 0.72], MATERIALS.light, 'Headlamp'),
    box(parent, [0.13, 0.1, 0.22], [frontX - direction * 0.12, 1.5, -0.98], MATERIALS.redLight, 'Marker lamp'),
    box(parent, [0.13, 0.1, 0.22], [frontX - direction * 0.12, 1.5, 0.98], MATERIALS.redLight, 'Marker lamp'),
  ];
  return lamps;
}

function buildPantograph(parent) {
  const group = new THREE.Group();
  group.name = 'Representative pantograph — geometry/location schematic';
  parent.add(group);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), MATERIALS.frame);
  const bars = Array.from({length: 6}, () => {
    const mesh = bar.clone();
    group.add(mesh);
    return mesh;
  });
  const base = box(group, [1.5, 0.12, 0.12], [0, 0.1, 0], MATERIALS.frame, 'Pantograph base');
  const strip = box(group, [1.9, 0.08, 0.18], [0, 1.8, 0], MATERIALS.steel, 'Contact strip');
  const setHeight = (height) => {
    const h = Math.max(0.08, height);
    const left = [-0.62, 0.08, -0.42];
    const right = [0.62, 0.08, 0.42];
    const upperLeft = [-0.58, h * 0.52, -0.38];
    const upperRight = [0.58, h * 0.52, 0.38];
    const crownLeft = [-0.82, h, 0];
    const crownRight = [0.82, h, 0];
    setBetween(bars[0], left, upperRight);
    setBetween(bars[1], right, upperLeft);
    setBetween(bars[2], upperLeft, crownRight);
    setBetween(bars[3], upperRight, crownLeft);
    setBetween(bars[4], [-0.55, h, 0], [0.55, h, 0]);
    setBetween(bars[5], [-0.58, h * 0.52, 0], [0.58, h * 0.52, 0]);
    strip.position.y = h;
    base.position.y = 0.1;
  };
  group.userData.setHeight = setHeight;
  setHeight(1.7);
  return group;
}

function buildBogie(parent, wheelRefs, discRefs, driven) {
  const group = new THREE.Group();
  group.name = 'Class 80X bogie — detailed visual reconstruction; dimensions schematic';
  const primaryCoilRings = new THREE.InstancedMesh(PRIMARY_COIL_RING_GEOMETRY, MATERIALS.steel, 32);
  const secondaryAirSpringRibs = new THREE.InstancedMesh(AIR_SPRING_RIB_GEOMETRY, MATERIALS.bogieFrame, 20);
  const ringTransform = new THREE.Object3D();
  let primaryRingIndex = 0;
  let airSpringRibIndex = 0;
  for (const z of [-0.66, 0.66]) {
    box(group, [2.95, 0.28, 0.22], [0, 0.52, z], MATERIALS.bogieFrame, 'Cast bogie side frame — schematic');
    for (const x of [-1.12, 1.12]) {
      box(group, [0.4, 0.38, 0.28], [x, 0.48, z], MATERIALS.bogieFrame, 'Axlebox housing');
      cylinder(group, 0.16, 0.16, 0.09, [x, 0.48, z + Math.sign(z) * 0.17], MATERIALS.steel, new V3(0, 0, 1), 'Axlebox end cover');
      box(group, [0.12, 0.55, 0.16], [x + 0.3, 0.62, z], MATERIALS.bogieFrame, 'Lifting plate');
      const primarySpring = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.3, 12), MATERIALS.steel);
      primarySpring.position.set(x, 0.84, z);
      primarySpring.name = 'Primary coil spring — schematic';
      group.add(primarySpring);
      for (const y of [0.72, 0.8, 0.88, 0.96]) {
        ringTransform.position.set(x, y, z);
        ringTransform.rotation.set(Math.PI / 2, 0, 0);
        ringTransform.updateMatrix();
        primaryCoilRings.setMatrixAt(primaryRingIndex++, ringTransform.matrix);
      }
      const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1, 10), MATERIALS.steel);
      setBetween(damper, [x + 0.2, 0.56, z], [x + 0.29, 0.82, z]);
      damper.name = 'Primary suspension damper';
      group.add(damper);
    }
  }
  for (const x of [-1.08, 0, 1.08]) {
    box(group, [0.23, 0.24, 1.24], [x, 0.53, 0], MATERIALS.bogieFrame, 'Bogie crossmember');
  }
  box(group, [1.18, 0.18, 0.38], [0, 0.85, 0], MATERIALS.bogieFrame, 'Bolster plate — schematic');

  for (const x of [-0.27, 0.27]) {
    for (const z of [-0.48, 0.48]) {
      const airSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.28, 16), MATERIALS.airSpring);
      airSpring.position.set(x, 1.01, z);
      airSpring.name = 'Secondary air spring — bolster assembly';
      group.add(airSpring);
      for (const y of [0.88, 0.95, 1.02, 1.09, 1.14]) {
        ringTransform.position.set(x, y, z);
        ringTransform.rotation.set(Math.PI / 2, 0, 0);
        ringTransform.updateMatrix();
        secondaryAirSpringRibs.setMatrixAt(airSpringRibIndex++, ringTransform.matrix);
      }
    }
  }
  primaryCoilRings.instanceMatrix.needsUpdate = true;
  primaryCoilRings.name = 'Primary suspension coil turns — instanced';
  secondaryAirSpringRibs.instanceMatrix.needsUpdate = true;
  secondaryAirSpringRibs.name = 'Secondary air spring ribs — instanced';
  group.add(primaryCoilRings, secondaryAirSpringRibs);

  const hubFasteners = new THREE.InstancedMesh(HUB_FASTENER_GEOMETRY, MATERIALS.steel, 32);
  const fastenerTransform = new THREE.Object3D();
  let fastenerIndex = 0;
  for (const axleX of [-1.03, 1.03]) {
    const axle = new THREE.Mesh(BOGIE_AXLE_GEOMETRY, MATERIALS.steel);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(axleX, 0.48, 0);
    axle.castShadow = true;
    group.add(axle);
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(BOGIE_WHEEL_GEOMETRY, MATERIALS.wheel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(axleX, WHEEL_RADIUS_VISUAL, side * WHEEL_TRACK_VISUAL);
      wheel.castShadow = true;
      wheelRefs.push(wheel);
      group.add(wheel);
      const hub = new THREE.Mesh(BOGIE_HUB_GEOMETRY, MATERIALS.steel);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(axleX, WHEEL_RADIUS_VISUAL, side * 0.86);
      group.add(hub);
      const disc = new THREE.Mesh(BOGIE_DISC_GEOMETRY, MATERIALS.steel);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(axleX, WHEEL_RADIUS_VISUAL, side * 0.64);
      discRefs.push(disc);
      group.add(disc);
      box(group, [0.3, 0.32, 0.2], [axleX + 0.3, WHEEL_RADIUS_VISUAL + 0.1, side * 0.57], MATERIALS.frame, 'Disc brake caliper');
      for (let bolt = 0; bolt < 8; bolt++) {
        const angle = (bolt * Math.PI * 2) / 8;
        fastenerTransform.position.set(
          axleX + Math.cos(angle) * 0.125,
          WHEEL_RADIUS_VISUAL + Math.sin(angle) * 0.125,
          side * 0.92,
        );
        fastenerTransform.updateMatrix();
        hubFasteners.setMatrixAt(fastenerIndex++, fastenerTransform.matrix);
      }
    }
  }
  hubFasteners.instanceMatrix.needsUpdate = true;
  hubFasteners.name = 'Wheel hub fasteners — instanced';
  group.add(hubFasteners);

  const barBetween = (from, to, radius, material, name) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 10), material);
    setBetween(mesh, from, to);
    mesh.name = name;
    group.add(mesh);
  };
  for (const side of [-1, 1]) {
    barBetween([-0.8, 0.35, side * 0.52], [-0.8, 0.35, side * 0.7], 0.045, MATERIALS.steel, 'Anti-roll bar arm');
    barBetween([-0.18, 0.75, side * 0.48], [-0.88, 0.72, side * 0.66], 0.055, MATERIALS.steel, 'Yaw damper');
    barBetween([0.18, 0.75, side * 0.48], [0.88, 0.72, side * 0.66], 0.055, MATERIALS.steel, 'Yaw damper');
  }
  barBetween([-0.8, 0.35, -0.7], [-0.8, 0.35, 0.7], 0.035, MATERIALS.steel, 'Anti-roll bar cross-shaft');
  if (driven) {
    box(group, [0.9, 0.44, 0.6], [0, 0.51, 0], MATERIALS.equipment, 'Traction motor housing — schematic');
    cylinder(group, 0.24, 0.24, 0.66, [0, 0.51, 0.42], MATERIALS.steel, new V3(0, 0, 1), 'Motor end bell');
    cylinder(group, 0.1, 0.1, 0.62, [0, 0.48, 0.54], MATERIALS.steel, new V3(0, 0, 1), 'Motor drive shaft');
  }
  parent.add(group);
  return group;
}

function buildUnderframe(parent, code, includeRepresentativePack) {
  const group = new THREE.Group();
  group.name = 'Underframe equipment — reference-based visual reconstruction; placement schematic';
  parent.add(group);
  const supportingFrame = new THREE.Group();
  supportingFrame.name = 'Underframe supporting frame';
  group.add(supportingFrame);
  for (const z of [-0.66, 0.66]) {
    box(supportingFrame, [8.4, 0.18, 0.18], [0, 0.58, z], MATERIALS.frame, 'Underframe longitudinal rail');
  }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    box(supportingFrame, [0.2, 0.18, 1.42], [x, 0.58, 0], MATERIALS.frame, 'Underframe crossmember');
  }
  if (code.includes('M') && includeRepresentativePack) {
    const powerpack = new THREE.Group();
    powerpack.name = 'Diesel powerpack — reference-based component layout; dimensions schematic';
    group.add(powerpack);

    box(powerpack, [7.35, 0.16, 1.5], [0, 0.22, 0], MATERIALS.frame, 'Powerpack mounting subframe');
    for (const x of [-2.7, -1.3, 0.3, 1.8, 2.8]) {
      for (const z of [-0.48, 0.48]) {
        const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10), MATERIALS.rubber);
        mount.position.set(x, 0.4, z);
        mount.name = 'Vibration isolation mount';
        powerpack.add(mount);
      }
    }

    box(powerpack, [3.1, 0.52, 0.92], [-0.72, 0.62, 0], MATERIALS.powerpackCasing, 'V12 diesel crankcase — schematic');
    box(powerpack, [3.0, 0.16, 1.0], [-0.72, 0.96, 0], MATERIALS.frame, 'Diesel oil sump');
    for (const z of [-0.3, 0.3]) {
      box(powerpack, [2.85, 0.24, 0.38], [-0.72, 0.99, z], MATERIALS.powerpackCasing, 'Cylinder bank cover — schematic');
      for (let cylinderIndex = 0; cylinderIndex < 6; cylinderIndex++) {
        const x = -1.9 + cylinderIndex * 0.47;
        cylinder(powerpack, 0.105, 0.105, 0.12, [x, 1.13, z], MATERIALS.powerpackCasing, UP, `Cylinder head detail ${cylinderIndex + 1}`);
      }
    }
    box(powerpack, [2.5, 0.12, 0.24], [-0.72, 1.16, 0], MATERIALS.powerpackCasing, 'Intake plenum');

    box(powerpack, [1.52, 0.74, 0.8], [2.18, 0.68, 0], MATERIALS.powerpackCasing, 'Generator housing');
    cylinder(powerpack, 0.34, 0.34, 1.35, [2.18, 0.68, 0], MATERIALS.steel, new V3(1, 0, 0), 'Generator rotor casing');
    for (let fin = 0; fin < 10; fin++) {
      const x = 1.58 + fin * 0.13;
      box(powerpack, [0.045, 0.58, 0.82], [x, 0.68, 0], MATERIALS.frame, `Generator cooling fin ${fin + 1}`);
    }

    box(powerpack, [0.78, 0.78, 0.32], [-3.05, 0.69, 0.48], MATERIALS.equipment, 'Radiator core');
    for (let fin = 0; fin < 9; fin++) {
      const x = -3.38 + fin * 0.08;
      box(powerpack, [0.025, 0.66, 0.08], [x, 0.69, 0.66], MATERIALS.steel, `Radiator fin ${fin + 1}`);
    }
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), MATERIALS.frame);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(-3.05, 0.69, 0.72);
    fan.name = 'Radiator fan hub';
    powerpack.add(fan);
    for (let blade = 0; blade < 5; blade++) {
      const vane = box(powerpack, [0.1, 0.34, 0.04], [-3.05, 0.69, 0.78], MATERIALS.steel, `Radiator fan blade ${blade + 1}`);
      vane.rotation.z = (blade * Math.PI * 2) / 5;
    }

    box(powerpack, [1.4, 0.36, 0.78], [-3.05, 0.44, -0.47], MATERIALS.equipment, 'Diesel fuel tank — capacity schematic');
    for (const z of [-0.83, -0.12]) {
      box(powerpack, [0.08, 0.48, 0.08], [-3.05, 0.48, z], MATERIALS.steel, 'Fuel tank retaining strap');
    }

    box(powerpack, [0.94, 0.72, 0.42], [3.15, 0.68, -0.44], MATERIALS.powerpackCasing, 'Power control cabinet');
    box(powerpack, [0.64, 0.32, 0.025], [3.15, 0.76, -0.666], MATERIALS.steel, 'Control cabinet access panel');
    for (let vent = 0; vent < 6; vent++) {
      box(powerpack, [0.56, 0.025, 0.035], [3.15, 0.53 + vent * 0.055, -0.69], MATERIALS.equipment, `Cabinet ventilation louvre ${vent + 1}`);
    }

    cylinder(powerpack, 0.16, 0.16, 1.45, [0.72, 0.73, 0.57], MATERIALS.steel, new V3(1, 0, 0), 'Exhaust silencer');
    const exhaustCurve = new THREE.CatmullRomCurve3([
      new V3(-1.85, 0.94, 0.48),
      new V3(-1.6, 1.18, 0.48),
      new V3(-0.2, 1.18, 0.48),
      new V3(0.12, 0.92, 0.55),
    ]);
    const exhaustPipe = new THREE.Mesh(new THREE.TubeGeometry(exhaustCurve, 20, 0.045, 8, false), MATERIALS.steel);
    exhaustPipe.name = 'Exhaust pipe routing — schematic';
    powerpack.add(exhaustPipe);
    const fuelLineCurve = new THREE.CatmullRomCurve3([
      new V3(-2.2, 0.58, -0.42),
      new V3(-1.6, 0.46, -0.42),
      new V3(-0.65, 0.46, -0.42),
      new V3(-0.3, 0.78, -0.32),
    ]);
    const fuelLine = new THREE.Mesh(new THREE.TubeGeometry(fuelLineCurve, 18, 0.025, 6, false), MATERIALS.accent);
    fuelLine.name = 'Diesel fuel line — schematic';
    powerpack.add(fuelLine);
    powerpack.scale.y = 0.58;
  }
  group.userData.supportingFrame = supportingFrame;
  return group;
}

function buildDellnerCoupler(parent, x) {
  const group = new THREE.Group();
  group.position.set(x, 0.78, 0);
  group.name = 'Dellner-style automatic coupler — visual reconstruction; exact subtype schematic';
  parent.add(group);

  box(group, [0.82, 0.2, 0.3], [0, 0, 0], MATERIALS.frame, 'Coupler drawbar');
  cylinder(group, 0.16, 0.19, 0.58, [-0.04, 0.02, 0], MATERIALS.steel, new V3(1, 0, 0), 'Coupler draft gear barrel');
  for (const xOffset of [-0.2, 0.2]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20), MATERIALS.frame);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(xOffset, 0.02, 0);
    collar.name = 'Draft gear collar';
    group.add(collar);
  }

  box(group, [0.34, 0.38, 0.52], [0.32, 0.04, 0], MATERIALS.steel, 'Automatic coupler head');
  cylinder(group, 0.21, 0.21, 0.12, [0.52, 0.04, 0], MATERIALS.frame, new V3(1, 0, 0), 'Coupler locking face');
  cylinder(group, 0.115, 0.115, 0.13, [0.59, 0.04, 0], MATERIALS.rubber, new V3(1, 0, 0), 'Coupler central socket');
  for (const z of [-0.22, 0.22]) {
    box(group, [0.44, 0.1, 0.12], [0.12, -0.2, z], MATERIALS.frame, 'Coupler jaw arm');
    cylinder(group, 0.07, 0.07, 0.24, [0.18, -0.18, z], MATERIALS.steel, UP, 'Coupler jaw pivot');
    cylinder(group, 0.12, 0.12, 0.42, [-0.26, -0.18, z], MATERIALS.rubber, new V3(1, 0, 0), 'Coupler buffer');
  }

  const hoseMaterial = new THREE.MeshStandardMaterial({color: '#20272d', roughness: 0.86});
  for (const side of [-1, 1]) {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new V3(-0.24, -0.16, side * 0.28),
      new V3(-0.08, -0.32, side * 0.3),
      new V3(0.22, -0.32, side * 0.3),
      new V3(0.36, -0.18, side * 0.28),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 16, 0.025, 6, false), hoseMaterial);
    hose.name = 'Pneumatic/electrical connection hose — schematic';
    group.add(hose);
  }
  return group;
}

function makeCoach(code, index, length, formationCars, exactFiveData, wheels, discs, visualCode = code) {
  const root = new THREE.Group();
  root.name = `Coach ${index + 1} ${code}`;
  const outer = new THREE.Group();
  const roof = new THREE.Group();
  const interior = new THREE.Group();
  const underframe = new THREE.Group();
  const bogies = new THREE.Group();
  root.add(outer, roof, interior, underframe, bogies);

  const hasCab = visualCode.includes('D');
  const shellLength = hasCab ? length - 1.2 : length;
  const shellOffset = hasCab ? 0.6 : 0;
  box(outer, [shellLength, BODY_HEIGHT, 0.09], [shellOffset, BODY_CENTRE_Y, -BODY_WIDTH / 2], MATERIALS.body, 'Carbody side');
  box(outer, [shellLength, BODY_HEIGHT, 0.09], [shellOffset, BODY_CENTRE_Y, BODY_WIDTH / 2], MATERIALS.body, 'Carbody side');
  box(outer, [length - 0.5, 0.18, BODY_WIDTH - 0.18], [0, BODY_FLOOR + 0.18, 0], MATERIALS.bodyLight, 'Lower bodyside');
  box(outer, [length - 0.3, 0.2, BODY_WIDTH - 0.16], [0, BODY_FLOOR + BODY_HEIGHT - 0.16, 0], MATERIALS.bodyLight, 'Upper bodyside');
  box(outer, [length - 0.7, 0.12, BODY_WIDTH + 0.06], [0, ROOF_HEIGHT + 0.02, 0], MATERIALS.bodyLight, 'Roof shell');
  const windows = buildWindows(outer, shellLength);

  const sideDoors = [];
  for (const side of [-1, 1]) {
    for (const x of [-length * 0.32, length * 0.32]) {
      const door = box(outer, [1.02, 2.0, 0.055], [x, BODY_FLOOR + 1.12, side * (BODY_WIDTH / 2 + 0.065)], MATERIALS.glass, 'Passenger door — visual estimate');
      sideDoors.push({mesh: door, side});
      box(outer, [0.06, 0.16, 0.07], [x, BODY_FLOOR + 0.19, side * (BODY_WIDTH / 2 + 0.105)], MATERIALS.yellow, 'Door step marking');
    }
    box(outer, [shellLength - 0.8, 0.13, 0.075], [shellOffset, BODY_FLOOR + 0.94, side * (BODY_WIDTH / 2 + 0.09)], MATERIALS.red, 'LNER red side stripe');
    box(outer, [shellLength - 1.6, 0.035, 0.08], [shellOffset, BODY_FLOOR + 1.04, side * (BODY_WIDTH / 2 + 0.1)], MATERIALS.bodyLight, 'Livery light accent');
  }

  const roofTop = box(roof, [length - 0.3, 0.24, BODY_WIDTH - 0.12], [0, ROOF_HEIGHT + 0.16, 0], MATERIALS.body, 'Roof equipment cover');
  const roofEquipment = box(roof, [2.2, 0.34, 0.82], [length * 0.2, ROOF_HEIGHT + 0.42, 0], MATERIALS.equipment, 'Roof equipment — schematic');
  const interiorGroup = buildInterior(interior, length, visualCode, exactFiveData, formationCars === 5, hasCab);
  const underframeGroup = buildUnderframe(underframe, visualCode, !root.userData.hasRepresentativePack);
  if (visualCode.includes('M')) root.userData.hasRepresentativePack = true;
  let lights = [];

  for (const x of [-length * 0.34, length * 0.34]) {
    const bogie = new THREE.Group();
    bogie.position.set(x, 0, 0);
    buildBogie(bogie, wheels, discs, visualCode.includes('M'));
    bogies.add(bogie);
  }
  if (hasCab) {
    const direction = index === 0 ? -1 : 1;
    lights = buildNose(outer, length, direction);
    if (index === 0) {
      const pan = buildPantograph(roof);
      pan.position.set(-direction * (length * 0.12), ROOF_HEIGHT + 0.25, 0);
      roof.userData.pantograph = pan;
    }
    box(outer, [1.0, 0.7, 0.08], [direction * (length / 2 - 1.2), BODY_CENTRE_Y, -BODY_WIDTH / 2 - 0.045], MATERIALS.glass, 'Cab side window');
  }
  const selectedEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(length, BODY_HEIGHT + 0.35, BODY_WIDTH + 0.2)),
    new THREE.LineBasicMaterial({color: '#c51d3a', transparent: true, opacity: 0.92}),
  );
  selectedEdge.position.y = BODY_CENTRE_Y;
  selectedEdge.visible = false;
  selectedEdge.name = 'Coach selection highlight';
  root.add(selectedEdge);
  root.userData = {
    index,
    code,
    vehicleType: visualCode,
    length,
    roofEquipment,
    exactFiveData,
    sideDoors,
    roofTop,
    windows,
    interiorGroup,
    underframeGroup,
    roofGroup: roof,
    outerGroup: outer,
    interiorRoot: interior,
    underframeRoot: underframe,
    bogiesRoot: bogies,
    selectedEdge,
    lights,
    sectionSide: outer.children.filter((item) => item.position.z > 0),
  };
  return root;
}

function makeFormation(cars, codes, label, allWheelRefs, allDiscRefs) {
  const root = new THREE.Group();
  root.name = `${label} formation`;
  const records = [];
  const exactFacts = cars === 5 ? fiveCarCoachFacts() : [];
  const lengths = codes.map((code, index) => sourceCoachLength(code, cars));
  const total = lengths.reduce((sum, length) => sum + length + VISUAL_GAP, -VISUAL_GAP);
  let x = -total / 2;
  codes.forEach((code, index) => {
    const length = lengths[index];
    const exactFact = cars === 5 ? exactFacts[index] : null;
    const visualCode = cars === 10
      ? (index === 0 ? 'DPTS' : index === codes.length - 1 ? 'DPTF' : 'T')
      : code;
    const coach = makeCoach(code, index, length, cars, exactFact, allWheelRefs, allDiscRefs, visualCode);
    coach.position.x = x + length / 2;
    records.push(coach);
    root.add(coach);
    if (index < codes.length - 1) {
      buildDellnerCoupler(coach.userData.underframeRoot, length / 2 + VISUAL_GAP / 2);
    }
    x += length + VISUAL_GAP;
  });
  root.userData = {cars, label, totalLengthM: total, records};
  return root;
}

function buildTrack(parent, maxLength) {
  const track = new THREE.Group();
  track.name = 'Track gauge 1,435 mm';
  const gauge = SIMULATION_PARAMETERS.geometry.track_gauge_mm / 1000;
  const railCentre = gauge / 2 + 0.035;
  const railLength = maxLength + 70;
  for (const side of [-1, 1]) {
    box(track, [railLength, 0.16, 0.07], [0, 0.08, side * railCentre], MATERIALS.rail, 'Rail');
  }
  const count = Math.ceil(railLength / 1.6);
  const sleepers = new THREE.InstancedMesh(BOX, MATERIALS.sleeper, count);
  const temp = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    temp.position.set(-railLength / 2 + i * 1.6, -0.045, 0);
    temp.scale.set(0.26, 0.11, gauge + 0.62);
    temp.updateMatrix();
    sleepers.setMatrixAt(i, temp.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  track.add(sleepers);
  parent.add(track);
  return track;
}

function flowPath(parent, points, color) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new V3(...point)));
  const line = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, points.length * 8), 0.045, 6, false),
    new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.56}),
  );
  parent.add(line);
  const packets = [];
  const packetGeo = new THREE.SphereGeometry(0.09, 10, 8);
  for (let i = 0; i < 9; i++) {
    const packet = new THREE.Mesh(packetGeo, new THREE.MeshBasicMaterial({color}));
    packet.userData.offset = i / 9;
    packets.push(packet);
    parent.add(packet);
  }
  return {curve, packets, line};
}

export function createAzumaTrain() {
  const root = new THREE.Group();
  root.name = 'LNER Azuma family — engineering demonstrator';
  const wheelRefs = [];
  const discRefs = [];
  const f5 = makeFormation(5, formationFor(5), 'Hitachi five-car design', wheelRefs, discRefs);
  const f9 = makeFormation(9, formationFor(9), 'Hitachi nine-car design', wheelRefs, discRefs);
  const f10 = makeFormation(10, formationFor(10), 'LNER ten-coach map', wheelRefs, discRefs);
  root.add(f5, f9, f10);
  const maxLength = Math.max(f5.userData.totalLengthM, f9.userData.totalLengthM, f10.userData.totalLengthM);
  const track = buildTrack(root, maxLength);
  const electricPath = flowPath(root, [[-maxLength * 0.38, 4.5, 0], [-maxLength * 0.18, 5.3, 0], [0, 4.9, 0], [maxLength * 0.27, 4.2, 0]], '#29a8d7');
  const dieselPath = flowPath(root, [[-maxLength * 0.23, 3.8, 0], [-maxLength * 0.05, 4.5, 0], [maxLength * 0.19, 4.1, 0], [maxLength * 0.37, 3.6, 0]], '#e99a39');
  function apply(state, ui = {}) {
    const formation = state.cars === 5 ? f5 : state.cars === 9 ? f9 : f10;
    for (const candidate of [f5, f9, f10]) candidate.visible = candidate === formation;
    const coachRecords = formation.userData.records;
    const hidden = new Set(state.hiddenCoaches ?? []);

    coachRecords.forEach((coach, index) => {
      const data = coach.userData;
      const selected = index === state.selectedCoach;
      const isolated = state.isolatedCoach === index;
      const immersive = state.mode === 'interior' || state.mode === 'cab' || state.mode === 'bogie' || state.mode === 'pantograph';
      const interiorMode = state.mode === 'interior' || state.mode === 'cab';
      const maintenanceMode = state.mode === 'maintenance';
      const maintenanceFocus = state.maintenanceFocus ?? 'all';
      const equipmentFocus = maintenanceMode && ['engine', 'generator', 'electrical'].includes(maintenanceFocus);
      if (data.underframeGroup.userData.supportingFrame) {
        data.underframeGroup.userData.supportingFrame.visible = !equipmentFocus;
      }
      data.roofEquipment.visible = state.mode !== 'pantograph';
      coach.visible = !hidden.has(index) && (state.isolatedCoach < 0 || isolated) && (!immersive || selected);
      data.roofGroup.visible = !(state.roofRemoved || interiorMode || state.mode === 'bogie') && (!maintenanceMode || maintenanceFocus === 'all' || maintenanceFocus === 'roof');
      data.interiorRoot.visible = (interiorMode || state.roofRemoved || state.cutaway !== 'solid' || maintenanceFocus === 'interior')
        && (!maintenanceMode || maintenanceFocus === 'all' || maintenanceFocus === 'interior');
      data.bogiesRoot.visible = !maintenanceMode || maintenanceFocus === 'all' || maintenanceFocus === 'bogies' || maintenanceFocus === 'suspension';
      data.underframeRoot.visible = state.mode !== 'bogie'
        && (!maintenanceMode || maintenanceFocus === 'all' || ['engine', 'generator', 'electrical'].includes(maintenanceFocus));
      data.outerGroup.visible = state.mode !== 'cab' && state.mode !== 'bogie'
        && (!maintenanceMode || maintenanceFocus === 'all' || maintenanceFocus === 'body');
      const sectioned = (state.cutaway === 'section' || state.mode === 'interior') && selected;
      data.sectionSide.forEach((item) => {
        item.visible = !sectioned;
      });
      data.windows.visible = !sectioned;
      if (state.cutaway === 'xray' || state.cutaway === 'glass') {
        data.outerGroup.traverse((item) => {
          if (item.isMesh && item.material === MATERIALS.body) {
            item.material.transparent = true;
            item.material.opacity = state.cutaway === 'xray' ? 0.15 : 0.42;
          }
        });
      } else {
        data.outerGroup.traverse((item) => {
          if (item.isMesh && item.material === MATERIALS.body) {
            item.material.transparent = false;
            item.material.opacity = 1;
          }
        });
      }
      data.sideDoors.forEach(({mesh, side}) => {
        mesh.position.z = side * (BODY_WIDTH / 2 + 0.065 + (state.doorsOpen ? 0.34 : 0));
      });
      data.lights.forEach((lamp) => {
        lamp.visible = !!state.lightsOn;
      });
      data.roofTop.position.y = state.exploded ? ROOF_HEIGHT + 1.05 : ROOF_HEIGHT + 0.16;
      data.bogiesRoot.position.y = state.exploded ? -0.48 : 0;
      data.interiorRoot.position.y = state.exploded ? 0.62 : 0;
      data.selectedEdge.visible = selected && state.mode === 'formation';
      if (data.roofGroup.userData.pantograph) {
        data.roofGroup.userData.pantograph.userData.setHeight(0.16 + state.pantograph * 1.55);
      }
    });

    const total = formation.userData.totalLengthM;
    if (state.camera === 'Trackside Fly-by') {
      const travelLoop = total + 48;
      formation.position.x = ((state.distanceM % travelLoop) - total * 0.22);
    } else {
      formation.position.x = 0;
    }
    track.position.x = -(state.distanceM % 1.6);

    const flowVisible = state.mode === 'traction' || state.mode === 'powerpack' || state.mode === 'cab';
    const electricVisible = flowVisible && state.tractionMode === 'electric' && state.pantograph > 0.2;
    const dieselVisible = flowVisible && (state.tractionMode === 'diesel' || state.tractionMode === 'auxiliary');
    electricPath.line.visible = electricVisible;
    dieselPath.line.visible = dieselVisible;
    const phase = (state.time * 0.35) % 1;
    for (const path of [electricPath, dieselPath]) {
      const active = path === electricPath ? electricVisible : dieselVisible;
      path.packets.forEach((packet) => {
        packet.visible = active && state.powerFlow > 0.02;
        packet.position.copy(path.curve.getPoint((phase + packet.userData.offset) % 1));
        packet.scale.setScalar(0.4 + state.powerFlow * 0.9);
      });
    }
    wheelRefs.forEach((wheel) => {
      wheel.rotation.z = state.wheelAngleRad;
    });
    discRefs.forEach((disc) => {
      disc.rotation.z = state.wheelAngleRad;
    });

    return {root, formation, coachRecords, totalLengthM: total, bounds: {length: total, width: BODY_WIDTH, height: ROOF_HEIGHT}};
  }

  root.userData.apply = apply;
  return root;
}
