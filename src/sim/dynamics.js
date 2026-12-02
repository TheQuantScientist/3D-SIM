// Longitudinal train dynamics and the journey state machine. This is the single source of truth: the 3D motion,
// the gauges, the energy meter and every monitoring signal read the state this file produces.
//
// Confirmed inputs (S1/S2/S4): 2,712 kW traction (12 x 226 kW), 233 t tare, 0.70 m/s² acceleration,
// 1.0 m/s² service / 1.20 m/s² emergency deceleration, 201 km/h max operating speed, regenerative + EP brakes.
// Inferred: running resistance (Davis coefficients), rotating-mass factor, passenger mass, regen limits, jerk limit.
import {ROUTE, STATIONS} from '../data/stations.js';

export const P = {
  tare: 233e3, // kg, S2/S4
  paxMass: 80, // kg per passenger, inferred
  seats: 302, // S2
  rotFactor: 1.06, // rotating mass allowance, inferred
  power: 2712e3 * 0.94, // W at the rim: 12 x 226 kW (S1) with ~94% gear/motor efficiency (inferred)
  aMax: 0.7, // m/s², S1
  bService: 1.0, // m/s², S1
  bEmergency: 1.2, // m/s², S1
  vMax: 201 / 3.6, // m/s, S1
  davis: [2600, 42, 5.6], // N, N/(m/s), N/(m/s)²: R = A + Bv + Cv², inferred for a 130 m streamlined EMU
  regenPower: 2712e3, // W, inferred equal to traction rating
  regenShare: 0.62, // fraction of train mass on motor bogies (3 of 5 cars), limits regen adhesion, inferred
  regenFade: [2.0, 4.0], // m/s: regen fades out below this window, friction takes over, inferred
  jerk: 0.55, // m/s³ comfort limit, inferred
  auxLoad: 140e3, // W hotel load (HVAC, lighting, catering), demo value
};

export const LINE = {
  stations: STATIONS.map((s) => ({...s, pos: s.km * 1000})),
  vLine: ROUTE.lineSpeedKmh / 3.6,
  platformLen: ROUTE.platformLen,
};
export const STOPS = LINE.stations.filter((s) => s.stop);

const mass = (load) => P.tare + load * P.seats * P.paxMass;
export const resistance = (v) => P.davis[0] * Math.sign(v) + P.davis[1] * v + P.davis[2] * v * v;

/** Max tractive effort at speed v for mass m (N): adhesion/jerk-limited 0.7 m/s² below the knee, constant power above. */
export function tractionMax(v, m, scale = 1) {
  return Math.min(P.aMax * m * P.rotFactor, (P.power * scale) / Math.max(v, 0.1));
}
/** Max regenerative braking effort at speed v (N). */
export function regenMax(v, m) {
  const fade = Math.min(1, Math.max(0, (v - P.regenFade[0]) / (P.regenFade[1] - P.regenFade[0])));
  return fade * Math.min(P.bService * m * P.regenShare, P.regenPower / Math.max(v, 0.1));
}

// Door sequence timings in seconds (demo values; S3 notes doors may lock up to 1 min before departure in service).
export const DOORS = {release: 2.0, open: 3.2, dwell: 22, close: 3.2, interlock: 2.2};

/**
 * Journey simulation. Step it with real dt; `rate` fast-forwards the journey during the cruise only:
 * it falls back to 1x on the approach to a stop and while leaving one, so arrivals always play in real time.
 */
