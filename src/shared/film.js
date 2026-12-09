import {runSim} from 'teardown-kit/runtime.js';
import {createConsole} from './console.js';
import {advanceState, createInitialState, withControls, sourceFacts} from './state.js';
import {createAzumaStage} from './stage.js';
import {beatAt, controlsForBeat, TOUR_TIMELINE} from './tour.js';

const FPS = TOUR_TIMELINE.fps;
const STEP = 1 / FPS;
const DURATION = TOUR_TIMELINE.duration;
export const DEFAULTS = {
  duration: DURATION,
  fps: FPS,
  theme: 'light',
  accent: '#b71936',
  watermark: '',
  hud: {enabled: false, title: 'AZUMA SYSTEMS', subtitle: 'ENGINEERING DEMONSTRATOR'},
  director: {enabled: false},
};

function precomputeStates() {
  const count = Math.ceil(DURATION * FPS) + 1;
  const frames = new Array(count);
  let state = createInitialState();
  let beatIndex = 0;
  let controls = controlsForBeat(TOUR_TIMELINE.beats[0]);
  for (let frame = 0; frame < count; frame++) {
    const time = frame * STEP;
    while (beatIndex + 1 < TOUR_TIMELINE.beats.length && TOUR_TIMELINE.beats[beatIndex + 1].t <= time) {
      beatIndex++;
      controls = controlsForBeat(TOUR_TIMELINE.beats[beatIndex]);
    }
    state = advanceState(state, withControls(state, controls), STEP);
    frames[frame] = {...state};
  }
  return frames;
}

export function makeFilm() {
  const frames = precomputeStates();
  return async ({canvas, capture}) => {
    const stage = createAzumaStage({canvas});
    stage.setQuality('balanced');
    const consoleUI = createConsole(document.getElementById('app'));
    const resize = () => stage.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 1.5));
    resize();
    window.AZUMA = {stage, timeline: TOUR_TIMELINE};
    return {
      resize,
      render(time) {
        const index = Math.max(0, Math.min(frames.length - 1, Math.floor(time * FPS)));
        const state = frames[index];
        const beat = beatAt(time);
        const result = stage.render(state);
        consoleUI.update(state, stage, {
          facts: sourceFacts(state),
          trainInfo: result.trainInfo,
          progress: time / DURATION,
          tourActive: true,
          tourStep: beat.title,
          title: beat.title,
          subtitle: beat.subtitle,
          cursor: null,
        });
        return {stage: beat.title, facts: {speed: state.speedKph, engineRpm: state.engineRpm}};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
