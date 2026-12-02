// The UK railway around the train: two tracks on ballast, 25 kV overhead line on twin-track cantilevers (ECML style),
// palisade fencing, a patchwork of fields with hedgerows and trees, and a station that is placed at each ECML station
// as the train reaches it. The train stays at the origin; everything here scrolls by the distance travelled.
// Dimensions marked "inferred" are typical UK values, not from the repository materials.
//
// Built with the camera side at local +z; the root is then mirrored in z so that side becomes the train's LEFT side
// (world -z), where UK platforms and the lineside normally are. Text textures are flipped to read correctly.
import * as THREE from 'three';
import {X_FRONT} from './train.js';

const rng = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};

export const TRACK = {
  gauge: 1.435, // S1
  otherZ: -3.4, // inferred track centres
  wireH: 5.05, // contact wire height above rail, inferred
  span: 64, // OLE span, inferred
  sleeper: 0.65, // sleeper pitch, inferred
  platformH: 0.915, // UK platform height, inferred
  platformEdge: 1.52, // platform edge from track centre, inferred
};

const NOISE = /* glsl */ `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
`;

// Motion blur. Everything in the world moves past the camera along x at the train's speed, so a camera exposure
// smears it along x by BLUR metres (speed x frame time x shutter). Without it, regular patterns (sleepers every
// 0.65 m, trough joints every metre) alias at speed and appear to crawl or freeze: the wagon-wheel effect that makes
// 200 km/h feel slow. Shader patterns average TAPS samples over the exposure (sharp ones use an exact box filter);
// thin repeated objects are stretched and faded by the same amount.
export const BLUR = {value: 0};