export function createJourney({load = 0.55} = {}) {
  const S = {
    t: 0, // sim seconds
    s: 0, // m, position of the leading nose along the route
    v: 0, // m/s
    a: 0, // m/s²
    load, // 0..1 passenger load factor (demo)
    mass: mass(load),
    mode: 'dwell', // dwell | depart | run | brake | held | estop | manual
    stopIdx: 0, // index into STOPS of the current/last stop
    next: 1, // index of the next stop
    doorT: 8, // time since stop (dwell clock)
    door: 1, // 0 closed .. 1 fully open (platform side)
    doorPhase: 'open',
    tractionF: 0, // N at rim (+)
    regenF: 0, // N regen (+ = braking)
    frictionF: 0, // N friction (+ = braking)
    powerW: 0, // electrical power drawn (+) or returned (-)
    kwhIn: 0,
    kwhRegen: 0,
    rate: 30, // requested time warp (cruise only)
    eff: 1, // effective time warp after the approach limits
    notch: 0, // -1 EB .. 0 .. +1 full power (manual mode or what the auto driver is doing)
    auto: true,
    hold: false,
    estop: false,
    paused: false,
    events: [],
    dist: 0, // m travelled at real time (drives the scenery scroll)
    arrivedAt: 0,
    powerScale: 1, // 1 = 25 kV overhead supply; ~0.19 = emergency traction from the 560 kW generator unit (S1/S2); 0 = none
    regenOK: true, // regeneration needs a receptive overhead line
  };
  const log = (kind, text) => {
    S.events.unshift({t: S.t, kind, text});
    if (S.events.length > 40) S.events.length = 40;
  };
  S.log = log;
  S.stopPos = () => STOPS[Math.min(S.next, STOPS.length - 1)].pos;
  S.lastPos = () => STOPS[S.stopIdx].pos;
  S.distToStop = () => S.stopPos() - S.s;
  S.nextStop = () => STOPS[Math.min(S.next, STOPS.length - 1)];
  S.lastStop = () => STOPS[S.stopIdx];
  S.s = STOPS[0].pos;

  const brakingDist = (v, b) => (v * v) / (2 * b);

  // one fixed sub-step of h seconds
  const sub = (h) => {
    const m = S.mass;
    const me = m * P.rotFactor;
    const v = S.v;
    let aDem = 0; // demanded acceleration, m/s²
    const d = S.distToStop();
    if (S.estop) aDem = -P.bEmergency;
    else if (S.mode === 'dwell') aDem = -P.bService * 0.3;
    else if (S.hold) aDem = v > 0.05 ? -0.8 : -0.2;
    else if (!S.auto) aDem = S.notch >= 0 ? S.notch * P.aMax : S.notch * P.bService;
    else {
      // auto driver: line speed, then a braking curve to the stop mark at 0.85 m/s² (a little under service)
      const b = 0.85;
      const vCurve = Math.sqrt(Math.max(0, 2 * b * (d - 0.8)));
      const vt = Math.min(LINE.vLine, vCurve);
      aDem = Math.max(-P.bService, Math.min(P.aMax, (vt - v) * 0.6));
      if (d < 25 && v < 3) aDem = Math.max(-P.bService, -(v * v) / (2 * Math.max(0.3, d)) - 0.02);
      if (vt < v - 0.3 && vCurve < LINE.vLine) aDem = Math.max(-P.bService, Math.min(aDem, -(v * v) / (2 * Math.max(1, d - 0.8))));
      S.notch = aDem >= 0 ? aDem / P.aMax : aDem / P.bService;
    }
    // jerk limit (not in an emergency)
    const jl = S.estop ? 4 : P.jerk;
    const tgt = aDem;
    const prev = S.aCmd ?? 0;
    const aCmd = prev + Math.max(-jl * h, Math.min(jl * h, tgt - prev));
    S.aCmd = aCmd;

    const R = resistance(v);
    let Ft = 0;
    let Fr = 0;
    let Ff = 0;
    if (aCmd >= 0) {
      Ft = Math.min(tractionMax(v, m, S.powerScale), aCmd * me + R);
      Ft = Math.max(0, Ft);
    } else {
      const need = -aCmd * me - R; // braking force needed beyond resistance
      if (need > 0) {
        Fr = S.estop || !S.regenOK ? 0 : Math.min(regenMax(v, m), need);
        Ff = need - Fr;
      }
    }
    let a = (Ft - Fr - Ff - R) / me;
    let nv = v + a * h;
    if (nv <= 0) {
      nv = 0;
      if (v === 0) a = 0;
    }
    S.s += ((v + nv) / 2) * h;
    S.v = nv;
    S.a = nv === 0 && v === 0 ? 0 : a;
    S.tractionF = Ft;
    S.regenF = Fr;
    S.frictionF = Ff;
    // electrical power: traction at ~88% wheel-to-wire efficiency, regen returns ~80% (inferred), plus hotel load
    S.powerW = (Ft * v) / 0.88 - Fr * v * 0.8 + P.auxLoad;
    if (S.powerW > 0) S.kwhIn += (S.powerW * h) / 3.6e6;
    else S.kwhRegen += (-S.powerW * h) / 3.6e6;
    S.t += h;
  };

  // station dwell, door cycle and departure: real-time state machine
  const stationLogic = (dt) => {
    if (S.mode === 'dwell') {
      S.doorT += dt;
      const D = DOORS;
      const t = S.doorT;
      const t1 = D.release;
      const t2 = t1 + D.open;
      const t3 = t2 + D.dwell;
      const t4 = t3 + D.close;
      const t5 = t4 + D.interlock;
      if (t < t1) S.door = 0;
      else if (t < t2) S.door = (t - t1) / D.open;
      else if (t < t3) S.door = 1;
      else if (t < t4) S.door = 1 - (t - t3) / D.close;
      else S.door = 0;
      const phase = t < t1 ? 'released' : t < t2 ? 'opening' : t < t3 ? 'open' : t < t4 ? 'closing' : 'locked';
      if (phase !== S.doorPhase) {
        S.doorPhase = phase;
        if (phase === 'opening') log('door', `Doors released and opening at ${S.lastStop().name}`);
        if (phase === 'closing') log('door', 'Doors closing');
        if (phase === 'locked') log('door', 'All doors closed and locked - traction interlock made');
      }
      if (t >= t5 && !S.hold) {
        if (S.next >= STOPS.length) {
          // end of the line: turn the demo round and start again from King's Cross
          S.stopIdx = 0;
          S.next = 1;
          S.s = STOPS[0].pos;
          S.doorT = 0;
          log('info', 'Journey complete - restarting from London King\'s Cross');
          return;
        }
        S.mode = 'run';
        log('depart', `Departed ${S.lastStop().name} for ${S.nextStop().name}`);
      }
    } else if (!S.estop && !S.hold && S.v === 0 && S.auto && S.distToStop() < 3) {
      S.mode = 'dwell';
      S.doorT = 0;
      S.door = 0;
      S.doorPhase = 'released';
      S.stopIdx = S.next;
      S.next = S.next + 1;
      S.arrivedAt = S.t;
      S.stopErr = S.s - S.lastPos(); // stopping accuracy before the snap
      S.s = S.lastPos(); // snap within the stop tolerance
      log('arrive', `Arrived at ${S.lastStop().name}`);
    }
  };

  // time warp allowed now: 1x near stops, the requested rate in the cruise, eased in between
  const allowedRate = () => {
    if (S.mode === 'dwell' || S.hold || S.estop || !S.auto) return 1;
    const v = Math.max(S.v, 1);
    const dTo = S.distToStop() - brakingDist(v, 0.85); // distance left before the braking curve
    const dFrom = S.s - S.lastPos();
    const lim = Math.min(Math.max(0, dTo - 2500) / 2500, Math.max(0, dFrom - 1800) / 2500);
    return 1 + (S.rate - 1) * Math.max(0, Math.min(1, lim));
  };

  S.step = (dt) => {
    if (S.paused) return;
    const want = allowedRate();
    S.eff += (want - S.eff) * Math.min(1, dt * 2.5);
    if (want < S.eff) S.eff = Math.max(want, S.eff - dt * S.eff * 2.5);
    const simDt = dt * S.eff;
    const n = Math.max(1, Math.ceil(simDt / 0.05));
    for (let k = 0; k < n; k++) sub(simDt / n);
    S.dist += S.v * dt; // scenery scrolls at the real speed shown on the gauge
    stationLogic(dt);
    if (S.estop && S.v === 0 && !S.estopLogged) {
      S.estopLogged = true;
      log('alert', 'Emergency brake: train at stand');
    }
  };

  // ---------------------------------------------------------------- operator commands
  S.cmd = {
    pause: (p = !S.paused) => {
      S.paused = p;
      log('info', p ? 'Simulation paused' : 'Simulation resumed');
    },
    hold: (h = !S.hold) => {
      if (S.mode === 'dwell') {
        S.hold = h;
        log('info', h ? 'Held at platform' : 'Hold released');
        return;
      }
      S.hold = h;
      log(h ? 'brake' : 'info', h ? 'Stop requested - service brake to stand' : 'Resumed - driving to next station');
    },
    estop: () => {
      S.estop = true;
      S.estopLogged = false;
      log('alert', 'EMERGENCY BRAKE applied (1.2 m/s²)');
    },
    reset: () => {
      if (!S.estop) return;
      S.estop = false;
      log('info', 'Emergency brake reset');
    },
    setAuto: (a) => {
      S.auto = a;
      if (a) S.notch = 0;
      log('info', a ? 'Auto driving (driver advisory profile)' : 'Manual control: master controller');
    },
    setNotch: (n) => {
      S.notch = Math.max(-1, Math.min(1, n));
    },
    setRate: (r) => (S.rate = r),
    setLoad: (l) => {
      S.load = l;
      S.mass = mass(l);
    },
    skip: () => {
      // jump to 6 km before the next stop at line speed: a cut in the journey, logged as such
      if (S.mode === 'dwell') {
        S.doorT = Math.max(S.doorT, DOORS.release + DOORS.open + DOORS.dwell);
        return;
      }
      const target = S.stopPos() - 6000;
      if (target > S.s) {
        S.s = target;
        S.v = Math.max(S.v, LINE.vLine);
        S.aCmd = 0;
        log('info', `Skipped ahead: 6 km before ${S.nextStop().name}`);
      }
    },
    approach: (d = 320) => {
      // place the train d metres before the next stop, already on the braking curve (used by the tour)
      Object.assign(S, {mode: 'run', hold: false, estop: false, doorT: 0, door: 0, doorPhase: 'locked'});
      S.s = S.stopPos() - d;
      S.v = Math.min(LINE.vLine, Math.sqrt(2 * 0.85 * Math.max(0, d - 0.8)));
      S.aCmd = -0.85;
      log('info', `Approaching ${S.nextStop().name}`);
    },
    goto: (stopIndex) => {
      // reposition the train standing at a stop (demo convenience)
      const i = Math.max(0, Math.min(STOPS.length - 1, stopIndex));
      Object.assign(S, {s: STOPS[i].pos, v: 0, a: 0, aCmd: 0, mode: 'dwell', stopIdx: i, next: i + 1, doorT: 0, door: 0, hold: false, estop: false});
      log('info', `Train placed at ${STOPS[i].name}`);
    },
  };
  log('info', 'Unit 801/1 ready at London King\'s Cross - pantograph up, 25 kV present');
  return S;
}

/** Status shown in the HUD from the journey state. */
export function statusOf(S) {
  if (S.paused) return {code: 'PAUSED', tone: 'muted'};
  if (S.estop) return {code: S.v > 0 ? 'EMERGENCY BRAKING' : 'EMERGENCY STOP', tone: 'alert'};
  if (S.mode === 'dwell') {
    const ph = S.doorPhase;
    if (S.hold) return {code: 'HELD AT PLATFORM', tone: 'warn'};
    return {code: ph === 'open' || ph === 'opening' ? 'AT PLATFORM · DOORS OPEN' : ph === 'locked' ? 'READY TO DEPART' : 'AT PLATFORM', tone: 'info'};
  }
  if (S.hold) return {code: S.v > 0 ? 'STOPPING' : 'STOPPED', tone: 'warn'};
  if (S.a > 0.05) return {code: 'ACCELERATING', tone: 'ok'};
  if (S.a < -0.08) return {code: S.distToStop() < 6000 ? `ARRIVING · ${S.nextStop().short || S.nextStop().name}` : 'BRAKING', tone: 'info'};
  return {code: S.v > 1 ? 'CRUISING' : 'STANDING', tone: 'ok'};
}
