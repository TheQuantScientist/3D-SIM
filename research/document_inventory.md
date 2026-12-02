# Document inventory

Source set reviewed: all five PDFs in `docs/`, the repository `README.md`, and all four WebP images in `images/`. PDF page references below mean the page number in the supplied PDF file. Where a PDF also prints its own page number, both are stated.

## `Develop_of_class_800_801.pdf`

- **Title:** “Development of Class 800/801 High-speed Rolling Stock for UK Intercity Express Programme”
- **Source:** Hitachi Review, Vol. 63, No. 10 (2014), pp. 646–654 as printed in the article. The PDF metadata was created in March 2015; the issue/year printed on the article is treated as the publication date.
- **Pages:** 9 PDF pages.
- **Publication date:** 2014 (issue year printed in the document; exact issue month is not stated in the supplied PDF).
- **Purpose:** Engineering overview of the Class 800 bi-mode and Class 801 electric IEP train, with design rationale, principal specifications, train formation, traction and auxiliary power, train control and safety systems, generator units, and crashworthiness.
- **Information categories:** 2014 project status and routes; train formations; five-car coach lengths and interior fittings; seating capacities; gauge, speed, acceleration, braking and gradient; carbody and bogies; TCMS, passenger information and communications; traction/APS architecture; safety systems; MTU generator unit; crash scenarios and crash tests; 14 labelled figures.
- **Simulator importance:** **10/10**
- **Reason:** Primary engineering source for architecture, named subsystems, system relationships, formation, representative dimensions and performance. It is an early-development article, so its projected dates and configurations must not be presented as current service facts.

## `32310481_Rail_spec_12V1600_St3b.pdf`

- **Title:** “Diesel Engine 12V 1600 for railcar applications — EU Stage IIIB”
- **Source:** MTU / Rolls-Royce Power Systems, document no. 32310481; the footer shows edition `01/19` and `2019-08`.
- **Pages:** 2 PDF pages.
- **Publication date:** 2019 (edition and footer date; exact issue date is not stated).
- **Purpose:** Product data sheet for the 12V 1600 rail diesel engine family, including R70/R70L/R80/R80L output variants and equipment options.
- **Information categories:** Approximate engine dimensions and dry mass; bore, stroke, configuration and displacement; fuel specification; rated power and speed; peak torque and speed; fuel-consumption values; emissions designation; standard/optional equipment; reference operating conditions; engine drawing and product image.
- **Simulator importance:** **9/10**
- **Reason:** Primary source for the engine family explicitly connected to the Class 800/801 generator unit by the other supplied documents. It describes the bare engine family, not the complete train-installed generator unit; do not treat optional equipment as fitted.

## `LNER2710_Azuma_Seat_Maps_Update_V3.pdf`

- **Title:** “Azuma Coach Layouts — 5, 9 and 10 coach trains”
- **Source:** LNER passenger-information seat-map leaflet (LNER branding and `LNER.co.uk` references). No external author or explicit issue date is printed. PDF creation/modification metadata is 27 August 2024.
- **Pages:** 19 PDF pages.
- **Publication date:** Not printed; metadata indicates the PDF was produced/updated on 27 August 2024, which is not independently confirmed as a publication date.
- **Purpose:** Passenger guide and seat diagrams for LNER Azuma 5-, 9- and 10-coach services.
- **Information categories:** Coach lettering; numbered seat plans; first/standard class; wheelchair and companion places; priority and restricted-view seats; toilets, crew-only areas, luggage racks, bike storage and café bar; seat-reservation colours; accessibility, luggage, pushchair and bicycle guidance; short-platform and train-splitting guidance.
- **Simulator importance:** **8/10**
- **Reason:** Best supplied reference for passenger-facing interior layout and accessibility/facility locations. It is not a mechanical/structural drawing and does not provide dimensions or technical specifications.

## `Table-1-Hitachi-800-802-orders-V3-Avenir.pdf`

- **Title:** “Table 1: Inter City Express classes 800, 801 and 802”
- **Source:** A one-page tabulation whose original author/publisher is not identified in the PDF. PDF metadata records 16 October 2017.
- **Pages:** 1 PDF page.
- **Publication date:** 16 October 2017 (PDF metadata; not printed as a publication date).
- **Purpose:** Compare ordered IEP train variants by operator, owner, train length, number ordered, train count, mode, electric/diesel power, approximate tare mass and power-to-weight ratio.
- **Information categories:** Classes 800/801/802; GWR/VTEC/TransPennine Express/Hull Trains; leasing owners; five-/nine-car configurations; order counts; power and mass estimates; footnotes explaining calculation basis and assumptions.
- **Simulator importance:** **7/10**
- **Reason:** Useful for variant differences and sourced aggregate train ratings, but it is a dated secondary table with estimates, assumptions and unresolved `#` values for some Class 802 data.

## `Karte_England_MTU-Bahnprojekte_EN_2018_lay2.pdf`

- **Title:** “MTU Rail Power for the UK & Ireland”
- **Source:** MTU / Rolls-Royce Power Systems rail portfolio map and vehicle/project brochure. Page 1 says “As of 09/2018.”
- **Pages:** 2 PDF pages.
- **Publication date:** September 2018 (map status stated as of 09/2018).
- **Purpose:** Show MTU rail projects, operators and routes in the British Isles and provide examples of MTU equipment used in rail classes.
- **Information categories:** Operator/route map; fleet-context claim for MTU engines and PowerPacks; class 800/801 and class 802/AT300 engine/PowerPack ratings; other rail classes and equipment; product-range context.
- **Simulator importance:** **5/10**
- **Reason:** Corroborates the MTU 12V 1600 R80L connection and gives railway context, but contains no Class 800/801 installation drawing or detailed train engineering.

## `README.md`

- **Title:** `3D-SIM`
- **Source:** Repository root; the file contains only the heading `# 3D-SIM`.
- **Pages:** 1 line; not paginated.
- **Publication date:** Not stated.
- **Purpose:** Repository title/placeholder.
- **Information categories:** Project name only.
- **Simulator importance:** **1/10**
- **Reason:** Supplies no Azuma engineering, operational or visual facts.

## Images

| Filename | Source/date | Visual content | Simulator reference value |
|---|---|---|---:|
| `Azuma_train_1.webp` | No embedded attribution/date metadata | Exterior three-quarter view of an LNER-liveried Azuma on an electrified railway | 7/10 |
| `Azuma_train_2.webp` | No embedded attribution/date metadata | Close front three-quarter exterior view at a station | 8/10 |
| `Azuma_train_3.webp` | No embedded attribution/date metadata | Passenger saloon interior | 6/10 |
| `Azuma_train_4.webp` | Visible Alamy watermark; no embedded date metadata | Side view of a leading cab and adjacent coach in a depot/station setting | 8/10 |

Image assessments are limited by the low native resolution (218–302 pixels wide); none is a dimensioned engineering reference.
