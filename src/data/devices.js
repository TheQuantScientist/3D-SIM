// Devices and sensors placed on the 3D train. Positions are car-local, in metres:
//   x along the car from its leading end (toward the front of the train), y above rail, z lateral (+z = right side).
// The four device types named in the brief (Switch, Controller, Door Access Device, Door Egress Device) are not in the
// repository materials: what each one is, and where it sits, is our interpretation (conf: 'brief' / 'inferred').
import {GEOM, VEHICLES} from './train.js';

export const CATEGORIES = {
  network: {label: 'Network', hint: 'TCMS / E-ATI communication'},
  controller: {label: 'Controllers', hint: 'Local control units'},
  access: {label: 'Door devices', hint: 'Passenger door access and egress'},
  sensor: {label: 'Sensors', hint: 'Measured signals for monitoring'},
  equipment: {label: 'Major equipment', hint: 'Converters, recorders, roof and underframe equipment'},
};

// Device types: what a device is, which system it belongs to and which demo signals it publishes (see sim/monitor.js).
export const DEVICE_TYPES = {
  switch: {name: 'Switch', category: 'network', system: 'tcms', inBrief: true, conf: 'brief',
    desc: 'E-ATI Ethernet network switch on the TCMS backbone (one per car, dual-routed).', why: 'Network health: link state on both rings, packet loss.', signals: ['linkA', 'linkB']},
  doorCtrl: {name: 'Door Controller', category: 'controller', system: 'doors', inBrief: true, conf: 'brief',
    desc: 'Local controller for one passenger door leaf: drive motor, lock and obstruction detection.', why: 'Door cycle time, obstruction events, locked status.', signals: ['door', 'cycle']},
  hvacCtrl: {name: 'HVAC Controller', category: 'controller', system: 'hvac', inBrief: true, conf: 'brief',
    desc: 'Saloon climate controller for one car: set-point, fans, compressor staging.', why: 'Comfort compliance and early compressor faults.', signals: ['saloonT', 'setT']},
  gangwayCtrl: {name: 'Gangway Door Controller', category: 'controller', system: 'gangway', inBrief: true, conf: 'inferred',
    desc: 'Controller for the automatic interior gangway door at this car end.', why: 'Stuck doors and motor wear.', signals: ['gangway']},
  masterCtrl: {name: 'Master Controller', category: 'controller', system: 'traction', conf: 'confirmed', src: ['S1'],
    desc: 'Combined power/brake handle at the driving desk.', why: 'Driver demand recorded by the OTMR.', signals: ['notch']},
  doorAccess: {name: 'Door Access Device', category: 'access', system: 'doors', inBrief: true, conf: 'brief',
    desc: 'Exterior "open" push-button beside the door, enabled by the crew when released.', why: 'Use counts and button faults.', signals: ['enabled']},
  doorEgress: {name: 'Door Egress Device', category: 'access', system: 'doors', inBrief: true, conf: 'brief',
    desc: 'Interior emergency door release handle (egress device) at the vestibule.', why: 'Any operation is a safety event for the OTMR.', signals: ['egress']},
  doorSensor: {name: 'Door Closed & Locked Sensor', category: 'sensor', system: 'doors', conf: 'inferred',
    desc: 'Proves the leaf is closed and locked; feeds the door interlock loop.', why: 'Traction interlock and departure readiness.', signals: ['door']},
  extDisplay: {name: 'External Door Display', category: 'equipment', system: 'tcms', conf: 'confirmed', src: ['S3'],
    desc: 'Digital screen next to each external door showing coach letter, destination and next station.', why: 'PIS content and display health.', signals: ['pis']},
  hvacUnit: {name: 'Roof HVAC Unit', category: 'equipment', system: 'hvac', conf: 'inferred',
    desc: 'Heater/cooler unit with internal ventilation fan (S1), placed at the roof end fairing.', why: 'Supply air temperature and compressor state.', signals: ['supplyT', 'comp']},
  tempSensor: {name: 'Saloon Temperature Sensor', category: 'sensor', system: 'hvac', conf: 'inferred',
    desc: 'Saloon return-air temperature sensor.', why: 'Passenger comfort KPI.', signals: ['saloonT']},
  axleTemp: {name: 'Axle-box Temperature Sensor', category: 'sensor', system: 'running', conf: 'inferred',
    desc: 'On-board axle-box bearing temperature probe.', why: 'Hot-axle detection before a wayside detector trips.', signals: ['axleT']},
  vibration: {name: 'Bogie Vibration Sensor', category: 'sensor', system: 'running', conf: 'inferred',
    desc: 'Accelerometer on the bogie frame for ride quality and instability detection.', why: 'Bogie instability, wheel flats, track quality.', signals: ['vib']},
  brakePress: {name: 'Brake Cylinder Pressure Sensor', category: 'sensor', system: 'brakes', conf: 'inferred',
    desc: 'Measures friction-brake cylinder pressure on this bogie.', why: 'Dragging brakes and brake-test evidence.', signals: ['bcp']},
  mainRes: {name: 'Main Reservoir Pressure Sensor', category: 'sensor', system: 'brakes', conf: 'inferred',
    desc: 'Main air reservoir pressure (compressor supply).', why: 'Compressor duty cycle and air leaks.', signals: ['mrp']},
  pantograph: {name: 'Pantograph', category: 'equipment', system: 'power', conf: 'confirmed', src: ['S1', 'S7'],
    desc: 'Single-arm pantograph collecting 25 kV AC from the overhead contact wire.', why: 'Contact force, uplift, arcing and carbon wear.', signals: ['panto', 'lineV']},
  vcb: {name: 'Vacuum Circuit Breaker', category: 'equipment', system: 'power', conf: 'confirmed', src: ['S1'],
    desc: 'Main HV breaker; switched automatically through neutral sections.', why: 'Trip events and operation counts.', signals: ['vcb']},
  converter: {name: 'Traction Converter', category: 'equipment', system: 'traction', conf: 'confirmed', src: ['S1'],
    desc: 'IGBT converter/inverter + brake chopper feeding four 226 kW motors.', why: 'Tractive effort, temperatures, faults.', signals: ['tractionKW', 'convT']},
  aps: {name: 'Auxiliary Power Supply', category: 'equipment', system: 'aps', conf: 'confirmed', src: ['S1'],
    desc: 'APS converter, 240 kVA, fed from the traction DC link; 400 V AC + 110 V DC.', why: 'Hotel load and battery health.', signals: ['apsKVA', 'batV']},
  otmr: {name: 'OTMR (OTDR / JRU)', category: 'equipment', system: 'otmr', conf: 'confirmed', src: ['S1'],
    desc: 'On-train data recorder and juridical recording unit.', why: 'Incident evidence and remote download.', signals: ['otmr']},
  energy: {name: 'Energy Meter', category: 'sensor', system: 'power', conf: 'confirmed', src: ['S1'],
    desc: 'EN-compliant meter recording energy consumed and regenerated.', why: 'Energy KPIs, regen efficiency.', signals: ['kwhIn', 'kwhRegen']},
  gu: {name: 'Generator Unit (MTU 12V1600)', category: 'equipment', system: 'gu', conf: 'confirmed', src: ['S1', 'S2', 'S5'],
    desc: 'Underfloor V12 diesel generator pack with SCR; emergency traction and hotel power only.', why: 'Standby readiness, fuel and urea levels.', signals: ['guState', 'fuel']},
  gps: {name: 'GPS / Comms Antenna', category: 'network', system: 'tcms', conf: 'inferred',
    desc: 'Roof antenna for GPS location and 3G/Wi-Fi wayside data link (functions confirmed in S1, location inferred).', why: 'Position feed and data link quality.', signals: ['gpsFix', 'rssi']},
  etcs: {name: 'ETCS / AWS / TPWS Antennas', category: 'equipment', system: 'safety', conf: 'inferred',
    desc: 'Under-cab balise antenna and AWS/TPWS receivers (fitment confirmed in S1, position inferred).', why: 'Interventions and isolation status.', signals: ['etcs']},
  kitchen: {name: 'Catering Galley Controller', category: 'controller', system: 'catering', conf: 'inferred',
    desc: 'Power and temperature control for kitchen / café bar equipment.', why: 'Chiller temperatures, galley isolation.', signals: ['chillT']},
  paxCount: {name: 'Passenger Counter', category: 'sensor', system: 'tcms', conf: 'inferred',
    desc: 'Door-mounted passenger counting sensor (counting function confirmed in S1, method inferred).', why: 'Load per car for crowding announcements.', signals: ['load']},
};

