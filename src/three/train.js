// The Class 801/1 Azuma as geometry built from code.
//
// Body: one measured cross-section (2.7 m wide, ~3.62 m roof, S2/S7) lofted along the car. On the driving cars the
// section is squeezed between a side profile (nose tip ~1.0 m above rail, raked windscreen, full roof ~5.8 m back) and
// rounded in plan, which gives the "One Motion Form" nose (S1) in a single smooth surface.
// World frame: the train runs toward +x, y is up, +z is the right-hand side in the direction of travel.
// The leading nose sits at x = X_FRONT; the scenery scrolls past (see world.js).
import * as THREE from 'three';
import {GEOM, VEHICLES} from '../data/train.js';
import {makeAtlas, makeLiveryMaterial} from './livery.js';
import {buildInterior} from './interior.js';
import {buildDeviceMeshes} from './devices3d.js';

// the cutaway: world-space planes shared by every car (see setCutaway)
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3);
const GHOST = new THREE.Plane(new THREE.Vector3(0, 0, -1), -3);

const G = GEOM;
export const TRAIN_LEN = 129.7; // S2
export const X_FRONT = TRAIN_LEN / 2;
const BODY_Y0 = G.bodyBottom;
const BODY_Y1 = G.roof;

// ------------------------------------------------------------------ cross-section (right half, bottom centre -> roof centre)
const HALF = [
  [0.0, BODY_Y0],
  [0.9, BODY_Y0],
  [1.22, 1.0],
  [1.33, 1.12],
  [1.35, 1.4],
  [1.35, 1.95],
  [1.33, 2.55],
  [1.295, 2.98],
  [1.2, 3.26],
  [1.02, 3.46],
  [0.72, 3.58],
  [0.35, 3.615],
  [0.0, BODY_Y1],
];
function sectionPoints(n = 30) {
  const curve = new THREE.SplineCurve(HALF.map(([z, y]) => new THREE.Vector2(z, y)));
  const pts = curve.getSpacedPoints(n - 1);
  pts[0].set(0, BODY_Y0);
  pts[n - 1].set(0, BODY_Y1);
  const ring = [...pts.map((p) => [p.x, p.y])];
  for (let i = n - 2; i >= 0; i--) ring.push([-pts[i].x, pts[i].y]);
  return ring; // 2n-1 points, closed at the bottom centre
}
const RING = sectionPoints(30);

// ------------------------------------------------------------------ nose profiles, u = metres from the tip
// traced from the 5-car side elevation (materials/images/h4.png, 29.7 px/m horizontal, 31.8 px/m vertical), then
// lengthened by 10 % to match the photographs (h1.jpg, h3.jpg)
const NOSE_K = 1.1;
const UPPER = [[0, 1.13], [0.2, 1.5], [0.4, 1.73], [0.61, 1.92], [0.81, 2.1], [1.01, 2.28], [1.21, 2.44], [1.42, 2.6], [1.62, 2.74], [1.82, 2.88], [2.02, 3.01], [2.23, 3.13], [2.43, 3.26], [2.63, 3.36], [2.83, 3.46], [3.03, 3.54], [3.3, 3.6], [3.7, BODY_Y1]].map(([u, y]) => [u * NOSE_K, y]);
const LOWER = [[0, 1.13], [0.07, 0.82], [0.2, 0.6], [0.5, 0.42], [1.0, 0.38], [1.75, 0.38], [1.95, 0.62], [2.1, BODY_Y0]].map(([u, y]) => [u * NOSE_K, y]);
const interp = (tab, x, xi = 0, yi = 1) => {
  if (x <= tab[0][xi]) return tab[0][yi];
  for (let k = 1; k < tab.length; k++) {
    const a = tab[k - 1];
    const b = tab[k];
    if (x <= b[xi]) {
      const t = (x - a[xi]) / (b[xi] - a[xi]);
      // smooth the polyline a little
      const s = t * t * (3 - 2 * t);
      const tt = 0.65 * t + 0.35 * s;
      return a[yi] + (b[yi] - a[yi]) * tt;
    }
  }
  return tab[tab.length - 1][yi];
};
const yTop = (u) => interp(UPPER, u);
const yBot = (u) => interp(LOWER, u);
// u at which the silhouette reaches height y (the nose front, in side view)
const UPPER_INV = UPPER.map(([u, y]) => [y, u]);
const LOWER_INV = LOWER.slice(0, 5).map(([u, y]) => [y, u]).reverse();
// note: LOWER[0..4] is monotone in y, so it can be inverted
const front = (y) => (y >= UPPER[0][1] ? interp(UPPER_INV, y) : interp(LOWER_INV, y));
// plan rounding length: short at the buffer beam, long around the wrapped windscreen
const roundLen = (y) => 1.3 + 0.95 * THREE.MathUtils.smoothstep(y, 1.2, 3.1);
const plan = (u, y) => {
  const d = Math.max(0, u - front(y));
  const L = roundLen(y);
  if (d >= L) return 1;
  const x = d / L;
  return Math.pow(1 - Math.pow(1 - x, 2.15), 1 / 2.15);
};

