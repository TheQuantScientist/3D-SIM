# Simulator subsystem priorities

Priority rates the value for an educational, museum-quality teardown simulator, not the completeness of current source data. The simulator should distinguish directly documented facts from geometry inferred from photographs.

## Priority A — must be modelled accurately

| Subsystem | Educational value | Visual value | Available source data and implementation boundary |
|---|---|---|---|
| Train exterior, cab ends and LNER livery | Gives visitors immediate recognition and a coherent frame for all other systems. | Very high; the nose and livery are defining Azuma features. | Four supplied photographs, Hitachi Fig. 3(a), Fig. 1 photograph, and LNER cover image. Shape, stripe and colour are visible, but dimensions/rear end are absent. Do not claim photogrammetric accuracy; acquire dimensioned elevations before final modelling. |
| Coach formation and vehicle types | Explains 5/9/10-coach arrangements, motor/trailer/end vehicles and operational variability. | High; coach-by-coach explode and coupling views are intuitive. | Hitachi five- and nine-car formations and five-car car lengths (PDF pp. 2–3); LNER coach letters and three layouts (PDF p. 5). Preserve the distinction between Hitachi's 2014 formation codes and LNER's later passenger coach-letter maps. |
| Bi-mode energy path: overhead supply versus diesel GU | Central educational distinction between Class 800 and electric Class 801; explains how the train can serve electrified and non-electrified routes. | Very high; source switching and energy-flow animation make a compelling teardown. | Hitachi Figs. 7–8 and text, plus engine spec and MTU portfolio sheet. Train-level block architecture is available; actual transformer/converter wiring and source-switching sequence are not. |
| Generator unit and MTU 12V 1600 engine | Makes the distinctive underfloor diesel power source understandable. | Very high; package, engine, generator, radiator and SCR can be isolated and opened. | Hitachi Fig. 10 and 700 kW/V12/21.0 L figures; MTU engine data sheet dimensions, engine variants and equipment. Bare-engine drawing/installation interfaces are missing, so package geometry must remain provisional. |
| Traction motors, converters and auxiliary power | Connects source energy to wheel motion and passenger services. | High; power flow, motor groups and auxiliary bus animation. | Hitachi Fig. 7, published 226 kW continuous motor rating, IGBT converter/inverter, brake chopper, APS/BC and AC 400 V/DC 110 V labels. The actual circuit topology and motor locations are incomplete. |
| Bogies, wheelsets and running gear | Essential to explain how the train carries weight, steers, brakes and transmits traction. | Very high; animated suspension/wheel rotation and bogie isolation are visible. | Hitachi text and inner-frame bogie photograph (Fig. 3(f)); bolsterless motor/trailer and inner-frame trailer bogie facts. No wheel diameter, axle spacing, suspension or dimensioned bogie drawing. Avoid invented exact measurements. |
| Passenger layout and accessibility | Links engineering to the passenger experience and PRM-TSI/universal-design decisions. | High; coach cutaway and selectable seat/facility layers. | Hitachi five-car seating/fittings and capacities; LNER coach-level maps, accessibility counts, toilets, café and luggage/bike locations. Maps are schematic and do not provide scale or seat pitch. |

## Priority B — should be modelled

