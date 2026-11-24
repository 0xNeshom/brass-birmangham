# Phase 2 asset classification matrix

Proposed production decisions for owner review, 23 November 2026. Geography authority is [world.json](design-source/world.json), baseline `calder-marches-geography-v1.0.0`. The [strategy](PHASE_2_ASSET_PRODUCTION_STRATEGY.md), [library](MODULAR_ASSET_LIBRARY.md), [Blender pipeline](BLENDER_PRODUCTION_PIPELINE.md) and [integration specification](R3F_ASSET_INTEGRATION_SPEC.md) govern production after approval.

## Classification and shared contracts

A means Blender-authored reusable meshes. B means textures and materials. C means procedural React Three Fiber geometry, placement or lighting. D means HTML/CSS information and controls. Combined entries give an explicit division of responsibility.

Every placed item resolves a canonical entity ID or belongs to a deterministic decorative composition attached to one. Decorative offsets stay within the entity footprint and clear water, route, label and crossing reservations. Asset definitions contain local bounds, sockets, material slots, LODs and licensing. Geography retains positions and topology. Renderer state owns selection and treatment. The same instance list, geometry and picking IDs serve Day and Night. Shared materials use palette parameters and bounded emissive masks. Large geographic features use coarse selectable proxies only when an information action exists. Repeated details do not each receive pointer listeners.

Numeric mesh, memory and loading limits are proposed in [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md). Reuse in the table describes intended scope. Asset counts and decorative densities require the vertical slice measurement.

## Terrain and cartographic surface

| Element / class and method | Reason and reuse | Required geometry/data and dependencies | Day/Night behavior | Interaction and performance |
| --- | --- | --- | --- | --- |
| Flat ground / C plane, B parchment | Continuous atlas surface shared across entire world | Frozen 3:2 board frame, substrate depth and UV scale | Warm parchment / charcoal grain | Board hit plane for navigation. One base mesh and shared material |
| Hills / C shallow relief, B contours | Frozen contour paths remain legible at overview. Regional reuse of relief profile | `terrain_features`, contour nesting, explicit artistic height profile. Numeric survey heights remain deferred | Same relief, ochre / slate wash | Optional terrain information proxy. Simplify mesh by screen size |
| Mountains and scarps / C low relief, A reusable rock accents, B hachures | Regional silhouette follows frozen terrain. Rock shapes repeat | Upland footprints and contour paths, exclusion masks, bounded height | Same silhouettes, upper-left shallow lighting in both treatments | Region proxy. Instance rocks, retain sparse accents |
| Valleys / C surface shaping, B contour wash | Negative spaces follow existing drainage and terrain | Frozen terrain paths and water boundaries, artistic height profile | Same valley geometry, palette and shadow strength change | Terrain proxy. Share surface mesh with hills |
| Riverbanks / C ribbon strips, B ink and roughness | Continuous banks follow exact water edges | Frozen bank paths, joins, width data where supplied, crossing masks | Teal / pale slate edge | Water entity proxy. Batch by material, avoid per-point objects |
| Forest ground / B wash/hatch, C footprint fill | Dense forest reads as a map mass before individual trees | Frozen forest polygons, shared noise seed and clearings | Muted green / deep green | Region proxy. One merged fill per material/chunk |
| Agricultural fields / C polygon fills, B field and hedge patterns | Reusable visual patterns preserve canonical fields | Frozen field polygons, seeded pattern orientation | Ochre-green / muted walnut-green | Optional field information. Atlas textures, merged geometry |
| Roads, towpaths and local feeders / C strokes, B ink | Existing local features need continuous cartographic marks | Canonical feature paths only, mode and width style | Walnut / subdued copper | Feature proxy if actionable. Batch strokes |
| Contours and region transitions / C paths, B hatching | Preserve approved terrain grammar and transition belts | Frozen contour paths and region boundaries | Ochre / slate, no movement | Region focus through label or proxy. Screen-space density cap |
| Board edge, border and compass / C substrate, B ornament, D title/legend | Shared atlas framing with readable marginal information | Frame bounds and original ornament, licensed fonts | Brass / copper frame, readable text palette | Legend and title semantics in DOM. Small fixed mesh budget |

## Architecture

| Element / class and method | Reason and reuse | Required geometry/data and dependencies | Day/Night behavior | Interaction and performance |
| --- | --- | --- | --- | --- |
| Residential buildings / A wall-roof kit, C composition, B atlas | Shared cottage and terrace forms carry regional variations | City footprint, seeded placements, kit bounds, regional palette | Same buildings, sparse warm window masks | City proxy. Instance repeated shell/roof combinations |
| Industrial buildings / A hall and roof kit, C composition | Small workshop forms support several industries | Industry footprint/reference, door/loading sockets, kit variants | Soot/brass / copper edge and selected windows | Industry proxy. Shared material slots and merged static groups |
| Factories / A hall, sawtooth and stack modules | Distinct roof rhythm is readable from atlas camera | Industrial yard footprint, hall bays, stack sockets | Same mass, selective furnace emission | Industry proxy. Bounded bay counts, no interior geometry |
| Textile mills / A mill bays and wheel accent | Long mill silhouette distinguishes western region | Mill industry anchor, local water/leet references, wheel socket | Pale stone/brick / occasional warm windows | Industry proxy. Wheel detail at close LOD only |
| Coal mines / A headframe, shed and spoil accents | Headframe silhouette identifies extraction towns | Mine industry footprint, yard bounds, haul access | Dark stone/coal / restrained warm work windows | Industry proxy. Instance frame/shed, material spoil wash |
| Warehouses / A stepped bays and loading façade | Shared trade kit fits port and inland consolidation | Industry/quay footprint, loading sockets and bay count | Clay brick / selective warehouse lamps | Industry proxy. Merge façade detail at overview |
| Railway stations / A canopy, platform, goods shed | One rail kit changes scale with settlement role | Frozen station node, station record, rail tangent, reserved clearance | Walnut roof / low warm platform mask | Station proxy. Platforms are simple C strips, shared canopy mesh |
| Breweries / A hall, malt kiln and barrel accent | Kiln profile identifies southern towns | Industry footprint, kiln socket and yard composition | Warm brick / sparse kiln/window emission | Industry proxy. Barrels only in close view |
| Docks / A crane, quay cap and store modules, C quay runs | Repeated modules fit frozen waterfronts | Dock/port/basin records, shoreline, quay sockets | Weathered timber / selective warm dock lamps | Dock proxy. Instance cranes and bollards, merge quays |
| Civic and market roofs / A roof/front modules | Ironhaven and Ashbourne need clear civic/commercial cues | City or market footprint and importance | Brass accent / copper accent | City or commercial proxy. One modest accent per composition |
| Industry plaques and settlement medallions / C shallow plaques, D text/icons | Shared grammar provides persistent identity | Canonical industry/city IDs and label anchors | Walnut/parchment / ivory/charcoal | Keyboard equivalents, explicit selection action. Shared geometry |