/** Lofted body surface. driving: nose at u = 0. Returns {body, cap} geometries in car-local coordinates. */
export function buildBody(driving, len) {
  const us = [];
  if (driving) {
    const N = 84;
    for (let i = 0; i <= N; i++) us.push(0.003 + 4.6 * Math.pow(i / N, 1.5));
    for (let u = 5.4; u < len - 0.6; u += 1.2) us.push(u);
  } else {
    us.push(0, 0.05, 0.14, 0.3, 0.6);
    for (let u = 1.4; u < len - 0.6; u += 1.2) us.push(u);
  }
  us.push(len - 0.6, len - 0.3, len - 0.14, len - 0.05, len);
  const endScale = (u) => {
    const d = Math.min(driving ? 99 : u, len - u);
    if (d >= 0.3) return 1;
    const x = 1 - d / 0.3;
    return 1 - 0.045 * x * x;
  };
  const R = RING.length;
  const pos = new Float32Array(us.length * R * 3);
  let o = 0;
  for (const u of us) {
    const yb = driving ? yBot(u) : BODY_Y0;
    const yt = driving ? yTop(u) : BODY_Y1;
    const es = endScale(u);
    for (const [z, y] of RING) {
      let yy = yb + ((y - BODY_Y0) / (BODY_Y1 - BODY_Y0)) * (yt - yb);
      let zz = z * (driving ? plan(u, yy) : 1);
      // the car end tapers a little toward the gangway
      const cy = 2.2;
      zz *= es;
      yy = cy + (yy - cy) * (0.5 + 0.5 * es);
      pos[o++] = u;
      pos[o++] = yy;
      pos[o++] = zz;
    }
  }
  const idx = [];
  for (let i = 0; i < us.length - 1; i++)
    for (let j = 0; j < R - 1; j++) {
      const a = i * R + j;
      const b = a + R;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let k = 0; k < nrm.count; k++) if (Math.abs(nrm.getX(k)) + Math.abs(nrm.getY(k)) + Math.abs(nrm.getZ(k)) < 1e-6) nrm.setXYZ(k, -1, 0, 0);
  // end caps (gangway ends): a fan over the last ring
  const capGeo = (ringIndex, flipFace) => {
    const p = [];
    const base = ringIndex * R * 3;
    let cx = 0;
    let cy = 0;
    for (let j = 0; j < R; j++) {
      cx += pos[base + j * 3 + 2];
      cy += pos[base + j * 3 + 1];
    }
    cx /= R;
    cy /= R;
    const u = pos[base];
    for (let j = 0; j < R - 1; j++) {
      const a = [u, pos[base + j * 3 + 1], pos[base + j * 3 + 2]];
      const b = [u, pos[base + (j + 1) * 3 + 1], pos[base + (j + 1) * 3 + 2]];
      const c = [u, cy, cx];
      if (flipFace) p.push(...a, ...c, ...b);
      else p.push(...a, ...b, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  };
  const caps = [capGeo(us.length - 1, false)];
  if (!driving) caps.push(capGeo(0, true));
  return {body: geo, caps};
}

// ------------------------------------------------------------------ materials shared by equipment (cloned per car)
const MAT = {
  frame: () => new THREE.MeshStandardMaterial({color: '#2c2f33', roughness: 0.62, metalness: 0.35}),
  steel: () => new THREE.MeshStandardMaterial({color: '#8a8e93', roughness: 0.32, metalness: 0.9}),
  rubber: () => new THREE.MeshStandardMaterial({color: '#141516', roughness: 0.85, metalness: 0}),
  box: (tex) => new THREE.MeshStandardMaterial({color: '#a7acb1', roughness: 0.55, metalness: 0.2, map: tex}),
  skirt: () => new THREE.MeshStandardMaterial({color: '#25282c', roughness: 0.6, metalness: 0.2}),
  roof: () => new THREE.MeshStandardMaterial({color: '#4a4e54', roughness: 0.55, metalness: 0.25}),
  insul: () => new THREE.MeshStandardMaterial({color: '#7a3b22', roughness: 0.4, metalness: 0}),
  copper: () => new THREE.MeshStandardMaterial({color: '#3a3a3a', roughness: 0.4, metalness: 0.6}),
  disc: () => new THREE.MeshStandardMaterial({color: '#9da2a7', roughness: 0.28, metalness: 0.95}),
  spring: () => new THREE.MeshStandardMaterial({color: '#3d4f6e', roughness: 0.5, metalness: 0.3}),
  zone: () => new THREE.MeshBasicMaterial({color: '#00a6d6', transparent: true, opacity: 0.0, depthWrite: false}),
};

function louvreTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#cfd3d7';
  g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 64) {
    g.fillStyle = '#9ea4aa';
    g.fillRect(x, 0, 2, 128);
    for (let y = 20; y < 108; y += 9) {
      g.fillStyle = '#5c6268';
      g.fillRect(x + 14, y, 36, 3);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const shadowed = (o) => {
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return o;
};
const tag = (mesh, ...tags) => {
  mesh.userData.tags = tags;
  return mesh;
};

// ------------------------------------------------------------------ bogie
const wheelGeo = (() => {
  // wheel profile around the axle (x = radius, y = along axle), with flange on the inside
  const r = G.wheelD / 2;
  const prof = [[0.09, -0.07], [0.3, -0.07], [0.38, -0.06], [r, -0.06], [r + 0.0, 0.05], [r + 0.03, 0.06], [r + 0.03, 0.075], [r - 0.02, 0.08], [0.33, 0.06], [0.12, 0.06], [0.09, 0.07]];
  const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  g.rotateX(Math.PI / 2);
  return g;
})();
const axleGeo = new THREE.CylinderGeometry(0.085, 0.085, 2.06, 16).rotateX(Math.PI / 2);
const discGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 32).rotateX(Math.PI / 2);
const springGeo = (() => {
  const pts = [];
  for (let k = 0; k <= 96; k++) {
    const a = (k / 96) * Math.PI * 2 * 4.5;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.1, (k / 96) * 0.26, Math.sin(a) * 0.1));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.022, 6);
})();
const sideFrameGeo = (() => {
  const s = new THREE.Shape();
  const L = 1.95;
  s.moveTo(-L, 0.66);
  s.lineTo(-L, 0.86);
  s.lineTo(-1.05, 0.88);
  s.quadraticCurveTo(-0.7, 0.88, -0.55, 0.62);
  s.lineTo(0.55, 0.62);
  s.quadraticCurveTo(0.7, 0.88, 1.05, 0.88);
  s.lineTo(L, 0.86);
  s.lineTo(L, 0.66);
  s.lineTo(1.1, 0.7);
  s.quadraticCurveTo(0.7, 0.72, 0.6, 0.48);
  s.lineTo(-0.6, 0.48);
  s.quadraticCurveTo(-0.7, 0.72, -1.1, 0.7);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.2, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 10});
  g.translate(0, 0, -0.1);
  return g;
})();

