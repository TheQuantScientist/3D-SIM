// Azuma interactive demo: boots the 3D stage, the train, the world, the physics and the UI, and runs the frame loop.
import * as THREE from 'three';
import {createStage} from './three/stage.js';
import {buildTrain, X_FRONT} from './three/train.js';
import {buildWorld, TRACK} from './three/world.js';
import {createCameraRig} from './three/camera.js';
import {createJourney, LINE} from './sim/dynamics.js';
import {createMonitor} from './sim/monitor.js';
import {warmUp} from './kit/warm.js';
import {createUI} from './ui/app.js';

const TIERS = [
  {samples: 4, shadow: 4096, pr: 2},
  {samples: 2, shadow: 2048, pr: 1.25},
  {samples: 0, shadow: 1024, pr: 1},
];

async function boot() {
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  await Promise.all([document.fonts.load('700 40px Inter'), document.fonts.load('500 40px Inter'), document.fonts.load('400 20px "JetBrains Mono"')]).catch(() => {});

  const q = new URLSearchParams(location.search);
  const stage = createStage(canvas);
  const train = buildTrain();
  const world = buildWorld(stage.renderer);
  stage.scene.add(world.root, train.root);
  const rig = createCameraRig(stage.camera);
  const S = createJourney({load: 0.55});
  const mon = createMonitor(S);

  // shared view state the UI writes and the frame reads
  const view = {
    mode: 'overview',
    explode: 0, explodeTarget: 0,
    sel: null, // selected vehicle id
    system: null, // highlighted system id
    xray: 0, xrayTarget: 0,
    pantoUp: 1,
    pulse: 0,
  };

  let tier = q.has('tier') ? Number(q.get('tier')) : matchMedia('(pointer: coarse)').matches ? 2 : 0;
  const fit = () => {
    const w = innerWidth;
    const h = innerHeight;
    stage.resize(w, h, Math.min(devicePixelRatio || 1, TIERS[tier].pr));
  };
  const applyTier = () => {
    stage.setQuality(TIERS[tier]);
    fit();
  };
  applyTier();
  addEventListener('resize', fit);

  const ui = createUI({app, canvas, stage, train, world, rig, S, mon, view, setTier: (t) => ((tier = t), applyTier())});

  // cutaway: the camera-side wall is sliced away and the interior shown (replaces the old transparent x-ray)
  const setXray = (k) => train.setCutaway(k, stage.camera.position.z);

  // highlight the parts of the selected system on every car
  const hiMats = new Map();
  const tagged = [];
  train.root.traverse((o) => o.isMesh && o.userData.tags && !train.gangways.includes(o) && tagged.push(o));
  const accent = new THREE.Color('#00a6d6');
  let lastSys = null;
  const highlight = (sys, pulse) => {
    if (!sys && !lastSys) return;
    lastSys = sys;
    for (const o of tagged) {
        const on = sys && o.userData.tags.some((t) => sys.parts.includes(t) || t === 'sys:' + sys.id);
        const m = o.material;
        if (o.userData.tags.includes('zone')) {
          m.opacity = on ? 0.28 + 0.12 * pulse : 0;
          o.visible = !!on;
          continue;
        }
        if (!hiMats.has(m)) hiMats.set(m, m.emissive ? m.emissive.clone() : null);
        if (m.emissive) {
          if (on) m.emissive.copy(accent).multiplyScalar(0.22 + 0.2 * pulse);
          else m.emissive.copy(hiMats.get(m));
        }
    }
    for (const g of train.gangways) {
      const on = sys && sys.parts.includes('gangway');
      g.material.emissive.copy(accent).multiplyScalar(on ? 0.25 + 0.2 * pulse : 0);
    }
  };

  // warm every shader before the first frame
  train.update({dist: 0, doorR: 0, doorL: 1, pantoUp: 1, explode: 0, wireH: TRACK.wireH});
  world.update({dist: 0, s: S.s, stations: LINE.stations, eff: 1});
  rig.update(0, 0, 0, true);
  await warmUp(stage.renderer, stage.camera, [{scene: stage.scene, target: stage.composer.renderTarget1}]).catch(() => {});

  let last = performance.now();
  let T = 0;
  const perf = {n: 0, sum: 0, age: 0, slow: 0};
  let monT = 0;
  let nearStation = null;
  let blurDt = 1 / 60;
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    // adaptive quality: step down a tier if frames are slow
    if (tier < TIERS.length - 1 && !q.has('notier')) {
      perf.age += dt;
      if (perf.age > 2) {
        perf.sum += dt;
        perf.n++;
        if (perf.n >= 45) {
          perf.slow = perf.sum / perf.n > 0.026 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= 2) {
            tier++;
            applyTier();
            perf.slow = 0;
          }
        }
      }
    }
    ui.beforeStep?.(dt, T);
    S.step(dt);
    monT += dt;
    if (monT > 0.2) {
      mon.update(T);
      monT = 0;
    }
    view.pulse = 0.5 + 0.5 * Math.sin(T * 4.2);
    view.explode += (view.explodeTarget - view.explode) * (1 - Math.exp(-dt / 0.35));
    view.xray += (view.xrayTarget - view.xray) * (1 - Math.exp(-dt / 0.3));
    setXray(view.xray);
    const sys = ui.systemDef?.();
    highlight(sys, view.pulse);
    train.update({
      dist: S.dist,
      doorR: 0,
      doorL: S.mode === 'dwell' ? S.door : 0, // platforms are on the train's left (UK left-hand running)
      pantoUp: view.pantoUp,
      explode: view.explode,
      sel: view.sel,
      pulse: view.pulse,
      hiDoors: sys && sys.id === 'doors' ? 1 : 0,
      wireH: TRACK.wireH,
      speed: S.v,
    });
    // exposure blur: distance moved during ~70 % of a frame (a 250° shutter), smoothed against frame-time jitter
    blurDt = q.has('snap') ? 1 / 60 : blurDt + (dt - blurDt) * 0.1; // review captures assume 60 fps
    // scenery blur only for train-mounted cameras: a lineside camera stands still relative to the scenery
    const tripod = !rig.custom && rig.view === 'trackside';
    const blur = S.paused || tripod ? 0 : S.v * blurDt * 0.7;
    train.devices.update(view.explode, ui.selectedDevice?.() || null, view.pulse);
    nearStation = world.update({dist: S.dist, s: S.s, stations: LINE.stations, eff: S.eff, blur});
    const cam = rig.update(dt, S.dist, S.v, false, S.paused ? 0 : S.a);
    stage.fitShadow(new THREE.Vector3(THREE.MathUtils.clamp(cam.tx, X_FRONT - 130, X_FRONT), 0, 0), 80);
    stage.render();
    ui.frame(dt, T, nearStation);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.APP = {
    ready: true, stage, train, world, rig, S, mon, view, ui,
    view_: (v) => rig.setView(v),
    info: () => ({tier, fps: perf.n ? perf.n / perf.sum : null, renderer: stage.renderer.getContext().getParameter(stage.renderer.getContext().VERSION), calls: stage.renderer.info.render.calls, tris: stage.renderer.info.render.triangles, s: S.s, v: S.v, mode: S.mode}),
  };
}

boot();
