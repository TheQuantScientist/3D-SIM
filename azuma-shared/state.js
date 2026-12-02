import {MODEL_DATABASE, SIMULATION_PARAMETERS, getVariant} from './data.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;
const MAX_ENGINE_RPM = SIMULATION_PARAMETERS.engine.maximum_speed_rpm;

export const DEFAULT_CONTROLS = Object.freeze({
  trainClass: 800,
  cars: 5,
  panel: 'Overview',
  mode: 'overview',
  camera: 'Hero Side',
  tractionMode: 'electric',
  throttle: 0.28,
  brake: 0,
  emergencyBrake: false,
  engineOn: true,
  pantograph: 1,
  doorsOpen: false,
  selectedCoach: 0,
  isolatedCoach: -1,
  hiddenCoaches: [],
  roofRemoved: false,
  cutaway: 'solid',
  selectedSubsystem: 'all',
  maintenanceFocus: 'all',
  exploded: false,
  lightsOn: true,
  quality: 'full',
  paused: false,
  cameraAzimuthDeg: 0,
  cameraElevationDeg: 0,
  cameraZoom: 1,
});

export function createInitialState(controls = {}) {
  return {
    ...DEFAULT_CONTROLS,
    ...controls,
    time: 0,
    speedKph: 0,
    accelerationMps2: 0,
    distanceM: 0,
    wheelAngleRad: 0,
    crankAngleDeg: 0,
    engineRpm: 0,
    engineLoad: 0,
    enginePowerKw: 0,
    generatorOutputKw: null,
    tractionPowerKw: null,
    powerFlow: 0,
    cyclePhase: 0,
    cycleStroke: 'INTAKE',
    modeNote: '',
    variant: getVariant(controls.trainClass ?? DEFAULT_CONTROLS.trainClass, controls.cars ?? DEFAULT_CONTROLS.cars),
  };
}

function operatingLimit(trainClass) {
  if (trainClass === 800 || trainClass === 801) {
    return SIMULATION_PARAMETERS.motion.max_speed_kph;
  }
  return null;
}

function tractionAvailable(trainClass, tractionMode) {
  if (trainClass === 800 || trainClass === 802) return tractionMode === 'electric' || tractionMode === 'diesel';
  if (trainClass === 801) return tractionMode === 'electric';
  return false;
}

function strokeAt(degrees) {
  const phase = mod(degrees, 720) / 180;
  return ['POWER', 'EXHAUST', 'INTAKE', 'COMPRESSION'][Math.floor(phase)];
}

