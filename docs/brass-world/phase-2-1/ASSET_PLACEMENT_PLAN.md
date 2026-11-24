# Greyhaven warehouse placement proposals

All three records carry `owner_review_required: true`. The frozen source supplies a shared settlement and industry anchor at `(0.8, 0.6)`. The proposal UVs below use that same coordinate frame and describe candidate building centers. [Crop and proposal data](GEOGRAPHIC_CROP_VALIDATION.json)

Use one warehouse model at scale 1 with a provisional **1.25 × 0.70 scene unit** footprint. These are atlas dimensions. Building height and ground elevation are unset. Point the long axis along the nearby railway approach at −33.69° in the east/south plane, with the illustrative loading face toward the tracks and basin on the south side. Individual center spacing is about 1.80 scene units, leaving about 0.55 along the row between the proposed roofs.

| Proposal ID | Proposed UV | Local (east, south) | To canal | To rail | To river | Rationale |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `proposal-greyhaven-warehouse-west` | (0.787, 0.613) | (−0.075, 0.9) | 1.15 | 1.73 | 4.94 | Places the canal-facing end of the row near the basin approach while leaving the B1 crossing readable. |
| `proposal-greyhaven-warehouse-middle` | (0.797, 0.603) | (1.425, −0.1) | 1.84 | 1.73 | 3.21 | Sets the middle of the group near the Greyhaven industry anchor, with room between modules. |
| `proposal-greyhaven-warehouse-east` | (0.807, 0.593) | (2.925, −1.1) | 2.97 | 1.96 | 1.49 | Carries the row toward the station side while keeping the Calder visible behind it. This end is closest to the river and needs particular review once its banks are defined. |

Distances are in scene units from the proposal center to the closest clipped centerline of each mode. The validator uses a conservative circle around each footprint to check geometric separation. Actual bank and track clearances, quay and yard access, drainage, ground elevations, and vegetation placement need review. Quay access and sidings have no mapped alignment here. The preview shows a neutral ground plane and reserves vegetation for later placement once the bank and access areas are resolved.

[Top-down placement preview](GREYHAVEN_PLACEMENT_PREVIEW.png)

## Phase 2.1.2 layout review

The plan keeps all three proposal centers, the 1.25 × 0.70 footprints, the −33.69° heading, and the middle warehouse as the reference. Each proposed loading court is 1.05 × 0.60 scene units and meets the long wall. West uses its landward wall. Middle and east use their south walls. These are compact staging and handcart courts, with vehicle turning and the final approach still unresolved. [SVG layout](GREYHAVEN_PLACEMENT_PREVIEW.svg) · [PNG layout](GREYHAVEN_PLACEMENT_PREVIEW.png)

### Illustrative zones

The shaded zones are symmetric envelopes around frozen centerlines. Each width below is measured outward on one side of the centerline to the outer edge of its envelope, in scene units. The waterway envelopes represent the channel and bank together for this screening pass. Unshaded ground is candidate land only. Its grade, drainage and usable surface are unknown.

| Feature | Base envelope | Wider case |
| --- | ---: | ---: |
| Lower Calder Cut | 0.45 | 0.65 |
| Calder River | 0.65 | 1.10 |
| Basin Trunk Railway | 0.35 | 0.55 |

### Outcome by warehouse

The table gives shortest planar distances from the footprint or proposed court edge to the nearest clipped centerline of each mode. It measures the rectangles shown in the preview. A distance below the envelope radius indicates overlap in that scenario. The registry supplies centerlines and point markers for infrastructure. It does not provide physical outlines for the basin, station, lock, embankments or bridge approaches.

| Warehouse | Footprint to canal / rail / river | Proposed court to canal / rail / river | Outcome |
| --- | --- | --- | --- |
| West | 0.59 / 1.38 / 4.24 | 1.27 / 2.08 / 4.16 | **ADJUST.** Move the court to the landward wall and retain the center. The rejected south court comes within 0.07 of the canal centerline and overlaps the base envelope by about 0.38. The footprint itself clears the base case by 0.14 and overlaps the wider case by 0.06. Confirm the bank assumption before modeling this instance. |
| Middle | 1.28 / 1.38 / 2.51 | 0.76 / 0.78 / 2.82 | **APPROVE for provisional modeling, pending owner review.** The reference footprint and south court clear both cases. The tightest court margins in the wider case are about 0.11 at the canal and 0.23 at the rail corridor. |
| East | 2.26 / 1.41 / 0.79 | 2.05 / 0.87 / 1.09 | **HOLD.** The footprint clears the base river envelope by 0.14 and overlaps the wider case by 0.31. The south court fits the base case. Keep the center for comparison and resolve the riverbank setback before deciding whether to shift the warehouse. |

### Freight access

Use one shared handcart operation as the layout concept. Short arrows show goods leaving each loading wall. A dashed direction line wraps the west building on the landward side, passes through the gap between the west and middle warehouse, and links the south courts. Its centerline clears the illustrative envelopes along the drawn portion. Cart lane width, turning, grades and door positions need owner review.

The canal handoff points toward the Greyhaven basin and the rail handoff points toward the Greyhaven station. The arrows stop before mapped infrastructure. The registry's `transfer-greyhaven` record supports a shared freight handling concept. The basin, lock and railway converge near the proposed handoffs, so exact approaches require more room and elevation information. Treat the courts as staging space for separate basin and station handling. Direct berths for all three warehouses and a siding would require new design data.

### Checks

The layout renderer reads the validated crop JSON and prints the measured distances. The crop validator was rerun successfully. All 19 frozen artifact hashes matched. The layout outcomes above are geometric screening results and remain subject to owner review.

```sh
python3 -B docs/brass-world/phase-2-1/render_warehouse_layout.py
python3 docs/brass-world/phase-2-1/validate_geographic_crop.py
```