| Subsystem | Educational value | Visual value | Available source data and implementation boundary |
|---|---|---|---|
| Cab and driver controls | Shows driver interaction, human-factors design and train status/safety interfaces. | High; an open cab, master controller and screens are immediately legible. | Hitachi Fig. 3(b), Fig. 5 and Fig. 9; text describes master controller, switches, monitors and ETCS. No control layout drawing or full interface specifications. |
| Coupler and coupler cover | Explains rapid coupling/uncoupling and multiple-unit operation. | High; animated opening cover and coupling sequence. | Hitachi text says automatic coupler on leading car with opening/closing cover and coupling under two minutes. No coupler type, dimensions or close-up drawing. |
| Crashworthy nose and survival space | Teaches energy absorption, controlled deformation and occupant protection. | High in a dedicated transparent/cutaway or slow-motion mode. | Hitachi Figs. 11–14 and crash analysis narrative; scenario graphic is small and structural drawings are limited. Keep any detailed deformation animation clearly illustrative. |
| TCMS, E-ATI and passenger-information systems | Explains how a train of cars, crew, wayside data and passenger systems exchange information. | Medium-high; animated network links and system callouts. | Hitachi Figs. 4–6 and text describe Ethernet dual routing, SIL 2, GPS, PIS/PA, SRS, DAS, SDO, passenger counts and server communication. No message schema or electrical wiring plan. |
| Train protection and signalling | Communicates line-dependent TPWS/AWS, BR-ATP, ETCS and GSM-R integration. | Medium; cab display and animated line/safety-system states. | Hitachi Fig. 8/9 and text. Treat historical intended deployment statements as 2014 context; exact contemporary fitment/software versions are not established by this source. |
| Braking, energy metering and regeneration | Connects driver deceleration, pneumatic brake control and recorded energy flows. | Medium-high; brake state and energy arrows can be animated. | Hitachi main spec lists electrically actuated pneumatic brake; text mentions energy meter recording consumption/regeneration. No brake-system schematic, brake blending curve or regeneration limits. |
| Passenger doors, short-platform selective opening and splitting | Shows a visible passenger-facing operational feature and its TCMS control context. | Medium; selected doors and train split are easy to demonstrate. | Hitachi TCMS text and LNER passenger guide provide short-platform/SDO, door timing and 10-car splitting context. No door mechanism drawing or exact platform-selection algorithm. |
| Cooling, exhaust and fire protection | Demonstrates thermal management, SCR emissions control, noise and fire response. | Medium; GU cutaway with radiator, SCR, duct and fire-suppression annotations. | Hitachi Fig. 10 and text; MTU standard-equipment sheet. Missing hose routing, cooling capacity and fire-system installation drawing. |
| Carbody structure and airtightness | Explains lightweight aluminum construction, pressure comfort and collision structure. | Medium-high; double-skin section and front crash structure cutaway. | Hitachi material, FSW, truss extrusion, airtightness and Fig. 12. No actual extrusion sections, skin thicknesses, pressure limits or construction drawings. |

## Priority C — optional or contextual

| Subsystem/content | Educational value | Visual value | Available source data and implementation boundary |
|---|---|---|---|
| Route and operator context | Places the train in the British rail network and programme history. | Low-medium; route map can be a supporting panel. | Hitachi IEP route map and the 2018 MTU UK/Ireland map. Both are historical context, not a current timetable or network map. |
| Seat reservation/coach signage UI | Helps explain passenger-facing information and accessibility. | Medium; informational overlay, not a core mechanical teardown. | LNER reservation-colour explanations and Hitachi display-panel examples. |
| Exact service, order and ownership variants | Useful for fleet/history lessons. | Low; generally a data panel. | 2017 order table and 2018 operator map; clearly date-stamp them and avoid treating as current fleet ownership. |
| Full acoustic, emissions or fuel-economy simulation | Could add depth but needs measured operating data. | Medium if supported by validated measurements. | Only engine fuel-consumption values and Stage IIIB/SCR facts are given. No train-level duty-cycle, sound, measured emissions or fuel-tank data. |
| Detailed seat upholstery, retail service and minor fittings | Adds interior polish. | Medium at close camera range. | Passenger leaflet photo and Hitachi mockups are visual but not dimensioned; optional after core layout is verified. |

## Accuracy controls before production modelling

1. Keep parameter provenance attached to each model dimension and panel value; use `train_parameters.json`.
2. Do not silently choose between historical/variant values. In particular, preserve the MTU map's `560/700 kW` wording and label the order-table values as train-level estimates.
3. Use sourced dimensions only where explicitly printed. For missing body/bogie geometry, acquire engineering drawings or use clearly labelled visual estimates.
4. Build the common explanation from power-flow relationships that the Hitachi article actually shows; do not invent converter wiring or claim an exact GU count for a variant unless the source states it.
5. Separate the 2014 Hitachi configurations from later LNER 5/9/10 passenger layouts.
