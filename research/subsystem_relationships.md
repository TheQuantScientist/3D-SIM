# Subsystem Relationships

> Canonical machine-readable values are in [azuma_model_database.json](azuma_model_database.json); this document describes the sourced relationships and their limits.

## Textual relationship map

### Traction energy

- **Electric path:** Overhead catenary → pantograph → main transformer → traction converter/inverter → traction motors → mechanical drive/wheelsets.
- **Diesel path:** Fuel tank → MTU 12V 1600 engine → generator → source-compatible traction converter/inverter → traction motors → mechanical drive/wheelsets.
- The Hitachi article identifies catenary/main-transformer and GU supplies and says the power converter can work with either. The diagram is block-level: transformer/generator electrical ratings, full circuit topology, motor gear drive and wheel dimensions are not supplied.
- Class 800 is described as routine dual-mode. Class 801 is described as electric, with GU provision for auxiliary/emergency traction and special locomotive-hauled/non-electrified use.

### Auxiliary energy

- Traction-system DC stage → APS units (in parallel for redundancy) → onboard auxiliary services.
- Fig. 7 labels AC 400 V three-phase, DC 110 V and a battery charger; the main specification gives 240 kVA APS rating.

### Control and protection

- GPS/train location → TCMS functions for power-source selection, passenger information, SDO and driver advisory.
- E-ATI Ethernet backbone ↔ TCMS, onboard equipment, server, OTDR/JRU, SRS, passenger information/public address and cab displays.
- ETCS/GSM-R and line-dependent TPWS/AWS/BR-ATP interoperate with TCMS and onboard equipment. The paper describes these systems in its article-era context; this is not confirmation of current software or fitment.

### Mechanical, thermal and safety relationships

- Traction motors → wheelsets mounted in motor/trailer bogies → rails.
- Diesel engine → generator; engine heat → radiator/cooling; exhaust → SCR/urea system.
- GU → vibration-isolating mounts → carbody; insulated cable duct is routed above the GU.
- Brake control → electrically actuated pneumatic brake; energy meter records energy consumption and regeneration.
- Crashworthy front structure → controlled deformation/energy absorption → protected cab and passenger “survival spaces.”

Sources: Hitachi article, PDF pp. 3–8; [traction](traction.md); [powertrain](powertrain.md); [bogies](bogies.md).

## Mermaid flowchart

```mermaid
flowchart LR
  subgraph Electric["Electric traction"]
    Catenary["25 kV AC catenary"] --> Pantograph["Pantograph\ncount/location unknown"]
    Pantograph --> Transformer["Main transformer\nrating/location unknown"]
    Transformer --> Converter["IGBT converter"]
    Converter --> Inverter["Traction inverter"]
  end

  subgraph Diesel["Diesel traction (Class 800)"]
    Fuel["Underfloor fuel tank\ncapacity unknown"] --> Engine["MTU 12V 1600 R80L\n700 kW engine rating"]
    Engine --> Generator["Generator\ninstalled electrical rating unknown"]
    Generator --> Converter
  end

  Inverter --> Motor["Traction motors\n226 kW continuous per published motor rating"]
  Motor --> Gear["Mechanical drive\nratio/type unknown"]
  Gear --> Wheelset["Wheelsets\nwheel diameter unknown"]
  Wheelset --> Rail["Rail"]

  Converter --> DCStage["Traction DC stage"]
  DCStage --> APS["APS\n240 kVA"]
  APS --> Auxiliary["Onboard auxiliary loads"]
  APS --> Battery["Battery charger\nFig. 7"]

  TCMS["TCMS / E-ATI"] -. source selection and control .-> Converter
  GPS["GPS / route data"] --> TCMS
  ETCS["ETCS / GSM-R / line protection"] <--> TCMS
  TCMS --> SDO["Selective door operation"]
  TCMS --> PIS["Passenger information / PA / seat data"]

  Engine --> Cooling["Radiator / cooling"]
  Engine --> SCR["SCR + metered urea"]
  Brake["Electrically actuated pneumatic brake"] --> Wheelset
  Converter -. brake chopper / regeneration\n(details not supplied) .-> DCStage
```

### Diagram interpretation limits

- The single shared converter/inverter branch expresses the article's source-compatible traction supply concept, not a confirmed wiring schematic.
- The separated converter and inverter boxes in the electric path are a visualization decomposition of the stated “IGBT converter/inverter”; the article does not provide a complete equipment-level topology.
- Class 801 GU emergency/auxiliary operation is not drawn as normal diesel traction.
- Do not add a wheel diameter, gear ratio, power-split rule or exact pantograph/transformer location without new sourced data.
