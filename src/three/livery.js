// The LNER Azuma livery, computed per pixel from car-local coordinates (u along the car from its leading end / nose tip,
// y above rail, z lateral). References: materials/images/h1.jpg, h3.jpg (nose, cab, logo), h4.png (side elevation).
// Positions of the band, windows, doors and stripes are measured from the side elevation (see data/train.js GEOM).
import * as THREE from 'three';

export const LIVERY = {
  white: '#f3f3f1',
  red: '#b3121c', // window band
  redDk: '#7d0b12', // window surround / darker band tone
  nose: '#d2141d', // brighter red on the cab sides
  yellow: '#f4b400', // front warning panel
  cap: '#1b1e22', // cab cap
  grey: '#b9bdc1', // swoosh under the red
  roof: '#6b7076',
  gold: '#d98a1c', // pinstripe and cab outline
  door: '#d7d9db',
  glass: '#0b0f13',
  ink: '#3b3f44',
};

/** Text atlas: LNER, AZUMA and coach letters, drawn once with the page fonts. */
export function makeAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  // LNER: tall bold letters, cell (0,0)-(1024,256)
  g.font = "800 230px Inter, 'Helvetica Neue', Arial, sans-serif";
  g.save();
  g.translate(512, 132);
  g.scale(0.82, 1);
  g.fillText('LNER', 0, 0);
  g.restore();
  // AZUMA: wide-spaced wordmark, cell (1024,0)-(2048,256)
  g.font = "500 150px Inter, 'Helvetica Neue', Arial, sans-serif";
  const word = 'AZUMA';
  const sp = 176;
  for (let k = 0; k < word.length; k++) g.fillText(word[k], 1024 + 512 + (k - 2) * sp, 132);
  // coach letters A..E in 256-px cells on the second row
  g.font = "700 180px 'JetBrains Mono', monospace";
  'ABCDE'.split('').forEach((ch, k) => g.fillText(ch, 128 + k * 256, 384));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