/** A standard material whose colour comes from a GLSL function of world xz (scrolled by uScroll), motion-blurred. */
function patternMaterial(fn, {roughness = 0.95, scrollUniform, taps = 4} = {}) {
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness, metalness: 0});
  const uniforms = {uScroll: scrollUniform || {value: 0}, uBlur: BLUR};
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW;\nuniform float uScroll;\nuniform float uBlur;\n#define TAPS ${taps}\n` + NOISE + BOXCOV + fn)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 p0 = vec2(vW.x + uScroll, vW.z);
          vec3 acc = vec3(0.0);
          if (TAPS < 2 || uBlur < 0.03) acc = pattern(p0, vW);
          else {
            for (int i = 0; i < TAPS; i++) {
              float o = (float(i) / float(TAPS - 1) - 0.5) * uBlur;
              acc += pattern(p0 + vec2(o, 0.0), vW + vec3(o, 0.0, 0.0));
            }
            acc /= float(TAPS);
          }
          diffuseColor.rgb = acc;
        }`,
      );
  };
  m.customProgramCacheKey = () => fn + taps;
  m.userData.uniforms = uniforms;
  return m;
}

// fraction of [x - b/2, x + b/2] covered by bars of width w repeating every p: an exact box-filtered square wave
const BOXCOV = /* glsl */ `
float boxCov(float x, float p, float w, float b){
  b = max(b, 1e-3);
  float x1 = x + 0.5 * b, x0 = x - 0.5 * b;
  float F1 = floor(x1 / p) * w + min(x1 - floor(x1 / p) * p, w);
  float F0 = floor(x0 / p) * w + min(x0 - floor(x0 / p) * p, w);
  return clamp((F1 - F0) / b, 0.0, 1.0);
}`;

const FIELDS = /* glsl */ `
vec3 pattern(vec2 p, vec3 w){
  // patchwork fields with hedgerows (East Coast farmland)
  vec2 q = p * vec2(1.0, 1.0);
  vec2 cell = floor(q / vec2(180.0, 140.0) + vec2(0.0, 0.37));
  vec2 f = fract(q / vec2(180.0, 140.0) + vec2(0.0, 0.37));
  float r = h21(cell);
  vec3 grass = mix(vec3(0.20, 0.32, 0.10), vec3(0.30, 0.40, 0.14), r);
  vec3 crop = mix(vec3(0.42, 0.46, 0.20), vec3(0.55, 0.52, 0.28), h21(cell + 3.1));
  vec3 rape = vec3(0.78, 0.70, 0.12);
  vec3 plough = vec3(0.33, 0.25, 0.17);
  vec3 col = r < 0.45 ? grass : r < 0.7 ? crop : r < 0.8 ? rape : plough;
  // furrows / tramlines
  float dirx = h21(cell + 7.0) > 0.5 ? q.x : q.y;
  col *= 0.92 + 0.08 * step(0.5, fract(dirx / (r < 0.7 ? 12.0 : 1.6)));
  col *= 0.85 + 0.3 * fbm(q * 0.05);
  // hedgerows on the field edges
  vec2 e = min(f, 1.0 - f) * vec2(180.0, 140.0);
  float hedge = 1.0 - smoothstep(1.5, 3.5, min(e.x, e.y));
  col = mix(col, vec3(0.10, 0.17, 0.06), hedge * 0.9);
  // the railway corridor: rough grass cess
  float corr = 1.0 - smoothstep(9.0, 16.0, abs(w.z - 1.7));
  vec3 cess = vec3(0.24, 0.31, 0.12) * (0.7 + 0.35 * fbm(q * 0.4) + 0.3 * fbm(q * 3.1));
  col = mix(col, cess, corr);
  return col;
}`;

const BALLAST = /* glsl */ `
vec3 pattern(vec2 p, vec3 w){
  float n = h21(floor(p * 18.0));
  float n2 = fbm(p * 1.3);
  vec3 col = mix(vec3(0.36, 0.33, 0.31), vec3(0.58, 0.54, 0.50), n) * (0.75 + 0.45 * n2);
  // rust-brown staining near the rails
  float rz = min(abs(abs(w.z) - 0.72), abs(abs(w.z - 3.4) - 0.72));
  col = mix(col, vec3(0.38, 0.24, 0.15), (1.0 - smoothstep(0.0, 0.5, rz)) * 0.35);
  // sleepers (0.26 m wide, 0.65 m pitch), box-filtered over the exposure; shown as the 3D sleepers fade out
  float onTrack = max(step(abs(w.z), 1.27), step(abs(w.z - 3.4), 1.27));
  float sl = boxCov(p.x, 0.65, 0.26, uBlur / float(TAPS) + fwidth(p.x));
  col = mix(col, vec3(0.55, 0.53, 0.50), onTrack * sl * smoothstep(0.03, 0.12, uBlur));
  return col;
}`;

const PLATFORM = /* glsl */ `
vec3 pattern(vec2 p, vec3 w){
  float z = abs(w.z) - 1.52;
  vec3 col = vec3(0.30, 0.30, 0.31) * (0.85 + 0.25 * fbm(p * 0.6));
  if (z < 0.32) col = vec3(0.72, 0.72, 0.69);
  else if (z < 0.92) { vec2 b = fract(p * 14.0) - 0.5; col = mix(vec3(0.80, 0.68, 0.45), vec3(0.70, 0.58, 0.36), step(length(b), 0.28)); }
  else if (z > 1.32 && z < 1.42) col = vec3(0.95, 0.78, 0.05);
  return col;
}`;

/** Stretch a thin object along x by the exposure blur and fade it so the smear keeps the same total darkness. */
function streakMaterial(mat, width) {
  mat.transparent = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBlur = BLUR;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBlur;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.x *= 1.0 + uBlur / ${width.toFixed(3)};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBlur;')
      .replace('#include <opaque_fragment>', `diffuseColor.a *= ${width.toFixed(3)} / (${width.toFixed(3)} + uBlur);\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'streak' + width;
  return mat;
}

function instanced(geo, mat, count) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  return m;
}

