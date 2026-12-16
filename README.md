# Azuma · Class 801 Interactive Product Demo

An interactive 3D demo of the Hitachi **Class 801/1 Azuma** for LNER on the East Coast Main Line. The five-car train can be explored from the outside and inside, with views of its formation, systems, monitoring display and station journey.

- **One standalone page.** [`dist/azuma-demo.html`](dist/azuma-demo.html) is about 970 KB and can be opened directly in a modern browser with WebGL.
- **Traceable information.** The Specs view shows source IDs and confidence badges, including Confirmed, Inferred, Demo Value and From Brief.
- **Live simulation.** The train motion and live readouts are driven by the simulation. Monitoring values are simulated for demonstration; they are not live train data.
- **Walkthrough.** Enter passenger coaches or either cab, move through the interior, and inspect details such as the pantograph.
- **Azuma visual details.** The walkthrough integration adds sculpted red passenger seats, a white body with a red window band, detailed cab interiors and a reworked pantograph assembly.

## Run the demo

Open `dist/azuma-demo.html` directly in a browser. No server or package installation is needed to view the existing standalone page.

To re-apply the walkthrough integration after changing its source files, run this from the repository root:

```powershell
node src\ui\build-train-walkthrough.mjs
```

This script updates the walkthrough inside the existing HTML. It does **not** rebuild the complete application from source, so `dist/azuma-demo.html` must already exist.

## Explore and present

The page opens with an overview of a five-car Class 801/1 set. The formation shows coaches A–E and vehicle IDs; the journey display follows the ECML route from King's Cross toward Edinburgh.

| area | what it shows |
|---|---|
| **Overview** | Train identity, key figures, formation, source/confidence legend and live simulation values |
| **Vehicles** | Coach formation and vehicle-focused views |
| **Systems** | Train systems and related equipment |
| **Monitoring** | Simulated health signals and alerts |
| **Stations** | ECML stops and journey position |
| **Specs** | Technical figures, source IDs and confidence information |
| **Walk** | Coach and cab walkthrough |

The camera presets include Hero, Side, Front, Top, Follow, Trackside, Cab, Bogie, Pantograph, Speed, Interior and Cutaway. In the walkthrough, drag to look around and use `W`, `A`, `S`, `D` to move. The pantograph view gives a close inspection of the roof assembly.

The simulation dock includes:

- Play/pause, stop/resume, emergency brake and next-station controls.
- Speed, acceleration, traction/braking effort, power and energy readouts.
- Auto and manual driving controls.
- Journey time-warp controls for cruise sections.
- Camera controls and cutaway view.

The presentation-tour button starts or stops the guided presentation. The route display names King's Cross, Peterborough, York, Darlington, Newcastle and Edinburgh.

| key | action |
|---|---|
| `Space` | Play/pause |
| `S` | Stop/resume |
| `E` | Emergency brake |
| `N` | Next station |
| `X` | Toggle cutaway |
| `F` | Fullscreen |
| `M` | Sound on/off |
| `W`, `A`, `S`, `D` | Move in the coach/cab walkthrough |
| `←`, `→` | Change coach while walking |
| `Esc` | Exit the walkthrough |

## 3D model and references

The train is assembled as code-built Three.js geometry rather than imported manufacturer CAD. The standalone page shows a five-car train with exterior, formation, saloon, cabs and roof equipment. The walkthrough enhancement specifically:

- Applies the requested white upper/lower body with a red band through the window line.
- Rebuilds the passenger seat upholstery in red with shaped cushions, backrests, headrests, armrests and mounting feet.
- Adds cab glazing, desk surfaces, screens, controls and interior panels to both driving ends.
- Replaces the simplified pantograph with an open chassis, ribbed insulators, articulated arms, stabilizer links, actuator, springs and collector head. Its original material palette is retained.

Visual references are stored under `materials/images/`, including the seat references in `materials/images/seat/` and pantograph references in `materials/images/pantograph/`. These support appearance and shape, but are not dimensioned engineering drawings.

## Engineering data and assumptions

The working research files are in `materials/research/`. The most relevant runtime data files are:

- `azuma_model_database.json` — consolidated properties and source/confidence metadata.
- `simulation_parameters.json` — parameters used by the shared simulation state.

The repository also includes the supplied source documents:

| file | use |
|---|---|
| `materials/docs/Develop_of_class_800_801.pdf` | Hitachi engineering overview of the Class 800/801 |
| `materials/docs/LNER2710_Azuma_Seat_Maps_Update_V3.pdf` | Passenger layouts and facilities |
| `materials/docs/32310481_Rail_spec_12V1600_St3b.pdf` | MTU 12V 1600 rail-engine family |
| `materials/docs/Table-1-Hitachi-800-802-orders-V3-Avenir.pdf` | Dated secondary comparison of IEP variants |
| `materials/docs/Karte_England_MTU-Bahnprojekte_EN_2018_lay2.pdf` | MTU rail project and fleet context |

Not every visual detail has a confirmed dimension in these materials. Body and cab shape, seat geometry and roof equipment are visual approximations; missing dimensions and source conflicts are documented in `materials/research/missing_information.md`. In particular, engine-family ratings, train-level power figures and Class 801 auxiliary/emergency provision must not be treated as interchangeable with routine Class 800 bi-mode operation.

## Project structure

```text
dist/
  azuma-demo.html                 # Current standalone demo
src/
  crawl/                          # Data collection and inspection utilities
  film/
    timeline.json                 # 240-second, 10-beat source timeline
    score.py                      # Procedural score source
    main.js                       # Film entrypoint (currently unresolved import)
  live/
    main.js                       # Live entrypoint (currently unresolved import)
  shared/                         # Simulation state, data, train and powerpack modules
  three/                          # Camera and interior modules
  ui/
    app.js                        # UI source
    style.css                     # UI styles
    train-walkthrough.js          # Coach/cab walkthrough and train details
    train-walkthrough.css         # Walkthrough styles
    build-train-walkthrough.mjs   # Integrates the walkthrough into dist HTML
materials/
  docs/                           # Supplied technical and passenger documents
  research/                       # Extracted facts, tables and simulation data
  images/                         # Train and subsystem references
tests/
  interior.test.mjs               # Interior test source (currently not runnable)
```

The standalone HTML is the current runnable artifact. The source tree contains useful model and simulation code, but it is not presently wired into a complete build from source.

## Data and modelling notes

The research material is under `materials/research/`; reference imagery is under `materials/images/`. The HTML presents source IDs and confidence labels alongside technical figures so that sourced values, estimates and demonstration values are not conflated.

The model is a visual engineering demonstrator, not manufacturer CAD. Some dimensions and equipment details are unavailable in the supplied references and are therefore inferred or schematic. The research notes document these gaps. Monitoring values and alerts are illustrative and should not be interpreted as operational data from a real train.

## Build and test status

The existing page was opened in Chromium from disk and loaded without JavaScript page errors. This verifies the standalone artifact, not performance on every GPU.

The repository does not currently have a complete source build/test workflow:

- `package.json` points `build`, `dev` and `shot` at missing files under `scripts/`.
- `npm test` references the missing `tests/dynamics.test.mjs`; the existing interior test also imports a missing `src/data/` module.
- `src/live/main.js` and `src/film/main.js` import `src/azuma-shared/`, which is not present.

For now, use the existing `dist/azuma-demo.html` to run the demo and the walkthrough script above only when updating its injected UI. Do not use the package scripts as full build or test commands until the missing source/build pieces are restored.