function makeBogie(mats, motor) {
  const g = new THREE.Group();
  const wb = G.wheelbase / 2;
  const axles = [];
  for (const ax of [-wb, wb]) {
    const ws = new THREE.Group();
    ws.position.set(ax, G.wheelD / 2, 0);
    const axle = new THREE.Mesh(axleGeo, mats.steel);
    ws.add(axle);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(wheelGeo, mats.steel);
      w.position.z = s * 0.75;
      w.scale.z = -s;
      ws.add(w);
      // spoke marks so rotation reads
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.012), mats.frame);
      mark.userData.wheelMark = true;
      mark.position.z = s * 0.82;
      ws.add(mark);
    }
    if (!motor) {
      for (const dz of [-0.28, 0, 0.28]) {
        const d = tag(new THREE.Mesh(discGeo, mats.disc), 'disc', 'brakes');
        d.position.z = dz;
        ws.add(d);
      }
    } else {
      // gearbox on the axle
      const gb = tag(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.26), mats.frame), 'traction');
      gb.position.set(0, 0.04, -0.38);
      ws.add(gb);
    }
    g.add(ws);
    axles.push(ws);
    // axle boxes and primary springs
    for (const s of [-1, 1]) {
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 18).rotateX(Math.PI / 2), mats.frame);
      box.position.set(ax, G.wheelD / 2, s * 1.0);
      g.add(box);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 18).rotateX(Math.PI / 2), mats.steel);
      cap.position.set(ax, G.wheelD / 2, s * 1.11);
      g.add(cap);
      for (const dx of [-0.24, 0.24]) {
        const sp = new THREE.Mesh(springGeo, mats.spring);
        sp.position.set(ax + dx, 0.47, s * 1.0);
        g.add(sp);
      }
    }
  }
  // side frames and transom
  for (const s of [-1, 1]) {
    const f = tag(new THREE.Mesh(sideFrameGeo, mats.frame), 'bogie');
    f.position.z = s * 1.0;
    g.add(f);
    // air spring (secondary suspension) under the body
    const air = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.2, 24), mats.rubber);
    air.position.set(0, 0.97, s * 1.0);
    g.add(air);
    // yaw damper
    const yd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10).rotateZ(Math.PI / 2), mats.frame);
    yd.position.set(-0.9, 0.86, s * 1.24);
    g.add(yd);
    // brake calipers
    for (const ax of [-wb, wb]) {
      const cal = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), mats.frame), 'bogie', 'brakes');
      cal.position.set(ax + (ax > 0 ? -0.5 : 0.5), 0.45, s * 0.75);
      g.add(cal);
    }
  }
  const tr = tag(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 2.1), mats.frame), 'bogie');
  tr.position.set(0, 0.6, 0);
  g.add(tr);
  if (motor) {
    for (const ax of [-wb, wb]) {
      const m = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 20).rotateX(Math.PI / 2), mats.frame), 'traction');
      m.position.set(ax * 0.42, 0.5, 0.1);
      g.add(m);
    }
  }
  // sensors on the bogie: a small housing on each axle box (axle temperature) - visual only
  return {group: shadowed(g), axles};
}

