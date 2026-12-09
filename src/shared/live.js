import {warmComposer} from 'teardown-kit/warm.js';
import {createConsole} from './console.js';
import {advanceState, createInitialState, sourceFacts, withControls} from './state.js';
import {createAzumaStage} from './stage.js';
import {beatAt, controlsForBeat, TOUR_TIMELINE} from './tour.js';

const W = 1600;
const H = 900;
const IDLE_SECONDS = 25;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smooth = (value) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

const setState = (state, patch) => withControls(state, patch);

function modePatch(mode, state) {
  const patch = {mode};
  if (mode === 'overview') Object.assign(patch, {camera: 'Hero Side', panel: 'Overview', isolatedCoach: -1, roofRemoved: false, cutaway: 'solid'});
  if (mode === 'formation') Object.assign(patch, {panel: 'Facilities', roofRemoved: false});
  if (mode === 'interior') Object.assign(patch, {panel: 'Facilities', roofRemoved: true, cutaway: 'section'});
  if (mode === 'powerpack') Object.assign(patch, {
    panel: 'Powertrain',
    tractionMode: state.trainClass === 801 ? 'auxiliary' : 'diesel',
    engineOn: true,
    cutaway: 'glass',
    selectedSubsystem: 'all',
  });
  if (mode === 'traction') Object.assign(patch, {panel: 'Traction', roofRemoved: false});
  if (mode === 'bogie') Object.assign(patch, {panel: 'Bogies', camera: 'Bogie Inspection', roofRemoved: false});
  if (mode === 'pantograph') Object.assign(patch, {panel: 'Traction', camera: 'Roof Inspection', selectedCoach: 0, roofRemoved: false});
  if (mode === 'cab') Object.assign(patch, {panel: 'Performance', camera: 'Driver Eye', selectedCoach: 0, roofRemoved: false});
  if (mode === 'maintenance') Object.assign(patch, {panel: 'Maintenance', exploded: true, cutaway: 'xray', maintenanceFocus: 'all'});
  return patch;
}

function updateAction(state, action) {
  const [kind, value] = action.split(':');
  if (kind === 'mode') return setState(state, modePatch(value, state));
  if (kind === 'camera') return setState(state, {camera: value, cameraAzimuthDeg: 0, cameraElevationDeg: 0, cameraZoom: 1});
  if (kind === 'panel') return setState(state, {panel: value});
  if (kind === 'traction') return setState(state, {tractionMode: value});
  if (kind === 'class') return setState(state, {trainClass: Number(value)});
  if (kind === 'cars') {
    const cars = Number(value);
    return setState(state, {cars, selectedCoach: clamp(state.selectedCoach, 0, cars - 1), isolatedCoach: -1});
  }
  if (kind === 'cutaway') return setState(state, {cutaway: value});
  if (kind === 'subsystem') return setState(state, {selectedSubsystem: value});
  if (kind === 'maintenance') return setState(state, {maintenanceFocus: value});
  if (kind === 'toggle') return setState(state, {[value]: !state[value]});
  if (kind === 'pantograph') {
    if (value === 'raise' || value === 'contact') return setState(state, {pantograph: 1});
    if (value === 'lower') return setState(state, {pantograph: 0});
    if (value === 'inspection') return setState(state, {mode: 'pantograph', camera: 'Roof Inspection', pantograph: 0.6});
  }
  if (kind === 'coach') {
    const count = state.cars;
    if (value === 'next' || value === 'prev') {
      const step = value === 'next' ? 1 : -1;
      return setState(state, {selectedCoach: (state.selectedCoach + step + count) % count, isolatedCoach: -1});
    }
    if (value === 'isolate') return setState(state, {isolatedCoach: state.isolatedCoach === state.selectedCoach ? -1 : state.selectedCoach});
    if (value === 'hide') {
      const hidden = new Set(state.hiddenCoaches);
      if (hidden.has(state.selectedCoach)) hidden.delete(state.selectedCoach);
      else hidden.add(state.selectedCoach);
      return setState(state, {hiddenCoaches: [...hidden]});
    }
  }
  return state;
}