export function advanceState(previous, controls, dt) {
  const safeDt = previous.paused ? 0 : clamp(dt, 0, 0.1);
  const next = {...previous, ...controls};
  const variant = getVariant(next.trainClass, next.cars);
  const limitKph = operatingLimit(next.trainClass);
  const canTraction = tractionAvailable(next.trainClass, next.tractionMode);
  const throttle = clamp(next.throttle, 0, 1);
  const tractionDemand = canTraction ? throttle : 0;
  const serviceDecel = SIMULATION_PARAMETERS.motion.service_deceleration_mps2;
  const emergencyDecel = SIMULATION_PARAMETERS.motion.emergency_deceleration_mps2;
  let acceleration = tractionDemand * SIMULATION_PARAMETERS.motion.acceleration_mps2;
  if (next.brake > 0) acceleration = -clamp(next.brake, 0, 1) * (next.emergencyBrake ? emergencyDecel : serviceDecel);
  if (limitKph === null) acceleration = 0;

  const oldSpeedMps = previous.speedKph / 3.6;
  const nextSpeedMps = limitKph === null
    ? oldSpeedMps
    : clamp(oldSpeedMps + acceleration * safeDt, 0, limitKph / 3.6);
  if (nextSpeedMps === 0 && acceleration < 0) acceleration = 0;
  const distanceStep = (oldSpeedMps + nextSpeedMps) * 0.5 * safeDt;

  const ratedEnginePower = SIMULATION_PARAMETERS.engine.rated_power_kw;
  const engineActive = next.engineOn && next.tractionMode !== 'electric';
  const engineLoad = engineActive ? throttle : 0;
  const engineRpm = engineActive ? engineLoad * MAX_ENGINE_RPM : 0;
  const enginePowerKw = engineLoad * ratedEnginePower;
  const availablePower = next.tractionMode === 'electric'
    ? variant.values?.electric_power_kw
    : next.trainClass === 800 || next.trainClass === 802
      ? variant.values?.diesel_power_kw
      : null;
  const tractionPowerKw = Number.isFinite(availablePower) && canTraction
    ? availablePower * tractionDemand
    : null;
  const crankAngleDeg = previous.crankAngleDeg + engineRpm * 6 * safeDt;

  let modeNote = '';
  if (next.trainClass === 801 && next.tractionMode !== 'electric') {
    modeNote = 'Class 801 auxiliary/emergency provision; routine diesel traction is not modelled.';
  } else if (next.trainClass === 802) {
    modeNote = 'Class 802 values are from a dated secondary order table; operational performance limits are not supplied.';
  }

  return {
    ...next,
    time: previous.time + safeDt,
    variant,
    speedKph: nextSpeedMps * 3.6,
    accelerationMps2: acceleration,
    distanceM: previous.distanceM + distanceStep,
    wheelAngleRad: previous.wheelAngleRad + distanceStep * 1.8,
    crankAngleDeg,
    engineRpm,
    engineLoad,
    enginePowerKw,
    generatorOutputKw: null,
    tractionPowerKw,
    powerFlow: canTraction ? tractionDemand : engineLoad,
    cyclePhase: mod(crankAngleDeg, 720) / 720,
    cycleStroke: strokeAt(crankAngleDeg),
    modeNote,
  };
}

export function withControls(state, patch) {
  const controls = {...state, ...patch};
  if (controls.trainClass === 801 && controls.tractionMode === 'diesel') {
    controls.tractionMode = 'auxiliary';
  }
  if (controls.tractionMode === 'auxiliary' && controls.trainClass !== 801) {
    controls.tractionMode = 'electric';
  }
  controls.throttle = clamp(controls.throttle, 0, 1);
  controls.brake = clamp(controls.brake, 0, 1);
  controls.pantograph = clamp(controls.pantograph, 0, 1);
  return controls;
}

export function sourceFacts(state) {
  const db = MODEL_DATABASE;
  const runtime = SIMULATION_PARAMETERS;
  const isFive = state.cars === 5;
  const isNine = state.cars === 9;
  const variantMass = state.variant.values?.tare_mass_kg ?? null;
  const power = state.tractionMode === 'electric'
    ? state.variant.values?.electric_power_kw ?? null
    : state.variant.values?.diesel_power_kw ?? null;

  return {
    maxSpeed: state.trainClass === 802 ? null : runtime.motion.max_speed_kph,
    designSpeed: state.trainClass === 802 ? null : runtime.motion.design_speed_kph,
    acceleration: state.trainClass === 802 ? null : runtime.motion.acceleration_mps2,
    standardDeceleration: runtime.motion.service_deceleration_mps2,
    emergencyDeceleration: runtime.motion.emergency_deceleration_mps2,
    gauge: runtime.geometry.track_gauge_mm,
    fiveCarLength: isFive ? runtime.geometry.five_car_body_length_sum_mm : null,
    firstClassSeats: isFive ? db.coaches.five_car_first_class_seats.value : isNine ? db.coaches.nine_car_first_class_seats.value : null,
    standardSeats: isFive ? db.coaches.five_car_standard_class_seats.value : isNine ? db.coaches.nine_car_standard_class_seats.value : null,
    trainMassKg: variantMass,
    trainPowerKw: power,
    engineRatedPowerKw: runtime.engine.rated_power_kw,
    engineBoreMm: db.engines.mtu_engine_bore.value,
    engineStrokeMm: db.engines.mtu_engine_stroke.value,
    enginePeakTorqueNm: runtime.engine.peak_torque_nm,
    motorContinuousKw: runtime.traction.motor_continuous_power_kw,
    apsKva: runtime.traction.auxiliary_power_kva,
  };
}
