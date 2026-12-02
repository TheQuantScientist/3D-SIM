# Azuma · Class 801 Interactive Product Demo

An interactive 3D product demo of the Hitachi **Class 801 "Azuma"** (LNER, East Coast Main Line), built to replace a static slide deck in customer meetings. A 5-car Azuma runs through a UK railway setting with real dynamics. You can explore its exterior, formation, systems and devices, watch simulated monitoring signals, inject faults, and follow it from station to station.

- **One offline file.** `dist/azuma-demo.html` (~870 KB) opens directly from disk, with no server and no network.
- **Traceable content.** Every fact carries a source id (S1-S8) and a confidence badge: *Confirmed*, *Inferred*, *Demo value* or *From brief*. See [`KNOWLEDGE.md`](KNOWLEDGE.md).
- **One model drives everything.** A physics model built on the published specifications moves the train and feeds every gauge, the energy meter and all monitoring signals, so nothing on screen can disagree with the motion.

## Run it

```bash
npm install          # three.js, esbuild, fonts, playwright (for screenshots/tests)
npm run build        # -> dist/azuma-demo.html (+ dist/azuma-data.json)
open dist/azuma-demo.html   # or double-click it
```

| command | what it does |
|---|---|
| `npm run dev` | rebuilds on every change under `src/` and serves http://localhost:5173 |
| `npm test` | headless checks of the physics model against the Hitachi spec (acceleration, braking, top speed, stopping accuracy) |
| `npm run shot -- out.png` | screenshot of the built page (headless Chromium); `--plan plan.json` for several states |

URL options: `?notour` (skip the auto tour), `?tier=0|1|2` (force a quality tier), `?snap` (no camera easing, for captures).

## Presenting

The page starts in **presentation tour** mode, a narrated walk through about 3 minutes:
1. Hero shot and introduction
2. Departure
3. Traction
4. Exploded formation
5. Coach D close-up
6. Pantograph and 25 kV supply
7. Brakes
8. Doors
9. Door devices
10. Hot axle-box alert
11. Overhead-line loss with the generator unit taking over
12. Arrival at Peterborough

Any click, drag, wheel or key hands control to the presenter. After 90 s without input the tour resumes. Press **T** to restart it.