const GLSL_HEAD = /* glsl */ `
varying vec3 vCarPos;
varying vec3 vCarN;
uniform float uDriving;
uniform float uLen;
uniform vec2 uDoors;
uniform float uWin0;
uniform float uWinN;
uniform vec2 uDoorP;
uniform vec2 uDoorN;
uniform float uLights;
uniform float uCoach;
uniform float uSel;
uniform float uHiDoors;
uniform float uPulse;
uniform vec3 uAccent;
uniform sampler2D uAtlas;
uniform vec3 cWhite, cRed, cRedDk, cNose, cYellow, cCap, cGrey, cRoof, cGold, cDoor, cGlass, cInk;

float aaf(float d){ float w = fwidth(d) * 0.75 + 1e-5; return 1.0 - smoothstep(-w, w, d); }
float sdBox(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float atlas(vec2 uv, vec4 cell){ if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0; return texture2D(uAtlas, vec2(mix(cell.x, cell.z, uv.x), mix(cell.y, cell.w, uv.y))).a; }

// windscreen edges as a function of |z| (front view, h1.jpg)
float wsLow(float az){ return 2.36 + 0.12 * (az / 0.95) * (az / 0.95); }
float wsHigh(float az){ return 3.3 - 0.1 * (az / 0.95) * (az / 0.95); }

vec3 livCol; float livRough; float livMetal; vec3 livEmis; float livCoat; float livWin;

void azumaLivery(){
  vec3 p = vCarPos;
  vec3 n = normalize(vCarN);
  float u = p.x;
  float y = p.y;
  float az = abs(p.z);
  float sideS = p.z >= 0.0 ? 1.0 : -1.0;
  bool sideFacing = abs(n.z) > 0.25;
  vec3 col = cWhite;
  float rough = 0.30;
  float metal = 0.0;
  vec3 emis = vec3(0.0);
  float coat = 1.0;
  float drv = uDriving;
  livWin = 0.0;

  // lower body edge: a slightly darker sill
  col = mix(col, cWhite * 0.86, aaf(1.03 - y));

  // roof
  float roofM = aaf(3.37 - y) * step(0.0, n.y);
  col = mix(col, cRoof, roofM);
  rough = mix(rough, 0.6, roofM);

  // gold pinstripe along the cantrail
  float stripeOn = drv > 0.5 ? step(6.0, u) : 1.0;
  col = mix(col, cGold, aaf(abs(y - 3.262) - 0.013) * stripeOn * (1.0 - roofM));

  // red window band
  float bandU0 = drv > 0.5 ? 6.9 : -1.0;
  float band = aaf(max(2.0 - y, y - 2.82)) * aaf(bandU0 - u);
  col = mix(col, cRed, band);

  if (drv > 0.5) {
    // speed lines on the band behind the cab (h1.jpg)
    float fade = 1.0 - smoothstep(8.4, 17.5, u);
    float f = fract((y - 2.0) / 0.068);
    float lines = step(f, 0.5) * step(8.0, u) * fade * band;
    col = mix(col, cNose, lines * 0.85);

    // red swoosh on the cab sides, with a grey sweep beneath it (h3.jpg)
    float t = clamp((u - 0.55) / 6.2, 0.0, 1.0);
    float swLow = 0.38 + 1.62 * pow(t, 0.8);
    float swHigh = mix(3.18, 2.82, smoothstep(5.0, 7.2, u));
    float redM = aaf(max(swLow - y, y - swHigh)) * aaf(u - 7.3);
    col = mix(col, cNose, redM);
    float gw = 0.2 * (1.0 - smoothstep(4.4, 7.2, u));
    float greyM = aaf(max(swLow - gw - y, y - swLow)) * step(0.8, u) * aaf(u - 7.2) * step(0.01, gw);
    col = mix(col, cGrey, greyM);

    // yellow front panel: a shield, wide under the windscreen and narrower at the bottom (h1.jpg)
    // boundary runs from the lower front (u ~1.0) back and up to the headlight (u ~1.5) (h3.jpg); the lower
    // outer corners stay red (h1.jpg)
    float uY = 0.98 + 0.58 * smoothstep(0.4, 2.4, y);
    float zY = 0.74 + 0.36 * smoothstep(0.5, 2.2, y);
    float yel = aaf(u - uY) * aaf(az - zY) * aaf(y - (wsLow(az) - 0.03)) * aaf(0.36 - y);
    col = mix(col, cYellow, clamp(yel, 0.0, 1.0));
    rough = mix(rough, 0.34, yel);

    // coupler cover seams (S1: automatic coupler behind an opening cover)
    float seam = aaf(az - 0.006) * aaf(y - 1.6) * aaf(u - 1.2);
    seam = max(seam, aaf(abs(y - 0.68) - 0.006) * aaf(az - 0.5) * aaf(u - 0.9));
    col = mix(col, cInk, seam * 0.8);

    // cab cap, windscreen and its gold outline
    float capEnd = 5.4 - 1.3 * smoothstep(0.5, 1.25, az);
    float d1 = max(max(wsLow(az) - y, u - 3.2), az - 0.99);
    float d2 = max(3.33 - y, u - capEnd);
    float dCap = min(d1, d2);
    float cap = aaf(dCap);
    float outline = aaf(abs(dCap - 0.024) - 0.011) * step(u, 7.0);
    col = mix(col, cGold, outline);
    col = mix(col, cCap, cap);
    rough = mix(rough, 0.25, cap);

    float ws = aaf(max(max(wsLow(az) + 0.04 - y, y - wsHigh(az)), max(az - 0.93, u - 3.1)));
    // wipers parked along the bottom of the screen
    float wip = min(sdSeg(vec2(p.z, y), vec2(-0.72, 2.47), vec2(-0.06, 2.5)), sdSeg(vec2(p.z, y), vec2(0.05, 2.48), vec2(0.7, 2.52)));
    // top marker light housing
    float mk = sdBox(vec2(p.z, y), vec2(0.0, 3.41), vec2(0.12, 0.05), 0.02);

    // cab side window (h3.jpg): a forward-raked quad behind the screen
    float yBot = 2.5 + 0.45 * clamp((4.0 - u) / 1.7, 0.0, 1.0);
    float csw = aaf(max(max(2.3 - u, u - 4.0), max(yBot - y, y - 3.16))) * (sideFacing ? 1.0 : 0.0) * step(0.9, az);
    float glassM = max(ws, csw);
    col = mix(col, cGlass, glassM);
    col = mix(col, cCap * 0.6, aaf(wip - 0.012) * ws);
    col = mix(col, cGold, aaf(abs(mk) - 0.012) * cap);
    rough = mix(rough, 0.04, glassM);
    emis += vec3(1.0, 0.97, 0.9) * 2.2 * aaf(mk + 0.012) * cap * step(0.5, uLights);

    // headlight clusters at the top outer corners of the yellow panel
    vec2 hp = vec2(az, y - 0.22 * (az - 0.95));
    float lensD = sdBox(hp, vec2(0.95, 2.05), vec2(0.215, 0.098), 0.05);
    float lens = aaf(lensD) * aaf(u - 2.6);
    col = mix(col, cGold, aaf(abs(lensD) - 0.012) * aaf(u - 2.6) * 0.9);
    col = mix(col, cGlass * 1.4, lens);
    rough = mix(rough, 0.05, lens);
    float l1 = aaf(length(hp - vec2(0.84, 2.05)) - 0.05) * lens;
    float l2 = aaf(length(hp - vec2(0.98, 2.05)) - 0.05) * lens;
    float l3 = aaf(sdBox(hp, vec2(1.1, 2.05), vec2(0.035, 0.05), 0.01)) * lens;
    col = mix(col, vec3(0.32, 0.33, 0.35), (l1 + l2) * 0.8);
    col = mix(col, vec3(0.25, 0.04, 0.03), l3);
    emis += vec3(1.0, 0.97, 0.9) * 2.6 * (l1 + l2) * step(0.5, uLights);
    emis += vec3(1.0, 0.04, 0.02) * 2.8 * (l3 + l2 * 0.7) * step(uLights, -0.5);

    // AZUMA on the nose, read from the front (h1.jpg)
    float aN = atlas(vec2((p.z + 0.36) / 0.72, (y - 2.13) / 0.13), vec4(0.5, 0.5, 1.0, 1.0)) * step(n.x, -0.2) * aaf(u - 2.2);
    col = mix(col, vec3(0.45, 0.14, 0.05), aN);

    // LNER logo, white on red, between cab door and the first passenger door
    float sL = sideS > 0.0 ? (u - 5.2) / 1.75 : (6.95 - u) / 1.75;
    float lg = atlas(vec2(sL, (y - 2.08) / 0.62), vec4(0.0, 0.5, 0.5, 1.0)) * (sideFacing ? 1.0 : 0.0);
    col = mix(col, cWhite, lg);

    // cab door: seams, window and handles
    float cd = sdBox(vec2(u, y), vec2(4.5, 2.02), vec2(0.31, 0.98), 0.06);
    col = mix(col, cInk, aaf(abs(cd) - 0.01) * (sideFacing ? 1.0 : 0.0));
    float cdw = aaf(sdBox(vec2(u, y), vec2(4.5, 2.72), vec2(0.17, 0.2), 0.05)) * (sideFacing ? 1.0 : 0.0);
    col = mix(col, cGlass, cdw);
    rough = mix(rough, 0.05, cdw);
    float hd = aaf(sdBox(vec2(u, y), vec2(4.5, 1.78), vec2(0.06, 0.018), 0.01)) + aaf(sdBox(vec2(u, y), vec2(4.5, 1.52), vec2(0.06, 0.018), 0.01));
    col = mix(col, cInk, hd * (sideFacing ? 1.0 : 0.0));

    // lower front: dark obstacle deflector
    col = mix(col, cCap * 1.3, aaf(y - 0.44) * aaf(u - 2.1));
  }

  // side windows: a row of dark glazed panes in the band, with a hint of red seats inside (h2.jpg)
  if (sideFacing) {
    float k = floor((u - uWin0) / 1.97 + 0.5);
    k = clamp(k, 0.0, uWinN - 1.0);
    float cx = uWin0 + k * 1.97;
    float w = sdBox(vec2(u, y), vec2(cx, 2.41), vec2(0.75, 0.31), 0.09);
    float win = aaf(w);
    livWin = win;
    float surround = aaf(w - 0.045) * band;
    col = mix(col, cRedDk, surround * 0.9);
    vec3 g = cGlass;
    float seats = aaf(y - 2.27) * step(fract((u + 0.2) / 0.98), 0.62);
    g = mix(g, vec3(0.16, 0.012, 0.012), seats * 0.55);
    g = mix(g, vec3(0.22, 0.22, 0.23), aaf(abs(y - 2.66) - 0.012) * 0.5);
    col = mix(col, g, win);
    rough = mix(rough, 0.04, win);
    coat = mix(coat, 1.0, win);

    // AZUMA wordmark under the windows
    float a0 = drv > 0.5 ? 10.3 : 3.45;
    float sA = sideS > 0.0 ? (u - a0) / 1.7 : (a0 + 1.7 - u) / 1.7;
    float aw = atlas(vec2(sA, (y - 1.66) / 0.2), vec4(0.5, 0.5, 1.0, 1.0));
    col = mix(col, cInk, aw);

    // passenger doors: light grey leaf, dark seal, narrow window; open fraction slides the leaf into its pocket
    vec2 openF = sideS > 0.0 ? uDoorP : uDoorN;
    for (int i = 0; i < 2; i++) {
      float dc = i == 0 ? uDoors.x : uDoors.y;
      float of = i == 0 ? openF.x : openF.y;
      float dd = sdBox(vec2(u, y), vec2(dc, 2.0), vec2(0.475, 0.97), 0.06);
      float inDoor = aaf(dd);
      float seal = aaf(abs(dd) - 0.022);
      vec3 dcol = cDoor;
      float dwin = aaf(sdBox(vec2(u, y), vec2(dc, 2.42), vec2(0.17, 0.33), 0.06));
      dcol = mix(dcol, cGlass, dwin);
      // opening: the leaf slides toward the car end, revealing the lit vestibule
      float edge = dc - 0.475 + 0.95 * of;
      float gap = aaf(u - edge) * inDoor;
      vec3 vest = mix(vec3(0.55, 0.52, 0.48), vec3(0.85, 0.82, 0.76), smoothstep(1.1, 2.8, y));
      vest = mix(vest, vec3(0.95, 0.75, 0.1), aaf(abs(y - 1.07) - 0.035));
      dcol = mix(dcol, vest, gap);
      col = mix(col, dcol, inDoor);
      col = mix(col, cCap, seal);
      rough = mix(rough, mix(0.38, 0.6, gap), inDoor);
      emis += vest * 0.35 * gap;
      emis += uAccent * (0.55 + 0.45 * uPulse) * uHiDoors * (seal + inDoor * 0.25);
      // external coach display (S3) and the open button
      float dsp = sdBox(vec2(u, y), vec2(dc - 0.78, 2.36), vec2(0.12, 0.15), 0.02);
      col = mix(col, cCap, aaf(dsp));
      float sL2 = sideS > 0.0 ? (u - (dc - 0.9)) / 0.24 : (dc - 0.66 - u) / 0.24;
      float letter = atlas(vec2(sL2, (y - 2.24) / 0.24), vec4(uCoach * 0.125, 0.0, uCoach * 0.125 + 0.125, 0.5));
      emis += vec3(1.0, 0.55, 0.08) * 1.6 * letter * aaf(dsp);
      float btn = aaf(length(vec2(u - (dc + 0.6), y - 1.55)) - 0.04);
      float lit = step(0.5, of + 0.0) + step(0.001, of);
      col = mix(col, vec3(0.15, 0.55, 0.2), btn);
      emis += vec3(0.1, 1.0, 0.25) * 1.5 * btn * clamp(lit, 0.0, 1.0);
    }
  }

  // selection: a soft accent rim
  float fres = pow(1.0 - abs(dot(n, normalize(vec3(0.3, 0.5, 0.8)))), 2.0);
  emis += uAccent * uSel * (0.18 + 0.12 * uPulse) * (0.4 + fres);

  livCol = col; livRough = rough; livMetal = metal; livEmis = emis; livCoat = coat;
  // seen from inside (cutaway): interior wall lining and ceiling, with the windows showing daylight
  if (!gl_FrontFacing) {
    vec3 lining = mix(vec3(0.83, 0.82, 0.78), vec3(0.93, 0.92, 0.9), smoothstep(3.0, 3.3, y));
    livCol = mix(lining, vec3(0.62, 0.74, 0.84), livWin);
    livRough = mix(0.75, 0.1, livWin);
    livEmis = vec3(0.12, 0.15, 0.18) * livWin;
  }
}
`;

