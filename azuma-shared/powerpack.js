import * as THREE from 'three';
import {MODEL_DATABASE} from './data.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const ENGINE_BORE_M = MODEL_DATABASE.engines.mtu_engine_bore.value / 1000;
const ENGINE_STROKE_M = MODEL_DATABASE.engines.mtu_engine_stroke.value / 1000;
const BORE_RADIUS_M = ENGINE_BORE_M / 2;
const CRANK_RADIUS_M = ENGINE_STROKE_M / 2;
const MATERIAL = {
  casing: new THREE.MeshStandardMaterial({color: '#6f7982', roughness: 0.58, metalness: 0.42}),
  glass: new THREE.MeshPhysicalMaterial({color: '#8bb5bd', roughness: 0.22, metalness: 0.12, transparent: true, opacity: 0.22, depthWrite: false}),
  dark: new THREE.MeshStandardMaterial({color: '#38434c', roughness: 0.69, metalness: 0.36}),
  iron: new THREE.MeshStandardMaterial({color: '#a3a8ab', roughness: 0.42, metalness: 0.78}),
  piston: new THREE.MeshStandardMaterial({color: '#c4c6c7', roughness: 0.3, metalness: 0.78}),
  copper: new THREE.MeshStandardMaterial({color: '#bd7044', roughness: 0.42, metalness: 0.62}),
  fuel: new THREE.MeshBasicMaterial({color: '#eb9635'}),
  air: new THREE.MeshBasicMaterial({color: '#319ac1'}),
  exhaust: new THREE.MeshBasicMaterial({color: '#69727a'}),
  coolant: new THREE.MeshBasicMaterial({color: '#42a68c'}),
  hot: new THREE.MeshBasicMaterial({color: '#ee6d35'}),
  label: new THREE.MeshStandardMaterial({color: '#f0f1f2', roughness: 0.7}),
};

function box(parent, size, position, material, name) {
  const mesh = new THREE.Mesh(BOX, material);
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, length, position, material, axis = UP, name = '') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 16), material);
  mesh.position.set(...position);
  mesh.quaternion.setFromUnitVectors(UP, axis);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function rodBetween(mesh, from, to) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const delta = b.clone().sub(a);
  mesh.position.copy(a.add(b).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(UP, delta.clone().normalize());
  mesh.scale.y = delta.length();
}