// ------------------------------------------------------------------ pantograph (single arm), base at roof level
function makePantograph(mats) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.1), mats.frame);
  base.position.y = 0.3;
  g.add(base);
  const insProf = [[0.0, 0], [0.07, 0]];
  for (let k = 0; k < 5; k++) insProf.push([0.07, 0.03 + k * 0.05], [0.12, 0.045 + k * 0.05], [0.07, 0.06 + k * 0.05]);
  insProf.push([0.07, 0.28], [0, 0.28]);
  const insGeo = new THREE.LatheGeometry(insProf.map(([x, y]) => new THREE.Vector2(x, y)), 16);
  for (const [x, z] of [[-0.6, -0.4], [-0.6, 0.4], [0.6, 0]]) {
    const ins = new THREE.Mesh(insGeo, mats.insul);
    ins.position.set(x, 0.02, z);
    g.add(ins);
  }
  const tube = (r, mat) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), mat);
  const lower = tag(tube(0.05, mats.steel), 'pantograph');
  const upper = tag(tube(0.03, mats.steel), 'pantograph');
  const rod = tube(0.015, mats.steel);
  g.add(lower, upper, rod);
  const head = new THREE.Group();
  const bar = tag(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.5), mats.copper), 'pantograph');
  head.add(bar);
  for (const dx of [-0.13, 0.13]) {
    const strip = tag(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.35), mats.frame), 'pantograph');
    strip.position.set(dx, 0.07, 0);
    head.add(strip);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.03), mats.steel);
    cross.position.set(0, 0.04, 0);
    head.add(cross);
  }
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 6, 12, Math.PI / 2), mats.steel);
    horn.rotation.y = Math.PI / 2;
    horn.position.set(0, -0.08, s * 0.72);
    horn.rotation.x = s > 0 ? 0 : Math.PI;
    head.add(horn);
  }
  g.add(head);
  const hinge = new THREE.Vector3(-0.55, 0.42, 0);
  const La = 1.55;
  const Lb = 1.62;
  const place = (m, a, b) => {
    const d = new THREE.Vector3().subVectors(b, a);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(1, d.length(), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  // h: height of the head above the base plane
  const setHeight = (h) => {
    const H = new THREE.Vector3(0.15, h, 0);
    const D = H.distanceTo(hinge);
    const dd = Math.min(D, La + Lb - 1e-3);
    // knee by circle intersection, knee trailing toward +x
    const a = (La * La - Lb * Lb + dd * dd) / (2 * dd);
    const hh = Math.sqrt(Math.max(0, La * La - a * a));
    const dir = new THREE.Vector3().subVectors(H, hinge).normalize();
    const P2 = hinge.clone().addScaledVector(dir, a);
    const perp = new THREE.Vector3(dir.y, -dir.x, 0);
    const knee = P2.clone().addScaledVector(perp, hh);
    if (knee.x < hinge.x) knee.addScaledVector(perp, -2 * hh);
    place(lower, hinge, knee);
    place(upper, knee, H);
    place(rod, new THREE.Vector3(-0.35, 0.4, 0), knee.clone().lerp(H, 0.12));
    head.position.copy(H);
  };
  setHeight(0.3);
  return {group: shadowed(g), setHeight};
}

// ------------------------------------------------------------------ roof fairing (HVAC / equipment cover)
function roofFairing(len, w, h, mat) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2 + 0.06, h * 0.75);
  s.quadraticCurveTo(-w / 2 + 0.15, h, -w / 2 + 0.35, h);
  s.lineTo(w / 2 - 0.35, h);
  s.quadraticCurveTo(w / 2 - 0.15, h, w / 2 - 0.06, h * 0.75);
  s.lineTo(w / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: len - 0.3, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.05, bevelSegments: 4, curveSegments: 6});
  g.rotateY(Math.PI / 2);
  g.translate(-(len - 0.3) / 2, 0, 0);
  const m = new THREE.Mesh(g, mat);
  return m;
}

