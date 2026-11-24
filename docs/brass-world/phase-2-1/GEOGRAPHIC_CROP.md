# Greyhaven geographic crop

The source is `calder-marches-geography-v1.0.0`. The crop includes the western railway approach, bridge B1, Greyhaven's basin and station, and enough of the Calder River north and east of the settlement to show how the town sits between the waterways. [Frozen registry](../design-source/world.json) · [Freeze manifest](../GEOGRAPHY_FREEZE_MANIFEST.json)

## Extent and transformation

The extent is `u = 0.740–0.835, v = 0.540–0.668`, where source `x` is eastward `u` and source `y` is southward `v`. This cuts in east of B4 and retains all of B1's recorded span. The Eastern Canal District boundary crosses the crop from approximately `(0.76961905, 0.540)` to `(0.75011429, 0.668)`. The area west of that line supplies approach context.

Use the planned 150 × 100 full-board scale. The crop center is `(0.7875, 0.604)` and its size is 14.25 × 12.8 scene units.

- Local east `E = 150(u − 0.7875)` and local south `S = 100(v − 0.604)`.
- Inverse `u = E/150 + 0.7875` and `v = S/100 + 0.604`.
- Blender `(E, −S, h)`. Three.js `(E, h, S)`. The frozen data leaves height `h` unspecified.

Clipping only interpolates along existing straight edges at the rectangle. The extraction stores the source edge index and the clipped endpoints for each edge. Source vertices, scale and orientation are retained. Cut points have no network IDs. The JSON includes all ordered source geometry, original endpoint positions and the Eastern Canal District polygon. [Crop data](GEOGRAPHIC_CROP_VALIDATION.json)

## Greyhaven and infrastructure

| Source ID | Normalized position | Meaning |
| --- | --- | --- |
| `greyhaven`, `node-settlement-greyhaven`, `greyhaven-warehouses` | (0.80000000, 0.60000000) | Settlement, settlement graph anchor and industrial district point share one position |
| `label-city-greyhaven` | (0.81388889, 0.55416667) | Label anchor |
| `node-canal-greyhaven-basin`, `basin-greyhaven` | (0.80000000, 0.62083333) | Lower Calder Cut segment boundary and basin |
| `node-rail-station-greyhaven`, `station-greyhaven` | (0.80833333, 0.61250000) | Basin Trunk segment boundary and station |
| `node-river-reach-greyhaven` | (0.79444444, 0.55833333) | Calder River segment boundary |
| `lock-greyhaven-control` | (0.79444444, 0.62250000) | Source associates this point with `canal-lower-calder-02`. The stored point is offset from that centerline. Retain both as recorded and confirm fit before modeling. |
| `transfer-greyhaven` | (0.80000000, 0.60000000) | Quay to yard freight handling between basin and station. No through vehicle link. |

## Routes and crossing

| Source segment | Original start → end |
| --- | --- |
| `canal-lower-calder-01` | `node-junction-canal-ironhaven-basin` → `node-canal-greyhaven-basin` |
| `canal-lower-calder-02` | `node-canal-greyhaven-basin` → `node-canal-rivermouth-dock` |
| `rail-basin-trunk-03` | `node-rail-station-copperfield` → `node-rail-station-greyhaven` |
| `rail-basin-trunk-04` | `node-rail-station-greyhaven` → `node-rail-station-rivermouth` |
| `river-calder-05` | `junction-river-mere-calder` → `node-river-reach-greyhaven` |
| `river-calder-06` | `node-river-reach-greyhaven` → `node-river-estuary-rivermouth` |

B1 is `bridge-greyhaven-rail`, with physical span `span-bridge-greyhaven-rail-01`. Its anchor is `(0.76111111, 0.6375)` and its ordered span points are `(0.75674973, 0.62684865)` and `(0.76547249, 0.64815135)`. The registry records `orientation_radians = 1.02`. The span vector in the scaled east/south plane has a bearing of about 58.4° clockwise from east. The rail and canal centerlines intersect near `(0.76096866, 0.63760684)`. Preserve both the span geometry and the route centerlines when fitting the later bridge module.

Rail segment `rail-basin-trunk-03` passes above canal segment `canal-lower-calder-01`. B1 has no network junction or transfer. The Calder River is separate from the canal in this crop. The district boundary is available for context. The crop data does not supply a graded terrain surface, surveyed banks, track or channel widths, engineering heights, or planting locations.

[Top-down placement preview](GREYHAVEN_PLACEMENT_PREVIEW.png)
