// Monitoring layer: turns the journey state into the signals a rail monitoring platform would ingest, one per device,
// with a status (ok / warn / alert / off). Every value here is a DEMO value derived from the physics in dynamics.js:
// realistic in shape, not measured. Thresholds are illustrative (inferred), not Hitachi or LNER limits.
import {DEVICES, DEVICE_TYPES} from '../data/devices.js';
import {VEHICLES} from '../data/train.js';

const h = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// smooth value noise in [-1, 1], seeded per device
const noise = (seed, t) => {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return (h(seed * 31.7 + i) * (1 - u) + h(seed * 31.7 + i + 1) * u) * 2 - 1;
};
const seedOf = (id) => [...id].reduce((a, c) => (a * 33 + c.charCodeAt(0)) % 100003, 7);

export const FAULTS = {
  hvac: {name: 'HVAC compressor fault', where: 'Coach C · saloon HVAC', system: 'hvac', coach: 'C', device: '852003-hvacUnit',
    story: 'Saloon temperature drifts above set-point; the platform raises a comfort warning before passengers complain.'},
  axle: {name: 'Hot axle-box bearing', where: 'Coach B · bogie 2 · axle 1', system: 'running', coach: 'B', device: '852002-axleTemp-B2-A1',
    story: 'One bearing heats up much faster than its neighbours: a trend alert minutes before a wayside hot-axle detector would trip.'},
  door: {name: 'Door obstruction', where: 'Coach D · door 1 left', system: 'doors', coach: 'D', device: '852004-doorSensor-1L',
    story: 'At the next closing the leaf is obstructed and not proven locked: departure is blocked until it is cleared.'},
  network: {name: 'E-ATI ring B link down', where: 'Coach C · network switch', system: 'tcms', coach: 'C', device: '852003-switch',
    story: 'One ring of the dual-routed Ethernet backbone drops; ring A carries all traffic (redundancy confirmed in S1).'},
  ohl: {name: 'Loss of overhead supply', where: 'Pantograph · 25 kV', system: 'power', coach: 'A', device: '852001-pantograph',
    story: 'Line voltage lost: VCB opens, regen unavailable, the generator unit starts and provides emergency traction and hotel power (S1).'},
};

