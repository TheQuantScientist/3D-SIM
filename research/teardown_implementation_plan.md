# Azuma Teardown Simulator — Implementation Plan

## 1. Evidence contract

The only numeric engineering inputs are `azuma_model_database.json` and `simulation_parameters.json`. The supporting Markdown files explain evidence limits and source conflicts; they are not alternate runtime databases. No web research or unsourced specifications will be added.

The scene must distinguish:

- **Sourced dimensions/ratings:** e.g. the illustrated Hitachi five-car coach lengths, 1,435 mm track gauge, 201 km/h operating speed, 0.70 m/s² acceleration, 1.0/1.2 m/s² deceleration, and MTU R80L reference ratings.
- **Calculated values:** e.g. 125,700 mm sum of the five printed car lengths, explicitly excluding coupler gaps.
- **Visual/schematic geometry:** body cross-section, roof/equipment coordinates, 9-car car lengths, pantograph mechanism dimensions, bogie component geometry and interior placement. These are not verified dimensions and will be identified as schematic/visual estimates.
- **Unknown runtime values:** wheel diameter, engine idle speed, generator electrical output, transformer rating, fuel capacity, exhaust temperature and boost pressure remain unknown; UI must show “not supplied” rather than inventing a gauge value.
- **Source conflicts:** 700 kW is the selected R80L engine rating; MTU's unexplained `560/700 kW` PowerPack notation remains contextual. Order-table train-level power and tare-mass values remain dated/approximate and variant-specific. Class 801 must not be presented as routine Class 800-style bi-mode.

The supplied photos guide visual proportions and colour only. The low-resolution Alamy-watermarked side photo will not be embedded as a texture or redistributed. LNER lettering will be plain text, not a copied logo asset.

## 2. Delivery architecture

Implement the framework's shared/live/film split at repository root:

```text
azuma-shared/
  data.js                 Bundled canonical JSON data; no duplicate specifications
  state.js                Pure master train-state calculation and guards
  train.js                Formation, coach, exterior, passenger and running-gear geometry
  powerpack.js            Schematic 12V1600/GU geometry and animation
  stage.js                Light studio, camera, cutaway and quality settings
  console.js              Responsive engineering panels, controls and annotations
  film.js                 Pure timeline-to-state/camera/cursor functions
  live.js                 Live controls, tour handoff, orbit and quality tiers
  score.py                Timeline-driven procedural score
azuma-live/main.js        Live entry point
azuma-film/main.js        Deterministic capture entry point
azuma-film/timeline.json  Single timing source for film and score
```

Build with the supplied Teardown `sims/build.mjs` and kit imports (`teardown-kit/runtime.js`). The outputs are standalone offline HTML under `teardown-out/dist/`. Keep generated renders and sheets in `teardown-out/`; do not add dependencies or copy the Teardown framework into this repository.

### Single-state model

The `createInitialState`, `advanceState` and `withControls` functions own the operational state. They accept formation, class/mode, controls, elapsed time and user selections; the resulting state carries speed, acceleration, brake state, engine/crank state, generator/traction indicators, wheel presentation angle, pantograph position, door state, coach visibility and displayed readings. Three.js poses, panels, charts, power packets and film frames consume this result; none has an independent animation clock.

Use the sourced train-level acceleration/deceleration bounds and selected variant data. Do not solve tractive effort, braking force, axle load, generator output, fuel flow, wheel rpm or thermal/boost values without the missing curves/dimensions. Any visual-only mapping (such as wheel spin without a sourced wheel diameter) must carry an “illustrative” label and must not be shown as an engineering measurement.

The MTU cutaway may animate a 150 mm-stroke piston travel and a crank phase derived from the displayed engine speed. Since connecting-rod length, bank angle, firing order and valve timing are absent, do not imply those are verified; use an explicitly schematic V layout and a conceptual four-stroke cycle. Do not show numeric exhaust-temperature, boost-pressure or idle-RPM readings.

## 3. Subsystem dependency graph

```mermaid
flowchart LR
  DB[azuma_model_database.json] --> State[Master operational state]
  SP[simulation_parameters.json] --> State
  Docs[dimensions / powertrain / traction / bogies / coaches] --> Labels[Evidence labels and limits]
  State --> Kinematics[Speed, control, crank and pose outputs]
  Kinematics --> Exterior[Train, doors, pantograph, bogies]
  Kinematics --> Interior[Coach cutaways and facilities]
  Kinematics --> GU[Engine, generator and cooling cutaway]
  Kinematics --> Traction[Electric/diesel power-flow paths]
  Kinematics --> Cab[Driver controls and dashboard]
  Kinematics --> Panels[All live readouts and charts]
  State --> Film[Pure film render at time t]
  Timeline[azuma-film/timeline.json] --> Film
  Timeline --> Score[score.py]
  Film --> Capture[60 fps frame capture]
  Score --> Capture
  Exterior --> Scene[Shared 3D scene and camera]
  Interior --> Scene
  GU --> Scene
  Traction --> Scene
  Cab --> Scene
  Labels --> Panels
  Scene --> Live[azuma-live]
  Scene --> FilmEntry[azuma-film]
```

