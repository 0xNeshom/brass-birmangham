# B1 procedural railway bridge

B1 is a single track iron bridge with repeating braces, a continuous deck, timber sleepers and paired rails on brick abutments with stone bases and caps. The dark iron and restrained masonry palette follow Warehouse 01. Geometry is built from native Three.js boxes and merged by surface. [Component](../../../src/scene/procedural-railway-bridge.tsx) · [Preview source](../../../src/app/design-preview/b1-bridge/bridge-preview.tsx) · [Rendered views](PROCEDURAL_B1_BRIDGE_PREVIEW.png)

## Frozen span and track fit

The preview reads the validated Greyhaven crop, which already applies `E = 150(u − 0.7875)` and `S = 100(v − 0.604)`. The bridge component uses local +X from A to B, +Y upward, and a centered pivot at the illustrative abutment base. The preview parent supplies the anchor and yaw. [Crop data](GEOGRAPHIC_CROP_VALIDATION.json) · [Frozen geography](../design-source/world.json)

| Reference | Canonical UV | Three.js horizontal (X, Z) |
| --- | --- | --- |
| `bridge-greyhaven-rail` anchor | (0.76111111, 0.6375) | (−3.9583335, 3.35) |
| `span-bridge-greyhaven-rail-01` A | (0.75674973, 0.62684865) | (−4.6125405, 2.284865) |
| Span B | (0.76547249, 0.64815135) | (−3.3041265, 4.415135) |
| Rail/canal centerline intersection, approximate | (0.76096866, 0.63760684) | (−3.979701, 3.360684) |

The ordered points yield a length of **2.499999494** scene units and a Three.js yaw of **−1.020000288 radians**. The yaw comes from `atan2(−ΔZ, ΔX)`. In the east/south plane the bearing is approximately +58.44°, consistent with the stored 1.02 radian orientation.

`rail-basin-trunk-03` is above `canal-lower-calder-01`. B1 carries neither a junction nor a transfer. The rail centerline crosses the span slightly obliquely. The deck stays on the span axis and the component shears the track strip from a local Z offset of **−0.069129** at A to **+0.117036** at B. Chrome measured the rendered deck endpoints and track end centers within 1e-6 scene units of their respective frozen span points and rail centerline.

## API and provisional dimensions

`ProceduralRailwayBridge` accepts `spanLength`, `deckWidth`, `deckThickness`, `deckHeight` (deck top), `girderHeight`, `trackStartOffset`, `trackEndOffset`, `girder` (`lattice` or `plate`), `detail` (`standard` or `simplified`), standard group transforms, and optional `materials` overrides by surface. Caller-supplied materials remain caller-owned.

B1 uses a **0.84** wide, **0.10** thick deck. The abutments reach from Y=0 to the deck underside at **0.39**. The deck top is **0.49**, rail top **0.533**, girder rise **0.27**, and overall height **0.781**. The preview marks the canal centerline at a provisional Y of **0.055**, leaving **0.335** to the underside. These values are visual assumptions in scene units. Future fit depends on the actual bank profiles, water level, approach grades, and structural dimensions. [Placement adapter](../../../src/app/design-preview/b1-bridge/b1-layout.ts)

## Browser and performance validation

Open `/design-preview/b1-bridge` in the local Next.js app. Inspected actual three-quarter, level side elevation, north-up plan and Night renders in Chrome 149.0.7827.200 with SwiftShader WebGL at 1160 × 850, DPR 1. The captures show connected braces, a continuous pair of rails on the deck, and clear separation below the span. No missing faces or visible z-fighting were observed in those views. The brown dashes are rail approach centerline guides. The teal dashes depict the mapped canal axis at the illustrative datum. The browser logged no errors and made no glTF or GLB requests.

| Detail | Triangles | Bridge draw calls | Unique geometries | Unique materials |
| --- | ---: | ---: | ---: | ---: |
| Standard lattice | 720 | 6 | 6 | 6 |
| Simplified lattice | 528 | 6 | 6 | 6 |

The three guide lines add three draw calls when shown. The warehouse reference for comparison uses 524 triangles and seven calls. Bridge geometries and default materials are shared by identical configurations. The final consumer releases cached resources. Repetition shares buffers but still submits draws per instance. The plate variant was implemented but the B1 captures and counters use lattice.

Targeted ESLint passed. The crop validator verified all 19 frozen artifact hashes. The repository-wide type check still reports TS2306 on the existing design preview index because the file it imports is empty. The isolated bridge route rendered successfully.
