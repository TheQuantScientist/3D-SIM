# Dimensions

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this file is the modelling-oriented view.

Only measurements stated or directly calculated from the supplied research are listed. “Not stated” means the geometry must not be presented as a verified measurement.

## Overall Train

| Property | Value | Status / source |
|---|---:|---|
| 5-car length | 125,700 mm (125.7 m) | Derived sum of the five printed car lengths; excludes coupler gaps. Hitachi formation drawing, PDF p. 2; [table 02](tables/02-five-car-formation-and-fittings.md). Confidence: medium. |
| 9-car length | Not stated | Hitachi gives a 9-car sequence but no total length. [Missing information](missing_information.md). |
| 10-car length | Not stated | LNER shows a passenger layout only, not a dimensioned train. [LNER layouts](tables/11-lner-coach-layout-and-facility-data.md). |
| Overall width | Not stated | No carbody width in supplied sources. |
| Overall height | Not stated | No carbody/roof height in supplied sources. |
| Track gauge | 1,435 mm | Hitachi main specification table, PDF p. 3; [table 01](tables/01-class-800-main-specifications.md). Confidence: high. |

The 125,700 mm figure is a **calculated carbody-length sum**, not a separately published coupled-train dimension.

## Formation Dimensions

| Formation/source | Sequence | Available dimensions |
|---|---|---|
| Hitachi 5-car design | DPTS + MS + MS + MC + DPTF | End cars 25,350 mm each; each MS 25,000 mm; MC 25,000 mm. |
| Hitachi 9-car design | DPTS + MS + MS + TS + MS + TS + MC + MF + DPTF | No 9-car car-by-car lengths given. |
| LNER 5-car passenger map | E–D–C–B–A | No dimensions. |
| LNER 9-car passenger map | M–L–K–J–H–G–C–B–A | No dimensions. |
| LNER 10-car passenger map | M–K–H–G–F–E–D–C–B–A | No dimensions. |

Hitachi vehicle-code key: D = driving cab; P = pantograph; T = trailer; M = motor; S = standard; C = composite first/standard; F = first class. The LNER letter sequences are passenger-map coach labels and must not be substituted for Hitachi's vehicle codes. [Hitachi PDF pp. 2–3; LNER PDF p. 5]

## Coach Dimensions

| Hitachi 5-car vehicle type | Length | Width | Height | Evidence |
|---|---:|---:|---:|---|
| DPTS | 25,350 mm | Not stated | Not stated | Formation drawing, PDF p. 2 |
| MS (retail/bicycle vehicle) | 25,000 mm | Not stated | Not stated | Formation drawing, PDF p. 2 |
| MS (toilet vehicle) | 25,000 mm | Not stated | Not stated | Formation drawing, PDF p. 2 |
| MC | 25,000 mm | Not stated | Not stated | Formation drawing, PDF p. 2 |
| DPTF | 25,350 mm | Not stated | Not stated | Formation drawing, PDF p. 2 |

The drawing has no detailed dimension callouts for LNER 9-/10-coach vehicles or the Hitachi 9-car vehicle types.

## Running Gear

| Measurement | Value |
|---|---|
| Wheel diameter | Not stated |
| Bogie wheelbase | Not stated |
| Bogie centres / spacing | Not stated |
| Axle spacing | Not stated |
| Axle load | Not stated |
| Track gauge | 1,435 mm |

The supplied Hitachi image shows a general inner-frame trailer-bogie form; it is not dimensioned. Motor and trailer bogies are bolsterless. Nine-car intermediate trailer bogies use an inner-frame design. [Hitachi PDF pp. 3–4]

## Equipment Placement

| Equipment | Known placement | Unknown / limit |
|---|---|---|
| Pantograph | “P” denotes pantograph in the Hitachi vehicle-code key. | Count, coach position, roof coordinates, type and dimensions are not supplied. |
| Diesel generator unit (GU) | Underfloor package on motor/drive cars; engine, generator, radiator and other equipment packaged together. | Exact car-by-car location and installed package envelope are not shown. |
| Traction converter | Listed among equipment under the floor of drive cars. | Exact dimensions and position are not shown. |
| Fuel tank | Listed among underfloor drive-car equipment. | Capacity and exact location are not shown. |
| Main transformer | Identified as the catenary-side source for the traction/APS system. | Physical location, rating and dimensions are not stated. |
| Auxiliary power system | Draws from the DC stage of the traction system; onboard APS units operate in parallel. | Physical location and package dimensions are not stated. |
| Fire-protection and brake systems | Listed among underfloor drive-car equipment. | Detailed placement/layout is not supplied. |
| Cable duct | Runs above the GU and is thermally insulated. | Route and dimensions are not supplied. |

Sources: Hitachi article, PDF pp. 5–7; MTU engine data sheet, PDF p. 1. See [the figure register](figures.md) for diagram limits.

## Modelling Notes

- Use the printed 25,350/25,000 mm coach lengths only for the illustrated Hitachi 5-car design.
- Keep coupler gaps separate; do not claim the 125.7 m calculated sum is an official overall length.
- Do not infer coach width/height, window pitch, wheel size, axle spacing, bogie centres or roof layout from the low-resolution photos.
- Use an explicit unknown/placeholder state for equipment with known subsystem identity but unknown coordinates.
- For a close visual exterior, match relative proportions and livery to the images, but label those dimensions as visual estimates until a dimensioned elevation is obtained.