export function createMonitor(S) {
  const active = {}; // fault id -> start time (sim t)
  const st = {}; // per-device {value, text, status}
  const alerts = [];
  const gu = {state: 'standby', t: 0};
  const raise = (kind, fault, text) => {
    if (alerts.some((a) => a.fault === fault && a.text === text)) return;
    alerts.unshift({t: S.t, kind, fault, text});
    if (alerts.length > 30) alerts.length = 30;
    S.log(kind === 'alert' ? 'alert' : 'warn', text);
  };
  const passengers = Object.fromEntries(VEHICLES.map((v, i) => [v.id, Math.round((v.seats.first + v.seats.standard) * (0.45 + 0.4 * h(i + 3)))]));
  let lastStop = -1;

  const inject = (id) => {
    if (active[id] !== undefined) return;
    active[id] = S.t;
    S.log('warn', `Fault injected: ${FAULTS[id].name} (${FAULTS[id].where})`);
  };
  const clear = (id) => {
    if (id === undefined) {
      Object.keys(active).forEach(clear);
      return;
    }
    if (active[id] === undefined) return;
    delete active[id];
    if (id === 'door') S.hold = false; // obstruction cleared: departure no longer inhibited
    for (let i = alerts.length - 1; i >= 0; i--) if (alerts[i].fault === id) alerts.splice(i, 1);
    S.log('info', `Cleared: ${FAULTS[id].name}`);
  };

  const update = (T) => {
    const v = S.v;
    const kmh = v * 3.6;
    const amb = 13; // °C ambient, demo
    // ---- supply: overhead line or generator unit (S1: GU gives emergency traction + auxiliary power)
    const ohl = active.ohl === undefined;
    if (!ohl) {
      const since = S.t - active.ohl;
      gu.state = since < 2 ? 'starting' : since < 9 ? 'cranking' : 'running';
      S.powerScale = gu.state === 'running' ? 0.19 : 0;
      S.regenOK = false;
      if (since > 0.5) raise('alert', 'ohl', 'Line voltage lost - VCB open, traction lost');
      if (gu.state === 'running') raise('warn', 'ohl', 'Generator unit running - emergency traction available (560 kW)');
    } else {
      gu.state = 'standby';
      S.powerScale = 1;
      S.regenOK = true;
    }
    if (S.stopIdx !== lastStop && S.mode === 'dwell') {
      lastStop = S.stopIdx;
      VEHICLES.forEach((veh, i) => {
        const seats = veh.seats.first + veh.seats.standard;
        passengers[veh.id] = Math.round(seats * Math.min(1.05, 0.3 + 0.6 * h(lastStop * 7 + i) * S.load * 1.6));
      });
    }
    const trPerCar = S.tractionF / 3;
    const fricShare = S.frictionF / (1.2 * S.mass);

    for (const d of DEVICES) {
      const sd = seedOf(d.id);
      const n = (k, sp = 0.15) => noise(sd + k, T * sp);
      const p = d.pos;
      let value = null;
      let text = '';
      let status = 'ok';
      switch (d.type) {
        case 'switch': {
          const down = active.network !== undefined && d.coach === 'C';
          text = down ? 'Ring A up · Ring B DOWN' : 'Ring A up · Ring B up';
          status = down ? 'warn' : 'ok';
          if (down) raise('warn', 'network', 'E-ATI ring B down at coach C - running on ring A');
          break;
        }
        case 'doorCtrl':
        case 'doorSensor': {
          const platformSide = p.side === 'L'; // platforms on the train's left
          const open = platformSide ? S.door : 0;
          const obstructed = active.door !== undefined && d.coach === 'D' && p.door === 0 && p.side === 'L';
          if (obstructed && S.mode === 'dwell' && (S.doorPhase === 'closing' || S.doorPhase === 'locked')) {
            status = 'alert';
            text = 'Obstruction · not proven locked';
            raise('alert', 'door', 'Door D1L obstructed - not proven locked, departure inhibited');
            S.hold = true;
          } else if (open > 0.99) text = 'Open';
          else if (open > 0.01) text = S.doorPhase === 'closing' ? 'Closing' : 'Opening';
          else text = S.mode === 'dwell' && platformSide && S.doorPhase === 'released' ? 'Released' : 'Closed & locked';
          value = open;
          if (d.type === 'doorCtrl') text += ` · cycle ${(3.1 + 0.2 * n(1, 0.01)).toFixed(1)} s`;
          break;
        }
        case 'doorAccess': {
          const en = S.mode === 'dwell' && p.side === 'L' && S.doorPhase !== 'locked';
          text = en ? 'Enabled (lit)' : 'Disabled';
          status = en ? 'ok' : 'off';
          break;
        }
        case 'doorEgress':
          text = 'Normal · not operated';
          break;
        case 'extDisplay':
          text = `Coach ${d.coach} · ${S.nextStop().short || S.nextStop().name}`;
          break;
        case 'hvacCtrl':
        case 'tempSensor': {
          const f = active.hvac !== undefined && d.coach === 'C' ? Math.min(1, (S.t - active.hvac) / 90) : 0;
          value = 21.5 + 0.35 * n(2, 0.05) + f * 6.2;
          text = `${value.toFixed(1)} °C (set 21.5)`;
          status = value > 26 ? 'alert' : value > 24 ? 'warn' : 'ok';
          if (status !== 'ok') raise(status, 'hvac', `Coach C saloon ${value.toFixed(1)} °C - above set-point`);
          break;
        }
        case 'hvacUnit': {
          const bad = active.hvac !== undefined && d.coach === 'C';
          value = bad ? amb + 6 : 12 + 1.5 * n(3, 0.05);
          text = bad ? `Compressor FAULT · supply ${value.toFixed(1)} °C` : `Cooling stage 1 · supply ${value.toFixed(1)} °C`;
          status = bad ? 'alert' : 'ok';
          if (!ohl && gu.state !== 'running') {
            text = 'Load shed - no auxiliary supply';
            status = 'warn';
          }
          break;
        }
        case 'gangwayCtrl':
          text = 'Auto · closed';
          break;
        case 'axleTemp': {
          const hot = active.axle !== undefined && d.id === FAULTS.axle.device ? Math.min(1, (S.t - active.axle) / 120) : 0;
          value = amb + 9 + 0.28 * v + 2 * n(4, 0.03) + hot * (68 + 0.2 * v);
          text = `${value.toFixed(0)} °C`;
          status = value > 90 ? 'alert' : value > 65 ? 'warn' : 'ok';
          if (status !== 'ok') raise(status, 'axle', `Axle-box B2-A1 coach B at ${value.toFixed(0)} °C (fleet avg ${(amb + 9 + 0.28 * v).toFixed(0)} °C)`);
          break;
        }
        case 'vibration': {
          value = 0.04 + 0.009 * v + 0.05 * Math.abs(n(5, 1.3)) * (v / 50);
          text = `${value.toFixed(2)} m/s² RMS`;
          break;
        }
        case 'brakePress': {
          const park = S.mode === 'dwell' || (S.v === 0 && S.hold) ? 1.6 : 0;
          value = Math.max(park, Math.min(3.8, fricShare * 3.8 + (S.estop ? 3.8 : 0)));
          text = `${value.toFixed(2)} bar`;
          break;
        }
        case 'mainRes': {
          const saw = ((T * 0.012 + h(sd)) % 1) * 1.4;
          value = 10 - saw;
          text = `${value.toFixed(2)} bar`;
          break;
        }
        case 'pantograph': {
          const up = d.coach === 'A'; // trailing pantograph raised (inferred practice)
          value = ohl ? 25 + 0.5 * n(6, 0.2) : 0;
          text = up ? (ohl ? `Raised · ${value.toFixed(1)} kV · ${(95 + 18 * n(7, 1.1)).toFixed(0)} N` : 'Raised · NO LINE VOLTAGE') : 'Lowered';
          status = up ? (ohl ? 'ok' : 'alert') : 'off';
          break;
        }
        case 'vcb':
          text = d.coach === 'A' ? (ohl ? 'Closed' : 'OPEN (no supply)') : 'Open (pantograph down)';
          status = d.coach === 'A' ? (ohl ? 'ok' : 'alert') : 'off';
          break;
        case 'energy':
          text = `${S.kwhIn.toFixed(1)} kWh in · ${S.kwhRegen.toFixed(1)} kWh regen`;
          status = d.coach === 'A' ? 'ok' : 'off';
          break;
        case 'converter': {
          value = (trPerCar * v) / 1000;
          const t = 34 + Math.min(30, value / 30) + n(8, 0.05);
          text = S.powerScale === 0 ? 'Inhibited - no supply' : `${value.toFixed(0)} kW · ${t.toFixed(0)} °C`;
          status = S.powerScale === 0 ? 'warn' : 'ok';
          break;
        }
        case 'aps': {
          value = ohl || gu.state === 'running' ? 92 + 18 * n(9, 0.04) : 0;
          text = value > 0 ? `${value.toFixed(0)} kVA of 240 · 110 V DC` : 'No input - battery only';
          status = value > 0 ? 'ok' : 'warn';
          break;
        }
        case 'otmr':
          text = d.coach === 'E' ? `Recording · ${kmh.toFixed(0)} km/h · ${S.doorPhase === 'locked' || S.mode !== 'dwell' ? 'doors locked' : 'doors released'}` : 'Recording (trailing cab)';
          break;
        case 'gu':
          text = {standby: 'Standby (emergency use only)', starting: 'Starting…', cranking: 'Running up…', running: 'RUNNING · 560 kW available'}[gu.state];
          status = gu.state === 'standby' ? 'ok' : 'warn';
          break;
        case 'gps':
          text = `3D fix · ${(S.s / 1000).toFixed(1)} km from KGX`;
          break;
        case 'etcs':
          text = d.coach === 'E' ? 'AWS/TPWS active · ETCS on-board ready' : 'Isolated (trailing cab)';
          status = d.coach === 'E' ? 'ok' : 'off';
          break;
        case 'masterCtrl':
          text = d.coach === 'E' ? (S.notch > 0.02 ? `Power ${Math.round(S.notch * 100)} %` : S.notch < -0.02 ? `Brake ${Math.round(-S.notch * 100)} %` : 'Coast / off') : 'Cab shut down';
          status = d.coach === 'E' ? 'ok' : 'off';
          break;
        case 'kitchen':
          value = 3.4 + 0.4 * n(10, 0.03);
          text = `Chiller ${value.toFixed(1)} °C · galley on`;
          break;
        case 'paxCount': {
          value = passengers[d.vehicle];
          text = `${value} on board`;
          break;
        }
        default:
          text = DEVICE_TYPES[d.type]?.name || '';
      }
      st[d.id] = {value, text, status};
    }
    // clear alerts whose fault was removed or has recovered
  };

  const vehicleStatus = (vid) => {
    let worst = 'ok';
    for (const d of DEVICES) {
      if (d.vehicle !== vid) continue;
      const s = st[d.id]?.status;
      if (s === 'alert') return 'alert';
      if (s === 'warn') worst = 'warn';
    }
    return worst;
  };
  const systemStatus = (sys) => {
    let worst = 'ok';
    for (const d of DEVICES) {
      if (d.system !== sys) continue;
      const s = st[d.id]?.status;
      if (s === 'alert') return 'alert';
      if (s === 'warn') worst = 'warn';
    }
    return worst;
  };

  return {st, alerts, active, inject, clear, update, vehicleStatus, systemStatus, passengers, gu, FAULTS};
}