// ------------------------------------------------------------------ one car
function buildCar(v, index, atlas, louvre) {
  const driving = v.driving;
  const len = driving ? G.drivingLen : G.interLen;
  const mats = Object.fromEntries(Object.entries(MAT).map(([k, f]) => [k, k === 'box' ? f(louvre) : f()]));
  const root = new THREE.Group();
  const body = new THREE.Group();
  const roofG = new THREE.Group();
  const under = new THREE.Group();
  const bogieG = new THREE.Group();
  root.add(body, roofG, under, bogieG);

  const doors = driving ? G.drivingDoors : G.interDoors;
  const winN = driving ? 6 : 9;
  const win0 = driving ? 10.2 : 12.5 - 4 * G.windowPitch;
  const livery = makeLiveryMaterial(atlas, {driving, len, doors, win0, winN, coach: 'ABCDE'.indexOf(v.coach)});
  const {body: bodyGeo, caps} = buildBody(driving, len);
  const shell = new THREE.Mesh(bodyGeo, livery);
  shell.castShadow = true;
  shell.receiveShadow = true;
  shell.userData.car = v.id;
  body.add(shell);
  livery.clippingPlanes = [CUT];
  // the part of the shell the cutaway removes, kept as a faint glass ghost so the train still reads as a whole
  const ghost = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({color: '#dfe9f2', transparent: true, opacity: 0, depthWrite: false, clippingPlanes: [GHOST]}));
  ghost.visible = false;
  ghost.renderOrder = 5;
  body.add(ghost);
  const interior = buildInterior({v, driving, len, flip: index !== VEHICLES.length - 1});
  body.add(interior);
  const capMat = new THREE.MeshStandardMaterial({color: '#2a2d31', roughness: 0.7});
  for (const cg of caps) {
    const c = new THREE.Mesh(cg, capMat);
    body.add(c);
  }

  // roof equipment
  if (driving) {
    const f = tag(roofFairing(11.2, 1.7, 0.2, mats.roof), 'hvac');
    f.position.set(12.9, BODY_Y1 - 0.04, 0);
    roofG.add(f);
    const panto = makePantograph(mats);
    panto.group.position.set(G.pantograph, BODY_Y1 - 0.02, 0);
    roofG.add(panto.group);
    root.userData.panto = panto;
    // VCB / roof HV equipment beside the pantograph
    const vcb = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 14), mats.insul), 'pantograph');
    vcb.position.set(G.pantograph - 2.2, BODY_Y1 + 0.25, 0.3);
    roofG.add(vcb);
    const bus = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.08), mats.copper);
    bus.position.set(G.pantograph - 1.3, BODY_Y1 + 0.45, 0.3);
    roofG.add(bus);
    const ant = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.12, 12), mats.frame), 'tcms');
    ant.position.set(7.0, BODY_Y1 + 0.05, 0);
    roofG.add(ant);
  } else {
    const a = tag(roofFairing(5.0, 1.9, 0.26, mats.roof), 'hvac');
    a.position.set(4.3, BODY_Y1 - 0.06, 0);
    roofG.add(a);
    const b = tag(roofFairing(5.0, 1.9, 0.26, mats.roof), 'hvac');
    b.position.set(len - 4.3, BODY_Y1 - 0.06, 0);
    roofG.add(b);
  }

  // underframe equipment: boxes between the bogies, with louvres (h1.jpg)
  const box = (x0, x1, h, tags, mat = mats.box, z0 = -1.18, z1 = 1.18) => {
    const g = new THREE.BoxGeometry(x1 - x0, h, z1 - z0);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (x1 - x0) * 0.8, uv.getY(k));
    const m = tag(new THREE.Mesh(g, mat), ...tags);
    m.position.set((x0 + x1) / 2, BODY_Y0 - h / 2 - 0.02, (z0 + z1) / 2);
    under.add(m);
    return m;
  };
  const bog = driving ? G.drivingBogies : [G.bogieInset, len - G.bogieInset];
  const a0 = bog[0] + 1.9;
  const a1 = bog[1] - 1.9;
  if (driving) {
    box(a0, a0 + 4.8, 0.62, ['power']);
    box(a0 + 5.0, a1 - 2.5, 0.55, ['power'], mats.box);
    box(a1 - 2.3, a1, 0.5, ['brakes']);
    const etcs = tag(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.6), mats.frame), 'safety');
    etcs.position.set(2.9, 0.3, 0);
    under.add(etcs);
  } else {
    const mid = (a0 + a1) / 2;
    box(a0, mid - 0.3, 0.6, ['traction']);
    if (v.type === 'MC') box(mid + 0.3, a1, 0.55, ['aps']);
    else if (v.gu) {
      const gu = box(mid + 0.3, a1, 0.68, ['gu']);
      gu.material = mats.box;
    } else box(mid + 0.3, a1, 0.5, ['traction']);
  }
  if (v.type === 'DPTS') box(a1 - 6.5, a1 - 2.5, 0.5, ['aps']);

  // catering zones (x-ray): kitchen at the inner end of the DPTF, café bar mid-car on coach B
  // catering equipment is modelled in the interior (interior.js)

  // bogies
  const bogies = bog.map((bx) => {
    const b = makeBogie(mats, v.motored);
    b.group.position.x = bx;
    bogieG.add(b.group);
    return b;
  });

  shadowed(roofG);
  shadowed(under);
  return {v, index, len, driving, root, body, roofG, under, bogieG, shell, ghost, interior, livery, mats, bogies, panto: root.userData.panto};
}

