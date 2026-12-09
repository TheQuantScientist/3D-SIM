# Powertrain

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this file is the component-oriented view.

## System Overview

The Class 800 is described as a dual-mode train using overhead electric supply on electrified lines and underfloor diesel generator units (GUs) on non-electrified lines. Class 801 is designed for electrified service; its GUs are described as auxiliary/emergency traction sources and as support for special locomotive-hauled/non-electrified operation, not as routine Class 800-style bi-mode propulsion. [Hitachi article, PDF pp. 3, 5–7]

| Component | Purpose | Input | Output | Dimensions / rating |
|---|---|---|---|---|
| Diesel engine | Converts fuel energy to shaft power | Diesel fuel, air | Rotating shaft power | GU source identifies V12, 21.0 L, 1,900 rpm, 700 kW. |
| Generator | Converts engine shaft power to electrical power | Engine shaft | Electrical supply to traction system | Generator rating, voltage, frequency and dimensions are not stated. |
| Radiator / cooling package | Rejects engine/cooling-system heat | Engine heat | Heat to ambient | Radiator is identified in the GU diagram; no dimensions/capacity. |
| SCR/exhaust | Reduces exhaust emissions | Engine exhaust and metered urea | Treated exhaust | EU Stage IIIB; system details below. |
| Traction converter | Adapts catenary/engine-generator power for traction | Main transformer or GU supply | Traction-motor electrical power | IGBT converter/inverter plus brake chopper; detailed topology/rating absent. |
| APS | Supplies onboard auxiliary loads | Traction-system DC stage | AC 400 V three-phase and DC 110 V outputs shown in Fig. 7 | Main specification lists 240 kVA APS; Figure 7 also shows a battery charger. |

The Hitachi article says the supply converter is designed to work from either the main transformer or GUs. Onboard APS units work in parallel for redundancy. [Hitachi article, PDF p. 5]

## MTU 12V1600 Engine

The MTU rail sheet describes the 12V 1600 family. The R80L variant is identified on the 2018 MTU map for Class 800/801 and Class 802/AT300. The engine sheet is a bare-engine specification; do not confuse it with the full train-installed GU/PowerPack.

### General specification

| Property | Value |
|---|---|
| Configuration | 12-cylinder V diesel |
| Bore × stroke | 122 × 150 mm |
| Displacement | 21 L total; 1.75 L per cylinder as printed |
| Approximate bare-engine dimensions (L × W × H) | 1,500 × 1,250 × 845 mm |
| Approximate dry mass | 2,014 kg |
| Fuel | DIN EN 590; Grade No. 1-D/2-D |
| Emissions | EU Stage IIIB; SCR |

Source: [MTU general specifications](tables/05-mtu-12v1600-engine-general-specifications.md), PDF p. 1. Dimensions are approximate; the source points to a separate installation drawing for complete information.

## Performance

### MTU variant ratings

| Variant | Rated output | Rated speed | Peak torque | Torque speed | Rated / best-point fuel consumption |
|---|---:|---:|---:|---:|---:|
| R70 | 565 kW (758 bhp) | 2,100 rpm | 3,083 Nm (2,274 lb-ft) | 1,200–1,575 rpm | 207 / 190 g/kWh |
| R70L | 625 kW (838 bhp) | 2,100 rpm | 3,410 Nm (2,515 lb-ft) | 1,200–1,575 rpm | 207 / 190 g/kWh |
| R80 | 660 kW (885 bhp) | 1,900 rpm | 3,395 Nm (2,504 lb-ft) | 1,800 rpm | 200 / 191 g/kWh |
| R80L | 700 kW (939 bhp) | 1,900 rpm | 3,601 Nm (2,655 lb-ft) | 1,800 rpm | 200 / 191 g/kWh |

Source: [MTU rated variants](tables/06-mtu-12v1600-rated-variants.md), PDF p. 1.

The Hitachi article's train-level maximum operating speed is 201 km/h (design speed 225 km/h), acceleration 0.70 m/s², and standard/emergency deceleration 1.0/1.20 m/s². These train performance values are not derived from engine speed or MTU fuel-consumption figures. The order-table power ratings are dated, approximate train-variant figures; see [table 09](tables/09-iep-orders.md).

### Reference conditions

| Intake temperature | Ambient pressure | Charge-air coolant temperature | Altitude |
|---:|---:|---:|---:|
| 25 °C | 1,000 mbar | 45 °C | 100 m above sea level |

Source: MTU engine sheet, PDF p. 2. Use these as rating reference conditions, not as simulated ambient defaults.

## Generator Unit

