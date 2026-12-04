// Camera presets and an eased orbit rig. Targets are in world metres around the (stationary) train; az = 0 looks at
// the right-hand side (+z), az = 90 looks at the nose (+x). Orbit drag and wheel zoom add offsets to any preset.
import * as THREE from 'three';
import {TRAIN_LEN, X_FRONT} from './train.js';

const D2R = Math.PI / 180;
const SNAP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('snap'); // review captures
const A_PANTO = X_FRONT - TRAIN_LEN + 23.0; // trailing car's raised pantograph (S7 position)

export const STRUCTURE_VIEW = {tx: 4, ty: 1.6, tz: 0, az: 128, el: 12, d: 118, fov: 34};

export const VIEWS = {
  hero: {label: 'Hero', key: '1', tx: X_FRONT - 8, ty: 1.9, tz: 0, az: 132, el: 6, d: 40, fov: 34},
  side: {label: 'Side', key: '2', tx: 0, ty: 2.4, tz: 0, az: 180, el: 3.5, d: 205, fov: 30},
  front: {label: 'Front', key: '3', tx: X_FRONT, ty: 2.1, tz: 0, az: 92, el: 4, d: 21, fov: 34},
  top: {label: 'Top', key: '4', tx: 0, ty: 0, tz: 0, az: 180, el: 86, d: 200, fov: 34},
  follow: {label: 'Follow', key: '5', tx: X_FRONT - 45, ty: 2.5, tz: 0, az: -118, el: 13, d: 92, fov: 34},
  trackside: {label: 'Trackside', key: '6', tx: 0, ty: 2, tz: 0, az: 0, el: 0, d: 0, fov: 30, special: 'trackside'},
  cab: {label: 'Cab', key: '7', tx: X_FRONT - 3.5, ty: 2.6, tz: 0, az: 116, el: 9, d: 10.5, fov: 34},
  bogie: {label: 'Bogie', key: '8', tx: X_FRONT - 4.9, ty: 0.55, tz: 0.8, az: -52, el: 6, d: 5.6, fov: 38},
  panto: {label: 'Pantograph', key: '9', tx: A_PANTO, ty: 4.3, tz: 0, az: 142, el: 7, d: 17, fov: 34},
  // low and wide beside the train, looking forward along the body: the ground streams past close to the lens
  speed: {label: 'Speed', key: '0', tx: X_FRONT + 6, ty: 1.55, tz: -1.2, az: -95, el: -0.6, d: 52, fov: 52},
};

