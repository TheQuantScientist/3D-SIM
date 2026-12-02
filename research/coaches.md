# Coaches

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this file is the passenger-layout view.

## Coach Types

Hitachi's 2014 vehicle codes and LNER's later coach-letter maps describe different things. Keep the vehicle-code consist and passenger-facing coach maps separate in the simulator.

### Hitachi five-car design

| Designation | Role | Length | Seats | Facilities |
|---|---|---:|---|---|
| DPTS | Driving cab + pantograph + trailer + standard class | 25,350 mm | 56 standard | Universal-access toilet; bicycle storage (count not stated) |
| MS (retail/bicycle vehicle) | Motor car + standard class | 25,000 mm | 88 standard | 1 bicycle-storage space; 1 onboard-retail preparation room |
| MS (toilet vehicle) | Motor car + standard class | 25,000 mm | 88 standard | 2 space-saver toilets |
| MC | Motor car + composite first/standard class | 25,000 mm | 30 first + 38 standard | 1 space-saver toilet; 1 bicycle-storage space |
| DPTF | Driving cab + pantograph + trailer + first class | 25,350 mm | 15 first | 1 universal-access toilet; 1 kitchen |

The five-car total is 45 first-class and 270 standard-class seats (315 combined, calculated). Source: Hitachi formation drawing and main specifications, PDF pp. 2–3; [table 02](tables/02-five-car-formation-and-fittings.md), [table 01](tables/01-class-800-main-specifications.md).

### Hitachi nine-car design

| Sequence | Vehicle code | Role from code key | Per-coach seats/facilities |
|---:|---|---|---|
| 1 | DPTS | Driving cab, pantograph, trailer, standard | Not stated |
| 2 | MS | Motor, standard | Not stated |
| 3 | MS | Motor, standard | Not stated |
| 4 | TS | Trailer, standard | Not stated |
| 5 | MS | Motor, standard | Not stated |
| 6 | TS | Trailer, standard | Not stated |
| 7 | MC | Motor, composite first/standard | Not stated |
| 8 | MF | Motor, first class | Not stated |
| 9 | DPTF | Driving cab, pantograph, trailer, first | Not stated |

Nine-car whole-train seating is 101 first-class and 526 standard-class (627 combined, calculated). The source does not assign those seats to individual vehicle codes. [Hitachi article, PDF p. 3]

### LNER coach letters

| LNER formation | Coach order as printed |
|---|---|
| 5 coach | E – D – C – B – A |
| 9 coach | M – L – K – J – H – G – C – B – A |
| 10 coach | M – K – H – G – F – E – D – C – B – A |

### LNER map-level coach facilities

Seat plans label seat positions and facility locations, but do not publish reliable per-coach total seat counts in the extracted text. Do not derive a total by counting labels without checking the page artwork.

| Map coach(s) | Class / visible facilities from maps |
|---|---|
| 5-coach E / 10-coach M | First class; universal-access toilet; wheelchair/companion places are identified on the layouts/information panel |
| 5-coach D / 10-coach K | First/standard mix; priority and restricted-view seats; luggage racks and bike storage shown |
| 5-coach C / 10-coach H | Standard class; priority/restricted-view seats, toilet and luggage-rack markings |
| 5-coach B / 10-coach G | Standard class; café bar shown on layout; priority/restricted-view seats and luggage-rack markings |
| 5-coach A / 10-coach F | Standard class; universal-access toilet/crew-only area shown |
| 9-coach M | First class; crew-only area; universal-access toilet; wheelchair/companion places |
| 9-coach L | First class; luggage racks |
| 9-coach K | First/standard; priority places; luggage racks and bike storage |
| 9-coach J | Standard; toilets; priority/restricted-view seats; luggage racks |
| 9-coach H | Standard; toilets; priority/restricted-view seats; luggage racks; designated Quieter Coach |
| 9-coach G | Standard; café bar; priority/restricted-view seats; luggage racks |
| 9-coach C | Standard; toilets; priority/restricted-view seats; luggage racks |
| 9-coach B | Standard; toilet and luggage-rack markings |
| 9-coach A | Standard; universal-access toilet; wheelchair/companion places; crew-only area |

Source: LNER layout leaflet, PDF pp. 2, 5–19; [LNER layout table](tables/11-lner-coach-layout-and-facility-data.md).

## Interior Features

- First- and standard-class passenger compartments; seats, tables and fittings designed to meet RGS and PRM-TSI requirements.
- Passenger mockups were reviewed by operators, passenger groups, unions and certification stakeholders.
- Hitachi design allows interior refurbishment and future changes in train length/service.
- The LNER interior photograph shows repeating high-backed seats, central aisle, side windows and overhead lighting; it is low-resolution and not a dimensional reference.

## Exterior Features

- Lightweight aluminum double-skin carbody using hollow extrusions with a truss cross-section; friction-stir welding is used.
- Carbody is airtight to limit pressure changes at speeds of 200 km/h or more.
- Rounded, streamlined “One Motion Form” leading end with a covered automatic coupler on the lead car.
- Supplied LNER photos show pale silver/white body, dark window band, red graphics and yellow cab nose. Rear geometry, dimensions, roof equipment and exact livery specification are not supplied.

## Accessibility Features

- Every toilet is stated to have baby-changing facilities.
- Each wheelchair space has an adjoining companion seat.
- Wheelchair-space positions/counts in the LNER guide:
  - 5-coach: two spaces in Coach E.
  - 9-coach: two spaces in Coach A and two in Coach M.
  - 10-coach: two spaces in Coach E and two in Coach M.
- Short-platform operation: some doors do not open; passengers can board at a nearer coach and walk through, with announcements before alighting.
- The supplied 2014 article describes a large universal-access toilet and space for large luggage/bicycles in the vestibule.

## Buffet Facilities

- Hitachi five-car drawing shows one onboard-retail preparation room in an MS vehicle and a kitchen in DPTF.
- LNER seat maps identify a café bar in Coach G (in 9-coach and 5-/10-coach paired maps).
- These are source-specific interior references; the supplied material does not show a dimensioned galley or service-equipment plan.

## Luggage Areas

- Small bags/rucksacks: under seats or overhead rack.
- Medium bags: between seats or overhead rack.
- Large bags/cases: end-of-coach luggage racks.
- Very large items: ask station staff before boarding.
- Folded pushchairs: designated luggage areas.
- Non-folding bikes require a reservation; maps indicate bike-storage locations on selected coaches.

Source: LNER leaflet, PDF pp. 2–3 and 6–19.

## Simulator Camera Suggestions

- **Exterior orbit:** side-on coach run for window/door rhythm, then a low front three-quarter view for cab/nose recognition. The provided front photo is perspective-distorted; use it for appearance, not scale.
- **Cutaway:** isolate one representative standard coach and a first-class/composite coach; reveal seats, aisle, toilet/bike/luggage areas using LNER maps as location references.
- **Roof removal:** make roof equipment a clearly labelled schematic layer. The supplied images do not verify pantograph count/placement or roof equipment geometry.
- **Passenger walkthrough:** enter at a vestibule, pass through the saloon and feature selected accessibility, luggage and café zones. Use coach letters for the LNER passenger-map layer, not Hitachi vehicle codes.
- **Underfloor view:** show the GU/converter as systems in a drive-car underframe, with their positions marked “schematic” until dimensioned placement drawings are acquired.
- **Camera labels:** distinguish the 2014 Hitachi engineering formation from the later LNER passenger layouts to avoid presenting different source vintages as one exact train.
