# Azuma knowledge extraction

What the repository materials say about the Class 801 Azuma, how it was normalized into the data layer
(`src/data/*.js`, exported to `dist/azuma-data.json`), and what had to be inferred.

Every record in the data layer carries `src` (source ids below) and `conf`:

| conf | meaning |
|---|---|
| `confirmed` | stated in a repository document or clearly visible in a repository image |
| `inferred` | reasoned from the materials or general railway knowledge; not stated in the repository |
| `demo` | placeholder or simulated value that exists only to make the demo work |
| `brief` | given in the project brief, not found in the repository materials |

## 1. Source inventory

| id | file | what it contributed |
|---|---|---|
| S1 | `materials/docs/Develop_of_class_800_801.pdf` (Hitachi Review 2014) | Main technical source: formations, body lengths, seats, spec table, TCMS/E-ATI, OTDR/JRU, APS, safety systems, SDO, GU, crashworthiness, coupler |
| S2 | `materials/wiki/British Rail Class 801 - Wikipedia.html` | In-service data: fleet numbers, train/car lengths, width, doors, mass, coupler, depots, operations dates, named units |
| S3 | `materials/docs/LNER2710_Azuma_Seat_Maps_Update_V3.pdf` | Coach letters, facilities per coach, external door displays, short platforms, door locking, café bar |
| S4 | `materials/docs/Table-1-Hitachi-800-802-orders-V3-Avenir.pdf` | 801/1: 5 cars, 2,712 kW, 233 t, 11.6 kW/t; 801/2: 9 cars, 4,520 kW, 420 t |
| S5 | `materials/docs/32310481_Rail_spec_12V1600_St3b.pdf` | MTU 12V 1600 engine: V12, 21 L, R80L 700 kW @ 1,900 rpm, SCR, EU Stage IIIB |
| S6 | `materials/docs/Karte_England_MTU-Bahnprojekte_EN_2018_lay2.pdf` | UK station network map; Class 800/801 PowerPack 12V1600 R80L, 560/700 kW |
| S7 | `materials/images/` | Exterior reference photos (h1, h3), saloon (h2), 5-car side elevation (h4), 9-car elevation |
| S8 | the project brief | Vehicle ids 852001-852005; systems list; device types Switch, Controller, Door Access Device, Door Egress Device |

## 2. Identity

- **Name:** Azuma (LNER brand), British Rail Class 801, Hitachi AT300 family, A-train concept (S1, S2).
- **Programme:** UK Intercity Express Programme. Contract awarded July 2012 via Agility Trains; 866 cars and 27.5 years of maintenance in total (S1).
- **Operator / owner:** LNER / Agility Trains (S2, S4).
- **Fleet:** 12 x 801/1 (5-car, 801101-801112) and 30 x 801/2 (9-car, 801201-801230) (S2).
- **Into service:** 16 September 2019, Leeds - London King's Cross (S2).

## 3. Exterior, shape and livery

| item | value | conf | basis |
|---|---|---|---|
| Nose | "One Motion Form" streamlined nose; aluminium crumple zone; automatic coupler behind an opening cover | confirmed | S1 |
| Nose silhouette | tip ~1.13 m above rail, full roof height ~3.6 m back (x1.1 to match photos) | inferred | traced from h4.png |
| Body | aluminium double-skin, FSW, air-tight | confirmed | S1 |
| Width | 2.7 m | confirmed | S2 |
| Roof height | ~3.62 m | inferred | elevation scaled by the 0.86 m wheel |
| Livery | white body; red window band; red cab flanks with "speed lines"; yellow front panel; black cab cap with gold outline; gold cantrail stripe; LNER logo on the cab side; AZUMA wordmark under the windows and on the nose | confirmed (visual) | h1.jpg, h3.jpg |
| Livery geometry | band 2.0-2.82 m, windows 2.1-2.72 m, stripe 3.26 m, window pitch 1.97 m | inferred | measured on h4.png |
| Doors | single-leaf pocket sliding, 2 per side per car | confirmed | S2 |
| Door positions | intermediate 2.3 m from each end; driving car 7.85 m / 22.2 m from the nose; cab door 4.5 m | inferred | measured on h4.png |
| Pantograph | on both driving cars, near the inner end (~23 m from the nose) | confirmed (fit) / inferred (position) | S1 car codes, h4.png |
| External door display | coach letter, destination, next station | confirmed | S3 |

Measurement method: the 5-car side elevation (h4.png, 3,732 px) was scanned column by column. The horizontal scale is 29.7 px/m (driving car 752 px = 25.35 m). The vertical scale is 31.8 px/m, calibrated so the intermediate roof matches 3.62 m; the drawing exaggerates height by about 1.1x.

## 4. Formation and vehicles

5-car Class 801/1: **DPTS + MS + MS + MC + DPTF** (S1, S2). Wheel arrangement 2'2' + Bo'Bo' + Bo'Bo' + Bo'Bo' + 2'2' (S2).

| coach (S3) | vehicle id (S8) | type | role | seats (S1 design) |
|---|---|---|---|---|
| E | 852005 | DPTF | Driving Pantograph Trailer First: first class, kitchen, accessible toilet | 15 F |
| D | 852004 | MC | Motor Composite: first + standard, traction, APS | 30 F + 38 S |
| C | 852003 | MS | Motor Standard: standard, 2 toilets, generator unit (position inferred) | 88 S |
| B | 852002 | MS | Motor Standard: standard, café bar | 88 S |
| A | 852001 | DPTS | Driving Pantograph Trailer Standard: standard, accessible toilet | 56 S |