## 4. Mode implementation sequence

1. **Foundation:** Load the two JSON sources; implement unit-aware property access, source/confidence tooltips, formation selection, pure state calculation, responsive stage and deterministic `render(t)`.
2. **Exterior / formation:** Sourced 5-car sequence and lengths; 9-car design sequence with conspicuous “schematic / lengths not supplied” label; LNER 5/9/10 coach-letter formation explorer as a separate passenger-map configuration. Add camera presets, coach isolation/hide, selection and simple open/closed doors.
3. **Passenger interior:** Instanced seat geometry and schematic first/standard layouts; map-sourced accessibility, toilet, luggage, bike and café zones. Add roof-off, longitudinal/cross-section cuts, seat/facility highlights and walkthrough/top-down/aisle cameras. Do not claim seat placement is dimensioned.
4. **Powerpack / traction:** Build the highest-detail procedural GU: 12-cylinder schematic block, 122 mm bore/150 mm stroke labels, crank, pistons, turbo/intake/exhaust, generator, radiator and SCR. Add solid/glass/section/X-ray/exploded views and interactive subsystem isolation. Visualize sourced electric/diesel power paths and APS, keeping transformer, generator and detailed circuit ratings unknown.
5. **Bogie / pantograph / cab / maintenance:** Schematic bolsterless motor and inner-frame trailer bogies on 1,435 mm track gauge; no fabricated wheel dimensions/load readout. Pantograph is a schematic articulation on a P-coded vehicle; show mode and contact states without claiming count or roof coordinates. Build a representative cab (exact desk layout unavailable) with the shared controls. Maintenance view isolates body, roof, interior, GU, electrical equipment, bogies and suspension with evidence labels.
6. **Tour / film / score:** 240-second, 10-beat tour; any visitor input hands control over, 25 seconds idle returns to tour. `film.js` evaluates the same state and scene from timeline time; score events read that timeline. Capture 60 fps at 1920×1080.

## 5. Asset generation plan

Generate geometry in code and use instancing for seats, windows, lights, wheelsets and repeated coach details. Use low-poly/PBR-style painted metal, glass and rubber materials, rounded procedural nose panels, doors, gangways, wheelsets, bolsterless frames, cab surfaces, seats and engineering callouts. Use the actual source coach lengths on the documented five-car model and track gauge for track layout. Apply only the approximate silver/white, dark glazing, red accents and yellow cab face visible in the supplied images.

Interior and equipment positions are symbolic layouts derived from the source coach diagrams and equipment descriptions; use dashed outlines, translucency and “schematic location” labels when the real location is not stated. Do not embed the supplied photos: they are small reference images, and the side image has an Alamy watermark with no licence data in the repository. No third-party textures, external web assets or copied manufacturer logos.

Use three quality tiers (full studio/AO; reduced shadow/post; integrated-GPU low-cost), warm shaders before the first live frame, and keep repeated geometry instanced. Avoid large textures and external models so the offline HTML stays within the Teardown skill's 1 MB target where practical.

## 6. Timeline storyboard — 240 seconds

Each beat holds long enough to read. Camera moves, cursor positions, panel state and the score all use this one timeline.

| Time | Beat | Visual / interaction |
|---:|---|---|
| 0–24 s | 1. Train overview | Hero front to side orbit; reveal 5-car consist, gauge and livery; start one shared state and demonstrate lights/doors. |
| 24–48 s | 2. Formation layout | Pull to aerial; highlight each 2014 Hitachi 5-car code, then show the 9-car schematic and clearly distinguish LNER coach letters. |
| 48–72 s | 3. Passenger facilities | Remove one coach roof; isolate seats, accessible spaces, toilets, luggage/bikes and café zones; walkthrough to top-down layout. |
| 72–96 s | 4. MTU PowerPack | Move underframe; isolate GU, open glass/section view, animate sourced-stroke piston/crank illustration and flow through cooling/intake/exhaust/SCR. |
| 96–120 s | 5. Traction chain | Show electric and diesel paths in sequence; animate packets to traction motors and APS; label ratings versus unknown electrical outputs. |
| 120–144 s | 6. Bogies | Trackside low view; isolate motor and inner-frame trailer bogies; show schematic wheel/brake/suspension motion and exact track gauge. |
| 144–168 s | 7. Pantograph | Roof inspection; raise/lower/contact states; show catenary-to-transformer-to-converter path and mark unknown count/location/rating. |
| 168–192 s | 8. Driver cab | Driver-eye and panel close-up; use throttle/brake/mode controls and show the same state in the dashboard and exterior motion. |
| 192–216 s | 9. Maintenance | Exploded coach/body/roof/GU/electrical/bogie view; isolate components and annotate access/position data as schematic where unsourced. |
| 216–240 s | 10. Summary | Reassemble to hero view; recap formation, passenger capacity, two energy sources and explicit unknowns; visitor control invitation. |

