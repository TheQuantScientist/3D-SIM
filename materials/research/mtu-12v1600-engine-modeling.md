# MTU 12V 1600 Diesel Engine - Blender/GLB Modeling Brief

## Purpose and status

This document consolidates the supplied MTU references for creating a Blender model and GLB of a 12V 1600 diesel engine. It follows the project evidence rules: preserve source and variant distinctions, label approximate or schematic geometry, and do not invent missing dimensions.

For Blender export conventions and Three.js integration requirements, see the [GLB asset contract](mtu-12v1600-glb-asset-contract.md).

**Selected modeling envelope:** 1871 x 1228 x 1327 mm (length x width x height), from the main-dimensions page in source S1. These values are explicitly approximate. In Blender, this is 1.871 x 1.228 x 1.327 m; the values are not 1.871 x 1.228 x 1.327 mm.

**Model identity:** use `MTU 12V 1600 R-family - variant unspecified` unless an exact R-series variant is confirmed. Source S1 explains the family designation `12 V 1600 Rxy`, but does not identify the x/y application and design indices on the supplied pages. Do not label this geometry as an exact R80L installation without further confirmation.

This is a visual engineering demonstrator, not a manufacturing or maintenance model.

## Source register

| ID | Supplied document | Pages / evidence | Use and limits |
|---|---|---|---|
| S1 | [`38ee8e-trang-2.pdf`](../devices_design/38ee8e-trang-2.pdf) | Printed pages 17-23: engine overview, sensor/actuator views, firing order, direction of rotation and main dimensions. Document reference `MS15033/02E`, dated `2015-02`. | Main source for the R-family engine overview, named visible parts and selected approximate envelope. The supplied copy identifies Manualslib as its download source; verify against an official MTU copy before treating it as a controlled engineering document. |
| S2 | [`32310481_Rail_spec_12V1600_St3b.pdf`](../docs/32310481_Rail_spec_12V1600_St3b.pdf) | MTU rail engine datasheet, edition `01/19`, footer `2019-08`, pages 1-2. | Source for R-family / R80L ratings, bore and stroke, engine equipment, fuel, and approximate datasheet dimensions. It describes the engine family, not the complete installed generator unit. |
| S3 | [`12v1600-gx0-gx1-60hz.pdf`](../devices_design/12v1600-gx0-gx1-60hz.pdf) | MTU Series 1600 GX0/GX1 Gendrive brochure, edition `01/23`, BMC `2023-10`, pages 1-5. | Comparison only. It covers GX0/GX1 generator-set engines for standby power applications, not the R-series rail model. Do not merge its dimensions or ratings into the selected R-family model. |

## Source-backed specifications

### Selected envelope and unresolved dimensional differences

| Source / model scope | Length x width x height | Status |
|---|---:|---|
| S1, generic 12V 1600 Rxy, printed p. 23 | 1871 x 1228 x 1327 mm | Approximate; selected envelope for this modeling brief at the user's direction. |
| S2, 12V 1600 R family, PDF p. 1 | 1500 x 1250 x 845 mm | Approximate family dimension; measurement scope and its relationship to S1 are not explained in the supplied sources. |
| S3, GX0, PDF p. 1 | 1763 x 1318 x 1327 mm | Approximate; separate Gendrive variant. |
| S3, GX1, PDF p. 1 | 1817 x 1445 x 1365 mm | Approximate; separate Gendrive variant. |

These dimensions are not interchangeable. The sources do not resolve whether their different envelopes reflect variant, accessory, or measurement-scope differences. Keep the S1 envelope as the current modeling target, record the discrepancy, and do not average the values or imply it is a verified R80L envelope.

### Engine-family facts

