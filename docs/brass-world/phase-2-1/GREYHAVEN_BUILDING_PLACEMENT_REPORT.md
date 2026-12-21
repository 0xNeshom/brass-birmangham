# Greyhaven building placement

The native Three.js warehouse district is available at `/design-preview/greyhaven-buildings`. It reuses the same terrain, waterways, B1, station and lock markers, and railway views as the railway preview. [Scene route](../../../src/app/design-preview/greyhaven-buildings/page.tsx) · [Placement layer](../../../src/scene/greyhaven-buildings.tsx) · [Chrome captures](GREYHAVEN_BUILDING_PLACEMENT_PREVIEW.png)

## Placed and held

Both authorized warehouses reuse Warehouse 01 at scale 1, with the approved 1.25 × 0.70 footprints. They use +33.69° about Three.js Y, equivalent to −33.69° in the east/south plane. Their ground pivots sample the existing Y = 0 datum. [Placement source](../../../src/scene/greyhaven-building-placements.ts) · [Physical layout plan](ASSET_PLACEMENT_PLAN.md)

| Item | Status |
| --- | --- |
| West warehouse | Placed at X/Z (−0.075, 0.9). Its footprint clears the current rendered water and banks. The wider illustrative canal envelope still overlaps the footprint by about 0.06 scene units. |
| West loading court | Owner approved and installed on the landward wall, local −Z, at the original 1.05 × 0.60 plan dimensions. Its center is approximately X/Z (−0.436, 0.359). The court clears the rendered canal, basin, and banks by 0.899 scene units. |
| Middle warehouse and court | Placed at X/Z (1.425, −0.1). The 1.05 × 0.60 south court sits against the approved façade and clears the current bank geometry and the wider canal and rail envelopes. |
| East warehouse | Held at its unapproved proposal. The wider Calder River envelope remains unresolved. |
| Factory and workshop | Unplaced. The placement plan gives neither asset an approved Greyhaven center or orientation. The frozen registry identifies the warehouse district and provides no substitute anchors. |

The basin railway crossing remains held with the 2.42-scene-unit gap and the amber guide. Freight handling between the basin and station provides no through vehicle connection.

## Validation

Chrome 149.0.7827.200 rendered Day, Night, north-up and mobile views with zero console errors and zero GLB requests. It confirmed exactly two warehouses at their approved X/Z centers, unit scale through the placement layer, matching yaw and Y = 0 pivots, and the west north and middle south courts. The projected west court was checked against the rendered canal, basin, river, banks, railway bed, rails, sleepers, B1 envelope, station and lock markers, and the middle warehouse and court. No overlaps were detected. The bank clearance is a visual fit against current geometry. The B1 rail seam remained within 2.62 × 10⁻⁷ scene units. The full crop uses 3,814 triangles and 34 draws in the desktop plan, including existing infrastructure. The two warehouses and two courts add 1,052 triangles and 16 draws to the railway plan.

All 19 frozen geography artifact hashes matched. Targeted lint passed. The repository-wide type check still flags the existing design preview index, whose imported component is empty.
