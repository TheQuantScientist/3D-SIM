# Web research plan — not yet performed

**Scope status:** No web research has been conducted for this deliverable. These are proposed searches only; no search results or external facts are asserted here.

## Search priority 1 — Hitachi Rail

| Exact search keywords | Target | Expected information |
|---|---|---|
| `"Hitachi Rail Class 800 technical specification dimensions width height length pdf"` | Hitachi Rail official site / official product material | Per-car dimensions, total formation lengths, gauge/loading data, vehicle masses and official class distinctions. |
| `"Hitachi Class 800 underframe equipment arrangement drawing"` | Hitachi Rail, official technical brochures or archived technical material | Position of GU, fuel tank, converter, brake equipment, batteries, transformer and maintenance clearances. |
| `"Hitachi Class 800 bogie drawing wheel diameter wheelbase"` | Hitachi Rail | Motor/trailer bogie dimensions, wheel diameter, axle spacing, suspension and braking hardware. |
| `"Class 800 12V 1600 R80L generator unit alternator rating"` | Hitachi Rail | Installed GU and generator ratings, powerpack variants and relationship to aggregate train diesel power. |
| `"Class 800 traction system transformer converter traction motor 226 kW"` | Hitachi Rail | Main transformer, converter arrangement, motor type/count, gear ratio, power flow and regeneration details. |
| `"Class 800 cab layout driver desk ETCS DMI"` | Hitachi Rail | High-resolution cab desk, switch/display layout, visibility and cab arrangement. |
| `"Class 800 crashworthy structure EN 15227 drawing"` | Hitachi Rail | Crash-zone sections, materials, dimensions and validated deformation/energy data. |

## Search priority 2 — LNER

| Exact search keywords | Target | Expected information |
|---|---|---|
| `site:lner.co.uk Azuma 5 9 10 coach seat map pdf` | LNER official website | Current dated passenger layouts and the applicability of the supplied map revision. |
| `site:lner.co.uk Azuma train dimensions coach length` | LNER | Current vehicle/formation information and accessible passenger facilities. |
| `site:lner.co.uk Azuma wheelchair spaces Coach A Coach M` | LNER | Current accessible-space counts, layouts and onboard facilities. |
| `LNER Azuma Class 800 technical data 5 car 9 car seating capacity` | LNER official press/fleet material | Current formation capacities, coach identity and current operator-facing variants. |
| `LNER Azuma quiet coach Coach H 9 car layout` | LNER | Verification of Quieter Coach details and current coach-letter mappings. |

## Search priority 3 — MTU

| Exact search keywords | Target | Expected information |
|---|---|---|
| `site:mtu-solutions.com "12V 1600 R80L" rail PowerPack dimensions` | MTU / Rolls-Royce Power Systems | Current product data, installed PowerPack envelope, mass, rating definition and options. |
| `MTU 12V 1600 R80L rail generator Class 800 560 kW 700 kW` | MTU official product data | Meaning of the 560/700 kW figure in the 2018 map and variant/application mapping. |
| `MTU Rail 12V 1600 R80L installation drawing radiator generator` | MTU | Engine/alternator/radiator package layout, cooling, SCR and installation dimensions. |
| `MTU 12V 1600 R80L rail maintenance intervals fuel consumption` | MTU | Maintenance intervals, duty-cycle consumption, fuel/emissions and operating conditions. |

## Search priority 4 — Department for Transport (DfT)

| Exact search keywords | Target | Expected information |
|---|---|---|
| `site:gov.uk Intercity Express Programme Class 800 specification` | UK DfT / gov.uk | Contract-era programme facts, official fleet/formations and technical requirements. |
| `site:gov.uk IEP Class 800 801 technical data dimensions` | UK DfT | Officially published dimensions and performance data, if available. |
| `Department for Transport IEP Class 800 801 maintenance contract 27.5 years` | UK DfT | Contract and programme chronology, procurement details and scope. |
| `DfT Intercity Express Programme Class 800 accessibility PRM TSI` | UK DfT | Accessibility requirements and verified passenger provisions. |

## Search priority 5 — specialist railway publications

| Exact search keywords | Target | Expected information |
|---|---|---|
| `"Class 800 Azuma underframe equipment" "Railway Gazette"` | Railway Gazette International | Commissioning/technical coverage, fleet configurations and engineering context. |
| `"Class 800 traction system" "Rail Engineer"` | Rail Engineer | Traction, maintenance and underframe system articles with engineering detail. |
| `"Class 800 bogie" "Rail Engineer"` | Rail Engineer | Bogie design, maintenance and operating data. |
| `"Class 800 MTU generator unit" railway engineering` | Railway Gazette / Rail Engineer | Independent corroboration of installed engine and generator arrangements. |

## Secondary discovery and cross-check

| Exact search keywords | Target | Intended use and limitation |
|---|---|---|
| `British Rail Class 800 dimensions wheel diameter bogie` | Wikipedia | Discover likely terminology, model variants and references; verify every engineering fact against primary sources. |
| `British Rail Class 801 formations Class 800 generator units` | Wikipedia | Cross-check class/formation names and locate cited primary references; not a source of final simulator parameters. |
| `Intercity Express Programme Class 800 order numbers train lengths` | Wikipedia / reference lists | Find source leads for historical order tables; reconcile only after authoritative documents are found. |

## Research workflow when authorized

1. Save search dates and exact URLs for every source; distinguish current official facts from historical project claims.
2. Prefer technical drawings, data sheets and dated operator seat plans over press coverage.
3. Capture document title, revision/date, page number and the exact passage/table for every numeric parameter.
4. Reconcile Class 800/801/802 and formation-specific differences before updating `train_parameters.json`.
5. Record whether dimensions refer to a bare engine, PowerPack, car, coupled train or operating formation.
6. Do not copy third-party imagery into the project unless rights and attribution are verified.
