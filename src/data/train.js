// Train identity, specifications and the 5-car formation that the 3D model is built from.
// Field-level confidence: {v, src, conf, note?}. See sources.js for the meaning of src/conf.

const c = (v, src, note) => ({v, src, conf: 'confirmed', ...(note ? {note} : {})});
const i = (v, src, note) => ({v, src, conf: 'inferred', ...(note ? {note} : {})});

export const TRAIN = {
  id: 'azuma-801-1',
  name: 'Azuma',
  className: 'British Rail Class 801/1',
  family: c('Hitachi AT300 (A-train concept)', ['S1', 'S2']),
  builder: c('Hitachi Rail - Kasado Works (Japan) and Newton Aycliffe (England)', ['S2']),
  operator: c('London North Eastern Railway (LNER)', ['S2']),
  owner: c('Agility Trains', ['S2', 'S4']),
  programme: c('UK Intercity Express Programme (IEP), contract awarded July 2012', ['S1']),
  route: c('East Coast Main Line (ECML)', ['S1', 'S2']),
  inService: c('16 September 2019 (first 801 service, Leeds - London King\'s Cross)', ['S2']),
  replaced: c('InterCity 225', ['S2']),
  fleet: c('12 x 801/1 (5-car, 801101-801112) and 30 x 801/2 (9-car, 801201-801230)', ['S2']),
  demoUnit: i('801 1xx (generic 5-car Class 801/1)', ['S2'], 'The demo shows a generic 801/1 set; it is not a specific unit.'),
};

// Main specifications. Where the 2014 design paper (S1) and the in-service Wikipedia infobox (S2) differ, both are given.
export const SPECS = [
  {group: 'Formation', label: '5-car formation', ...c('DPTS + MS + MS + MC + DPTF', ['S1', 'S2'])},
  {group: 'Formation', label: '9-car formation (801/2)', ...c('DPTS + MS + MS + TS + MS + TS + MC + MF + DPTF', ['S1', 'S2'])},
  {group: 'Formation', label: 'Max. configuration', ...c('12 cars (two sets coupled); 24 cars in rescue mode', ['S1'])},
  {group: 'Formation', label: 'Wheel arrangement (5-car)', ...c("2'2' + Bo'Bo' + Bo'Bo' + Bo'Bo' + 2'2'", ['S2'])},
  {group: 'Dimensions', label: 'Train length (5-car)', ...c('129.7 m', ['S2'])},
  {group: 'Dimensions', label: 'Car body length', ...c('Driving 25.35 m, intermediate 25.0 m (body)', ['S1'], 'Over couplers: 25.85 m / 26.0 m (S2)')},
  {group: 'Dimensions', label: 'Width', ...c('2.7 m', ['S2'])},
  {group: 'Dimensions', label: 'Height above rail', ...i('~3.62 m', ['S7'], 'Not stated in the materials; scaled from the side elevation and wheel size.')},
  {group: 'Dimensions', label: 'Track gauge', ...c('1,435 mm', ['S1', 'S2'])},
  {group: 'Performance', label: 'Max. operating speed', ...c('201 km/h / 125 mph (design 225 km/h)', ['S1', 'S2'])},
  {group: 'Performance', label: 'Acceleration', ...c('0.70 m/s²', ['S1', 'S2'])},
  {group: 'Performance', label: 'Deceleration', ...c('Service 1.0 m/s², emergency 1.20 m/s²', ['S1', 'S2'])},
  {group: 'Performance', label: 'Max. gradient', ...c('1 in 37 (27 ‰)', ['S1'])},
  {group: 'Performance', label: 'Mass (5-car)', ...c('233 t', ['S2', 'S4'])},
  {group: 'Performance', label: 'Traction power (5-car)', ...c('2,712 kW (12 x 226 kW motors)', ['S1', 'S4'])},
  {group: 'Performance', label: 'Power to weight', ...c('11.6 kW/t', ['S4'])},
  {group: 'Electrical', label: 'Supply', ...c('25 kV 50 Hz AC overhead, pantograph', ['S1', 'S2'])},
  {group: 'Electrical', label: 'Traction converter', ...c('Hitachi IGBT converter/inverter + brake chopper', ['S1', 'S2'])},
  {group: 'Electrical', label: 'Traction motors', ...c('226 kW continuous each', ['S1', 'S2'])},
  {group: 'Electrical', label: 'Auxiliary power supply', ...c('240 kVA; AC 400 V 3-phase, DC 110 V battery charger', ['S1'])},
  {group: 'Electrical', label: 'Emergency generator', ...c('1 x MTU 12V 1600 R80L (V12, 21 L, SCR), emergency use only', ['S1', 'S2', 'S5', 'S6'])},
  {group: 'Mechanical', label: 'Car body', ...c('Aluminium double-skin, friction stir welded, air-tight', ['S1'])},
  {group: 'Mechanical', label: 'Bogies', ...c('Bolsterless (inner-frame trailer bogies on 9-car TS)', ['S1'])},
  {group: 'Mechanical', label: 'Brakes', ...c('Electro-pneumatic disc + regenerative', ['S1', 'S2'])},
  {group: 'Mechanical', label: 'Coupler', ...c('Dellner 10 automatic coupler behind an opening nose cover, < 2 min to couple', ['S1', 'S2'])},
  {group: 'Mechanical', label: 'Doors', ...c('Single-leaf pocket sliding, 2 per side per car', ['S2'])},
  {group: 'Safety & control', label: 'Train protection', ...c('AWS, TPWS, ETCS Level 2 (BR-ATP on GWML only)', ['S1', 'S2'])},
  {group: 'Safety & control', label: 'TCMS', ...c('Hitachi E-ATI Ethernet backbone, dual routing, IEC 61375, SIL2', ['S1'])},
  {group: 'Safety & control', label: 'Recorders', ...c('OTDR (on-train data recorder) + JRU, energy meter', ['S1'])},
  {group: 'Safety & control', label: 'Crashworthiness', ...c('EN 15227 / GM/RT2100 aluminium crumple zone', ['S1'])},
  {group: 'Passenger', label: 'Seats (5-car, in service)', ...c('302: 48 first, 254 standard', ['S2'])},
  {group: 'Passenger', label: 'Seats (5-car, 2014 design)', ...c('315: 45 first, 270 standard', ['S1'])},
];

