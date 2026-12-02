// Source register. Every record in the data layer cites one or more of these ids in `src`, and carries a confidence
// flag in `conf`:
//   confirmed  stated in a repository document or clearly visible in a repository image
//   inferred   reasoned from the materials or general railway knowledge, not stated in the repository
//   demo       a placeholder or simulated value that exists only to make the demo work
//   brief      given in the project brief (the prompt), not found in the repository materials
export const SOURCES = {
  S1: {
    title: 'Development of Class 800/801 High-speed Rolling Stock for UK Intercity Express Programme',
    detail: 'Hitachi Review Vol. 63 (2014) No. 10, pp. 646-654',
    file: 'materials/docs/Develop_of_class_800_801.pdf',
  },
  S2: {
    title: 'British Rail Class 801 - Wikipedia (saved copy)',
    detail: 'Infobox, fleet details, operations, named units',
    file: 'materials/wiki/British Rail Class 801 - Wikipedia.html',
  },
  S3: {
    title: 'LNER Azuma Coach Layouts (5, 9 and 10 coach trains)',
    detail: 'LNER2710 seat maps, update V3',
    file: 'materials/docs/LNER2710_Azuma_Seat_Maps_Update_V3.pdf',
  },
  S4: {
    title: 'Table 1: Inter City Express classes 800, 801 and 802',
    detail: 'Orders, power, tare mass, power-to-weight',
    file: 'materials/docs/Table-1-Hitachi-800-802-orders-V3-Avenir.pdf',
  },
  S5: {
    title: 'MTU 12V 1600 rail diesel engine, EU Stage IIIB',
    detail: 'Rolls-Royce / MTU spec sheet 32310481',
    file: 'materials/docs/32310481_Rail_spec_12V1600_St3b.pdf',
  },
  S6: {
    title: 'MTU Rail Power for the UK & Ireland (map, 2018)',
    detail: 'UK network map and PowerPack applications',
    file: 'materials/docs/Karte_England_MTU-Bahnprojekte_EN_2018_lay2.pdf',
  },
  S7: {
    title: 'Reference photographs and side elevations',
    detail: 'h1.jpg / h3.jpg (exterior), h2.jpg (saloon), h4.png (5-car elevation), LNER_Class_801_2.png (9-car elevation)',
    file: 'materials/images/',
  },
  S8: {
    title: 'Project brief',
    detail: 'Example vehicle ids, systems and devices supplied with the request',
    file: '(prompt)',
  },
};

export const CONFIDENCE = {
  confirmed: {label: 'Confirmed', hint: 'Stated in repository materials'},
  inferred: {label: 'Inferred', hint: 'Reasoned approximation, not stated in materials'},
  demo: {label: 'Demo value', hint: 'Simulated or placeholder for demonstration'},
  brief: {label: 'From brief', hint: 'Given in the project brief, not in materials'},
};
