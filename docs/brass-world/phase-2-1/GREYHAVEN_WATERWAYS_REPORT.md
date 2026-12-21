# Greyhaven waterways

The Lower Calder Cut, Greyhaven Basin and Calder River are native Three.js surfaces aligned to the approved terrain crop. The basin is a widened part of the canal at its recorded node. The Calder River is a separate ribbon. [Rendering components](../../../src/scene/greyhaven-waterways.tsx) · [Crop adapter](../../../src/scene/greyhaven-waterways-frame.ts) · [Strip builder](../../../src/scene/waterway-strip.ts)

## Frozen geography

The frame comes from `calder-marches-geography-v1.0.0`. The adapter reads the crop's ordered projected edges directly, using the existing `E = 150(u − 0.7875)`, `S = 100(v − 0.604)` projection. It checks segment joins against their shared node IDs. Three.js uses `(E, h, S)` throughout. The surface footprint is trimmed to the existing 14.25 × 12.8 crop. [Validated crop](GEOGRAPHIC_CROP_VALIDATION.json)

| Feature | Frozen records |
| --- | --- |
| Lower Calder Cut | `canal-lower-calder-01` and `canal-lower-calder-02` meet at `node-canal-greyhaven-basin`. |
| Greyhaven Basin | `basin-greyhaven` at UV (0.80000000, 0.62083333), projected X/Z (1.875, 1.683333). |
| Calder River | `river-calder-05` and `river-calder-06` meet at `node-river-reach-greyhaven`, UV (0.79444444, 0.55833333). |
| Lock marker | `lock-greyhaven-control` at UV (0.79444444, 0.62250000), projected X/Z (1.041666, 1.85). The marker remains 0.850 scene units from the closest point of `canal-lower-calder-02`, which is its basin endpoint. |

Width variation uses stations interpolated along the original straight centerline edges. The canal and basin surfaces share cross-sections, with a tapered enlargement centered at the basin node. The strip builder uses mitered bends, clips the surface and banks at the crop edges, and rejects folding cross-sections. The default geometry check confirmed positive upward winding and no interior triangle overlaps within or between the systems. It also confirmed the canal and banks are clear of both B1 abutments. The visual marker represents the frozen offset and supplies no lock chamber or hydraulic connection.

## Illustrative profiles

| Feature | Full water width | Bank width per side | Surface Y |
| --- | ---: | ---: | ---: |
| Lower Calder Cut | 0.43 | 0.16 | 0.055 |
| Greyhaven Basin | 1.12 peak over a 1.70 taper length | 0.16 | 0.055 |
| Calder River | 0.96 | 0.22 | 0.045 |

`GreyhavenWaterways` exposes canal, basin, and river widths, basin taper length, bank widths, water elevations, marker visibility, and Day/Night material choice. The dry edges of the visual banks blend down to Y = 0.002. These shallow surfaces are placed over the existing flat Y = 0 terrain. They represent an illustrative water profile. Excavation, surveyed grades, water level differences, and the east warehouse setback remain open.

The preview can show the existing B1 model at its unchanged frozen anchor and span. The default reference base is Y = 0, producing a deck underside at Y = 0.39. Against the canal surface at Y = 0.055, the illustrative separation is **0.335 scene units**. The reference base and canal elevation can be configured in the preview. The clearance is visual and does not establish engineering capacity. [B1 report](PROCEDURAL_B1_BRIDGE_REPORT.md)

## Browser and performance validation

Open `/design-preview/greyhaven-waterways` in the local Next.js app. Inspected the north-up plan, three-quarter Day and Night views, a close view under B1, and the portrait plan at 390 × 844. The basin is continuous with the teal canal, the slate-blue river is visibly separate, and the ocher lock marker retains its recorded offset. The same geometry counters and marker position were recorded in Day, Night, and on mobile. [Chrome captures](GREYHAVEN_WATERWAYS_PREVIEW.png)

| Measurement | Result |
| --- | ---: |
| Canal, basin, and river water faces | 22 triangles |
| Both sets of banks | 44 triangles |
| Lock marker | 8 triangles |
| Waterway module total | 74 triangles, 6 draw calls, 6 geometries, 6 materials |
| Waterway attribute and index bytes | 7,496 |
| Full crop with existing terrain, B1 hidden | 202 triangles, 7 draw calls |
| B1 close preview with frustum culling | 906 triangles, 11 draw calls |

Chrome 149.0.7827.200 via SwiftShader logged no errors and requested no art assets. An existing Three.js Clock deprecation warning was observed. Byte counts cover Three.js typed arrays, excluding object and driver overhead. Targeted ESLint passed. The crop validator matched all 19 frozen artifact hashes. Whole-project TypeScript still flags the existing design preview index, which imports an empty file. The isolated waterways route rendered successfully.