export async function runLive() {
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const stage = createAzumaStage({canvas});
  const ui = createConsole(app);
  const mobile = matchMedia('(max-width:820px) and (orientation:portrait)').matches;
  const tiers = [
    {quality: 'full', pixelRatio: 1.5},
    {quality: 'balanced', pixelRatio: 1.2},
    {quality: 'low', pixelRatio: 0.9},
  ];
  let tier = mobile || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ? 1 : 0;
  let state = createInitialState({quality: tiers[tier].quality});
  let T = 0;
  let lastFrame = performance.now();
  let lastActivity = 0;
  let tourActive = true;
  let tourStartedAt = 0;
  let currentBeatTime = 0;
  let currentBeat = null;
  let previousBeatAction = null;
  let cursorFrom = ui.spotForAction(TOUR_TIMELINE.beats[0].action);
  let orbit = null;
  let hidden = false;
  let qualityAge = 0;
  let slowFrames = 0;
  let frameCount = 0;
  let frameSum = 0;

  const fit = () => {
    const isPortrait = matchMedia('(max-width:820px) and (orientation:portrait)').matches;
    if (isPortrait) {
      ui.root.style.transform = 'none';
      stage.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.3));
      return;
    }
    const scale = Math.min(innerWidth / W, innerHeight / H);
    ui.root.style.transform = `translate(${(innerWidth - W * scale) / 2}px,${(innerHeight - H * scale) / 2}px) scale(${scale})`;
    const pixelRatio = clamp((devicePixelRatio || 1) * scale, 0.7, tiers[tier].pixelRatio);
    stage.resize(W, H, pixelRatio);
  };
  const applyQuality = () => {
    state = setState(state, {quality: tiers[tier].quality});
    stage.setQuality(tiers[tier].quality);
    fit();
  };
  applyQuality();
  addEventListener('resize', fit);

  const takeOver = () => {
    lastActivity = T;
    if (tourActive) {
      tourActive = false;
      previousBeatAction = null;
    }
  };
  const startTour = () => {
    tourActive = true;
    tourStartedAt = T;
    currentBeat = null;
    previousBeatAction = null;
    cursorFrom = ui.spotForAction(TOUR_TIMELINE.beats[0].action);
    state = setState(state, {paused: false, cameraAzimuthDeg: 0, cameraElevationDeg: 0, cameraZoom: 1});
    state = setState(state, controlsForBeat(TOUR_TIMELINE.beats[0]));
    lastActivity = T;
  };

  ui.root.addEventListener('pointerdown', (event) => {
    if (event.target.closest('[data-action="tour"]')) return;
    takeOver();
  });
  ui.root.addEventListener('click', (event) => {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const action = control.dataset.action;
    if (action === 'tour') {
      if (tourActive) takeOver();
      else startTour();
      return;
    }
    takeOver();
    state = updateAction(state, action);
  });
  ui.root.addEventListener('input', (event) => {
    const control = event.target.closest('[data-control]');
    if (!control) return;
    takeOver();
    state = setState(state, {[control.dataset.control]: Number(control.value)});
  });
  canvas.addEventListener('pointerdown', (event) => {
    takeOver();
    orbit = {x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!orbit) return;
    const bounds = canvas.getBoundingClientRect();
    const ratio = bounds.width / W || 1;
    state = setState(state, {
      cameraAzimuthDeg: state.cameraAzimuthDeg + ((event.clientX - orbit.x) / ratio) * 0.22,
      cameraElevationDeg: clamp(state.cameraElevationDeg - ((event.clientY - orbit.y) / ratio) * 0.16, -35, 55),
    });
    orbit = {x: event.clientX, y: event.clientY};
  });
  const endOrbit = () => {
    orbit = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endOrbit);
  canvas.addEventListener('pointercancel', endOrbit);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    takeOver();
    state = setState(state, {cameraZoom: clamp(state.cameraZoom * Math.exp(-event.deltaY * 0.001), 0.55, 2.2)});
  }, {passive: false});
  addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'f') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
      return;
    }
    if (key === 'h') {
      hidden = !hidden;
      ui.root.style.visibility = hidden ? 'hidden' : '';
      return;
    }
    if (key === 'r') {
      startTour();
      return;
    }
    const mode = {'1': 'overview', '2': 'formation', '3': 'interior', '4': 'powerpack', '5': 'traction', '6': 'bogie', '7': 'pantograph', '8': 'cab', '9': 'maintenance'}[key];
    if (mode) {
      takeOver();
      state = setState(state, modePatch(mode, state));
    } else if (key === ' ') {
      takeOver();
      state = setState(state, {paused: !state.paused});
    } else if (key === 'arrowup') {
      takeOver();
      state = setState(state, {throttle: clamp(state.throttle + 0.05, 0, 1)});
    } else if (key === 'arrowdown') {
      takeOver();
      state = setState(state, {throttle: clamp(state.throttle - 0.05, 0, 1)});
    } else if (key === 'arrowleft' || key === 'arrowright') {
      takeOver();
      state = setState(state, {brake: key === 'arrowleft' ? 0.5 : 0});
    } else return;
    event.preventDefault();
  });

  const frame = (now) => {
    const dt = clamp((now - lastFrame) / 1000, 0, 0.1);
    lastFrame = now;
    T += dt;
    if (!tourActive && T - lastActivity >= IDLE_SECONDS) startTour();

    let beat = null;
    let tourTime = 0;
    let cursor = null;
    if (tourActive) {
      tourTime = (T - tourStartedAt) % TOUR_TIMELINE.duration;
      beat = beatAt(tourTime);
      if (beat !== currentBeat) {
        previousBeatAction = currentBeat?.action ?? beat.action;
        cursorFrom = previousBeatAction ? ui.spotForAction(previousBeatAction) : ui.spotForAction(beat.action);
        currentBeat = beat;
        currentBeatTime = tourTime;
        state = setState(state, controlsForBeat(beat));
      }
      const cursorTo = ui.spotForAction(beat.action);
      const cursorK = smooth((tourTime - currentBeatTime) / 1.05);
      cursor = {
        x: cursorFrom[0] + (cursorTo[0] - cursorFrom[0]) * cursorK,
        y: cursorFrom[1] + (cursorTo[1] - cursorFrom[1]) * cursorK,
        press: tourTime - currentBeatTime > 0.17 && tourTime - currentBeatTime < 0.38,
      };
    }

    state = advanceState(state, state, dt);
    const frameInfo = stage.render(state, {cameraEase: 1 - Math.exp(-dt / 0.55)});
    ui.root.style.visibility = hidden ? 'hidden' : '';
    ui.update(state, stage, {
      ...frameInfo,
      progress: tourActive ? tourTime / TOUR_TIMELINE.duration : 0,
      tourActive,
      tourStep: beat?.title ?? '',
      title: tourActive ? beat?.title : undefined,
      subtitle: tourActive ? beat?.subtitle : undefined,
      cursor,
    });

    qualityAge += dt;
    frameSum += dt;
    frameCount++;
    if (qualityAge > 4 && frameSum > 0.5 && tier < tiers.length - 1) {
      if (frameSum / frameCount > 0.022) slowFrames++;
      else slowFrames = 0;
      frameSum = 0;
      frameCount = 0;
      if (slowFrames >= 2) {
        tier++;
        slowFrames = 0;
        applyQuality();
      }
    }
    if (!window.SIM_SHOWN) {
      window.SIM_SHOWN = true;
      dispatchEvent(new Event('simframe'));
    }
    requestAnimationFrame(frame);
  };

  await warmComposer(stage.renderer, stage.composer, stage.scene, stage.camera);
  requestAnimationFrame((now) => {
    lastFrame = now;
    startTour();
    frame(now + 1);
  });
  window.LIVE = {stage, ui, startTour, takeOver, get state() { return state; }, get tier() { return tier; }};
}
