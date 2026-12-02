// On-train systems. The first seven come from the brief (S8) and are described from the materials where possible;
// the rest are systems the materials describe that a monitoring platform would also care about.
// `parts` names the 3D part tags that light up when the system is selected (see three/train.js).

export const SYSTEMS = [
  {
    id: 'brakes', name: 'Brakes', short: 'BRK', inBrief: true,
    summary: 'Electro-pneumatic disc brakes blended with regenerative braking from the traction motors.',
    facts: [
      {t: 'Brake control: electrically actuated pneumatic brake', src: ['S1'], conf: 'confirmed'},
      {t: 'Regenerative braking on motor cars; energy meter records regeneration', src: ['S1', 'S2'], conf: 'confirmed'},
      {t: 'Deceleration: 1.0 m/s² service, 1.20 m/s² emergency', src: ['S1'], conf: 'confirmed'},
      {t: 'Blend: regen first, friction brake tops up; friction only below ~10 km/h', src: [], conf: 'inferred'},
    ],
    parts: ['bogie', 'disc'],
    monitoring: 'Brake cylinder pressure per bogie, regen vs friction share, brake test results, pad wear trend.',
  },
  {
    id: 'doors', name: 'Passenger Doors', short: 'DOR', inBrief: true,
    summary: 'Two single-leaf pocket sliding doors per side per car, with selective door operation at short platforms.',
    facts: [
      {t: 'Single-leaf pocket sliding, 2 per side per car', src: ['S2'], conf: 'confirmed'},
      {t: 'Selective door operation (SDO) from GPS train location', src: ['S1'], conf: 'confirmed'},
      {t: 'Doors may close and lock up to one minute before departure', src: ['S3'], conf: 'confirmed'},
      {t: 'External display next to each door shows coach letter and destination', src: ['S3'], conf: 'confirmed'},
    ],
    parts: ['door'],
    monitoring: 'Closed-and-locked status, open/close cycle time, obstruction events, SDO enablement.',
  },
  {
    id: 'gangway', name: 'Gangway Doors', short: 'GWY', inBrief: true,
    summary: 'Interior doors between saloon and vestibule/gangway, with a sealed gangway between cars.',
    facts: [
      {t: 'Glazed interior saloon doors (visible in the saloon photo)', src: ['S7'], conf: 'confirmed'},
      {t: 'Automatic opening and a per-door controller', src: [], conf: 'inferred'},
    ],
    parts: ['gangway'],
    monitoring: 'Cycle count, stuck-open/closed faults, motor current.',
  },
  {
    id: 'hvac', name: 'Saloon HVAC', short: 'HVC', inBrief: true,
    summary: 'Roof-mounted heating/cooling units with internal ventilation fans; air-tight body limits pressure waves.',
    facts: [
      {t: 'Air conditioning: heater/cooler with internal ventilation fan', src: ['S1'], conf: 'confirmed'},
      {t: 'Car bodies are air-tight; airtightness control interlocked with TCMS/ETCS', src: ['S1'], conf: 'confirmed'},
      {t: 'Roof units sit at the car ends (roof fairings in the elevation)', src: ['S7'], conf: 'inferred'},
    ],
    parts: ['hvac'],
    monitoring: 'Saloon temperature vs set-point, supply air temperature, compressor state, CO₂ / occupancy.',
  },
  {
    id: 'aps', name: 'APS', short: 'APS', inBrief: true, longName: 'Auxiliary Power Supply',
    summary: 'Static converters fed from the traction DC link supply 400 V AC and the 110 V DC battery charger.',
    facts: [
      {t: 'Rated 240 kVA', src: ['S1'], conf: 'confirmed'},
      {t: 'Draws from the DC stage of the traction system', src: ['S1'], conf: 'confirmed'},
      {t: 'Outputs AC 400 V 3-phase and DC 110 V via battery charger', src: ['S1'], conf: 'confirmed'},
      {t: 'Several APS units run in parallel for redundancy', src: ['S1'], conf: 'confirmed'},
    ],
    parts: ['aps'],
    monitoring: 'Output load (kVA), 400 V bus voltage, battery voltage and charge current, converter temperature.',
  },
  {
    id: 'otmr', name: 'OTMR', short: 'OTMR', inBrief: true, longName: 'On-Train Monitoring Recorder',
    summary: 'The on-train data recorder (OTDR) and juridical recording unit (JRU) log speed, controls, brakes and doors.',
    facts: [
      {t: 'RGS-compliant integrated OTDR and JRU fitted', src: ['S1'], conf: 'confirmed'},
      {t: 'Recorded data can be sent to wayside systems on demand', src: ['S1'], conf: 'confirmed'},
      {t: '"OTMR" is the UK term; S1 calls the device OTDR', src: ['S1', 'S8'], conf: 'inferred'},
    ],
    parts: ['otmr'],
    monitoring: 'Recorder health, storage, last download, event markers (emergency brake, AWS, TPWS).',
  },
  {
    id: 'catering', name: 'Catering', short: 'CAT', inBrief: true,
    summary: 'Kitchen in the first-class driving car and a café bar / retail preparation room in standard class.',
    facts: [
      {t: 'Kitchen in DPTF; preparation room for on-board retail in MS', src: ['S1'], conf: 'confirmed'},
      {t: 'Café bar in coach B on 5-car Azuma', src: ['S3'], conf: 'confirmed'},
    ],
    parts: ['catering'],
    monitoring: 'Fridge/chiller temperatures, boiler and oven power, galley isolation status.',
  },
  {
    id: 'traction', name: 'Traction', short: 'TRC',
    summary: 'IGBT converter/inverters drive 226 kW motors on the three motor cars, 2,712 kW in total.',
    facts: [
      {t: 'IGBT converter/inverter + brake chopper', src: ['S1'], conf: 'confirmed'},
      {t: '226 kW continuous per motor; 2,712 kW per 5-car set', src: ['S1', 'S4'], conf: 'confirmed'},
      {t: '4 traction motors per motor car (Bo\'Bo\')', src: ['S1', 'S2'], conf: 'confirmed'},
    ],
    parts: ['traction'],
    monitoring: 'Tractive effort, motor current, converter temperature, wheel-slip/slide events.',
  },
  {
    id: 'power', name: 'Pantograph & HV', short: 'HV',
    summary: 'Pantograph, vacuum circuit breaker and main transformer take 25 kV 50 Hz from the overhead line.',
    facts: [
      {t: '25 kV 50 Hz AC overhead, pantograph current collection', src: ['S1', 'S2'], conf: 'confirmed'},
      {t: 'VCB switching controlled automatically for neutral sections', src: ['S1'], conf: 'confirmed'},
      {t: 'Pantographs on both driving cars (DPTS/DPTF)', src: ['S1', 'S7'], conf: 'confirmed'},
    ],
    parts: ['pantograph'],
    monitoring: 'Line voltage, VCB state, pantograph up/down, contact force and arcing.',
  },
  {
    id: 'gu', name: 'Generator Unit', short: 'GU',
    summary: 'One underfloor MTU 12V1600 diesel generator for emergency traction and hotel power.',
    facts: [
      {t: 'Class 801: one GU for 5- to 9-car sets, emergency use only', src: ['S1', 'S2'], conf: 'confirmed'},
      {t: 'MTU 12V 1600 R80L: V12, 21 L, SCR, 560 kW in Class 801', src: ['S2', 'S5', 'S6'], conf: 'confirmed'},
      {t: 'Automatic fire-fighting system (high-pressure nitrogen + water)', src: ['S1'], conf: 'confirmed'},
      {t: 'Placed under coach C in this demo', src: [], conf: 'inferred'},
    ],
    parts: ['gu'],
    monitoring: 'Engine state, fuel level, coolant temperature, urea (SCR) level, fire system readiness.',
  },
  {
    id: 'tcms', name: 'TCMS & Data', short: 'TCMS',
    summary: 'The E-ATI Ethernet backbone links every car; on-board servers talk to wayside systems over 3G/Wi-Fi.',
    facts: [
      {t: 'E-ATI: Ethernet backbone with fully independent dual routing, SIL2', src: ['S1'], conf: 'confirmed'},
      {t: 'Real-time status to wayside; daily timetables and seat data downloaded', src: ['S1'], conf: 'confirmed'},
      {t: 'Counts passengers per car and announces less-crowded cars', src: ['S1'], conf: 'confirmed'},
      {t: 'GPS location drives PIS, SDO, seat reservation display and driver advisory', src: ['S1'], conf: 'confirmed'},
    ],
    parts: ['tcms'],
    monitoring: 'Network ring health, server status, data link quality, passenger load per car.',
  },
  {
    id: 'safety', name: 'Train Protection', short: 'ATP',
    summary: 'AWS and TPWS for legacy signalling and on-board ETCS Level 2, linked to TCMS and GSM-R.',
    facts: [
      {t: 'AWS / TPWS fitted; ETCS Level 2 (Hitachi, SIL4)', src: ['S1', 'S2'], conf: 'confirmed'},
      {t: 'Train data shared between ETCS, TCMS and GSM-R radio', src: ['S1'], conf: 'confirmed'},
    ],
    parts: ['safety'],
    monitoring: 'ETCS mode and level, intervention events, AWS/TPWS isolation status, radio link.',
  },
  {
    id: 'running', name: 'Bogies & Running Gear', short: 'BOG',
    summary: 'Bolsterless bogies: motor bogies on MS/MC, trailer bogies under the driving cars.',
    facts: [
      {t: 'Bolsterless bogies designed for stability and low track damage', src: ['S1'], conf: 'confirmed'},
      {t: 'Inner-frame trailer bogies on 9-car TS cars (not used in the 5-car set)', src: ['S1'], conf: 'confirmed'},
    ],
    parts: ['bogie'],
    monitoring: 'Axle-box temperature, bogie vibration / ride quality, wheel-flat detection, air-spring pressure.',
  },
];