## 7. Interaction and live-panel requirements

- Exterior: 5/9-car selection; Hero Front, Hero Side, Roof Inspection, Trackside Fly-by, Aerial, Driver Eye and Bogie Inspection views; movement, lights, doors and pantograph control.
- Formation: select each coach, inspect role/dimensions/capacity/facilities, hide/isolate/focus, cross-section view.
- Interior: first/standard examples, accessible/toilet/café/luggage areas, roof removal, longitudinal/cross-sectional cut, seat highlighting, aisle/walkthrough/top-down cameras.
- Powerpack: subsystem toggles (crank, pistons, cylinder bank, turbo, generator, cooling), solid/glass/section/X-ray/exploded modes, gauges sourced from known ratings and explicit unknowns.
- Traction: electric/diesel/Class 801 auxiliary state; animated paths, directional arrows and state-driven charts.
- Bogie: representative motor/trailer types; illustrative wheel/brake/suspension poses with no unsupported numeric readouts.
- Cab: Driver Seat, Panel Closeup, Standing and Rear views; throttle, brake, pantograph, light, door and mode controls.
- Maintenance: exploded hierarchy and component isolation; short, source-backed explanations/tooltips.
- Panels (Overview, Performance, Powertrain, Traction, Bogies, Facilities, Maintenance) read the same derived state and canonical JSON, with source/confidence on engineering facts.
- User pointer/keyboard/orbit/control interaction stops the automatic tour; 25 seconds without input resumes it.

## 8. Validation and review loop

1. Check both JSON imports and source-backed property paths; unit-test the pure state bounds, mode guards, unknown-value handling and deterministic film sampling.
2. Build both offline pages with the supplied `sims/build.mjs`; check output size, no missing assets and that the live/film entries share the same scene/state modules.
3. Capture the full timeline's beat sheet and 1920×1080 stills. Read every beat for pose/camera framing, cutaway clarity, clipping, label contrast/phone legibility, panel/state agreement and unsupported-spec language.
4. Review close-ups of the nose, doors, passenger cutaway, GU, bogie, pantograph and cab; fix geometry/collision/composition issues, rebuild and recapture until the sheet has no major defects.
5. Render the silent 60 fps film, create the procedural score from `timeline.json`, mux if `ffmpeg` is available, then inspect the final encoded sheet. If runtime tooling is unavailable, report the exact missing tool and retain the working offline simulator and score source rather than claiming video completion.

## 9. Known acceptance limits

The supplied research cannot support a fully dimensioned or maintenance-certified train replica. This implementation is an evidence-labelled educational engineering demonstrator: accurate where sourced, illustrative where geometry is absent, and explicit where a specification is unknown. A visually polished page does not convert an estimate into a verified dimension.

## 10. Implementation and review status

- Implemented the shared data/state, train and powerpack geometry, stage, console, live tour and film entry points under the planned three-folder architecture.
- Both offline pages build successfully at approximately 864 KB (live) and 870 KB (film), below the 1 MB target.
- The ten-beat, 240-second timeline and score use the same timeline; the WAV is 48 kHz stereo, mastered to -14 LUFS with true peak below -2 dBFS.
- The powerpack now reads the sourced 122 mm bore and 150 mm stroke from the master database; browser inspection confirmed 150 mm peak-to-peak travel for the representative animated piston.
- Captured and reviewed all ten timeline beats on an Intel UHD 630 / Direct3D 11 renderer. The review found and fixed an undefined bogie-cylinder helper, camera framing defects, and the pantograph beat inheriting the wrong selected coach. The latest review shows the bogie, pantograph, passenger cutaway, powerpack and formation views.
- Reloaded the live page without JavaScript errors and exercised the Class 801 / Diesel selector; it reports the auxiliary/emergency-only provision and explicitly does not model routine diesel traction.
- The final 240-second capture contains 14,400 H.264 frames at 1920×1080 and 60 fps; AAC-LC stereo audio at 48 kHz is muxed from the same 240-second score. `ffprobe` verified the encoded duration, resolution, frame rate and audio stream. The ten-beat sheet generated from the encoded video was reviewed after the final render. Capture used the balanced tier on the Intel UHD renderer (bloom and shadows retained; GTAO disabled for throughput); the live page still offers the full tier.
- Rebuilt both offline pages after making the right-side source citation panel-specific. Powertrain readouts now cite the engine specification rather than the coach-layout source, with the sourced 122 mm bore and 150 mm stroke visible; the flow-chain panel is reserved for Overview and Traction so it cannot crowd out subsystem evidence. The final beat-sheet review showed all ten timeline states with readable, relevant source and confidence labels.
- The simulation remains an evidence-labelled visual demonstrator, not a maintenance-certified model: unavailable coach sections, pantograph placement, wheel dimensions, generator output, detailed engine geometry and other unsourced values remain schematic or explicitly unknown.