## Infrastructure and environment

| Element / class and method | Reason and reuse | Required geometry/data and dependencies | Day/Night behavior | Interaction and performance |
| --- | --- | --- | --- | --- |
| Bridges / A deck, abutment, arch kit; C fitting | Repeated structural language spans registered crossings | Crossing/span ID, frozen span endpoints, above/below references, sockets | Same structure, brass / copper edge catches | Span proxy. Fit only longitudinal span and repeat bays, preserve cross-section |
| Viaducts / A pier/arch/deck modules, C bay assembly | Modular bays express longer crossings | Frozen physical span geometry, separate support profile, artistic clearance | Shared geometry and shallow shadow | Structure proxy. Instance arches/piers, screen-size LOD |
| Canal locks / A gates and masonry, C chamber fill | Reusable lock grammar identifies engineered water | Frozen lock/connector reference, local tangent, chamber visual envelope | Teal gates/ink / pale teal and modest lamps | Lock proxy. Static gates initially, share gate mesh |
| Aqueducts / A trough/pier kit, C fitting | Above-water structure must preserve both networks | Registered aqueduct span and over/under order | Same trough and clearance, palette changes | Structure proxy. Repeated supports, limited material groups |
| Railway tracks / C ribbons and sparse sleepers, B ink | Continuous route geometry is determined by frozen polylines | Ordered rail segments, endpoints, crossing and junction records | Walnut / copper; visible outside light pools | Segment proxy. Batch rails, instance sleepers only in close LOD |
| Waterways, basins and reservoirs / C fill/ribbons, B water | Geography determines shape, shading supplies depth | Frozen river/canal geometry, widths/banks, basin and reservoir outlines | Slate/teal / dark water with pale bank and restrained reflected marks | Water entity proxy. Few materials, no real-time planar reflection |
| Chimneys / A reusable shafts/caps, C sockets | Strong industrial silhouette with broad reuse | Industry/building stack socket, height envelope | Soot/brick / copper rim, emission only at designated works | Parent industry proxy. Instance by shared mesh/material |
| Trees / A two or three engraved silhouettes, C seeded placement | Reusable trees convey grove edges without visual clutter | Forest/orchard footprints, seed, clearance masks | Muted green / deep green, same transforms | Parent forest proxy. Instancing, opaque or alpha-tested foliage |
| Forest clusters / C instance grouping, B distant hatches | Supports readable overview and closer detail | Same frozen forest polygons and seed at every LOD | Same cluster distribution, palette changes | Region proxy. Crossfade/density LOD within budget |
| Water materials / B shared roughness, bank tint and subtle motion | Surface response supplies atmosphere cheaply | Water UVs, shared treatment tokens, optional time uniform | Restrained Day highlight / selective warm reflection | No independent target. Reduced motion freezes ripples |
| Terrain materials / B palette, grain and engraved hatch | Unified atlas texture links every region | Shared atlas/tiling textures, region masks, licensed sources | Coordinated Day/Night palette tokens | No independent target. Limit texture samplers and atlas sizes |
| Industrial smoke / C pooled billboards, B engraved opacity | Local atmosphere can share a small particle pool | Existing industry chimney socket, seed, wind style | Thin hatching / subdued warm-gray wisps | Pointer transparent. Cap overdraw, suspend offscreen and on reduced motion |
| Day/Night lighting / C bounded light rig, B emission | Material contrast preserves atlas readability | Shared treatment preset and fixed light direction | Warm soft Day / restrained industrial Night pools | DOM toggle. One shadow light maximum per quality tier, emissive windows share masks |
| Labels, legend, tooltips, panels and camera controls / D | Text remains accessible, localizable and clear at screen scale | Stable canonical IDs, separate label anchors, selection/focus state | Contrast tokens switch, layout and identity persist | Keyboard/touch focus, visible selected state. Cull secondary labels and avoid DOM per tree |
| Selection perimeter and focus wash / C overlay, D status | Footprint feedback works with all asset families | Entity bounds or canonical footprint, selected ID | Brass / copper with readable status | DOM equivalent and reduced-motion state change. One active overlay |

## Decisions requiring prototype evidence

Relief heights, building density, material atlas dimensions, tree counts, shadow resolution and smoke density are artistic and technical proposals. They become production defaults only after the [visual quality](VISUAL_QUALITY_STANDARD.md) and performance measurements. Lock lifts, gradients, water levels, structural clearance and hydraulic dimensions remain deferred engineering inputs. Illustrative meshes must record their artistic scale so they cannot be mistaken for surveyed infrastructure.