| Property | Value | Evidence status |
|---|---|---|
| Engine family | 12V 1600 Rxy; `R` is the application letter, x the application segment and y the design index | S1, printed p. 17; exact x/y not shown. |
| Cylinder configuration | 12-cylinder V | S1 and S2. The exact bank angle for the selected Rxy variant is not established by these supplied R-family pages. |
| Bore x stroke | 122 x 150 mm | S2, PDF p. 1, for 12V 1600 R family. |
| Total displacement | 21 L | S2, PDF p. 1. |
| R80L rated output | 700 kW at 1900 rpm | S2, PDF p. 1; applies to the R80L variant, not automatically to every Rxy model. |
| R80L peak torque | 3601 Nm at 1800 rpm | S2, PDF p. 1; variant-specific. |
| R80L fuel consumption | 200 g/kWh at rated power; 191 g/kWh at best point | S2, PDF p. 1; do not treat as a train duty-cycle figure. |
| Firing order | A1-B2-A5-B4-A3-B1-A6-B5-A2-B3-A4-B6 | S1, printed p. 22, generic 12V R manual. |
| Rotation direction | Counter-clockwise viewed from the driving end; not reversible | S1, printed p. 22. |
| Fuel | DIN EN 590; Grade No. 1-D/2-D | S2, PDF p. 1. |
| Emissions | EU Stage IIIB | S2, PDF pp. 1-2; tied to that rail datasheet. |

S3's GX0 and GX1 figures are deliberately excluded from this table. In particular, S3 lists GX0 bore/stroke 122/150 mm and GX1 126/150 mm, but those are Gendrive models and do not establish the geometry or ratings of the selected R-family engine.

## Geometry inventory from S1

The overview on printed page 17 labels the following parts. These labels support part naming and approximate placement; they do not provide individual part dimensions, mounting coordinates, or a full assembly drawing.

| Suggested stable part ID | Source label / modeling note |
|---|---|
| `exhaust_outlet` | Exhaust outlet |
| `air_intake` | Air intake |
| `intermediate_intercooler_1` | Intermediate intercooler; first callout |
| `intermediate_intercooler_2` | Intermediate intercooler; second callout |
| `lifting_eye_driving_end` | Lifting eye, driving end |
| `lifting_eye_free_end` | Lifting eye, free end |
| `oil_dipstick` | Oil dipstick |
| `egr_flap_before_cooler_1` | EGR flap before EGR cooler; first callout |
| `egr_flap_before_cooler_2` | EGR flap before EGR cooler; second callout |
| `intercooler` | Intercooler; retain separately from the two intermediate-intercooler labels |
| `fuel_filter` | Fuel filter |
| `thermostat_housing` | Thermostat housing |
| `oil_filter` | Oil filter |
| `cylinder_head` | Cylinder head; individual bank geometry is not dimensioned |
| `egr_cooler` | EGR cooler |
| `engine_mount` | Engine mount |
| `engine_governor` | Engine governor |
| `oil_pan` | Oil pan |
| `exhaust_elbow` | Exhaust elbow |
| `flywheel_housing` | Flywheel housing |
| `coupling` | Coupling |
| `starter` | Starter |

The engine block, cylinder banks, crankshaft, pistons, connecting rods, turbocharger internals, and fuel/oil passages are not dimensioned or fully identified in S1. They may be represented as clearly marked schematic geometry if needed, not as verified internal construction.

## Sensor and actuator callouts

S1 printed pages 18-21 show sensor and actuator locations on engine views. These are useful as optional metadata/callout anchors in the GLB. The illustrations do not provide 3D coordinates or placement tolerances; treat anchors as approximate and do not create detailed sensor meshes unless useful at the final display scale.

| Manual ID | Description | Note |
|---|---|---|
| `B48.1` | High-pressure fuel pressure, HP line, left side | |
| `B10` | Charge-air pressure | |
| `B5.1` | Lube-oil pressure after filter | |
| `B9.3` | Charge-air temperature after EGR, right side | |
| `B9.1` | Charge-air temperature before EGR | |
| `B9.2` | Charge-air temperature after EGR, left side | |
| `B5.3` | Lube-oil pressure before filter | Optional |
| `B88.2` | NOx sensor, right side | |
| `B89` | Lambda sensor / residual oxygen in exhaust | |
| `B88.1` | NOx sensor, left side | |
| `B4.21` | Exhaust temperature, left side | |
| `B6.1` | Engine coolant temperature | |
| `B90` | Intake-air humidity, pressure and temperature | |
| `B91.3` | Exhaust-gas pressure | |
| `B48.2` | High-pressure fuel pressure, HP line, right side | |
| `B26` | Charge-air coolant temperature | |
| `B93` | Lube-oil level and temperature | Optional |
| `A19` | EIL / engine identification label | |
| `B1` | Camshaft speed | |
| `B44.3` | Low-pressure turbocharger speed, left side | |
| `B44.4` | Low-pressure turbocharger speed, right side | |
| `B44.2` | High-pressure exhaust turbocharger speed, right side | |
| `M52.2` | High-pressure turbocharger bypass flap, right side | |
| `B50` | Crankcase pressure | Optional |
| `B4.22` | Exhaust temperature, right side | |
| `B13` | Crankshaft speed | |
| `B44.1` | High-pressure turbocharger speed, left side | |
| `M52.1` | High-pressure turbocharger bypass flap, left side | |
| `M53.2` | EGR shut-off flap before cooler, right side | |
| `B7` | Lube-oil temperature | |
| `M53.1` | EGR shut-off flap before cooler, left side | |
| `B34.1` | Fuel pressure after filter | |
| `B34.2` | Fuel pressure before filter | Optional |
| `B6.3` | Engine coolant temperature in cylinder head | |

