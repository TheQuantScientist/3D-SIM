# MTU 12V 1600 R-Family Exterior GLB Asset Contract

## Status and scope

This contract defines the first CAD/Blender asset boundary for the Azuma simulator. It is a visual integration contract, not an engine manufacturing specification.

- **Asset:** `mtu12v1600_r_family_engine.glb`
- **Identity:** generic MTU 12V 1600 R-family; exact Rxy variant is unconfirmed. Do not label it as an accurate R80L.
- **Scope:** engine exterior and source-labeled engine-mounted parts only.
- **Excluded from the GLB:** crankshaft, pistons and connecting rods (remain schematic/procedural JavaScript); generator, radiator/GU cooling package, external fuel equipment, presentation plinth and other generator-unit components (remain outside the engine GLB).
- **Reference:** see [the engine modeling brief](mtu-12v1600-engine-modeling.md) for the sourced parts list, specifications and missing-information register.

The supplied manual is for generic `12 V 1600 Rxy` and gives approximate dimensions of 1871 x 1228 x 1327 mm. The 2019 rail datasheet gives a different approximate family envelope, 1500 x 1250 x 845 mm, without reconciling the measurement scope or variant. The selected dimensions below are therefore a user-selected blockout envelope, not a verified R80L envelope. Do not average the sources or silently substitute dimensions from the GX0/GX1 stationary-generator brochure.

## Evidence labels

Apply one evidence label to every displayed fact and to the relevant model metadata:

| Label | Meaning | Use in this asset |
|---|---|---|
| `source-stated` | Explicitly stated in a cited document for the identified scope/variant. | Family configuration, named callouts, firing order and direction where the source scope is shown. |
| `approximate` | Explicitly approximate in a source or selected as an approximate modeling target. | The 1871 x 1228 x 1327 mm engine envelope. |
| `inferred` | Derived from a source but not stated as a measurement or fact. | Avoid for displayed engineering values. If required for a visual placement, label it in metadata and do not present it as verified. |
| `schematic` | Geometry, internal construction, placement or detail that is illustrative rather than dimensioned. | Component shapes/locations not supported by dimensioned drawings, plus the retained piston/crank mechanism. |

The current dimensions conflict across sources; mark their confidence as approximate and variant applicability as unresolved. A component name in a manual illustration does not establish its exact dimensions or installation coordinates.

## Coordinate system, units and root transform

### Blender authoring coordinates

- Set Blender scene units to metric, with one Blender unit equal to one metre.
- Author the engine length along Blender `+X`; the chosen convention is from the driving end toward the free end.
- Author width along Blender `Y` and height along Blender `+Z`.
- Use an assembled, neutral pose. Apply object scale before export; do not use scale to hide a unit mismatch.

The driving/free-end convention is a modeling convention. The supplied sources do not define a world coordinate system or a train-installation datum.

### Expected GLB coordinates in Three.js

Three.js and the existing powerpack use `+Y` as vertical, `X` along the engine length and `Z` across the engine width. Export using the Blender glTF 2.0 exporter's axis conversion so that the loaded GLB is `+Y`-up. Do not add a second corrective rotation in JavaScript without first inspecting the exported asset.

After loading and applying the GLB root transform, the selected approximate bounding-box dimensions are:

| Three.js axis | Meaning | Target dimension |
|---|---|---:|
| `X` | Engine length | 1.871 m |
| `Y` | Engine height, positive up | 1.327 m |
| `Z` | Engine width | 1.228 m |

The width-side sign is an asset convention, not a source-defined installation direction. Preserve documented left/right labels from the manual; do not infer them from an unverified export orientation.

### Origin and transforms

- Put the engine root origin at the centre of the footprint on the bottom face of the approximate envelope: `X=0`, `Y=0`, `Z=0` after Three.js loading. This is a scene datum, not a confirmed installation mounting plane.
- Keep the assembled envelope centred in X/Z and above the Y=0 base plane.
- Keep the loaded root transform neutral: position and rotation zero, scale one, unless the eventual integration adapter explicitly supplies a placement transform.
- Keep each separable component under its own parent node. Preserve the assembled local transforms in the GLB; do not bake exploded offsets into the asset.
- No engine installation datum, mount-hole spacing or component pivot dimensions are provided. Do not invent them. Static component origins may be convenient modeling origins; moving pivots must be documented separately when supported by a drawing.

## Object hierarchy and stable IDs

Use one root node and stable, unique part IDs. Names are identifiers, not display copy; do not rely on Blender's automatic `.001` suffixes.

```text
mtu12v1600_r_family_engine
  part__mtu.12v1600.engine.block
  part__mtu.12v1600.engine.bank.a
  part__mtu.12v1600.engine.bank.b
  part__mtu.12v1600.engine.heads
  part__mtu.12v1600.engine.oil_pan
  part__mtu.12v1600.engine.intake
  part__mtu.12v1600.engine.exhaust
  part__mtu.12v1600.engine.egr
  part__mtu.12v1600.engine.charge_air
  part__mtu.12v1600.engine.fuel_filter
  part__mtu.12v1600.engine.oil_filter
  part__mtu.12v1600.engine.thermostat
  part__mtu.12v1600.engine.flywheel_housing
  part__mtu.12v1600.engine.coupling
  part__mtu.12v1600.engine.starter
  part__mtu.12v1600.engine.mounts
```