export function buildWorld(renderer) {
  const root = new THREE.Group();
  const scroll = {value: 0};
  const R = rng(20260);
  const M4 = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const set = (im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => {
    Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    M4.compose(P.set(x, y, z), Q, S.set(sx, sy, sz));
    im.setMatrixAt(i, M4);
  };

  // ---------------------------------------------------------------- ground and ballast
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1), patternMaterial(FIELDS, {scrollUniform: scroll, taps: 3}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.95;
  ground.receiveShadow = true;
  root.add(ground);

  const bedShape = new THREE.Shape();
  bedShape.moveTo(-7.6, -0.96);
  bedShape.lineTo(-5.6, -0.3);
  bedShape.lineTo(2.2, -0.3);
  bedShape.lineTo(4.2, -0.96);
  bedShape.closePath();
  const bedGeo = new THREE.ExtrudeGeometry(bedShape, {depth: 6000, bevelEnabled: false});
  bedGeo.rotateY(Math.PI / 2);
  bedGeo.translate(-3000, 0, 0);
  const bed = new THREE.Mesh(bedGeo, patternMaterial(BALLAST, {scrollUniform: scroll, taps: 5}));
  bed.receiveShadow = true;
  root.add(bed);

  // ---------------------------------------------------------------- rails and sleepers
  const railMat = new THREE.MeshStandardMaterial({color: '#6e6258', roughness: 0.55, metalness: 0.7});
  const railTop = new THREE.MeshStandardMaterial({color: '#c9ccd0', roughness: 0.22, metalness: 1.0});
  const railProfile = new THREE.Shape();
  railProfile.moveTo(-0.075, -0.172);
  railProfile.lineTo(0.075, -0.172);
  railProfile.lineTo(0.075, -0.16);
  railProfile.lineTo(0.012, -0.145);
  railProfile.lineTo(0.009, -0.045);
  railProfile.lineTo(0.036, -0.035);
  railProfile.lineTo(0.036, 0);
  railProfile.lineTo(-0.036, 0);
  railProfile.lineTo(-0.036, -0.035);
  railProfile.lineTo(-0.009, -0.045);
  railProfile.lineTo(-0.012, -0.145);
  railProfile.lineTo(-0.075, -0.16);
  railProfile.closePath();
  const railGeo = new THREE.ExtrudeGeometry(railProfile, {depth: 3000, bevelEnabled: false});
  railGeo.rotateY(Math.PI / 2);
  railGeo.translate(-1500, 0, 0);
  for (const tz of [0, TRACK.otherZ])
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(railGeo, railMat);
      r.position.z = tz + s * (TRACK.gauge / 2 + 0.036);
      r.castShadow = true;
      r.receiveShadow = true;
      root.add(r);
      const top = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.004, 0.06), railTop);
      top.position.set(0, 0.001, r.position.z);
      root.add(top);
    }
  const sleeperGeo = new THREE.BoxGeometry(0.26, 0.2, 2.55);
  const sleeperMat = new THREE.MeshStandardMaterial({color: '#a19c95', roughness: 0.9, transparent: true});
  const NSL = Math.ceil(700 / TRACK.sleeper);
  const clipMat = new THREE.MeshStandardMaterial({color: '#2b2c2e', roughness: 0.6, metalness: 0.4, transparent: true});
  const sleepers = new THREE.Group();
  for (const tz of [0, TRACK.otherZ]) {
    const im = instanced(sleeperGeo, sleeperMat, NSL);
    for (let i = 0; i < NSL; i++) set(im, i, -350 + i * TRACK.sleeper, -0.27, tz);
    im.receiveShadow = true;
    sleepers.add(im);
    // fastenings
    const clip = instanced(new THREE.BoxGeometry(0.1, 0.05, 0.12), clipMat, NSL * 2);
    for (let i = 0; i < NSL; i++) for (const s of [0, 1]) set(clip, i * 2 + s, -350 + i * TRACK.sleeper, -0.16, tz + (s ? 1 : -1) * 0.82);
    sleepers.add(clip);
  }
  root.add(sleepers);

  // ---------------------------------------------------------------- overhead line: twin-track cantilevers on the far side
  const ole = new THREE.Group();
  const NSP = 36;
  const steel = new THREE.MeshStandardMaterial({color: '#7d8389', roughness: 0.5, metalness: 0.6});
  const galv = new THREE.MeshStandardMaterial({color: '#9aa0a5', roughness: 0.45, metalness: 0.7});
  const wireMat = new THREE.MeshStandardMaterial({color: '#4a3a2c', roughness: 0.4, metalness: 0.8});
  const insMat = new THREE.MeshStandardMaterial({color: '#6b2f1d', roughness: 0.35});
  const mastX = (i) => -1100 + i * TRACK.span;
  const mastZ = -6.6;
  const mast = instanced(new THREE.BoxGeometry(0.36, 8.4, 0.36), streakMaterial(steel.clone(), 0.36), NSP);
  const boom = instanced(new THREE.BoxGeometry(0.18, 0.2, 7.4), galv, NSP);
  const strut = instanced(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), galv, NSP * 3);
  const reg = instanced(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), galv, NSP * 2);
  const ins = instanced(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), insMat, NSP * 2);
  const dir = new THREE.Vector3();
  const segment = (im, i, a, b) => {
    dir.subVectors(b, a);
    const L = dir.length();
    Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    M4.compose(P.copy(a).addScaledVector(dir, L / 2), Q, S.set(1, L, 1));
    im.setMatrixAt(i, M4);
  };
  for (let i = 0; i < NSP; i++) {
    const x = mastX(i);
    set(mast, i, x, 3.25, mastZ);
    set(boom, i, x, 7.25, mastZ + 3.55);
    // cantilever tubes down to each contact wire
    [0, TRACK.otherZ].forEach((tz, k) => {
      const zz = tz + (i % 2 ? 0.2 : -0.2);
      segment(strut, i * 3 + k, new THREE.Vector3(x, 7.15, tz + 0.9), new THREE.Vector3(x, TRACK.wireH + 0.25, zz));
      segment(reg, i * 2 + k, new THREE.Vector3(x, TRACK.wireH + 0.25, zz), new THREE.Vector3(x + 0.8, TRACK.wireH, zz));
      set(ins, i * 2 + k, x, 6.8, tz + 0.9);
    });
    segment(strut, i * 3 + 2, new THREE.Vector3(x, 5.2, mastZ + 0.2), new THREE.Vector3(x, 7.15, mastZ + 2.5));
  }
  for (const im of [mast, boom, strut, reg]) {
    im.castShadow = true;
    ole.add(im);
  }
  ole.add(ins);
  // catenary (messenger) wire sagging between supports, contact wire, and droppers - per span, scrolled with the masts
  const spanPts = (tz, top) => {
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const sag = top ? 6.45 - 0.75 * 4 * t * (1 - t) : TRACK.wireH;
      pts.push(new THREE.Vector3(t * TRACK.span, sag, tz));
    }
    return pts;
  };
  for (const tz of [0, TRACK.otherZ]) {
    const cat = instanced(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spanPts(tz, true)), 16, 0.011, 4), wireMat, NSP);
    const cw = instanced(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spanPts(tz, false)), 2, 0.012, 4), wireMat, NSP);
    const drop = instanced(new THREE.CylinderGeometry(0.004, 0.004, 1, 3), wireMat, NSP * 7);
    for (let i = 0; i < NSP; i++) {
      set(cat, i, mastX(i), 0, 0);
      set(cw, i, mastX(i), 0, 0);
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const top = 6.45 - 0.75 * 4 * t * (1 - t);
        segment(drop, i * 7 + k - 1, new THREE.Vector3(mastX(i) + t * TRACK.span, TRACK.wireH, tz), new THREE.Vector3(mastX(i) + t * TRACK.span, top, tz));
      }
    }
    ole.add(cat, cw, drop);
  }
  root.add(ole);

  // ---------------------------------------------------------------- palisade fence (green, h1.jpg) on both boundaries
  const fenceTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 64, 128);
    g.fillStyle = '#2f5a3a';
    for (let x = 4; x < 64; x += 16) {
      g.fillRect(x, 12, 8, 116);
      g.beginPath();
      g.moveTo(x, 12);
      g.lineTo(x + 4, 0);
      g.lineTo(x + 8, 12);
      g.fill();
    }
    g.fillRect(0, 26, 64, 5);
    g.fillRect(0, 100, 64, 5);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(3000 / 1.0, 1);
    return t;
  })();
  const fenceMat = new THREE.MeshStandardMaterial({map: fenceTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6});
  for (const fz of [-11.5]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2.1), fenceMat);
    f.position.set(0, -0.95 + 1.05, fz);
    f.castShadow = true;
    root.add(f);
  }

  // ---------------------------------------------------------------- trees along hedgerows, tiled
  const TILE = 1800;
  const trunks = [];
  const crowns = [];
  for (let i = 0; i < 420; i++) {
    // the camera works on the +z side: keep trees there far back, crowd them on the far side
    let z = R() < 0.7 ? -(24 + R() * 500) : 240 + R() * 300;
    const x = R() * TILE;
    // cluster on field boundaries
    const xb = Math.round(x / 180) * 180 + (R() - 0.5) * 30;
    const useEdge = R() < 0.6;
    const s = 0.7 + R() * 0.9;
    const pos = [useEdge ? xb : x, z];
    trunks.push([...pos, s]);
    crowns.push([...pos, s, R()]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 4, 6);
  trunkGeo.translate(0, 2, 0);
  const crownGeo = new THREE.IcosahedronGeometry(3.2, 1);
  {
    // lumpy crowns
    const p = crownGeo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const n = 0.85 + 0.3 * Math.abs(Math.sin(p.getX(k) * 3.1 + p.getY(k) * 1.7 + p.getZ(k) * 2.3));
      p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.9, p.getZ(k) * n);
    }
    crownGeo.computeVertexNormals();
  }
  const trees = new THREE.Group();
  const trunkIM = instanced(trunkGeo, new THREE.MeshStandardMaterial({color: '#3d3127', roughness: 0.9}), trunks.length * 3);
  const crownIM = instanced(crownGeo, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.85, flatShading: true}), crowns.length * 3);
  const cc = new THREE.Color();
  for (let tcopy = 0; tcopy < 3; tcopy++) {
    trunks.forEach(([x, z, s], i) => set(trunkIM, tcopy * trunks.length + i, x + (tcopy - 1) * TILE, -0.95, z, s, s, s));
    crowns.forEach(([x, z, s, r], i) => {
      const k = tcopy * crowns.length + i;
      set(crownIM, k, x + (tcopy - 1) * TILE, -0.95 + 4.6 * s, z, s * (1 + 0.3 * r), s, s * (1 + 0.2 * r), r * 6);
      cc.setHSL(0.24 + 0.06 * r, 0.42, 0.17 + 0.08 * r);
      crownIM.setColorAt(k, cc);
    });
  }
  trunkIM.castShadow = true;
  crownIM.castShadow = true;
  trees.add(trunkIM, crownIM);
  root.add(trees);

  // ---------------------------------------------------------------- distant low hills
  {
    const geo = new THREE.CylinderGeometry(3200, 3200, 1, 128, 1, true);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      if (p.getY(k) > 0) {
        const a = Math.atan2(p.getZ(k), p.getX(k));
        const h = 60 + 70 * (0.5 + 0.5 * Math.sin(a * 3.0 + 1.0)) * (0.6 + 0.4 * Math.sin(a * 11.0)) + 25 * Math.sin(a * 23.0);
        p.setY(k, h);
      } else p.setY(k, -1);
    }
    geo.computeVertexNormals();
    const hills = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: '#6f7f5f', roughness: 1, side: THREE.BackSide}));
    root.add(hills);
  }

  // ---------------------------------------------------------------- speed cues on the camera side
  // close-range detail gives the eye optical flow: a jointed cable trough, a post-and-wire fence, scrub, signals,
  // and a road overbridge every tile
  const TROUGH = /* glsl */ `
  vec3 pattern(vec2 p, vec3 w){
    vec3 col = vec3(0.62, 0.61, 0.58) * (0.85 + 0.2 * fbm(p * 2.0));
    col *= 1.0 - 0.6 * boxCov(p.x, 1.0, 0.035, uBlur + fwidth(p.x));
    return col;
  }`;
  const trough = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.22, 0.5), patternMaterial(TROUGH, {scrollUniform: scroll, roughness: 0.9, taps: 1}));
  trough.position.set(0, -0.42, 3.05);
  trough.receiveShadow = true;
  trough.castShadow = true;
  root.add(trough);

  const POST = 3;
  const posts = new THREE.Group();
  const NP = Math.ceil(900 / POST);
  const postIM = instanced(new THREE.BoxGeometry(0.11, 1.35, 0.11), streakMaterial(new THREE.MeshStandardMaterial({color: '#6b5440', roughness: 0.9}), 0.11), NP);
  for (let i = 0; i < NP; i++) set(postIM, i, -450 + i * POST, -0.95 + 0.67, 9.2);
  postIM.castShadow = true;
  posts.add(postIM);
  root.add(posts);
  const wireMatF = new THREE.MeshStandardMaterial({color: '#8d9196', roughness: 0.5, metalness: 0.6});
  for (const h of [0.35, 0.75, 1.15]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(3000, 0.012, 0.012), wireMatF);
    w.position.set(0, -0.95 + h, 9.2);
    root.add(w);
  }

  const cues = new THREE.Group();
  {
    const R2 = rng(911);
    const scrubGeo = new THREE.IcosahedronGeometry(1, 1);
    const NS = 260;
    const scrub = instanced(scrubGeo, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.9, flatShading: true}), NS * 3);
    const c = new THREE.Color();
    const concrete = new THREE.MeshStandardMaterial({color: '#a9a69f', roughness: 0.85});
    const dark = new THREE.MeshStandardMaterial({color: '#1d1f22', roughness: 0.6});
    const items = [];
    for (let i = 0; i < NS; i++) {
      const z = R2() < 0.55 ? 6.2 + R2() * 2.6 : 10 + R2() * 40; // keep a clear strip for the trackside camera
      items.push([R2() * TILE, z, 0.35 + R2() * 0.9, R2()]);
    }
    for (let t = 0; t < 3; t++) {
      const ox = (t - 1) * TILE;
      items.forEach(([x, z, s, r], i) => {
        set(scrub, t * NS + i, x + ox, -0.95 + s * 0.45, z, s * 1.3, s * 0.8, s, r * 6);
        scrub.setColorAt(t * NS + i, c.setHSL(0.22 + 0.08 * r, 0.45, 0.16 + 0.1 * r));
      });
      // road overbridge: abutments either side, deck high above the overhead line
      const bx = ox + 1150;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.9, 30), concrete);
      deck.position.set(bx, 8.6, -1.5);
      for (const dx of [-4.3, 4.3]) {
        const par = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 30), concrete);
        par.position.set(bx + dx, 9.6, -1.5);
        cues.add(par);
      }
      for (const z of [12.5, -15.5]) {
        const ab = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 3), concrete);
        ab.position.set(bx, 3.6, z);
        cues.add(ab);
      }
      cues.add(deck);
      // colour-light signal for our line, on the camera side, showing green
      const sx = ox + 520;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.4, 10), new THREE.MeshStandardMaterial({color: '#c9ccd0', roughness: 0.5, metalness: 0.4}));
      post.position.set(sx, 1.25, 2.7);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 0.32), dark);
      head.position.set(sx, 3.2, 2.7);
      const green = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({color: '#103a1a', emissive: '#22ff66', emissiveIntensity: 2.2}));
      green.position.set(sx + 0.17, 2.85, 2.7);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.9), dark);
      back.position.set(sx + 0.2, 3.2, 2.7);
      cues.add(post, head, green, back);
    }
    cues.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    cues.add(scrub);
    scrub.castShadow = true;
  }
  root.add(cues);

  // ---------------------------------------------------------------- quarter-mile posts at their real ECML positions
  const MILE = 1609.344;
  const QUARTER = MILE / 4;
  const mileposts = [];
  {
    const postMat = new THREE.MeshStandardMaterial({color: '#f2f2ee', roughness: 0.6});
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), postMat);
      pole.position.y = 0.5;
      const can = document.createElement('canvas');
      can.width = 256;
      can.height = 192;
      const tex = new THREE.CanvasTexture(can);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.x = -1; // the world is mirrored: flip so the numbers read correctly
      tex.anisotropy = 8;
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.56), new THREE.MeshStandardMaterial({map: tex, roughness: 0.5}));
      plate.position.set(0, 1.25, 0.06);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.6, 0.05), postMat);
      back.position.y = 1.25;
      g.add(pole, plate, back);
      g.position.z = 3.7;
      g.traverse((o) => o.isMesh && (o.castShadow = true));
      root.add(g);
      mileposts.push({g, can, tex, k: -1});
    }
  }
  const drawPost = (mp, k) => {
    const c = mp.can.getContext('2d');
    c.fillStyle = '#fbfbf7';
    c.fillRect(0, 0, 256, 192);
    c.strokeStyle = '#111';
    c.lineWidth = 8;
    c.strokeRect(6, 6, 244, 180);
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const miles = Math.floor(k / 4);
    const q = k % 4;
    c.font = "800 112px Inter, Arial, sans-serif";
    c.fillText(String(miles), q ? 104 : 128, 100);
    if (q) {
      c.font = "700 64px Inter, Arial, sans-serif";
      c.fillText(['', '¼', '½', '¾'][q], 200, 108);
    }
    mp.tex.needsUpdate = true;
  };

  // ---------------------------------------------------------------- the station (one model, renamed per station)
  const station = buildStation();
  station.group.visible = false;
  root.add(station.group);

  const update = ({dist, s, stations, eff, blur = 0}) => {
    scroll.value = dist % 20000;
    BLUR.value = blur;
    // 3D sleepers and clips hand over to the shader-drawn (blurred) sleepers as the speed rises
    const so = 1 - THREE.MathUtils.smoothstep(blur, 0.03, 0.12);
    sleeperMat.opacity = so;
    clipMat.opacity = so;
    sleepers.visible = so > 0.01;
    sleepers.position.x = -(dist % TRACK.sleeper);
    ole.position.x = -(dist % TRACK.span);
    trees.position.x = -(dist % TILE);
    cues.position.x = -(dist % TILE);
    posts.position.x = -(dist % POST);
    // quarter-mile posts are absolute (route position); hidden while the journey is time-warped
    const k0 = Math.floor((s - 400) / QUARTER);
    mileposts.forEach((mp, i) => {
      const k = k0 + i;
      mp.g.visible = eff < 1.25 && k >= 0;
      if (mp.k !== k) {
        mp.k = k;
        if (k >= 0) drawPost(mp, k);
      }
      mp.g.position.x = X_FRONT + (k * QUARTER - s);
    });
    // the nearest station within reach, placed so its stop mark lines up with the leading nose
    let near = null;
    for (const st of stations) {
      const d = st.pos - s;
      if (d > -500 && d < 1800 && (!near || Math.abs(d) < Math.abs(near.pos - s))) near = st;
    }
    const show = near && (eff < 1.6 || near.stop);
    station.group.visible = !!show;
    if (show) {
      station.setName(near);
      station.group.position.x = X_FRONT + (near.pos - s) + 12;
    }
    return show ? near : null;
  };
  root.scale.z = -1; // camera side becomes the train's left side
  return {root, update, station, scroll};
}