export function createCameraRig(camera) {
  const cur = {tx: 0, ty: 2, tz: 0, az: 124, el: 6, d: 40, fov: 34};
  const off = {az: 0, el: 0, k: 1};
  let view = 'hero';
  let custom = null; // a focus target set by selecting something (car, device)
  let orbitSpin = 0; // deg/s auto-orbit
  let walk = null;
  const walkKeys = new Set();
  const tsd = {x: 0}; // trackside: the camera's spot along the line, in scenery distance
  let lastDist = 0;

  const setView = (v) => {
    view = v;
    custom = null;
    walk = null;
    walkKeys.clear();
    off.az = 0;
    off.el = 0;
    off.k = 1;
    if (v === 'trackside') tsd.x = -1; // placed on the next update
  };
  const focus = (target) => {
    custom = {...VIEWS.hero, ...target};
    walk = null;
    walkKeys.clear();
    off.az = 0;
    off.el = 0;
    off.k = 1;
  };
  const enterInterior = ({x, minX, maxX}) => {
    view = 'interior';
    custom = null;
    walk = {x: THREE.MathUtils.clamp(x - 4.5, minX, maxX), y: 1.72, z: 0, minX, maxX, yaw: 0, pitch: 0, fov: 72};
    walkKeys.clear();
    off.az = 0;
    off.el = 0;
    off.k = 1;
  };
  const drag = (dx, dy) => {
    if (walk) {
      walk.yaw += dx * 0.003;
      walk.pitch = THREE.MathUtils.clamp(walk.pitch - dy * 0.003, -1.05, 1.05);
      return;
    }
    off.az -= dx * 0.25;
    off.el = THREE.MathUtils.clamp(off.el + dy * 0.18, -8, 80);
  };
  const zoom = (dy) => {
    if (walk) {
      walk.fov = THREE.MathUtils.clamp(walk.fov + dy * 0.04, 52, 82);
      return;
    }
    off.k = THREE.MathUtils.clamp(off.k * Math.exp(dy * 0.0012), 0.25, 3.5);
  };
  const setMoveKey = (key, down) => {
    if (!walk || !'wasd'.includes(key)) return false;
    if (down) walkKeys.add(key);
    else walkKeys.delete(key);
    return true;
  };
  const clearMoveKeys = () => walkKeys.clear();
  const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

  /** dt real seconds, dist scenery metres travelled, speed m/s, k smoothing (0 = snap) */
  // inertia: under acceleration the camera falls behind the train a little and catches up when the train settles,
  // under braking it runs ahead; plus a faint ride vibration that grows with speed. Both only on train-mounted views.
  const iner = {x: 0, t: 0};
  const update = (dt, dist, speed, snap = false, accel = 0) => {
    lastDist = dist;
    iner.t += dt;
    if (walk) {
      const forward = Number(walkKeys.has('w')) - Number(walkKeys.has('s'));
      const strafe = Number(walkKeys.has('d')) - Number(walkKeys.has('a'));
      const length = Math.hypot(forward, strafe) || 1;
      const step = Math.min(dt, 0.1) * 1.8 / length;
      const fx = Math.cos(walk.yaw);
      const fz = Math.sin(walk.yaw);
      walk.x = THREE.MathUtils.clamp(walk.x + (forward * fx - strafe * fz) * step, walk.minX, walk.maxX);
      walk.z = THREE.MathUtils.clamp(walk.z + (forward * fz + strafe * fx) * step, -0.38, 0.38);
      camera.position.set(walk.x, walk.y, walk.z);
      const level = Math.cos(walk.pitch);
      camera.lookAt(
        walk.x + Math.cos(walk.yaw) * level,
        walk.y + Math.sin(walk.pitch),
        walk.z + Math.sin(walk.yaw) * level,
      );
      cur.tx = walk.x;
      cur.ty = walk.y;
      cur.tz = walk.z;
      cur.az = walk.yaw / D2R;
      cur.el = walk.pitch / D2R;
      cur.d = 0;
      cur.fov = walk.fov;
      if (Math.abs(camera.fov - walk.fov) > 0.01) {
        camera.fov = walk.fov;
        camera.updateProjectionMatrix();
      }
      return cur;
    }
    iner.x += (-accel * 3.2 - iner.x) * (1 - Math.exp(-dt / 0.9));
    let tgt;
    let cut = false;
    if (!custom && view === 'trackside') {
      // a fixed tripod on the lineside: it never pans to follow the train (panning cancels the motion that shows
      // speed). It stands ahead of the train, low and wide, aimed up the line; the train comes out of the distance and
      // sweeps past the lens. Once the tail has gone by, cut to a new spot further on.
      const rel = tsd.x - dist; // the camera spot relative to the nose
      if (tsd.x < 0 || rel < -TRAIN_LEN - 25) {
        // standing still: stand beside the front cars; moving: far enough ahead for ~6 s of approach
        tsd.x = speed < 1 ? dist - 18 : dist + Math.max(90, speed * 6);
        cut = true;
      }
      const camX = X_FRONT + (tsd.x - dist);
      const pos = new THREE.Vector3(camX, 1.45, -4.4); // ~2.4 m above the ground, 3 m from the train's left side
      const look = new THREE.Vector3(camX - 42, 1.6, -0.6); // fixed direction: up the line, toward the oncoming train
      const d = pos.distanceTo(look);
      const az = Math.atan2(pos.x - look.x, pos.z - look.z) / D2R + off.az;
      const el = Math.asin((pos.y - look.y) / d) / D2R + off.el * 0.3;
      tgt = {tx: look.x, ty: look.y, tz: look.z, az, el, d, fov: 56};
    } else {
      const b = custom || VIEWS[view];
      orbitSpin = view === 'top' ? 0 : orbitSpin;
      tgt = {...b, az: b.az + off.az, el: THREE.MathUtils.clamp(b.el + off.el, -6, 88), d: b.d * off.k};
    }
    // the tripod is fixed to the ground: no easing at all (easing would make it drift with the train)
    const k = snap || SNAP || cut || (view === 'trackside' && !custom) ? 1 : 1 - Math.exp(-dt / 0.42);
    cur.az += wrap(tgt.az - cur.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd', 'fov']) cur[key] += (tgt[key] - cur[key]) * k;
    const el = cur.el * D2R;
    const az = cur.az * D2R;
    const mounted = custom || view !== 'trackside';
    const lag = mounted && !SNAP ? iner.x : 0;
    const v = Math.min(1, speed / 56);
    const t = iner.t;
    const shake = mounted && !SNAP ? v * v * 0.018 * Math.min(1, 40 / Math.max(cur.d, 1)) : 0;
    const sy = shake * (Math.sin(t * 17.3) * 0.6 + Math.sin(t * 29.1 + 1.3) * 0.4);
    const sz = shake * 0.5 * Math.sin(t * 11.7 + 0.4);
    const tx = cur.tx - lag;
    camera.position.set(tx + cur.d * Math.cos(el) * Math.sin(az), cur.ty + sy + cur.d * Math.sin(el), cur.tz + sz + cur.d * Math.cos(el) * Math.cos(az));
    if (camera.position.y < 0.4) camera.position.y = 0.4;
    camera.lookAt(tx, cur.ty + sy * 0.5, cur.tz);
    // a slight widening with speed on train-mounted views adds to the sense of pace
    const fov = cur.fov + (mounted && !SNAP ? 5 * v * v : 0);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return cur;
  };
  return {
    update, setView, focus, enterInterior, drag, zoom, setMoveKey, clearMoveKeys, cur, off,
    get view() {
      return view;
    },
    get interiorActive() {
      return !!walk;
    },
    get custom() {
      return custom;
    },
    spin: (s) => (orbitSpin = s),
  };
}