This is a naming template, not a claim that every optional item is fitted. Include only components supported by the selected exterior references; keep uncertain visual detail `schematic`. Split repeated or side-specific items into distinct IDs, for example `...intermediate_intercooler.01` and `.02`. A component's child meshes inherit its part identity from the parent; do not register every decorative mesh as a separate part.

For each selectable component root:

- Set the Blender custom property `partId` to the exact stable ID.
- Use the matching `part__<stable-id>` node name.
- Export custom properties as glTF node `extras`.
- Verify that the GLB exposes the property as `node.userData.partId` after Three.js `GLTFLoader` loads it. If the property is not preserved, fix the export/mapping; do not silently substitute generated node names.

Only IDs and display metadata belong in an optional part map. Technical values, sources and confidence stay in `azuma_model_database.json` and are accessed through `src/shared/data.js`; do not copy specifications into a second database. Add a mapping file only if the runtime cannot maintain a small engine-specific ID-to-database-path map locally.

## Engine-only boundary

The exterior GLB may contain the engine block, cylinder-bank/head exterior, oil pan, flywheel housing, coupling, starter and source-labeled engine-mounted intake, exhaust, EGR, charge-air, filter, thermostat and mount components. Dimensions and positions for many of these details are absent; their visible shapes and placements must remain explicitly schematic unless independently dimensioned.

Keep the following out of this GLB:

- The procedural crankshaft, pistons and connecting rods, to prevent duplicate animated internals.
- The separate generator, radiator and complete generator-unit/cooling package.
- External fuel tank, presentation base/plinth and other installation components not established as engine-mounted by the selected reference.

The exact composition of the engine exterior must be reviewed against the cited manual and rail datasheet before modeling. A name in a sensor map is not sufficient evidence for a detailed visible mesh.

## Animation and exploded-view compatibility

- The exterior GLB is static in this phase; do not add keyframed or baked animations.
- Keep the current procedural crank/piston mechanism as the sole moving representation. Do not include duplicate animated shafts or pistons in the GLB.
- The future engine adapter must mount the GLB under the same engine assembly used by the procedural internals and pass the existing shared simulation state through the existing scene update path.
- For exploded view, each separable exterior assembly needs a parent group with a stable ID and its neutral assembled transform. Store/calculate explode offsets in Three.js, not in Blender.
- Keep `cutaway` appearance modes independent from exploded transforms. The train's existing `state.exploded` behavior and the powerpack's `cutaway === 'exploded'` branch are distinct legacy paths; this contract does not authorize changing either in this phase.
- No part-specific animation pivot, crank throw or engine bank angle is specified by this contract.

## Materials and offline packaging

- Use portable glTF metallic-roughness PBR materials. Keep color/material naming readable and restrained to match the existing light studio scene.
- Treat any unsourced paint color or surface finish as visual styling, not an authenticated MTU finish.
- Embed image textures in the binary GLB. Do not reference network URLs or external texture files.
- Do not add custom shaders, external decoders or runtime dependencies to this asset.
- Prefer embedding the GLB in the offline HTML when the resulting page remains practical. The Teardown skill targets pages below 1 MB; if embedding exceeds that target, stop and explicitly assess the trade-off before using the builder's external-asset mode. An external GLB requires distributing the asset alongside the HTML and separately verifying `file://` offline loading; do not claim it remains a single-file standalone page.

## Export requirements

- Format: binary glTF 2.0 (`.glb`).
- Export only the engine exterior scope and its intended child nodes.
- Use Blender's glTF axis conversion; the loaded asset must be Y-up in Three.js.
- Keep units in metres and the imported scale at one.
- Export stable object names and custom properties as node `extras`.
- Embed textures and material data; include no external paths.
- Do not include cameras, lights, the GU, the plinth, or the procedural internal mechanism.
- Avoid compression that requires an unbundled decoder. Any later decoder use must be configured and tested in the existing Teardown builder.

## Acceptance checks for a future GLB integration

1. Load with Three.js `GLTFLoader` (`three/addons/loaders/GLTFLoader.js`) in the Teardown build; loader integration is future work.
2. Measure the loaded engine root with `Box3.setFromObject`; target approximately `1.871 x 1.327 x 1.228 m` on Three.js X/Y/Z respectively. Report any mismatch rather than scaling it away.
3. Confirm the bottom of the target envelope is at local `Y=0`, the engine is Y-up, and the driving/free-end orientation is consistent with the chosen convention.
4. Confirm all required `partId` extras are present and unique on component roots.
5. Confirm there is no duplicate crankshaft, piston, generator, radiator or plinth geometry in the GLB.
6. Confirm materials/textures load without network access or external decoder requests.
7. Build both live and film outputs and inspect the generated offline artifact. If the GLB is embedded, open the HTML directly with `file://` and confirm there are no runtime fetches.
8. Keep the source/variant discrepancy visible in technical UI or linked metadata; never present the selected approximate envelope as a verified R80L dimension.

## Explicitly unresolved

- Exact Rxy segment/design index and relationship to R80L.
- Reconciliation of the manual's 1871 x 1228 x 1327 mm envelope with the 2019 rail datasheet's 1500 x 1250 x 845 mm envelope.
- Exact engine bank angle, individual component dimensions, installation datums and service clearances.
- Which optional engine accessories are fitted to the target Azuma installation.
- Whether a future GLB remains below the single-page size target after embedding.