/** MeshPhysicalMaterial with the livery injected. Each car gets its own material (its own uniforms), one program. */
export function makeLiveryMaterial(atlas, opts) {
  const col = (k) => ({value: new THREE.Color(LIVERY[k])});
  const uniforms = {
    uDriving: {value: opts.driving ? 1 : 0},
    uLen: {value: opts.len},
    uDoors: {value: new THREE.Vector2(...opts.doors)},
    uWin0: {value: opts.win0},
    uWinN: {value: opts.winN},
    uDoorP: {value: new THREE.Vector2()},
    uDoorN: {value: new THREE.Vector2()},
    uLights: {value: 0},
    uCoach: {value: opts.coach},
    uSel: {value: 0},
    uHiDoors: {value: 0},
    uPulse: {value: 0},
    uAccent: {value: new THREE.Color('#00a6d6')},
    uAtlas: {value: atlas},
    cWhite: col('white'), cRed: col('red'), cRedDk: col('redDk'), cNose: col('nose'), cYellow: col('yellow'), cCap: col('cap'),
    cGrey: col('grey'), cRoof: col('roof'), cGold: col('gold'), cDoor: col('door'), cGlass: col('glass'), cInk: col('ink'),
  };
  const m = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.3, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 0.9, side: THREE.DoubleSide, clipShadows: true});
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCarPos;\nvarying vec3 vCarN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCarPos = position;\nvCarN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_HEAD)
      .replace('#include <map_fragment>', '#include <map_fragment>\nazumaLivery();\ndiffuseColor.rgb = livCol;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = livRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = livMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += livEmis;');
  };
  m.customProgramCacheKey = () => 'azuma-livery-v1';
  m.userData.u = uniforms;
  return m;
}