// ------------------------------------------------------------------ gangway bellows between cars
function makeGangway() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const g = c.getContext('2d');
  for (let y = 0; y < 128; y += 16) {
    g.fillStyle = '#1a1b1d';
    g.fillRect(0, y, 16, 10);
    g.fillStyle = '#3a3c40';
    g.fillRect(0, y + 10, 16, 6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.rotation = Math.PI / 2;
  t.repeat.set(1, 1);
  const mat = new THREE.MeshStandardMaterial({color: '#ffffff', map: t, roughness: 0.9});
  const geo = new THREE.BoxGeometry(1.06, 2.55, 2.35);
  const m = tag(new THREE.Mesh(geo, mat), 'gangway');
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** The whole 5-car set. */
export function buildTrain() {
  const atlas = makeAtlas();
  const louvre = louvreTexture();
  const root = new THREE.Group();
  const cars = [];
  let off = 0;
  VEHICLES.forEach((v, i) => {
    const car = buildCar(v, i, atlas, louvre);
    // car-local u runs from the leading end; every car except the rear driving car is turned to run along -x
    const rear = i === VEHICLES.length - 1;
    car.front = off; // distance of the car's leading end behind the nose
    car.flip = !rear;
    car.root.rotation.y = rear ? 0 : Math.PI;
    car.baseX = rear ? X_FRONT - off - car.len : X_FRONT - off;
    car.root.position.x = car.baseX;
    root.add(car.root);
    cars.push(car);
    off += car.len + 1.0;
  });
  const gangways = [];
  for (let i = 0; i < cars.length - 1; i++) {
    const gw = makeGangway();
    gw.position.set(X_FRONT - cars[i + 1].front + 0.5, 2.18, 0);
    gw.userData.between = [i, i + 1];
    root.add(gw);
    gangways.push(gw);
  }
  // every highlightable part gets its own material, so lighting up one system never lights a neighbour
  root.traverse((o) => {
    if (o.isMesh && o.userData.tags && !o.userData.tags.includes('zone')) o.material = o.material.clone();
    if (o.isMesh && o.userData.tags?.includes('zone')) o.visible = false;
  });
  // lights: head on the leading nose, tail on the trailing one
  cars[0].livery.userData.u.uLights.value = 1;
  cars[cars.length - 1].livery.userData.u.uLights.value = -1;

  const st = {roll: 0, explode: 0};
  /**
   * Pose the train. s: {dist (m rolled), doorR, doorL (0..1 platform/offside door opening), pantoUp (0..1),
   * explode (0..1), sel (vehicle id or null), pulse (0..1), hiDoors (0..1)}
   */
  const update = (s) => {
    const angle = s.dist / (G.wheelD / 2);
    const ex = s.explode || 0;
    cars.forEach((car, i) => {
      const k = i - (cars.length - 1) / 2;
      car.root.position.x = car.baseX - k * 7 * ex;
      car.roofG.position.y = 0.9 * ex;
      car.bogieG.position.y = -0.7 * ex;
      car.under.position.y = -0.35 * ex;
      // spoke marks only below walking pace: above it they would strobe (wagon-wheel effect) and read as slow
      const marks = (s.speed ?? 0) < 2.5;
      for (const b of car.bogies)
        for (const ax of b.axles) {
          ax.rotation.z = car.flip ? angle : -angle;
          for (const m of ax.children) if (m.userData.wheelMark) m.visible = marks;
        }
      const u = car.livery.userData.u;
      // local +z faces world -z on flipped cars
      const pos = car.flip ? s.doorL : s.doorR;
      const neg = car.flip ? s.doorR : s.doorL;
      u.uDoorP.value.set(pos, pos);
      u.uDoorN.value.set(neg, neg);
      u.uSel.value = s.sel === car.v.id ? 1 : 0;
      u.uPulse.value = s.pulse || 0;
      u.uHiDoors.value = s.hiDoors || 0;
      if (car.panto) {
        const raised = i === cars.length - 1 ? s.pantoUp : 0; // trailing pantograph raised
        car.panto.setHeight(0.28 + raised * (s.wireH - BODY_Y1 - 0.11 - 0.28));
      }
    });
    gangways.forEach((g) => {
      const [a, b] = g.userData.between;
      const ka = a - (cars.length - 1) / 2;
      const kb = b - (cars.length - 1) / 2;
      g.position.x = X_FRONT - cars[b].front + 0.5 - ((ka + kb) / 2) * 7 * ex;
      g.scale.x = 1 + 6.5 * ex;
      g.visible = ex < 0.05;
    });
  };

  /** World position of a car-local point given as {x from the car's leading end, y, z (+ = right side)}. */
  const worldOf = (vehicleId, p, out = new THREE.Vector3()) => {
    const car = cars.find((c) => c.v.id === vehicleId);
    const lead = car.flip ? car.root.position.x : car.root.position.x + car.len;
    return out.set(lead - p.x, p.y + (p.zone === 'roof' ? car.roofG.position.y : p.zone === 'bogie' ? car.bogieG.position.y : p.zone === 'underframe' ? car.under.position.y : 0), p.z);
  };
  const carCentre = (vehicleId, out = new THREE.Vector3()) => {
    const car = cars.find((c) => c.v.id === vehicleId);
    const lead = car.flip ? car.root.position.x : car.root.position.x + car.len;
    return out.set(lead - car.len / 2, 2.0, 0);
  };
  // every device as a 3D model
  const devices = buildDeviceMeshes(worldOf);
  root.add(devices.group);
  // tag the device meshes for highlighting (built after the material-clone pass above, so they share no materials)

  /**
   * Cutaway: k 0..1 slices away the camera-side wall (camZ gives the side) down to 0.95 m from the centreline, shows
   * the interior, and keeps the removed part as a faint ghost.
   */
  const setCutaway = (k, camZ) => {
    const e = k * k * (3 - 2 * k);
    const c = 1.6 + (0.95 - 1.6) * e;
    const s = camZ < 0 ? 1 : -1; // keep the half away from the camera
    CUT.normal.set(0, 0, s);
    CUT.constant = c;
    GHOST.normal.set(0, 0, -s);
    GHOST.constant = -c;
    for (const car of cars) {
      car.interior.visible = k > 0.01;
      car.ghost.visible = k > 0.01;
      car.ghost.material.opacity = 0.045 * e;
    }
  };
  return {root, cars, gangways, update, worldOf, carCentre, atlas, st, devices, setCutaway};
}
