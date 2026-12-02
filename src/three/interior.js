// The inside of each car, shown in the cutaway: floor, seats, tables, luggage racks, lighting, vestibule partitions with
// glass gangway doors, toilets, catering and the driver's cab.
//
// Sources: seat counts per car from S1 (Fig. 2, design layout); facilities per car from S1/S3; red standard-class seats
// from the saloon photograph (materials/images/h2.jpg, S7). The exact row positions, pitch, table bays, toilet and
// counter sizes, and the first-class seat colour are INFERRED for a representative layout, not taken from drawings.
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
  wall: new THREE.MeshStandardMaterial({color: '#dedbd4', roughness: 0.7}),
  std: new THREE.MeshStandardMaterial({color: '#a3212a', roughness: 0.8}), // red standard seats (h2.jpg)
  first: new THREE.MeshStandardMaterial({color: '#4b2531', roughness: 0.6}), // first class: inferred colour
  frame: new THREE.MeshStandardMaterial({color: '#5f656c', roughness: 0.5, metalness: 0.5}),
  table: new THREE.MeshStandardMaterial({color: '#cfc7b8', roughness: 0.5}),
  rack: new THREE.MeshStandardMaterial({color: '#9aa1a8', roughness: 0.35, metalness: 0.6}),
  light: new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#fff6e2', emissiveIntensity: 0.9}),
  glass: new THREE.MeshStandardMaterial({color: '#9fc3d8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false}),
  wc: new THREE.MeshStandardMaterial({color: '#ecebe6', roughness: 0.6}),
  steel: new THREE.MeshStandardMaterial({color: '#b3b9bf', roughness: 0.3, metalness: 0.85}),
  desk: new THREE.MeshStandardMaterial({color: '#2b2f35', roughness: 0.6}),
  screen: new THREE.MeshStandardMaterial({color: '#0a1420', emissive: '#3aa0ff', emissiveIntensity: 0.55}),
  fridge: new THREE.MeshStandardMaterial({color: '#dfe8ee', emissive: '#bfe3ff', emissiveIntensity: 0.25, roughness: 0.2}),
};

// one seat facing +u: pedestal, cushion, raked back with headrest, armrest
const SEAT = (() => {
  const parts = [];
  const box = (w, h, d, x, y, z, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(g);
  };
  box(0.1, 0.34, 0.3, 0.02, 0.17, 0);
  box(0.5, 0.11, 0.44, 0.0, 0.43, 0);
  box(0.11, 0.7, 0.44, -0.24, 0.84, 0, 0.13);
  box(0.13, 0.17, 0.4, -0.3, 1.24, 0, 0.13);
  box(0.42, 0.05, 0.05, -0.02, 0.62, 0.22);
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
  const seats = {std: [], first: []};
  const tables = [];
  let placed = {std: 0, first: 0};

  // floor, ceiling light strip
  const u0 = driving ? 1.2 : 0.35;
  add(new THREE.BoxGeometry(len - u0 - 0.35, 0.06, 2.58), MAT.floor, (u0 + len - 0.35) / 2, FLOOR - 0.03, 0);

  // a run of saloon seating between u0 and u1; cols = z positions; seats face the centre of the run, with tables at
  // the central bay (inferred, typical of the class)
  const saloon = (a, b, kind, pitch, cols, max = 999) => {
    const n = Math.floor((b - a) / pitch);
    const half = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const facing = i < half ? 1 : -1;
      const u = a + pitch * (i + 0.5) + (facing > 0 ? -0.05 : 0.05);
      for (const z of cols) {
        if (placed[kind] >= max) break;
        seats[kind].push([u, z, facing]);
        placed[kind]++;
      }
    }
    // table bay where the two halves meet, and one at each end of the run
    if (n >= 2) {
      const mid = a + pitch * half;
      for (const z of [cols[0], cols[cols.length - 1]]) tables.push([mid, z < 0 ? -0.8 : 0.8]);
    }
    // overhead luggage racks and the light strip over this saloon
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(b - a, 0.035, 0.42), MAT.rack, (a + b) / 2, 2.8, s * 1.04);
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
  };
  const toilet = (a, b, z, w) => {
    add(new THREE.BoxGeometry(b - a, 2.1, w), MAT.wc, (a + b) / 2, FLOOR + 1.05, z);
  };

  if (driving) {
    // driver's cab: desk with screens, driver's seat, back wall
    add(new THREE.BoxGeometry(0.85, 0.95, 2.3), MAT.desk, 2.75, FLOOR + 0.47, 0);
    const top = add(new THREE.BoxGeometry(0.7, 0.06, 2.2), MAT.desk, 3.05, FLOOR + 1.02, 0);
    top.rotation.z = 0.3;
    for (const z of [-0.6, -0.15, 0.35]) {
      const sc = add(new THREE.BoxGeometry(0.03, 0.24, 0.36), MAT.screen, 2.95, FLOOR + 1.2, z);
      sc.rotation.z = 0.35;
    }
    const ds = new THREE.Mesh(SEAT, MAT.desk);
    ds.position.set(3.9, FLOOR, Z(-0.35));
    ds.rotation.y = Math.PI;
    g.add(ds);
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

  // instanced seats and tables
  const dummy = new THREE.Object3D();
  for (const kind of ['std', 'first']) {
    const list = seats[kind];
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(SEAT, MAT[kind], list.length);
    list.forEach(([u, z, f], i) => {
      dummy.position.set(u, FLOOR, Z(z));
      dummy.rotation.set(0, f > 0 ? 0 : Math.PI, 0);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    g.add(im);
  }
  for (const [u, z] of tables) add(new THREE.BoxGeometry(0.62, 0.035, 0.86), MAT.table, u, FLOOR + 0.72, z);
  g.userData.seats = placed;
  g.visible = false;
  return g;
}
