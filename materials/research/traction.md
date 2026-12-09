# Traction

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this file is the power-flow and visualization view.

## Power Flow

The following chains represent the block-level relationships in the Hitachi article. The exact electrical circuit topology, component ratings beyond those listed, and switching sequence are not supplied.

### Electric mode

**Pantograph → Main transformer → Converter → Traction inverter → Traction motor → Wheelset**

- Overhead system: AC 25 kV.
- The Hitachi article identifies the main transformer as an electric traction/APS source and the pantograph code `P` in the vehicle-code key.
- The source specifies an IGBT converter/inverter plus brake chopper. The separated converter and inverter labels in this teaching chain are a visualization decomposition, not a fully documented circuit topology.
- A group in Fig. 7 is labelled with four traction motors (`×4`); this does not establish a total motor count per train.
- Continuous rating per published main motor: 226 kW.
- Motor type, motor torque curve, gear ratio, wheel diameter and detailed high-voltage circuit are not stated.

### Diesel mode

**Fuel → MTU 12V 1600 engine → Generator → Source-compatible traction converter → Traction motor → Wheelset**

- Class 800 uses the GU for non-electrified operation.
- The 2014 article says each Class 800 traction system has its own GU, but the supplied text does not state a full per-formation GU count.
- GU engine reference: V12, 21.0 L, 1,900 rpm, 700 kW rated output.
- The generator's electrical output rating, voltage and frequency are not supplied.
- Class 801's diesel units are described as auxiliary/emergency traction sources and support for locomotive-hauled/non-electrified situations, rather than routine bi-mode propulsion.

### Auxiliary power path

The APS draws power from the traction-system DC stage. Onboard APS units operate in parallel for redundancy. Fig. 7 shows a battery charger and labels AC 400 V three-phase and DC 110 V outputs; the main specification gives APS rating 240 kVA. The figure is a block diagram, not a full auxiliary schematic. [Hitachi article, PDF pp. 3, 5]

## Electrical Components and Ratings

| Component / property | Sourced specification | Important limit |
|---|---|---|
| Overhead supply | AC 25 kV | Pantograph electrical ratings and transformer location are not stated. |
| Main transformer | Identified as catenary-side power source | Rating, mass, installation position and internal topology not supplied. |
| Converter/inverter | IGBT converter/inverter + brake chopper | Detailed circuit topology and rating not supplied. |
| Traction motor | 226 kW continuous | Motor count per train, type, torque curve and gear ratio not supplied. |
| Motor group | `×4` shown in Fig. 7 | Diagram label is not a confirmed total for the train. |
| Auxiliary power supply | 240 kVA | Draws from traction-system DC stage; modules in parallel for redundancy. |
| APS output | AC 400 V three-phase and DC 110 V shown in Fig. 7 | Connection details/load ratings not given. |
| Diesel GU engine | 700 kW, V12, 21 L, 1,900 rpm | This is engine rated output, not the generator's electrical output. |
| Train-level powers | Variant-specific rows in dated 2017 order table | Values are secondary, some estimated, and engine output is before auxiliary loads. See [table 09](tables/09-iep-orders.md). |

## Operating Modes

| Mode | Class 800 | Class 801 |
|---|---|---|
| Electrified route | Catenary/main transformer supply | Designed for electric operation |
| Non-electrified route | GU-powered bi-mode operation | Article describes locomotive-hauled use with GU auxiliary supply; not routine diesel bi-mode operation |
| Catenary outage | Diesel traction source available in bi-mode architecture | GU described for emergency traction and auxiliary power |
| GU count | Each traction system has its own GU; total by formation is not stated in supplied text | One GU for 5–9 cars; two GUs for 10–12 cars |

Source: Hitachi article, PDF p. 5. Treat operating descriptions as article-era engineering information.

## Control and Protection

- TCMS selects the appropriate power source based on train location/route information.
- VCB switching at neutral sections, source selection, SDO and airtightness control are described as integrated with TCMS/ETCS.
- TPWS/AWS, GWML BR-ATP, ETCS and GSM-R are shown as line-dependent on-board systems.
- No specific electrical switching timing, transition threshold, interlock truth table or contemporary software version is supplied.

## Visualization Recommendations

- Use distinct animated paths: **overhead electric path** in one accent colour; **diesel-generator path** in another; shared converter-to-motor path in a third.
- Animate small “power packets” moving from pantograph/transformer or GU/generator toward the converter, motors and wheelsets. Keep flow direction consistent with the system state.
- Make source selection a visible switch controlled by route/mode state; do not show both sources feeding simultaneously unless the model has an explicitly supported state.
- Show traction demand as one shared signal that drives power-flow intensity, engine load, motor torque indication, speed and acceleration.
- Branch a thinner flow from the traction DC stage to APS loads; show AC 400 V and DC 110 V labels and parallel APS redundancy without inventing internal wiring.
- Highlight the brake chopper/energy path during braking. The source says the energy meter records regenerated energy, but gives no regenerative-braking limits or complete brake-blending logic; label the visualization “conceptual.”
- Keep the source hierarchy visible in tooltips: motor power 226 kW continuous; engine 700 kW; train-level order-table ratings are separate estimates.
