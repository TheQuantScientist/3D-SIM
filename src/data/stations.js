// East Coast Main Line stations for the demo journey.
// Station names on the route are confirmed by S1 (route map), S2 (operations, photo captions) and S6 (UK map).
// CRS codes, route distances and map coordinates are general railway knowledge, NOT in the materials: conf 'inferred'.
// `km` is the approximate distance from London King's Cross along the ECML.

export const STATIONS = [
  {
    id: 'KGX', name: "London King's Cross", short: "King's Cross", km: 0, stop: true, lat: 51.532, lon: -0.123,
    region: 'London', role: 'Southern terminus of the ECML and LNER hub',
    facts: [
      {t: 'First Class 801 services ran Leeds - King\'s Cross on 16 Sep 2019', src: ['S2'], conf: 'confirmed'},
      {t: '9-car 801/2 entered service King\'s Cross - Edinburgh on 18 Nov 2019', src: ['S2'], conf: 'confirmed'},
      {t: 'Bounds Green depot serves the London end', src: ['S2'], conf: 'confirmed'},
    ],
  },
  {id: 'SVG', name: 'Stevenage', km: 44.5, stop: false, lat: 51.902, lon: -0.207, region: 'Hertfordshire', role: 'Commuter interchange, passed non-stop in the demo', facts: []},
  {
    id: 'PBO', name: 'Peterborough', km: 122.9, stop: true, lat: 52.575, lon: -0.250, region: 'Cambridgeshire', role: 'Major ECML junction station',
    facts: [
      {t: 'Infobox photo: LNER Class 801 passing through Peterborough', src: ['S2'], conf: 'confirmed'},
      {t: '801229 filmed at speed on the Down Fast between platforms 3 and 4', src: ['S2'], conf: 'confirmed'},
      {t: '801225 "Eleanor" photographed at Peterborough', src: ['S2'], conf: 'confirmed'},
    ],
  },
  {id: 'GRA', name: 'Grantham', km: 169.9, stop: false, lat: 52.906, lon: -0.642, region: 'Lincolnshire', role: 'Passed non-stop in the demo', facts: []},
  {
    id: 'NNG', name: 'Newark North Gate', km: 193.3, stop: false, lat: 53.081, lon: -0.800, region: 'Nottinghamshire', role: 'Passed non-stop in the demo',
    facts: [{t: 'Opening day included a King\'s Cross - Newark Northgate return trip', src: ['S2'], conf: 'confirmed'}],
  },
  {id: 'RET', name: 'Retford', km: 222.9, stop: false, lat: 53.315, lon: -0.948, region: 'Nottinghamshire', role: 'Passed non-stop in the demo', facts: []},
  {
    id: 'DON', name: 'Doncaster', km: 251.2, stop: false, lat: 53.522, lon: -1.140, region: 'South Yorkshire', role: 'Junction for Leeds; passed non-stop in the demo',
    facts: [{t: 'Doncaster Carr is one of the four Azuma depots', src: ['S2'], conf: 'confirmed'}, {t: 'Shown on the MTU UK rail map', src: ['S6'], conf: 'confirmed'}],
  },
  {
    id: 'YRK', name: 'York', km: 303.4, stop: true, lat: 53.958, lon: -1.093, region: 'North Yorkshire', role: 'Principal ECML interchange',
    facts: [{t: 'On the ECML route shown in the MTU UK rail map', src: ['S6'], conf: 'confirmed'}],
  },
  {
    id: 'NTR', name: 'Northallerton', km: 351.5, stop: false, lat: 54.333, lon: -1.441, region: 'North Yorkshire', role: 'Passed non-stop in the demo',
    facts: [{t: 'Wikipedia photo: five-car Class 801/1 at Northallerton', src: ['S2'], conf: 'confirmed'}],
  },
  {
    id: 'DAR', name: 'Darlington', km: 373.5, stop: true, lat: 54.520, lon: -1.547, region: 'County Durham', role: 'Birthplace of the passenger railway',
    facts: [{t: 'Unit 801207 named "Darlington" (Jan 2025) for 200 years of the Stockton & Darlington Railway', src: ['S2'], conf: 'confirmed'}],
  },
  {id: 'DHM', name: 'Durham', km: 409.4, stop: false, lat: 54.779, lon: -1.582, region: 'County Durham', role: 'Passed non-stop in the demo', facts: []},
  {
    id: 'NCL', name: 'Newcastle', km: 431.7, stop: true, lat: 54.968, lon: -1.617, region: 'Tyne and Wear', role: 'Major ECML city station',
    facts: [
      {t: 'Units 801204, 801226 and 801228 "Century" photographed at Newcastle', src: ['S2'], conf: 'confirmed'},
      {t: 'Listed on the IEP route and MTU UK map', src: ['S1', 'S6'], conf: 'confirmed'},
    ],
  },
  {id: 'ALM', name: 'Alnmouth', km: 489.6, stop: false, lat: 55.393, lon: -1.637, region: 'Northumberland', role: 'Passed non-stop in the demo', facts: []},
  {id: 'BWK', name: 'Berwick-upon-Tweed', km: 539.2, stop: false, lat: 55.774, lon: -2.011, region: 'Northumberland', role: 'Last English station on the ECML', facts: []},
  {
    id: 'EDB', name: 'Edinburgh Waverley', short: 'Edinburgh', km: 632.6, stop: true, lat: 55.952, lon: -3.189, region: 'City of Edinburgh', role: 'Northern terminus of the ECML',
    facts: [
      {t: '801/2 services King\'s Cross - Edinburgh since 18 Nov 2019', src: ['S2'], conf: 'confirmed'},
      {t: 'Craigentinny depot serves the Edinburgh end', src: ['S2'], conf: 'confirmed'},
      {t: 'Edinburgh, Glasgow, Aberdeen and Inverness shown as IEP destinations', src: ['S1'], conf: 'confirmed'},
    ],
  },
];

// Off-route places that appear in the materials, shown on the route map for context.
export const CONTEXT_PLACES = [
  {id: 'LDS', name: 'Leeds', lat: 53.795, lon: -1.548, note: 'First 801 service (Leeds - King\'s Cross); Neville Hill depot', src: ['S2']},
  {id: 'ABD', name: 'Aberdeen', lat: 57.144, lon: -2.099, note: 'IEP destination (S1); 800/1 cascade to Aberdeen services (S2)', src: ['S1', 'S2']},
  {id: 'INV', name: 'Inverness', lat: 57.48, lon: -4.224, note: 'IEP destination', src: ['S1']},
  {id: 'GLC', name: 'Glasgow', lat: 55.858, lon: -4.258, note: 'IEP destination', src: ['S1']},
];

export const ROUTE = {
  name: 'East Coast Main Line',
  src: ['S1', 'S2'],
  lineSpeedKmh: 201, // S1/S2 max operating speed; real line speeds vary along the route (not modelled)
  platformLen: 300, // inferred
  note: 'Distances and line speed profile are simplified; the demo runs at the train\'s max operating speed between stations.',
};
