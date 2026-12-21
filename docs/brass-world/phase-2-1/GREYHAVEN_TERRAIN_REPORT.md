# Greyhaven ground surface

The terrain is the native Three.js ground layer for the approved Greyhaven crop. It reuses the projected bounds and district edge from the validated crop data. The region edge influences a soft color wash only. The frozen registry contains no contour or field polygons intersecting this crop and supplies no surveyed ground levels. The assembly datum is flat at **Y = 0** until an elevation design is approved. [Canonical crop](GEOGRAPHIC_CROP.md) · [Crop data](GEOGRAPHIC_CROP_VALIDATION.json)

| Frame property | Value |
| --- | --- |
| Frozen baseline | `calder-marches-geography-v1.0.0` |
| Frozen UV crop | U 0.740–0.835, V 0.540–0.668 |
| Crop center | (0.7875, 0.604) |
| Canonical horizontal transform | E = 150(u − 0.7875), S = 100(v − 0.604) |
| Three.js X and Z bounds | X −7.125 to +7.125, Z −6.4 to +6.4 |
| Ground extent | 14.25 × 12.8 scene units |

The mesh uses an indexed 8 × 8 grid with upward normals and vertex colors. The scene owns its lights. Day and Night reuse the same vertices and indices. The read-only sampler `sampleGreyhavenGround(east, south)` returns zero inside the approved bounds and `undefined` outside. The surface remains continuous across the crop so later water, banks, and infrastructure can be fitted after their elevations and profiles are designed.

## Preview and validation

Open `/design-preview/greyhaven-terrain` in the local Next.js app for the north-up plan, an oblique view, and Night lighting. The preview draws the terrain surface. [Terrain source](../../../src/scene/greyhaven-terrain.tsx) · [Frame and sampler](../../../src/scene/greyhaven-terrain-frame.ts) · [Chrome captures](GREYHAVEN_TERRAIN_PREVIEW.png)

Chrome 149.0.7827.200 via SwiftShader measured **81 vertices, 128 triangles and one draw call**. The computed mesh bounds matched the approved crop within 1e-6 scene units, and Day/Night and a mobile viewport retained the same bounds and geometry counters. Chrome logged no errors or third-party art requests. The crop validator matched all 19 frozen artifact hashes. Targeted ESLint passed. Repository-wide type checking still reports TS2306 at the pre-existing design preview index, whose imported component is an empty file.

The current mesh establishes the horizontal frame and installation datum. Its color wash indicates regional context and has no elevation meaning. Bank profiles, surveyed slopes, water levels, and site grades remain unresolved.