// ------------------------------------------------------------------ station model
function buildStation() {
  const g = new THREE.Group();
  const L = 310; // platform length, inferred
  const x0 = -L + 20;
  const H = TRACK.platformH;
  const edge = TRACK.platformEdge;
  const mk = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const platMat = patternMaterial(PLATFORM, {roughness: 0.85});
  const faceMat = new THREE.MeshStandardMaterial({color: '#6b5a4f', roughness: 0.9});
  const colMat = new THREE.MeshStandardMaterial({color: '#e9e6df', roughness: 0.5, metalness: 0.2});
  const roofMat = new THREE.MeshStandardMaterial({color: '#3c4148', roughness: 0.6, metalness: 0.3});
  const valMat = new THREE.MeshStandardMaterial({color: '#f1efe9', roughness: 0.5});
  const lampMat = new THREE.MeshStandardMaterial({color: '#2d3136', roughness: 0.5, metalness: 0.5});
  for (const side of [1, -1]) {
    // near (+z) platform stays open so the camera always sees the train; the far one carries the canopy
    const zEdge = side > 0 ? edge : TRACK.otherZ - edge;
    const w = side > 0 ? 6.0 : 9.0;
    const zc = zEdge + (side * w) / 2;
    mk(new THREE.BoxGeometry(L, 0.12, w), platMat, x0 + L / 2, H - 0.06, zc);
    mk(new THREE.BoxGeometry(L, H + 0.95, w - 0.1), faceMat, x0 + L / 2, (H - 0.95) / 2 - 0.06, zc + side * 0.05);
    const backZ = zEdge + side * (w - 0.6);
    for (let x = x0 + 12; x < 15; x += 24) {
      if (side > 0) continue; // keep the camera side clear
      mk(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), lampMat, x, H + 2.3, backZ);
      mk(new THREE.BoxGeometry(0.7, 0.12, 0.25), lampMat, x, H + 4.55, backZ - side * 0.2);
    }
    if (side < 0) for (let x = x0 + 30; x < -10; x += 34) mk(new THREE.BoxGeometry(1.8, 0.45, 0.5), lampMat, x, H + 0.25, backZ - side * 0.7);
    if (side < 0) {
      const cz = zEdge - 4.6;
      for (let x = -200; x <= -20; x += 10) {
        mk(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 10), colMat, x, H + 1.8, cz);
        mk(new THREE.BoxGeometry(0.16, 0.18, 6.4), colMat, x, H + 3.55, cz + 0.6);
      }
      const roof = mk(new THREE.BoxGeometry(186, 0.14, 7.2), roofMat, -110, H + 3.8, cz + 0.3);
      roof.rotation.x = 0.06;
      mk(new THREE.BoxGeometry(186, 0.55, 0.08), valMat, -110, H + 3.62, zEdge - 0.95);
    }
  }
  // station name boards (double-sided), renamed per station
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 192;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = 8;
  signTex.wrapS = THREE.RepeatWrapping;
  signTex.repeat.x = -1; // the world is mirrored: flip so the names read correctly
  const signMat = new THREE.MeshStandardMaterial({map: signTex, roughness: 0.5});
  const postMat = new THREE.MeshStandardMaterial({color: '#25324d', roughness: 0.5});
  for (let x = x0 + 22; x < 0; x += 46) {
    for (const side of [1, -1]) {
      const zEdge = side > 0 ? TRACK.platformEdge + 4.6 : TRACK.otherZ - TRACK.platformEdge - 3.0;
      if (side > 0 && x > -150) continue; // near platform: signs only behind the train's rear cars
      for (const ry of [0, Math.PI]) {
        const b = mk(new THREE.PlaneGeometry(3.6, 0.68), signMat, x, H + 2.75, zEdge + (ry ? -0.03 : 0.03));
        b.rotation.y = ry;
        b.castShadow = false;
      }
      mk(new THREE.BoxGeometry(0.08, 2.4, 0.08), postMat, x - 1.6, H + 1.2, zEdge);
      mk(new THREE.BoxGeometry(0.08, 2.4, 0.08), postMat, x + 1.6, H + 1.2, zEdge);
    }
  }
  // station building behind the platform: brick with a slate roof and windows
  {
    const brick = new THREE.MeshStandardMaterial({color: '#8a5440', roughness: 0.9});
    const slate = new THREE.MeshStandardMaterial({color: '#3b3f46', roughness: 0.7});
    const glass = new THREE.MeshStandardMaterial({color: '#1d2a33', roughness: 0.15, metalness: 0.3});
    mk(new THREE.BoxGeometry(70, 7, 10), brick, -110, H + 3.5, -21);
    const roof = mk(new THREE.CylinderGeometry(0.1, 7.5, 3, 4, 1), slate, -110, H + 8.5, -21);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(6.6, 1, 0.95);
    for (let x = -140; x <= -80; x += 6) mk(new THREE.BoxGeometry(2.2, 2.6, 0.1), glass, x, H + 3.6, -15.95);
  }
  // footbridge: blue steel truss over both tracks (as in the reference photos)
  {
    const blue = new THREE.MeshStandardMaterial({color: '#5b8fbf', roughness: 0.55, metalness: 0.4});
    const xb = 46;
    const deck = 7.6;
    mk(new THREE.BoxGeometry(3.0, 0.3, 26), blue, xb, deck, -2);
    for (const s of [-1.35, 1.35]) {
      mk(new THREE.BoxGeometry(0.15, 0.15, 26), blue, xb + s, deck + 2.3, -2);
      for (let z = -14; z <= 10; z += 2) {
        const d = mk(new THREE.BoxGeometry(0.1, 2.9, 0.1), blue, xb + s, deck + 1.2, z + 0.5);
        d.rotation.x = ((z / 2) % 2 ? 1 : -1) * 0.6;
      }
    }
    mk(new THREE.BoxGeometry(3.4, deck + 3, 3.4), blue, xb, (deck + 3) / 2 - 0.9, 11.4);
    mk(new THREE.BoxGeometry(3.4, deck + 3, 3.4), blue, xb, (deck + 3) / 2 - 0.9, -15.4);
  }
  // people waiting on the platform, for scale
  {
    const r = rng(7);
    const body = new THREE.CapsuleGeometry(0.22, 0.95, 4, 8);
    const head = new THREE.SphereGeometry(0.13, 10, 8);
    const tones = ['#2f3b52', '#5a3d36', '#3e4a3a', '#7a6a58', '#222428', '#8b2f2f', '#4d5b6e', '#c2b59b'];
    const n = 46;
    const bIM = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.8}), n);
    const hIM = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({color: '#c9a088', roughness: 0.7}), n);
    const m4 = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      // most people wait on the far platform; a few on the near one, behind the stopping train's rear
      const side = i % 4 === 0 ? 1 : -1;
      const x = side > 0 ? -285 + r() * 120 : -250 + r() * 240;
      const z = side > 0 ? TRACK.platformEdge + 2.0 + r() * 3.2 : TRACK.otherZ - TRACK.platformEdge - 2.2 - r() * 5.5;
      const s = 0.9 + r() * 0.2;
      m4.makeScale(s, s, s).setPosition(x, H + 0.72 * s, z);
      bIM.setMatrixAt(i, m4);
      m4.makeScale(s, s, s).setPosition(x, H + 1.52 * s, z);
      hIM.setMatrixAt(i, m4);
      bIM.setColorAt(i, c.set(tones[Math.floor(r() * tones.length)]));
    }
    bIM.castShadow = true;
    g.add(bIM, hIM);
  }
  let current = '';
  const setName = (st) => {
    if (st.id === current) return;
    current = st.id;
    const c = signCanvas.getContext('2d');
    c.fillStyle = '#1f2b46';
    c.fillRect(0, 0, 1024, 192);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 168, 1024, 6);
    c.font = "700 92px Inter, 'Helvetica Neue', Arial, sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const name = st.name;
    const w = c.measureText(name).width;
    c.save();
    c.translate(512, 92);
    if (w > 960) c.scale(960 / w, 1);
    c.fillText(name, 0, 0);
    c.restore();
    signTex.needsUpdate = true;
  };
  return {group: g, setName};
}
