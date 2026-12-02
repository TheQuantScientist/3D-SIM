// Headless checks of the physics model against the published figures (S1/S2). Run: node tests/dynamics.test.mjs
import {createJourney, P, tractionMax, resistance, STOPS} from '../src/sim/dynamics.js';

const S = createJourney({load: 0.55});
S.cmd.setRate(1);
const dt = 1 / 30;
let t = 0;
const marks = {};
let maxV = 0;
let maxA = 0;
let minA = 0;
const arrivals = [];
let lastStop = S.stopIdx;
// leave King's Cross and run to Peterborough at 1x, then fast-forward the rest at 60x
while (t < 4 * 3600 && arrivals.length < STOPS.length - 1) {
  if (arrivals.length >= 1) S.cmd.setRate(60);
  S.step(dt);
  t += dt;
  maxV = Math.max(maxV, S.v);
  if (S.mode !== 'dwell') {
    maxA = Math.max(maxA, S.a);
    minA = Math.min(minA, S.a);
  }
  for (const k of [100, 160, 200]) if (!marks[k] && S.v * 3.6 >= k) marks[k] = {t: S.t, s: S.s};
  if (S.stopIdx !== lastStop) {
    arrivals.push({stop: STOPS[S.stopIdx].id, simT: S.t, err: S.stopErr});
    lastStop = S.stopIdx;
  }
}
const ok = (c, msg) => {
  console.log(`${c ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!c) process.exitCode = 1;
};
const m = S.mass * P.rotFactor;
console.log(`mass ${(S.mass / 1000).toFixed(1)} t; resistance @200 km/h ${(resistance(200 / 3.6) / 1000).toFixed(1)} kN; max TE ${(tractionMax(0, S.mass) / 1000).toFixed(0)} kN`);
for (const k of [100, 160, 200]) console.log(`0-${k} km/h: ${marks[k] ? `${(marks[k].t).toFixed(0)} s, ${((marks[k].s - STOPS[0].pos) / 1000).toFixed(2)} km` : 'not reached'}`);
ok(maxA <= P.aMax + 0.01, `max acceleration ${maxA.toFixed(3)} m/s² <= 0.70 (S1)`);
ok(minA >= -P.bService - 0.01, `max service deceleration ${(-minA).toFixed(3)} m/s² <= 1.0 (S1)`);
ok(maxV * 3.6 <= 201.5 && maxV * 3.6 > 195, `top speed ${(maxV * 3.6).toFixed(1)} km/h ~ 201 (S1)`);
ok(arrivals.length === STOPS.length - 1, `arrived at ${arrivals.map((a) => a.stop).join(', ')}`);
ok(arrivals.every((a) => Math.abs(a.err) < 3), `stop accuracy ${arrivals.map((a) => a.err.toFixed(2)).join(' / ')} m`);
ok(S.kwhIn > 0 && S.kwhRegen > 0, `energy in ${S.kwhIn.toFixed(0)} kWh, regenerated ${S.kwhRegen.toFixed(0)} kWh`);
// emergency brake from line speed
const E = createJourney();
E.cmd.goto(1);
E.mode = 'run';
E.doorT = 999;
E.s = STOPS[2].pos - 30000;
E.v = 200 / 3.6;
E.cmd.estop();
let et = 0;
let minE = 0;
while (E.v > 0 && et < 120) {
  E.step(dt);
  et += dt;
  minE = Math.min(minE, E.a);
}
ok(minE >= -P.bEmergency - 0.01 && minE < -1.1, `emergency deceleration ${(-minE).toFixed(3)} m/s² (S1: 1.20), stop in ${et.toFixed(1)} s`);
void m;
