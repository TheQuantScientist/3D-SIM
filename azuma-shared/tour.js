import timeline from '../azuma-film/timeline.json';

export const TOUR_TIMELINE = timeline;

export function beatAt(time) {
  let beat = timeline.beats[0];
  for (const candidate of timeline.beats) {
    if (candidate.t > time) break;
    beat = candidate;
  }
  return beat;
}

export function controlsForBeat(beat) {
  const presets = {
    overview: {
      trainClass: 800, cars: 5, mode: 'overview', camera: 'Hero Side', panel: 'Overview',
      tractionMode: 'electric', throttle: 0.24, brake: 0, engineOn: false, pantograph: 1,
      doorsOpen: false, cutaway: 'solid', exploded: false, roofRemoved: false,
    },
    formation: {
      trainClass: 800, cars: 9, mode: 'formation', camera: 'Aerial', panel: 'Facilities',
      tractionMode: 'electric', throttle: 0.35, brake: 0, engineOn: false, pantograph: 1,
      selectedCoach: 3, isolatedCoach: -1, cutaway: 'solid', exploded: false, roofRemoved: false,
    },
    interior: {
      trainClass: 800, cars: 5, mode: 'interior', camera: 'Hero Side', panel: 'Facilities',
      tractionMode: 'electric', throttle: 0, brake: 1, engineOn: false, pantograph: 1,
      selectedCoach: 2, isolatedCoach: -1, cutaway: 'section', roofRemoved: true, doorsOpen: false,
    },
    powerpack: {
      trainClass: 800, cars: 5, mode: 'powerpack', camera: 'Hero Side', panel: 'Powertrain',
      tractionMode: 'diesel', throttle: 1, brake: 1, engineOn: true, pantograph: 0,
      cutaway: 'glass', selectedSubsystem: 'all', exploded: false, roofRemoved: false,
    },
    traction: {
      trainClass: 800, cars: 5, mode: 'traction', camera: 'Roof Inspection', panel: 'Traction',
      tractionMode: 'electric', throttle: 0.75, brake: 0, engineOn: false, pantograph: 1,
      selectedCoach: 2, cutaway: 'xray', exploded: false, roofRemoved: false,
    },
    bogie: {
      trainClass: 800, cars: 5, mode: 'bogie', camera: 'Bogie Inspection', panel: 'Bogies',
      tractionMode: 'electric', throttle: 0.5, brake: 0.18, engineOn: false, pantograph: 1,
      cutaway: 'solid', selectedCoach: 1, exploded: false, roofRemoved: false,
    },
    pantograph: {
      trainClass: 800, cars: 5, mode: 'pantograph', camera: 'Roof Inspection', panel: 'Traction',
      tractionMode: 'electric', throttle: 0.3, brake: 0, engineOn: false, pantograph: 1,
      selectedCoach: 0, cutaway: 'solid', exploded: false, roofRemoved: false,
    },
    cab: {
      trainClass: 800, cars: 5, mode: 'cab', camera: 'Driver Eye', panel: 'Performance',
      tractionMode: 'electric', throttle: 0.45, brake: 0, engineOn: false, pantograph: 1,
      cutaway: 'solid', selectedCoach: 0, exploded: false, roofRemoved: false,
    },
    maintenance: {
      trainClass: 800, cars: 5, mode: 'maintenance', camera: 'Hero Side', panel: 'Maintenance',
      tractionMode: 'diesel', throttle: 0.45, brake: 1, engineOn: true, pantograph: 0,
      cutaway: 'xray', exploded: true, roofRemoved: false,
    },
    summary: {
      trainClass: 800, cars: 5, mode: 'overview', camera: 'Aerial', panel: 'Overview',
      tractionMode: 'electric', throttle: 0.25, brake: 0, engineOn: false, pantograph: 1,
      cutaway: 'solid', exploded: false, roofRemoved: false,
    },
  };
  const controls = presets[beat.preset];
  if (!controls) throw new Error(`Unknown auto-tour preset: ${beat.preset}`);
  return {...controls, panel: beat.panel};
}