- **Purpose:** Package the diesel engine, generator, radiator and associated equipment as an underfloor source of traction/auxiliary energy.
- **Inputs:** Fuel and combustion air to engine; mechanical shaft power to generator.
- **Outputs:** Generator electrical power to the traction supply converter; exact electrical rating is not supplied.
- **Known rating:** Hitachi’s GU figure identifies a V12, 21.0 L engine, maximum speed 1,900 rpm and rated output 700 kW. [Hitachi Fig. 10, PDF p. 7]
- **Installation:** GU is underfloor; it is mounted to the body using vibration-isolating mounts. The passenger-compartment floor is supported on resilient mountings. Side cowls reduce external noise.
- **Fire and thermal protection:** Automatic fire-fighting system for the engine top uses high-pressure nitrogen gas to spray water. Cable duct above the GU is thermally insulated.
- **Limits:** No GU installation envelope, generator voltage/frequency, fuel-tank capacity, detailed pipe/cable routing or exact equipment location by car is available.

The 2018 MTU brochure labels the Class 800/801 12V 1600 R80L PowerPack “560/700 kW.” The brochure does not explain the two ratings. The primary MTU engine table gives R80L engine output as 700 kW; use that as the canonical **engine** rating and retain 560/700 kW only as unexplained application-level context. [MTU project cards](tables/10-mtu-uk-ireland-project-cards.md); [MTU engine table](tables/06-mtu-12v1600-rated-variants.md)

## Cooling System

- GU package illustration labels a radiator.
- Engine has turbocharging with air-to-air charge-air cooling.
- An optional low-temperature charge-air-cooling circuit coolant pump is listed; optional equipment is not confirmed fitted on an Azuma.
- Reference charge-air coolant temperature is 45 °C.
- Cooling capacity, coolant volume, fan arrangement, pipe routing and radiator dimensions are not supplied.

## Intake System

- Standard engine equipment includes turbocharging and air-to-air charge-air cooling.
- Intake reference condition in the MTU sheet is 25 °C.
- Turbocharger model, airflow, boost pressure, filter dimensions and intake routing are not given.

## Exhaust System

- Standard equipment includes SCR, catalyst/silencer function, urea injection and a supply/metering unit.
- Emissions designation: EU Stage IIIB; MTU cites Nonroad Directive 97/68/EC as amended by 2004/26/EC.
- Hitachi says the GU engine uses urea SCR and meets Stage IIIB.
- No exhaust temperature, aftertreatment geometry, emission curve or exhaust outlet location is supplied.

## Fuel System

- Engine uses four-stroke direct injection and common-rail injection.
- Listed fuel specification: DIN EN 590; Grade No. 1-D/2-D.
- A fuel tank is among the underfloor equipment on drive cars.
- Tank capacity, pump/line dimensions, fuel consumption for a train duty cycle and refuelling access are unknown.

## Equipment Lists

### Standard engine equipment

12-cylinder V diesel engine; four-stroke direct injection; electronic engine management; common rail; SCR/catalyst/silencer/urea system; turbocharging with air-to-air charge-air cooling; 24 V starter. [MTU sheet, PDF p. 2; [table 07](tables/07-mtu-standard-equipment.md)]

### Optional engine equipment

28 V DC battery-charging generator; air compressor; resilient engine mountings; PTO drive for hydrostatic pump; low-temperature charge-air-cooling coolant pump. These are options, not confirmed train fitment. [MTU sheet, PDF p. 2; [table 08](tables/08-mtu-optional-equipment.md)]

## Simulator Notes

1. Make **traction mode** an explicit state: `electric`, `diesel`, and (for Class 801 educational scenarios) `auxiliary/emergency`. Do not give Class 801 routine bi-mode behavior.
2. In electric mode, show energy entering from the pantograph/main transformer path; the diesel engine can be stopped or visually inactive. Exact transition sequence/interlocks are not supplied.
3. In diesel mode, animate fuel-to-engine-to-generator-to-converter power flow. Do not mechanically couple engine rpm to wheel rpm: the source describes a diesel-engine generator traction architecture.
4. Animate engine speed/load as an independent generator state, capped at the documented 1,900 rpm for the 700 kW GU/R80L reference. **Idle rpm and the transient load curve are unknown**; keep these as unsourced animation controls, not engineering readouts.
5. Use one shared traction-demand state to drive engine load, generator output, converter activity, motor/wheel motion, APS indicators and dashboard values. Keep the 700 kW engine rating distinct from aggregate train diesel power in the dated order table.
6. Represent the radiator, SCR, fuel tank, converter, fire system and insulated cable duct in a cutaway, but place them only approximately until a dimensioned underframe drawing is available.
7. Distinguish standard equipment from MTU options in labels/toggles; do not show optional equipment as fitted by default.