// Geometry for the 3D model, in metres. Body lengths from S1; positions measured from the side elevation (S7, h4.png).
export const GEOM = {
  drivingLen: 25.35, // S1 body length
  interLen: 25.0, // S1 body length
  pitchDriving: 25.85, // S2 over couplers
  pitchInter: 26.0, // S2 over couplers
  width: 2.7, // S2
  roof: 3.62, // inferred
  bodyBottom: 0.98, // inferred from elevation
  wheelD: 0.86, // inferred (typical new wheel for this class of stock)
  wheelbase: 2.7, // inferred
  gauge: 1.435, // S1
  bogieInset: 4.5, // measured: bogie centre from the body end of an intermediate car
  drivingBogies: [4.9, 20.8], // measured from the nose tip
  doorW: 0.95, // inferred leaf width
  interDoors: [2.3, 25.0 - 2.3], // measured door centres
  drivingDoors: [7.85, 22.2], // measured door centres from the nose tip
  cabDoor: 4.5, // measured
  pantograph: 23.0, // measured, from the nose tip on DPTS / DPTF
  windowPitch: 1.97, // measured
  windowW: 1.5,
  band: [2.0, 2.82], // red window band, measured
  win: [2.1, 2.72], // window glass, measured
  stripe: 3.26, // gold pinstripe, measured
};

// The demo unit's five vehicles in coach order. Vehicle ids 852001-852005 come from the brief (S8) and are not in the
// repository materials; car types, coach letters and facilities come from S1/S3. Orientation (coach E leading) is inferred.
export const VEHICLES = [
  {
    id: '852005', coach: 'E', type: 'DPTF', idConf: 'brief',
    name: 'Driving Pantograph Trailer First',
    role: 'Leading driving car (as shown), first class, kitchen',
    driving: true, motored: false, pantograph: true,
    bogies: "2' 2' (trailer)",
    seats: {first: 15, standard: 0, src: ['S1'], note: 'S1 design layout'},
    facilities: ['First class saloon', 'Kitchen (catering)', 'Universally accessible toilet', 'Wheelchair space + companion seat', 'Crew-only area', 'Two bike spaces (5-car)'],
    facilitiesSrc: ['S1', 'S3'],
    underframe: 'Main transformer (inferred position)',
  },
  {
    id: '852004', coach: 'D', type: 'MC', idConf: 'brief',
    name: 'Motor Composite',
    role: 'First and standard class, traction + APS',
    driving: false, motored: true, pantograph: false,
    bogies: "Bo'Bo' (motor)",
    seats: {first: 30, standard: 38, src: ['S1']},
    facilities: ['First class (part)', 'Standard class (part)', 'Toilet', 'Luggage racks', 'Bike storage'],
    facilitiesSrc: ['S1', 'S3'],
    underframe: 'Traction converter, auxiliary power supply (APS)',
  },
  {
    id: '852003', coach: 'C', type: 'MS', idConf: 'brief',
    name: 'Motor Standard',
    role: 'Standard class, traction, emergency generator unit',
    driving: false, motored: true, pantograph: false,
    bogies: "Bo'Bo' (motor)",
    seats: {first: 0, standard: 88, src: ['S1']},
    facilities: ['Standard class', 'Two toilets', 'Luggage racks'],
    facilitiesSrc: ['S1', 'S3'],
    underframe: 'Traction converter, generator unit (GU) - car position inferred',
    gu: true,
  },
  {
    id: '852002', coach: 'B', type: 'MS', idConf: 'brief',
    name: 'Motor Standard',
    role: 'Standard class, café bar',
    driving: false, motored: true, pantograph: false,
    bogies: "Bo'Bo' (motor)",
    seats: {first: 0, standard: 88, src: ['S1']},
    facilities: ['Standard class', 'Café bar (preparation room for on-board retail)', 'Luggage racks'],
    facilitiesSrc: ['S1', 'S3'],
    underframe: 'Traction converter',
  },
  {
    id: '852001', coach: 'A', type: 'DPTS', idConf: 'brief',
    name: 'Driving Pantograph Trailer Standard',
    role: 'Rear driving car (as shown), standard class',
    driving: true, motored: false, pantograph: true,
    bogies: "2' 2' (trailer)",
    seats: {first: 0, standard: 56, src: ['S1']},
    facilities: ['Standard class', 'Universally accessible toilet', 'Wheelchair space + companion seat', 'Crew-only area'],
    facilitiesSrc: ['S1', 'S3'],
    underframe: 'Main transformer (inferred position)',
  },
];

export const TYPE_CODES = {
  D: 'Driving cab', P: 'Pantograph', T: 'Trailer (unpowered)', M: 'Motor car', S: 'Standard class', C: 'Composite (first + standard)', F: 'First class',
};