function makeEngine(parent) {
  const assembly = new THREE.Group();
  assembly.name = 'MTU 12V1600 — schematic powerpack geometry; dimensions not supplied';
  parent.add(assembly);

  const shell = new THREE.Group();
  shell.name = 'Engine outer casing';
  box(shell, [4.75, 1.05, 2.05], [0, 0.75, 0], MATERIAL.casing, 'Crankcase — visual envelope');
  box(shell, [4.55, 0.18, 1.88], [0, 1.35, 0], MATERIAL.dark, 'Crankcase top');
  box(shell, [4.35, 0.36, 1.8], [0, 1.72, 0], MATERIAL.casing, 'Cylinder-head covers');
  box(shell, [4.2, 0.2, 1.9], [0, 0.2, 0], MATERIAL.dark, 'Oil-pan envelope');
  assembly.add(shell);

  const internals = new THREE.Group();
  internals.name = 'Internal mechanism';
  assembly.add(internals);
  const bankGroups = [];
  const pistonSets = [];
  const crankshaft = new THREE.Group();
  crankshaft.name = 'Crankshaft — illustrative, throws not specified';
  cylinder(crankshaft, 0.13, 0.13, 4.65, [0, 0, 0], MATERIAL.iron, new THREE.Vector3(1, 0, 0), 'Crankshaft');
  for (let i = 0; i < 6; i++) {
    const x = -1.72 + i * 0.69;
    cylinder(crankshaft, 0.18, 0.18, 0.16, [x, 0.02, 0], MATERIAL.iron, new THREE.Vector3(1, 0, 0), `Crank web ${i + 1}`);
    cylinder(crankshaft, 0.11, 0.11, 0.28, [x, 0.12, 0], MATERIAL.copper, new THREE.Vector3(1, 0, 0), `Journal ${i + 1}`);
  }
  internals.add(crankshaft);

  for (const bankSign of [-1, 1]) {
    const bank = new THREE.Group();
    bank.name = `Cylinder bank ${bankSign < 0 ? 'A' : 'B'} — bank angle schematic`;
    bank.position.set(0, 1.12, bankSign * 0.45);
    bank.rotation.x = bankSign * 0.52;
    box(bank, [4.55, 0.25, 0.92], [0, 0.18, 0], MATERIAL.dark, 'Bank deck');
    for (let index = 0; index < 6; index++) {
      const x = -1.72 + index * 0.69;
      const sleeve = cylinder(bank, BORE_RADIUS_M, BORE_RADIUS_M, 0.72, [x, 0.62, 0], MATERIAL.glass, UP, `Cylinder bore reference ${index + 1}`);
      sleeve.material = MATERIAL.glass;
      cylinder(bank, BORE_RADIUS_M * 1.2, BORE_RADIUS_M * 1.2, 0.18, [x, 1.08, 0], MATERIAL.casing, UP, `Head ${index + 1}`);
      const piston = cylinder(bank, BORE_RADIUS_M * 0.9, BORE_RADIUS_M * 0.9, 0.26, [x, 0.42, 0], MATERIAL.piston, UP, `Piston ${index + 1}`);
      const rod = cylinder(bank, BORE_RADIUS_M * 0.4, BORE_RADIUS_M * 0.55, 1, [x, 0, 0], MATERIAL.iron, UP, `Connecting rod ${index + 1}`);
      pistonSets.push({piston, rod, x, bankSign, bankIndex: index});
    }
    bankGroups.push(bank);
    internals.add(bank);
  }

  const intake = new THREE.Group();
  intake.name = 'Intake manifold';
  box(intake, [3.7, 0.24, 0.5], [0, 2.18, 0], MATERIAL.casing, 'Intake plenum — schematic');
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62;
    cylinder(intake, 0.07, 0.09, 0.48, [x, 1.94, -0.48], MATERIAL.air, new THREE.Vector3(0, 0.8, -0.6), `Intake runner ${i + 1}`);
    cylinder(intake, 0.07, 0.09, 0.48, [x, 1.94, 0.48], MATERIAL.air, new THREE.Vector3(0, 0.8, 0.6), `Intake runner ${i + 7}`);
  }
  assembly.add(intake);

  const exhaust = new THREE.Group();
  exhaust.name = 'Exhaust system';
  for (const side of [-1, 1]) {
    box(exhaust, [3.75, 0.2, 0.42], [0, 1.52, side * 0.98], MATERIAL.dark, 'Exhaust manifold — schematic');
    cylinder(exhaust, 0.12, 0.12, 1.2, [1.9, 1.65, side * 0.98], MATERIAL.exhaust, new THREE.Vector3(0, 0, 1), 'Exhaust outlet');
  }
  assembly.add(exhaust);

  const turbo = new THREE.Group();
  turbo.name = 'Turbocharger — schematic';
  const turboHousing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.13, 10, 28), MATERIAL.casing);
  turboHousing.position.set(-2.2, 1.5, 0);
  turbo.add(turboHousing);
  const compressor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), MATERIAL.iron);
  compressor.rotation.z = Math.PI / 2;
  compressor.position.set(-2.2, 1.5, 0);
  turbo.add(compressor);
  cylinder(turbo, 0.1, 0.1, 0.78, [-2.2, 1.5, 0], MATERIAL.copper, new THREE.Vector3(1, 0, 0), 'Turbo shaft');
  assembly.add(turbo);

  const cooling = new THREE.Group();
  cooling.name = 'Cooling circuit';
  box(cooling, [1.2, 1.85, 0.18], [-2.9, 0.95, 1.38], MATERIAL.casing, 'Radiator core — schematic');
  for (let i = 0; i < 7; i++) {
    box(cooling, [0.06, 1.72, 0.06], [-3.42 + i * 0.17, 0.95, 1.49], MATERIAL.iron, `Radiator fin ${i + 1}`);
  }
  const fan = new THREE.Group();
  fan.name = 'Cooling fan';
  cylinder(fan, 0.1, 0.1, 0.12, [-2.9, 0.95, 1.63], MATERIAL.iron, new THREE.Vector3(0, 0, 1), 'Fan hub');
  for (let i = 0; i < 5; i++) {
    const blade = box(fan, [0.09, 0.69, 0.07], [-2.9, 0.95, 1.66], MATERIAL.casing, `Fan blade ${i + 1}`);
    blade.rotation.z = (i * Math.PI * 2) / 5;
  }
  cooling.add(fan);
  assembly.add(cooling);

  const fuel = new THREE.Group();
  fuel.name = 'Fuel system';
  box(fuel, [1.45, 0.66, 0.8], [2.95, 0.18, 0.05], MATERIAL.casing, 'Fuel tank — capacity/location not supplied');
  cylinder(fuel, 0.09, 0.09, 3.2, [0.1, 1.56, 0.72], MATERIAL.fuel, new THREE.Vector3(1, 0, 0), 'Fuel rail — schematic');
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62;
    cylinder(fuel, 0.035, 0.035, 0.6, [x, 1.27, 0.72], MATERIAL.fuel, UP, `Injector feed ${i + 1}`);
  }
  assembly.add(fuel);

  const generator = new THREE.Group();
  generator.name = 'Generator unit';
  box(generator, [2.15, 1.35, 1.72], [3.55, 0.94, 0], MATERIAL.casing, 'Generator housing — envelope schematic');
  cylinder(generator, 0.66, 0.66, 1.15, [3.55, 0.94, 0], MATERIAL.copper, new THREE.Vector3(1, 0, 0), 'Generator rotor — schematic');
  for (let i = 0; i < 12; i++) {
    const coil = box(generator, [0.12, 0.9, 0.08], [3.55, 0.94, -0.68 + (i % 6) * 0.27], MATERIAL.iron, `Generator stator detail ${i + 1}`);
    coil.position.x += i < 6 ? -0.42 : 0.42;
  }
  assembly.add(generator);

  const accessories = new THREE.Group();
  accessories.name = 'Accessory housings';
  box(accessories, [1.0, 0.56, 0.64], [-1.18, 0.1, -1.35], MATERIAL.casing, 'Oil filter housing — schematic');
  box(accessories, [0.8, 0.68, 0.56], [0.18, 0.18, -1.34], MATERIAL.dark, 'Auxiliary pump — schematic');
  assembly.add(accessories);

  const moving = {crankshaft, pistonSets, turboHousing, compressor, coolingFan: fan, generator};
  return {assembly, shell, internals, bankGroups, intake, exhaust, turbo, cooling, fuel, generator, accessories, moving};
}

