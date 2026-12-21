# Greyhaven railway network

**Phase 2.3.3 complete. Basin crossing status: unresolved / intentionally not implemented.**

The cropped Basin Trunk uses native Three.js paired rails, repeated timber sleepers, and a subdued ballast bed. The rail layer is separate from terrain, water, and B1. The isolated route is `/design-preview/greyhaven-railway`. [Railway layer](../../../src/scene/greyhaven-railway.tsx) · [Geometry builder](../../../src/scene/greyhaven-track-geometry.ts) · [Chrome captures](GREYHAVEN_RAILWAY_PREVIEW.png)

## Frozen alignment

Only `rail-basin-trunk-03` (Copperfield to Greyhaven) and `rail-basin-trunk-04` (Greyhaven to Rivermouth) are present. The adapter consumes the ordered crop edges already projected by `E = 150(u − 0.7875)` and `S = 100(v − 0.604)`. Both tracks join at `node-rail-station-greyhaven`, the shared node of `station-greyhaven` at UV (0.80833333, 0.61250000), projected to X/Z (3.1249995, 0.85). The preview ring marks the station anchor. No station building is included. [Crop data](GEOGRAPHIC_CROP_VALIDATION.json) · [Railway frame](../../../src/scene/greyhaven-railway-frame.ts)

The mesh preserves the canonical polyline bends. Offset rails and ballast use miter sections at those bends so their ends join. Approach rail centers are **0.256 scene units** apart and sleepers repeat at **0.132** along each solid run, close to B1's 0.132 interval. The B1 end faces match the existing bridge's sheared cross-section and rail head and foot sizes. The bridge supplies its own track between the end faces. Chrome measured a maximum vertex gap of **2.62 × 10⁻⁷ scene units** at the two joins.

The configurable support datum is **Y = 0.022** by default. The rail geometry tapers to B1's existing deck top at **Y = 0.49** over **2.2** scene units on each side, with a rail top of **Y = 0.533** at the span. The approach elevation and length are visual fitting parameters. The terrain retains Y = 0, and the illustrative canal-to-deck clearance remains 0.335. These are not railway grade or engineering specifications.

## Owner decision — Option 3

The frozen approach polyline intersects `canal-lower-calder-02` at approximately X/Z **(1.8750001, 1.6833331)**, at the basin node within canonical rounding. The registry defines B1 elsewhere on the route. It supplies no structure or network junction for this overlap.

The owner approved holding the crossing unresolved. Both frozen railway centerlines are preserved. Solid rails, sleepers, and ballast stop outside the held **2.42-scene-unit gap**, from approximately X/Z (0.430, 2.647) to (2.442, 1.305). The amber dashed line is a reference for the frozen alignment through the gap. The in-scene **Crossing unresolved** label identifies that line in Day, Night, and mobile views without adding a Three.js draw call. The solid route through the station remains continuous.

Option 3 authorizes no bridge, tunnel, level crossing, reroute, or new connection at the basin. `transfer-greyhaven` records freight handling between the basin and station. It provides no through vehicle connection.

## Validation

Chrome 149.0.7827.200 with SwiftShader rendered a north-up plan, B1 approach close-up, station/basin close-up, Night and mobile. The browser confirmed the B1 joins and exact horizontal station anchor, the 2.42-unit gap, the visible hold label, and zero console errors. Day and Night retained the same geometry. Whole-crop plan counters were **2,762 triangles and 18 draws** including the existing terrain, water, B1 and preview markers. The new approach geometry accounts for **1,792 triangles in three batched meshes**, with **one extra line draw** for the unresolved alignment. Targeted ESLint passed. All 19 frozen artifact hashes matched. Repository-wide TypeScript still flags the existing design preview index because its imported component is empty.
