// The inside of each car, shown in the cutaway: floor, seats, tables, luggage racks, lighting, vestibule partitions with
// glass gangway doors, toilets, catering and the driver's cab.
//
// Sources: facilities per car from S1/S3; purple seats, white walls, ceiling lights, luggage racks, signs and tables are
// visible in tour/. Seat counts are retained from S1. Exact seat pitch, fixture sizes and first-class layout are inferred
// because the tour images do not provide dimensioned plans.
//
// Coordinates are car-local: u along the car (from the nose on driving cars, from the leading end otherwise), y above
// rail, and z given in the train's world sense (+z = right-hand side) and converted for cars that are turned round.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GEOM} from '../data/train.js';

export const FLOOR = 1.17; // saloon floor above rail (inferred)
const WALL = 1.28; // inner face of the side wall (inferred)

const MAT = {
  floor: new THREE.MeshStandardMaterial({color: '#3a3f4a', roughness: 0.95}),
  wall: new THREE.MeshStandardMaterial({color: '#f0efea', roughness: 0.72}),
  std: new THREE.MeshStandardMaterial({color: '#6b3e8a', roughness: 0.82}),
  first: new THREE.MeshStandardMaterial({color: '#512f6f', roughness: 0.78}),
  frame: new THREE.MeshStandardMaterial({color: '#c5cbd0', roughness: 0.42, metalness: 0.32}),
  table: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.48}),
  rack: new THREE.MeshStandardMaterial({color: '#aab4bd', roughness: 0.35, metalness: 0.55}),
  trim: new THREE.MeshStandardMaterial({color: '#145394', roughness: 0.55}),
  sign: new THREE.MeshStandardMaterial({color: '#eef3f1', roughness: 0.62}),
  warning: new THREE.MeshStandardMaterial({color: '#e5bb42', roughness: 0.68}),
  light: new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#fff6e2', emissiveIntensity: 0.9}),
  glass: new THREE.MeshStandardMaterial({color: '#9fc3d8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false}),
  wc: new THREE.MeshStandardMaterial({color: '#ecebe6', roughness: 0.6}),
  steel: new THREE.MeshStandardMaterial({color: '#b3b9bf', roughness: 0.3, metalness: 0.85}),
  desk: new THREE.MeshStandardMaterial({color: '#2b2f35', roughness: 0.6}),
  screen: new THREE.MeshStandardMaterial({color: '#0a1420', emissive: '#3aa0ff', emissiveIntensity: 0.55}),
  fridge: new THREE.MeshStandardMaterial({color: '#dfe8ee', emissive: '#bfe3ff', emissiveIntensity: 0.25, roughness: 0.2}),
};

// ASSUMPTION: seat shells and armrests are light grey; the tour images show their colour but not their construction.
// Keep upholstery and shells separate so the repeated seats can still be instanced.
const SEAT_UPHOLSTERY = (() => {
  const parts = [];
  const box = (w, h, d, x, y, z, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(g);
  };
  box(0.5, 0.11, 0.44, 0.0, 0.43, 0);
  box(0.11, 0.66, 0.42, -0.21, 0.84, 0, 0.13);
  box(0.11, 0.14, 0.37, -0.29, 1.24, 0, 0.13);
  return mergeGeometries(parts);
})();

const SEAT_FRAME = (() => {
  const parts = [];
  const box = (w, h, d, x, y, z, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(g);
  };
  box(0.1, 0.34, 0.3, 0.02, 0.17, 0);
  box(0.1, 0.76, 0.5, -0.29, 0.84, 0, 0.13);
  box(0.11, 0.22, 0.46, -0.35, 1.24, 0, 0.13);
  for (const z of [-0.23, 0.23]) {
    box(0.42, 0.055, 0.05, -0.02, 0.62, z);
    box(0.05, 0.42, 0.05, -0.2, 0.56, z);
  }
  return mergeGeometries(parts);
})();

const tagged = (m, ...tags) => {
  m.userData.tags = tags;
  return m;
};

export function buildInterior({v, driving, len, flip}) {
  const g = new THREE.Group();
  const Z = (z) => (flip ? -z : z);
  const add = (geo, mat, u, y, z, tags) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(u, y, Z(z));
    m.receiveShadow = true;
    m.castShadow = true;
    if (tags) tagged(m, ...tags);
    g.add(m);
    return m;
  };
  const addInstances = (geo, mat, placements, role) => {
    if (!placements.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, placements.length);
    if (role) mesh.userData.role = role;
    const dummy = new THREE.Object3D();
    placements.forEach(({u, y, z}, i) => {
      dummy.position.set(u, y, Z(z));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  const seats = {std: [], first: []};
  const tables = [];
  const rackBrackets = [];
  const grabBars = [];
  let placed = {std: 0, first: 0};

  // Floor, ceiling light trays and blue trim over the windows.
  const u0 = driving ? 1.2 : 0.35;
  add(new THREE.BoxGeometry(len - u0 - 0.35, 0.06, 2.58), MAT.floor, (u0 + len - 0.35) / 2, FLOOR - 0.03, 0);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(len - u0 - 0.7, 0.035, 0.1), MAT.light, (u0 + len - 0.7) / 2, 3.43, s * 0.74);
    add(new THREE.BoxGeometry(len - u0 - 0.7, 0.055, 0.035), MAT.trim, (u0 + len - 0.7) / 2, 2.98, s * 1.2);
  }

  // ASSUMPTION: seat pitch and table-bay positions are representative; the tour images are not dimensioned plans.
  // A run of saloon seating between u0 and u1; cols = z positions.
  const saloon = (a, b, kind, pitch, cols, max = 999) => {
    const n = Math.floor((b - a) / pitch);
    const facing = flip ? -1 : 1;
    const rows = [];
    for (let i = 0; i < n; i++) {
      const u = a + pitch * (i + 0.5);
      let rowSeats = 0;
      for (const z of cols) {
        if (placed[kind] >= max) break;
        seats[kind].push([u, z, facing]);
        placed[kind]++;
        rowSeats++;
      }
      if (rowSeats) rows.push(u);
      if (placed[kind] >= max) break;
    }
    const tableSides = [-1, 1].map((side) => {
      const group = cols.filter((z) => Math.sign(z) === side);
      return group.length > 1 ? (group[0] + group[group.length - 1]) / 2 : group[0];
    });
    for (let i = 1; i < rows.length; i++) {
      const u = (rows[i - 1] + rows[i]) / 2;
      for (const z of tableSides) tables.push({u, z});
    }
    // Overhead luggage racks with metal lips and repeated supports.
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(b - a, 0.035, 0.42), MAT.rack, (a + b) / 2, 2.8, s * 1.04);
      add(new THREE.BoxGeometry(b - a, 0.025, 0.035), MAT.steel, (a + b) / 2, 2.68, s * 1.23);
      for (let u = a + 0.7; u < b; u += 1.5) rackBrackets.push({u, y: 2.64, z: s * 1.04});
    }
    add(new THREE.BoxGeometry(b - a - 0.3, 0.025, 0.28), MAT.light, (a + b) / 2, 3.29, 0);
  };
  const STD = [-0.99, -0.53, 0.53, 0.99]; // 2+2
  const FIRST = [-0.97, -0.5, 0.86]; // 2+1

  // vestibule partition with a glass gangway door
  const partition = (u) => {
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 2.12, 0.8), MAT.wall, u, FLOOR + 1.06, s * 0.88);
    add(new THREE.BoxGeometry(0.06, 0.18, 0.96), MAT.wall, u, FLOOR + 2.03, 0);
    const d = add(new THREE.BoxGeometry(0.03, 1.94, 0.94), MAT.glass, u, FLOOR + 0.97, 0, ['gangway']);
    d.castShadow = false;
    for (const z of [-0.43, 0.43]) add(new THREE.BoxGeometry(0.05, 1.96, 0.045), MAT.frame, u, FLOOR + 0.97, z);
    for (const z of [-0.31, 0.31]) add(new THREE.BoxGeometry(0.035, 0.48, 0.025), MAT.steel, u - 0.035, FLOOR + 1.0, z);
  };
  const toilet = (a, b, z, w) => {
    // ASSUMPTION: fixture positions are representative; the tour images show the accessible rooms but not their plans.
    const centre = (a + b) / 2;
    const z0 = z - w / 2;
    const z1 = z + w / 2;
    add(new THREE.BoxGeometry(0.06, 2.1, w), MAT.wc, a, FLOOR + 1.05, z);
    add(new THREE.BoxGeometry(b - a, 2.1, 0.06), MAT.wc, centre, FLOOR + 1.05, z1);
    add(new THREE.BoxGeometry(0.06, 2.1, (w - 0.62) / 2), MAT.wc, b, FLOOR + 1.05, z0 + (w - 0.62) / 4);
    add(new THREE.BoxGeometry(0.06, 2.1, (w - 0.62) / 2), MAT.wc, b, FLOOR + 1.05, z1 - (w - 0.62) / 4);
    add(new THREE.BoxGeometry(0.04, 1.9, 0.58), MAT.wall, b, FLOOR + 0.95, z);
    add(new THREE.CylinderGeometry(0.18, 0.21, 0.3, 12), MAT.wc, a + 0.55, FLOOR + 0.16, z);
    add(new THREE.BoxGeometry(0.34, 0.08, 0.28), MAT.wc, a + 0.48, FLOOR + 0.42, z - w * 0.2);
    add(new THREE.BoxGeometry(0.38, 0.08, 0.28), MAT.table, b - 0.35, FLOOR + 0.85, z - w * 0.22);
    for (const s of [-1, 1]) grabBars.push({u: centre, y: FLOOR + 0.58, z: z + s * (w * 0.32)});
  };

  const passengerDoors = driving ? GEOM.drivingDoors : GEOM.interDoors;
  for (const door of passengerDoors) {
    add(new THREE.BoxGeometry(0.08, 0.018, 2.42), MAT.warning, door, FLOOR + 0.012, 0);
    for (const s of [-1, 1]) {
      grabBars.push({u: door + s * 0.72, y: FLOOR + 0.5, z: s * 1.02});
      add(new THREE.BoxGeometry(0.42, 0.3, 0.035), MAT.sign, door + s * 1.0, 2.72, s * 1.19);
      add(new THREE.BoxGeometry(0.32, 0.08, 0.018), MAT.trim, door + s * 1.0, 2.79, s * 1.215);
    }
  }

  if (driving) {
    // driver's cab: desk with screens, driver's seat, back wall
    add(new THREE.BoxGeometry(0.85, 0.95, 2.3), MAT.desk, 2.75, FLOOR + 0.47, 0);
    const top = add(new THREE.BoxGeometry(0.7, 0.06, 2.2), MAT.desk, 3.05, FLOOR + 1.02, 0);
    top.rotation.z = 0.3;
    for (const z of [-0.6, -0.15, 0.35]) {
      const sc = add(new THREE.BoxGeometry(0.03, 0.24, 0.36), MAT.screen, 2.95, FLOOR + 1.2, z);
      sc.rotation.z = 0.35;
    }
    const ds = new THREE.Mesh(SEAT_UPHOLSTERY, MAT.desk);
    ds.position.set(3.9, FLOOR, Z(-0.35));
    ds.rotation.y = Math.PI;
    const dsFrame = new THREE.Mesh(SEAT_FRAME, MAT.frame);
    dsFrame.position.copy(ds.position);
    dsFrame.rotation.copy(ds.rotation);
    g.add(ds, dsFrame);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.08, 2.1, 0.85), MAT.wall, 5.6, FLOOR + 1.05, s * 0.86);
    add(new THREE.BoxGeometry(0.05, 1.95, 0.9), MAT.desk, 5.62, FLOOR + 0.98, 0);
    const [d1, d2] = GEOM.drivingDoors;
    partition(d1 + 1.18);
    partition(d2 - 1.15);
    const sa = d1 + 1.25;
    const sb = d2 - 1.2;
    // universally accessible toilet next to the vestibule (S1/S3), with an aisle past it
    toilet(sa, sa + 2.5, 0.32, 1.9);
    if (v.type === 'DPTF') {
      // first class and the kitchen at the inner end (S1)
      saloon(sa + 2.6, sb - 2.9, 'first', 1.08, FIRST, v.seats.first);
      for (const s of [-1, 1]) {
        add(new THREE.BoxGeometry(2.6, 0.92, 0.62), MAT.steel, sb - 1.45, FLOOR + 0.46, s * 0.95, ['catering']);
        add(new THREE.BoxGeometry(2.6, 0.55, 0.42), MAT.steel, sb - 1.45, FLOOR + 1.85, s * 1.05, ['catering']);
      }
      add(new THREE.BoxGeometry(0.06, 2.1, 2.56), MAT.wall, sb - 2.85, FLOOR + 1.05, 0).scale.z = 0.35;
    } else {
      saloon(sa + 2.6, sb, 'std', 0.86, STD, v.seats.standard);
    }
    // luggage stack at the inner end
    add(new THREE.BoxGeometry(1.1, 1.6, 0.5), MAT.rack, len - 1.0, FLOOR + 0.8, 1.0);
  } else {
    const [d1, d2] = GEOM.interDoors;
    const a = d1 + 1.15;
    const b = d2 - 1.15;
    partition(a);
    partition(b);
    if (v.type === 'MC') {
      // first class at the end next to coach E, then standard (S1/S3)
      saloon(a + 0.1, 10.6, 'first', 1.05, FIRST, v.seats.first);
      partition(10.75);
      toilet(b - 1.5, b - 0.05, 0.62, 1.32);
      saloon(10.85, b - 1.55, 'std', 0.86, STD, v.seats.standard);
    } else if (v.coach === 'B') {
      // café bar mid-car (S3) between two standard saloons
      const c0 = len / 2 - 1.9;
      const c1 = len / 2 + 1.9;
      saloon(a + 0.05, c0, 'std', 0.86, STD);
      saloon(c1, b - 0.05, 'std', 0.86, STD);
      add(new THREE.BoxGeometry(c1 - c0 - 0.4, 1.0, 0.72), MAT.steel, len / 2, FLOOR + 0.5, 0.92, ['catering']);
      add(new THREE.BoxGeometry(c1 - c0 - 0.4, 0.05, 0.85), MAT.table, len / 2, FLOOR + 1.02, 0.86, ['catering']);
      add(new THREE.BoxGeometry(1.1, 1.75, 0.55), MAT.fridge, len / 2 - 0.9, FLOOR + 0.88, -1.0, ['catering']);
      add(new THREE.BoxGeometry(1.4, 0.95, 0.55), MAT.steel, len / 2 + 0.8, FLOOR + 0.48, -1.0, ['catering']);
    } else {
      // standard saloon with two space-saver toilets (S1)
      toilet(a + 0.05, a + 1.4, 0.66, 1.25);
      toilet(b - 1.4, b - 0.05, 0.66, 1.25);
      saloon(a + 1.5, b - 1.5, 'std', 0.86, STD, v.seats.standard);
    }
  }

  // Instanced seat upholstery, shells, rack supports and grab rails.
  const dummy = new THREE.Object3D();
  for (const kind of ['std', 'first']) {
    const list = seats[kind];
    if (!list.length) continue;
    const upholstery = new THREE.InstancedMesh(SEAT_UPHOLSTERY, MAT[kind], list.length);
    const frames = new THREE.InstancedMesh(SEAT_FRAME, MAT.frame, list.length);
    list.forEach(([u, z, f], i) => {
      dummy.position.set(u, FLOOR, Z(z));
      dummy.rotation.set(0, f > 0 ? 0 : Math.PI, 0);
      dummy.updateMatrix();
      upholstery.setMatrixAt(i, dummy.matrix);
      frames.setMatrixAt(i, dummy.matrix);
    });
    upholstery.instanceMatrix.needsUpdate = true;
    frames.instanceMatrix.needsUpdate = true;
    upholstery.castShadow = frames.castShadow = true;
    upholstery.receiveShadow = frames.receiveShadow = true;
    g.add(upholstery, frames);
  }
  addInstances(new THREE.BoxGeometry(0.045, 0.34, 0.045), MAT.steel, rackBrackets);
  addInstances(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 8), MAT.steel, grabBars);
  addInstances(
    new THREE.BoxGeometry(0.32, 0.04, 0.48),
    MAT.table,
    tables.map(({u, z}) => ({u, y: FLOOR + 0.72, z})),
    'seat-table',
  );
  addInstances(
    new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8),
    MAT.steel,
    tables.map(({u, z}) => ({u, y: FLOOR + 0.36, z})),
    'seat-table-support',
  );
  g.userData.tables = tables.length;
  g.userData.seats = placed;
  g.visible = false;
  return g;
}