export function createPowerpack() {
  const root = new THREE.Group();
  root.name = 'Diesel powerpack cutaway demonstrator';
  const floor = box(root, [9.4, 0.16, 5.2], [0, -0.24, 0], MATERIAL.dark, 'Powerpack presentation plinth');
  floor.receiveShadow = true;
  const model = makeEngine(root);
  const paths = [];
  const path = (points, color) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.035, 6, false), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.6}));
    root.add(line);
    const packets = [];
    for (let i = 0; i < 6; i++) {
      const packet = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({color}));
      packet.userData.offset = i / 6;
      root.add(packet);
      packets.push(packet);
    }
    paths.push({line, curve, packets});
  };
  path([[-3.4, 2.2, -1.4], [-2.4, 2.6, -0.7], [-0.8, 2.4, 0], [0.4, 2.3, 0]], '#319ac1');
  path([[-2.8, 1.6, 1.1], [-1.4, 1.8, 1.2], [0.2, 1.7, 1.1], [1.4, 1.6, 0.7]], '#eb9635');
  path([[-1.8, 0.3, -1.2], [-0.4, 0.1, -1.4], [1.2, 0.15, -1.1]], '#42a68c');

  function apply(state) {
    const mode = state.cutaway ?? 'glass';
    const selector = state.selectedSubsystem ?? 'all';
    const shellSolid = mode === 'solid';
    model.shell.visible = selector === 'all' || selector === 'cylinderBank';
    model.shell.traverse((node) => {
      if (node.isMesh) {
        node.material = shellSolid ? MATERIAL.casing : MATERIAL.glass;
        node.visible = !(mode === 'section' && node.position.z > 0);
      }
    });
    model.internals.visible = !shellSolid;
    model.bankGroups.forEach((bank) => {
      bank.visible = selector === 'all' || selector === 'cylinderBank' || selector === 'pistons';
    });
    model.moving.crankshaft.visible = selector === 'all' || selector === 'crankshaft';
    model.intake.visible = selector === 'all' || selector === 'cylinderBank';
    model.exhaust.visible = selector === 'all' || selector === 'cylinderBank';
    model.turbo.visible = selector === 'all' || selector === 'turbo';
    model.cooling.visible = selector === 'all' || selector === 'cooling';
    model.fuel.visible = selector === 'all' || selector === 'fuel';
    model.generator.visible = selector === 'all' || selector === 'generator';
    model.accessories.visible = selector === 'all';
    const t = state.crankAngleDeg * Math.PI / 180;
    model.moving.crankshaft.rotation.x = t;
    model.moving.turboHousing.rotation.y = state.engineRpm * 0.015;
    model.moving.compressor.rotation.x = state.engineRpm * 0.015;
    model.moving.coolingFan.rotation.x = state.engineRpm * 0.002;
    model.moving.generator.rotation.x = state.crankAngleDeg * Math.PI / 180;
    model.moving.pistonSets.forEach(({piston, rod, x, bankSign, bankIndex}) => {
      const angle = bankIndex === 0 && bankSign === -1 ? t : 0;
      const pistonY = 0.42 + (bankIndex === 0 && bankSign === -1 ? CRANK_RADIUS_M * Math.cos(angle) : 0);
      piston.position.y = pistonY;
      if (bankIndex === 0 && bankSign === -1) {
        const pin = [x, 0.02 + CRANK_RADIUS_M * Math.cos(angle), CRANK_RADIUS_M * Math.sin(angle)];
        rodBetween(rod, [x, pistonY - 0.13, 0], pin);
      }
    });

    const exploded = mode === 'exploded';
    model.generator.position.x = exploded ? 1.4 : 0;
    model.cooling.position.z = exploded ? 1.2 : 0;
    model.turbo.position.x = exploded ? -0.8 : 0;
    model.intake.position.y = exploded ? 0.8 : 0;
    model.exhaust.position.y = exploded ? -0.65 : 0;
    const active = state.engineRpm > 0.5 && (state.mode === 'powerpack' || state.mode === 'maintenance');
    paths.forEach(({line, curve, packets}, pathIndex) => {
      line.visible = active && (pathIndex !== 1 || state.engineLoad > 0);
      packets.forEach((packet) => {
        packet.visible = line.visible && state.engineLoad > 0.02;
        packet.position.copy(curve.getPoint((state.time * (0.18 + state.engineLoad * 0.6) + packet.userData.offset) % 1));
      });
    });
    return {root, bounds: {length: 9.4, width: 5.2, height: 3.6}};
  }

  root.userData.apply = apply;
  return root;
}