## Standard and optional equipment

S2 lists the following standard engine equipment: four-stroke direct injection, electronic engine management, common-rail injection, SCR/catalyst/silencer with urea supply and metering, turbocharging with air-to-air charge-air cooling, and a 24 V starter.

S2 lists a 28 V DC battery-charging generator, air compressor, resilient engine mountings, PTO drive and a low-temperature charge-air cooling pump as optional equipment. S1 labels engine mounts but does not establish that the specific resilient-mount option is fitted. Do not model optional items as confirmed fitment without installation-specific evidence.

## Blender scene and GLB structure

### Units and orientation

- Use Blender metric units with `1 Blender unit = 1 m`.
- Match the overall envelope to approximately `X = 1.871 m`, `Y = 1.228 m`, `Z = 1.327 m`.
- Modeling convention: X is engine length, positive from driving end toward free end; Y is engine width; Z is vertical. This is a scene convention, not a source-defined world coordinate system.
- Keep the base of the engine near `Z = 0`; center the envelope in X/Y unless a future installation drawing supplies mounting datums.
- Verify the final exported GLB bounding box against the selected envelope. Preserve the `approximate` designation in metadata.

### Suggested hierarchy

```text
mtu_12v1600_r_family
  engine_block_schematic
  cylinder_bank_A_schematic
  cylinder_bank_B_schematic
  cylinder_head
  oil_pan
  flywheel_housing
  coupling
  starter
  intake_and_charge_air
  exhaust_and_egr
  fuel_system
  oil_and_cooling_housings
  engine_mounts
  sensors_and_actuators
```

Use the stable part IDs in the geometry inventory for corresponding Blender object names or exported glTF `extras`. Keep duplicate left/right or repeated objects separate where the manual distinguishes them. Sensor IDs should be metadata anchors, not assumed dimensioned geometry.

### Animation and interaction boundaries

- The firing order and rotation direction in S1 can inform a schematic crank/cylinder animation.
- Bore and stroke in S2 can set the illustrated piston travel for an R-family/R80L-labelled version; label the mechanism schematic because rod length, crank throws, bank angle, valve timing and internal dimensions are not supplied here.
- S2's 700 kW and 1900 rpm apply only when the chosen configuration is explicitly R80L. Do not derive generator electrical output, torque curves, idle speed or load response from those ratings.
- Keep sensors, filters, EGR, turbo, mounts and other visible assemblies isolatable for teardown, but do not imply their exact service clearances or installation coordinates.

## Missing information before an engineering-accurate GLB

- Confirmation of the exact R-series variant and whether S1's 1871 x 1228 x 1327 mm envelope applies to it.
- Reconciliation of S1's dimensions with S2's approximate 1500 x 1250 x 845 mm family dimensions.
- Official dimensioned installation drawing or CAD/STEP model, including accessory envelope, mounting datums and interfaces.
- Dimensioned plan/side/end views or individual dimensions for the named components.
- Exact R-family bank angle, crankshaft and connecting-rod geometry, cylinder numbering orientation and internal timing data.
- Confirmation of which optional equipment is fitted to the target engine.
- If used as a train-installed powerpack: generator, radiator, SCR, fuel tank, mounting and underframe installation drawings. The engine sources do not define the complete Azuma GU envelope.

Until these are supplied, label the GLB `schematic / approximate geometry`; do not present it as a dimensionally verified or maintenance-certified model.
