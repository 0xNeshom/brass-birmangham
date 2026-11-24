# Phase 2 visual quality standard

**Review target: an original Calder Marches atlas with shallow physical relief.**

Use [Visual Language](VISUAL_LANGUAGE.md) and the [frozen Day/Night plates](GEOGRAPHY_COMPARISON_V1_0_0.png) for hierarchy, symbol patterns and relative placement. The atmospheric industrial map reference informs lighting and mood. Calder Marches retains its original architecture, composition and geography.

## Prototype subject and bounds

Use Greyhaven's western approach in the Eastern Canal District. It places a raised warehouse settlement, a canal and a railway in one view, with a documented crossing that has no network transfer.

| Required feature | Prototype input |
| --- | --- |
| Settlement and label | `greyhaven` at (0.8, 0.6), `label-city-greyhaven` at (0.81388889, 0.55416667) |
| Industry | `greyhaven-warehouses`; one modeled warehouse design repeated at three staggered positions or stepped heights in one local recipe |
| Waterway | Clipped portion of `canal-lower-calder-01`, continuing to `node-canal-greyhaven-basin`; show basin connection with a procedural apron |
| Railway | Clipped portion of `rail-basin-trunk-03`, with continuous track over B1 |
| Bridge | `bridge-greyhaven-rail` and `span-bridge-greyhaven-rail-01` (B1), rail above canal, neither graph gains a node |
| Terrain and vegetation | Lower canal terrace and banks from the frozen features in the crop, with flat land wash and one sparse low vegetation motif. Use a presentation mask inside dry terrain for decorative planting if needed |
| Treatments | Day, Night, and a grayscale review capture for each, with fixed camera and tier |

Start with the crop `u=0.73…0.84, v=0.53…0.68`. Clip canonical geometry after loading the source and preserve the full board transform. Omit full-world labels in the crop except Greyhaven and the selected corridor and crossing references. Maintain geographic context using understated strokes for any other frozen routes or water visible in the crop. Do not author surrounding cities, freestanding station or lock models, or a second industrial family.

## Review captures and pass conditions

Capture the same north-up orthographic overview and a shallow oblique close view for both treatments. Start the close view at about 60° above the plane with north kept at the top of the frame. Document the final angle, crop, zoom, viewport and quality tier. Capture at 1440 × 900 and 390 × 844 CSS pixels, and test one reduced motion session.

| Concern | Acceptance evidence |
| --- | --- |
| Canonical registration | Round-trip all five board fixtures and key slice anchors within 1e-6 normalized units. For a top-down debug view, projected city, label anchor, span ends and route points agree with the reference under the same transform within 1 CSS pixel. |
| Crossing and flow | Both track edges remain continuous onto the deck. Canal continues visibly below, with no exposed gaps between approach and deck, intersections with water, z-fighting or apparent transfer. Follow each line through B1 independently in both styles. |
| Shallow relief | With board width 150 and top surface at 0, engraving ≤0.12 units, plaques 0.30–0.60, highest landmark ≤1.50. Compare overhead and oblique captures for planted bases, visible roof/bridge silhouette and clear label sightlines. |
| Proportions and language | Warehouse openings align across repeated bays, doors and loading apron meet the terrace, roofs step toward the canal without dominating it, and bridge piers fit the banks while leaving the channel open. Owner reviews a single annotated oblique capture against the approved atlas style. |
| Readability | Greyhaven and controls stay visible without covering B1 or the city marker. Place labels from their anchors with view-specific layout only if needed. Normal HTML text meets 4.5:1 contrast against its backing. Canal and rail remain identifiable by pattern in grayscale at both viewports; verify each style by tracing both to the crop edges or the basin. |
| Day/Night parity | At fixed tier and camera, compare IDs, transform matrices, path vertices and projected anchors exactly across mode changes. Night uses warm warehouse window accents and cool water and preserves rail, canal, label and bank legibility with accent lighting disabled. |
| Interaction | Pointer and keyboard select Greyhaven and show the same information. Toggle mode while selected without losing focus, zoom, or selection. Reduced motion keeps the same interaction with stationary camera and ambient effects. |
| Runtime | Meets the slice allocation and timing gates in [Performance Budget](PERFORMANCE_BUDGET.md). Provide cold-load and frame traces and a fallback capture. |

Wet interfaces and clearance are visual proofs at atlas scale. The freeze leaves engineering values open. The owner should review the paired views and the crossing before authorizing wider asset production.