| mode | what it shows |
|---|---|
| **Overview** | key figures, live telemetry, formation, how to read the badges |
| **Vehicles** | formation diagram (coach letter, type code, vehicle id, status); exploded view; per-car details and facilities |
| **Systems** | 13 systems (the 7 from the brief plus 6 from the materials); selecting one highlights its equipment in 3D, moves the camera there and lists sourced facts |
| **Devices** | 202 device instances, each with a 3D model on or inside the train, filterable by car and category, with hotspots, live values, position hints and confidence. The body opens as a cutaway: the camera-side wall is sliced away (kept as a faint ghost) to show the interior (an indicative seat layout (243 seats modelled vs 315 in the S1 design: rows, pitch, tables and first-class colour are inferred; red standard seats from h2.jpg), tables, racks, partitions with glass gangway doors, toilets, kitchen and café bar, driver's desk) |
| **Monitoring** | vehicle health tiles, key signals, trend, alert feed, and 5 fault scenarios (HVAC, hot axle, door obstruction, network ring, overhead-line loss) |
| **Stations** | next stop and ETA, schematic ECML map, station facts from the materials, "place train at…" |
| **Specs** | full specification table with sources, source register, confidence legend, key assumptions |

**Simulation dock:**
- Play/pause, Stop/Resume (service brake to a stand), E-brake/reset, and skip to the next station approach
- Speedometer, traction/regen/friction effort, power and energy
- Auto or manual driving (master controller slider)
- Journey time-warp (1×-60×), applied only in the cruise: arrivals and departures always run in real time
- Camera views

**Seeing and hearing the speed:**
- All camera views look at the train's **left** side, where UK platforms and the lineside are (left-hand running). The sun lights that side.
- Close-range lineside detail streams past on that side: a cable trough jointed every metre, a post-and-wire fence (posts every 3 m), scrub, green signals, and a road overbridge every 1.8 km.
- **Quarter-mile posts** stand at their real distances from King's Cross. The dock shows the same absolute position, for example "Milepost 75½ · 121.5 km from KGX · 1.4 km to Peterborough". The posts are hidden while the journey is time-warped, so they never flicker past.
- The camera lags slightly under acceleration and runs ahead under braking, with a faint ride vibration that grows with speed.
- **Sound** (procedural, no audio files): rolling and wind noise rise with speed, traction-motor whine follows speed and effort, plus the door alarm. It starts on the first click; the speaker button or **M** mutes it.

**Keys:**

| key | action |
|---|---|
| `1`-`9`, `0` | camera views (`0` = low, wide Speed view) |
| `Space` | pause |
| `S` | stop / resume |
| `E` | emergency brake |
| `N` | next station |
| `X` | cutaway (open the body: interior and devices) |
| `F` | fullscreen |
| `M` | sound on/off |
| `Esc` | reset |

## Project structure

```
src/
  main.js              boot, frame loop, quality tiers, system highlighting, x-ray
  data/                the normalized data layer (every record has src + conf)
    sources.js         source register S1-S8 and confidence levels
    train.js           identity, specs (with sources), geometry, the 5 vehicles
    systems.js         13 systems with sourced facts and monitoring relevance
    devices.js         device types + generator for the 202 placed device instances
    stations.js        ECML stations, context places, route
  sim/
    dynamics.js        longitudinal physics + journey/door state machine (single source of truth)
    monitor.js         demo monitoring signals, thresholds, alerts, fault scenarios
  three/
    stage.js           renderer, physical sky + PMREM, sun shadows, post, UI-aware framing
    train.js           the Azuma: lofted body, bogies, pantograph, roof/underframe equipment, gangways
    livery.js          the LNER livery as a per-pixel shader in car-local coordinates + text atlas
    world.js           track, ballast, OLE (twin-track cantilevers), fields, trees, station model
    camera.js          camera presets, orbit/zoom rig, trackside camera
  ui/
    app.js             layout, panels per mode, live bindings, hotspots, input, toasts
    tour.js            the presentation tour script
    routemap.js        schematic ECML map (SVG)
    icons.js, style.css
  kit/warm.js          shader warm-up (from the Teardown skill kit, MIT)
scripts/               build.mjs, dev.mjs, shot.mjs
tests/                 dynamics.test.mjs
materials/             source documents, images and the saved Wikipedia page (inputs)
KNOWLEDGE.md           extracted knowledge, confirmed vs inferred, measurement method
```

## How it was built

The build followed the Teardown skill's approach for interactive machine simulators:
- **Start from references.** The nose profile, door, window and pantograph positions and bogie spacing were traced from the side elevation (`materials/images/h4.png`), then checked frame by frame against the photographs (`h1.jpg`, `h3.jpg`).
- **Real numbers, one source.** Spec-table values drive one dynamics model, and everything on screen reads it.
- **The part doing the work opens up.** Systems light up, the body can be x-rayed, and the formation can be exploded.
- **Shader warm-up and quality tiers** keep the first frame smooth and step quality down on slower GPUs.

The train is code-built geometry, not a CAD import. The body is one lofted surface: a measured cross-section swept along the traced side profile, rounded in plan at the nose. The livery is computed per pixel, so its edges stay sharp at any zoom.

## Data sources

| id | source |
|---|---|
| S1 | Hitachi Review 2014, *Development of Class 800/801 High-speed Rolling Stock for UK IEP* |
| S2 | Wikipedia, *British Rail Class 801* (saved copy in `materials/wiki`) |
| S3 | LNER Azuma coach layouts (seat maps) |
| S4 | Table 1, Inter City Express classes 800/801/802 |
| S5 | MTU 12V 1600 rail engine spec sheet |
| S6 | MTU UK & Ireland rail map |
| S7 | Repository photographs and side elevations |
| S8 | The project brief |

`dist/azuma-data.json` holds the full normalized data layer generated at build time.

## Assumptions and inferred details (summary)

- **Inferred geometry:** body height (~3.62 m), wheel diameter, wheelbase and the exact livery geometry were scaled from the elevation and photos.
- **Inferred physics:** running resistance, rotating mass, regen limits and the jerk limit.
- **Brief items:** the vehicle ids 852001-852005 and their mapping to coaches A-E come from the brief and are not in the materials. The same goes for the device types Switch, Controller, Door Access Device and Door Egress Device; what they are and where they sit is our interpretation.
- **Inferred layout:** generator unit under coach C, trailing pantograph raised, coach E leading.
- **Demo values:** all monitoring values, thresholds and fault scenarios, passenger counts, and the stopping pattern.
- **Inferred stations:** CRS codes, distances and map positions. One generic station model is renamed for each stop, so station architecture is not modelled.
- **Simplified route:** the line is straight and level with a single line speed (201 km/h); real curves, gradients and speed limits are not modelled.

## Verification so far

- `npm test` passes all physics checks against S1.
- A headless smoke test stepped through every tour step, every mode and all 13 systems with no runtime errors.
- Rendering was reviewed from screenshots taken in headless Chromium with a **software** WebGL renderer. **Frame rate on real GPUs has not been measured yet**; check it on the presentation laptop. The page steps itself down through three quality tiers if frames are slow, or you can force `?tier=1` or `?tier=2`.

## Future improvements

- Replace the code-built body with a CAD-derived glTF (Hitachi data) and keep the same data and tagging layer.
- Add the 9-car Class 801/2 formation (data already in S1/S2) and a 10-car coupled pair.
- Real ECML geometry: curves, gradients, line-speed profile, neutral sections, tunnels and bridges; station-specific models for KGX, York, Newcastle and Edinburgh.
- Connect the monitoring layer to live or replayed data (WebSocket/MQTT) from the real monitoring platform; signal names are already per device in `monitor.js`.
- Interior walk-through of the saloon (red seats, `h2.jpg`), cab and catering areas.
- A recorded film of the tour (Teardown's frame-capture pipeline) for use where live 3D isn't possible.
- Accessibility pass (keyboard focus states, reduced-motion mode) and localisation.