- The mapping of 852001-852005 to coaches A-E is **our assumption**. The ids are not in the materials.
- Coach E leading is **inferred**. The direction of travel is not specified.
- Lengths: body 25.35 m (driving) / 25.0 m (intermediate) (S1). Over couplers 25.85 m / 26.0 m; set length 129.7 m (S2). The demo uses body lengths with 1.0 m gangway gaps, which totals exactly 129.7 m.
- **Conflict.** Seats are 315 (45 F / 270 S) in the 2014 design (S1) and 302 (48 F / 254 S) in service (S2). Both are shown.

## 5. Systems

| system | key facts | conf |
|---|---|---|
| Brakes (brief) | electrically actuated pneumatic + regenerative; 1.0 m/s² service, 1.20 m/s² emergency | confirmed S1/S2 |
| Passenger Doors (brief) | 2 single-leaf pocket sliding per side per car; SDO via GPS; lock up to 1 min before departure | confirmed S1/S2/S3 |
| Gangway Doors (brief) | glazed interior doors visible in h2.jpg; automatic operation and controller | visual confirmed / controller inferred |
| Saloon HVAC (brief) | heater/cooler with internal ventilation fan; airtightness control | confirmed S1; roof-end location inferred |
| APS (brief) | 240 kVA, fed from the traction DC link, 400 V AC 3-phase and 110 V DC, parallel redundancy | confirmed S1 |
| OTMR (brief) | S1 names the OTDR + JRU; "OTMR" is the UK term | confirmed S1; naming inferred |
| Catering (brief) | kitchen in DPTF, retail preparation room in MS, café bar in coach B | confirmed S1/S3 |
| Traction | IGBT converter/inverter + brake chopper, 12 x 226 kW = 2,712 kW | confirmed S1/S4 |
| Pantograph & HV | 25 kV 50 Hz, VCB auto-switching at neutral sections | confirmed S1 |
| Generator unit | 1 x MTU 12V 1600 R80L (V12, 21 L, SCR, 560 kW in 801), emergency only, auto fire-fighting | confirmed S1/S2/S5/S6; car position inferred |
| TCMS & data | E-ATI Ethernet, dual routing, SIL2; 3G/Wi-Fi to wayside; passenger counting; GPS functions | confirmed S1 |
| Train protection | AWS, TPWS, ETCS L2 (SIL4), GSM-R | confirmed S1/S2 |
| Bogies | bolsterless; inner-frame trailer bogies on 9-car TS | confirmed S1 |

## 6. Devices and monitoring points

The brief names four device types that the materials do not mention. Our interpretations:

| brief name | interpreted as | conf |
|---|---|---|
| Switch | E-ATI Ethernet network switch, one per car, dual-routed | brief + inferred |
| Controller | door controller per leaf, HVAC controller per car, gangway door controller | brief + inferred |
| Door Access Device | exterior "open" push-button beside each door | brief + inferred |
| Door Egress Device | interior emergency door release at each door | brief + inferred |

Added monitoring-relevant devices. The function is confirmed where noted; every position is inferred:

- **Confirmed function:** pantograph, VCB, traction converter, APS, OTMR, energy meter, GU, external door display, master controller.
- **Inferred function:** axle-box temperature, bogie vibration, brake cylinder pressure, main reservoir pressure, door closed-and-locked sensor, saloon temperature, roof HVAC unit, GPS/comms antenna, ETCS/AWS/TPWS antennas, passenger counter, galley controller.

In total there are 202 device instances on 5 cars (34 controllers, 40 door access/egress devices, 79 sensors, 42 equipment items, 7 network nodes), generated in `src/data/devices.js`. All live values and thresholds are **demo** values produced in `src/sim/monitor.js` from the physics state.

## 7. Stations and route

- **Confirmed in the materials:** King's Cross, Peterborough, Newark North Gate, Doncaster (Doncaster Carr depot), York, Northallerton, Darlington, Newcastle, Edinburgh. Also Leeds, Aberdeen, Inverness and Glasgow as destinations or context (S1, S2, S6).
- **Inferred:** Stevenage, Grantham, Retford, Durham, Alnmouth and Berwick were added for route context. CRS codes, distances from King's Cross and map coordinates are general railway knowledge.
- **Demo:** the stopping pattern KGX - PBO - YRK - DAR - NCL - EDB is a demo choice, not a timetable.

## 8. Physics model inputs

| input | value | conf |
|---|---|---|
| Tare mass | 233 t | confirmed S2/S4 |
| Traction power | 2,712 kW (x 0.94 at rim) | confirmed S1/S4 (efficiency inferred) |
| Max acceleration | 0.70 m/s² | confirmed S1 |
| Deceleration | 1.0 service, 1.2 emergency m/s² | confirmed S1 |
| Max operating speed | 201 km/h | confirmed S1/S2 |
| Running resistance | R = 2.6 kN + 42 v + 5.6 v² N (v in m/s) | inferred |
| Rotating mass factor, passenger mass, regen limits, jerk limit | 1.06; 80 kg/pax; 62 % adhesion share; 0.55 m/s³ | inferred |

Run `npm test` for headless checks of the model against S1. It currently gives 0-200 km/h in 244 s, max acceleration 0.69 m/s², service 1.00 m/s², emergency 1.20 m/s², top speed 201 km/h and a 0.6 m stopping error.
