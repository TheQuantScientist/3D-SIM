# Bogies

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this file is the running-gear modelling view.

## Bogie Overview

- Both motor and trailer bogies are described as **bolsterless**.
- Design aims include stability, cornering performance, reduced track damage and reduced maintenance cost.
- Motor and trailer bogie structures were designed to be light.
- Nine-car intermediate trailer bogies use an **inner-frame** arrangement to reduce weight.
- The Hitachi article includes a photograph of an inner-frame bogie (Fig. 3(f), PDF p. 3). It is not dimensioned.

Source: `Develop_of_class_800_801.pdf`, PDF pp. 3–4; [figure register](figures.md).

## Wheelsets

| Property | Supplied value |
|---|---|
| Track gauge | 1,435 mm |
| Wheel diameter | Not stated |
| Axle spacing | Not stated |
| Wheel profile | Not stated |
| Axle load | Not stated |
| Number of axles/wheels per bogie | Not stated in extracted engineering text |

Track gauge is the distance between rails; it must not be used as a substitute for wheel diameter, axle spacing or bogie dimensions.

## Suspension

- Bogies are bolsterless, but the supplied sources do not specify primary/secondary suspension geometry or type, spring/damper rates, anti-roll equipment, yaw dampers or air-spring details.
- GU is mounted to the body using vibration-isolating mounts.
- Passenger-compartment floor is supported on resilient mountings to reduce transmission of engine vibration.
- The latter are engine/body isolation facts, not a complete bogie-suspension specification.

## Brakes

- Main specification lists **electrically actuated pneumatic brake** control.
- Published deceleration values: standard 1.0 m/s²; emergency 1.20 m/s².
- A brake system is listed among underfloor equipment on drive cars.
- Main converter includes a brake chopper; the onboard energy meter records energy consumption and regeneration.
- Brake hardware dimensions, disc/tread brake type, brake blending, stopping distances and regenerative-braking limits are not supplied. Do not equate the brake chopper alone with a complete braking system.

Source: Hitachi main specification table, PDF p. 3; traction/APS diagram, PDF p. 5; underfloor-equipment text, PDF p. 6; [table 01](tables/01-class-800-main-specifications.md).

## Loads

The order table provides **approximate tare train masses**, not axle loads or bogie loads.

| Variant | Cars | Tare mass | Confidence / caveat |
|---|---:|---:|---|
| Class 800/0 | 5 | 243 t | Approximate secondary-table value |
| Class 800/1 | 9 | 438 t | Approximate secondary-table value |
| Class 800/2 | 5 | 243 t | Approximate secondary-table value |
| Class 800/3 | 9 | 438 t | Approximate secondary-table value |
| Class 801/1 | 5 | 233 t | Approximate secondary-table value |
| Class 801/2 | 9 | 420 t | Approximate secondary-table value |
| Class 802/0 | 5 | 243 t | Secondary comparison; not Class 800/801 |
| Class 802/1 | 9 | 438 t | Table says this value was used to estimate other configurations |
| Class 802/2 and /3 | 5 | Assumed as Class 802/0 | `#` in source table; not a measured value |

Source: [IEP order table](tables/09-iep-orders.md), PDF p. 1. No passenger-loaded mass, axle-load distribution, centre of gravity or individual bogie load is available.

## Motion Characteristics

- Whole-train maximum operating speed: 201 km/h; maximum design speed: 225 km/h.
- Whole-train acceleration: 0.70 m/s².
- Standard/emergency deceleration: 1.0/1.20 m/s².
- Maximum gradient: 1 in 37 (27‰).
- Bogie-specific dynamic performance, hunting limits, curve radius, wheel-rail forces and suspension response are not stated.

These are train-level limits, not bogie component characteristics. Source: Hitachi main specification table, PDF p. 3.

## 3D Modeling Notes

### What should be visible

- Model separate motor-bogie and trailer-bogie families, with a visibly bolsterless frame.
- Show an inner-frame trailer bogie as the nine-car intermediate trailer reference.
- Include wheelsets, axleboxes, frame, brake hardware and suspension placeholders only at a schematic level until engineering drawings are obtained.
- Show that a GU is vibration-isolated from the carbody, but keep this mounting separate from bogie suspension.

### What should move / be animated

- Wheels rotate with train translation only after a sourced wheel diameter is available.
- Bogies yaw relative to the body to suggest curve negotiation; without a supplied angle/kinematic spec, keep this explicitly illustrative.
- Suspension movement can be shown as a visual cutaway effect but not presented as measured dynamic behaviour.
- Brake activation can indicate pneumatic brake state and the standard/emergency deceleration limits. Do not animate an unsourced brake-force curve.

### What can be simplified

- Use one representative bolsterless motor bogie and one inner-frame trailer bogie for exploded teaching views.
- Omit hidden dampers, exact spring geometry, brake-disc size and wheel profile rather than inventing them.
- Avoid precise wheel rotation rate and axle-load readouts: diameter and load distribution are unavailable.
- Retain 1,435 mm track gauge in the scene as the only sourced running-gear dimension.