const G = GEOM;
const lenOf = (v) => (v.driving ? G.drivingLen : G.interLen);
// door centres from the car's leading end; the rear driving car (A) runs nose-last
const doorsOf = (v, idx) => {
  if (!v.driving) return G.interDoors;
  const L = G.drivingLen;
  return idx === 0 ? G.drivingDoors : G.drivingDoors.map((d) => L - d).reverse();
};
const bogiesOf = (v, idx) => {
  const L = lenOf(v);
  if (!v.driving) return [G.bogieInset, L - G.bogieInset];
  return idx === 0 ? G.drivingBogies : G.drivingBogies.map((d) => L - d).reverse();
};

/** Every device instance on the 5-car demo unit. */
export function buildDevices() {
  const out = [];
  const add = (type, v, n, pos, extra = {}) => {
    const T = DEVICE_TYPES[type];
    out.push({
      id: `${v.id}-${type}${n ? '-' + n : ''}`,
      type, name: T.name, category: T.category, system: T.system,
      vehicle: v.id, coach: v.coach,
      label: `${T.name}${n ? ' ' + n : ''} · Coach ${v.coach}`,
      pos, conf: T.conf, src: T.src || (T.conf === 'brief' ? ['S8'] : []),
      ...extra,
    });
  };
  VEHICLES.forEach((v, idx) => {
    const L = lenOf(v);
    const lead = idx === 0;
    const rear = idx === VEHICLES.length - 1;
    const cabEnd = lead ? 0 : L; // only meaningful for driving cars
    const inner = lead ? L : 0;
    // E-ATI switch in a vestibule equipment cupboard (position inferred)
    add('switch', v, '', {x: v.driving ? (lead ? 9.6 : L - 9.6) : 3.9, y: 2.95, z: 1.05, zone: 'interior'});
    add('hvacCtrl', v, '', {x: L * 0.5 + 2, y: 3.22, z: 0, zone: 'interior'});
    add('tempSensor', v, '', {x: L * 0.5 - 1.5, y: 2.55, z: 1.25, zone: 'interior'});
    add('hvacUnit', v, '', {x: v.driving ? (lead ? 12 : L - 12) : 2.4, y: 3.85, z: 0, zone: 'roof'});
    if (!v.driving) add('hvacUnit', v, '2', {x: L - 2.4, y: 3.85, z: 0, zone: 'roof'});
    add('gangwayCtrl', v, '', {x: v.driving ? (lead ? L - 0.5 : 0.5) : 0.5, y: 3.15, z: 0, zone: 'interior'});
    doorsOf(v, idx).forEach((dx, di) => {
      for (const side of ['R', 'L']) {
        const z = side === 'R' ? 1.36 : -1.36;
        const n = `${di + 1}${side}`;
        const sgn = side === 'R' ? 1 : -1;
        add('doorCtrl', v, n, {x: dx, y: 2.95, z: z * 0.85, zone: 'body', door: di, side});
        add('doorAccess', v, n, {x: dx + 0.72, y: 1.55, z: z + 0.01 * sgn, zone: 'body', door: di, side});
        add('doorEgress', v, n, {x: dx - 0.68, y: 1.75, z: z * 0.93, zone: 'interior', door: di, side});
        add('doorSensor', v, n, {x: dx, y: 2.55, z: z, zone: 'body', door: di, side});
        add('extDisplay', v, n, {x: dx - 0.78, y: 2.38, z: z + 0.01 * sgn, zone: 'body', door: di, side});
        if (side === 'L') add('paxCount', v, `${di + 1}`, {x: dx, y: 2.7, z: z * 0.92, zone: 'interior', door: di, side});
      }
    });
    bogiesOf(v, idx).forEach((bx, bi) => {
      const b = `B${bi + 1}`;
      add('brakePress', v, b, {x: bx - 0.5, y: 0.45, z: 0.85, zone: 'bogie', bogie: bi});
      add('vibration', v, b, {x: bx + 0.3, y: 0.66, z: 1.08, zone: 'bogie', bogie: bi});
      [-1, 1].forEach((s, ai) => {
        add('axleTemp', v, `${b}-A${ai + 1}`, {x: bx + (s * G.wheelbase) / 2, y: G.wheelD / 2, z: 1.13, zone: 'bogie', bogie: bi, axle: ai});
      });
    });
    if (v.driving) {
      add('masterCtrl', v, '', {x: lead ? 3.2 : L - 3.2, y: 2.2, z: -0.35, zone: 'cab'});
      add('otmr', v, '', {x: lead ? 5.4 : L - 5.4, y: 1.9, z: 0.6, zone: 'cab'});
      add('etcs', v, '', {x: lead ? 2.9 : L - 2.9, y: 0.35, z: 0, zone: 'underframe'});
      add('gps', v, '', {x: lead ? 7.0 : L - 7.0, y: 3.72, z: 0, zone: 'roof'});
      const px = lead ? G.pantograph : L - G.pantograph;
      add('pantograph', v, '', {x: px, y: 4.4, z: 0, zone: 'roof'});
      add('vcb', v, '', {x: px + (lead ? -2.2 : 2.2), y: 3.8, z: 0.3, zone: 'roof'});
      add('energy', v, '', {x: px + (lead ? -3.6 : 3.6), y: 3.78, z: -0.3, zone: 'roof'});
      add('mainRes', v, '', {x: L * 0.5, y: 0.7, z: 1.2, zone: 'underframe'});
    }
    if (v.motored) {
      add('converter', v, '', {x: L * 0.5 - 3.5, y: 0.7, z: 1.2, zone: 'underframe'});
    }
    if (v.type === 'MC') add('aps', v, '', {x: L * 0.5 + 4, y: 0.7, z: 1.2, zone: 'underframe'});
    if (v.type === 'DPTS') add('aps', v, '2', {x: L * 0.5 - 2, y: 0.7, z: 1.2, zone: 'underframe'});
    if (v.gu) add('gu', v, '', {x: L * 0.5 + 3.5, y: 0.65, z: 1.2, zone: 'underframe'});
    if (v.type === 'DPTF' || v.coach === 'B') add('kitchen', v, '', {x: v.type === 'DPTF' ? (lead ? 19.6 : L - 19.6) : L * 0.5, y: 2.45, z: 1.2, zone: 'interior'});
    void rear;
    void cabEnd;
  });
  return out;
}

export const DEVICES = buildDevices();
