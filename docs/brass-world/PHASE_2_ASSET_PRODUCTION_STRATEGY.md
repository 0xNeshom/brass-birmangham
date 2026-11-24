# Phase 2 asset production strategy

**The Calder Marches · Proposed for owner review · 23 November 2026**

The interactive world should read first as an antique industrial atlas. Terrain, transport and labels must remain readable at the overview. A small number of shallow structures should make the industry and engineering legible as the camera moves closer. The supplied visual direction guides atmosphere and relief. The approved Calder Marches plates and original world design guide the actual composition.

## Authority and ownership

| Layer | Owns | Deliverable |
| --- | --- | --- |
| Frozen geography | Normalized locations, outlines, centerlines, identities, connections, crossings and label anchors | [Source registry](design-source/world.json), pinned by the [freeze manifest](GEOGRAPHY_FREEZE_MANIFEST.json) |
| Asset library | Reusable, locally authored silhouettes, pivots, attachments, materials, LODs and provenance | [Modular library](MODULAR_ASSET_LIBRARY.md) and [Blender pipeline](BLENDER_PRODUCTION_PIPELINE.md) |
| Composition | References from canonical IDs to asset recipes, repeatable local offsets, and visual elevations or widths where the freeze provides no engineering dimensions | Separate versioned composition and presentation data, planned in the [R3F spec](R3F_ASSET_INTEGRATION_SPEC.md) |
| Rendering | Mesh assembly, material and light presets, camera, culling and picking | A client scene with a static fallback and accessible HTML controls |
| Interface | Legend, selection details, Day/Night, keyboard navigation and loading status | HTML/CSS with semantic IDs shared by the canvas |

Blender authors silhouettes where actual volume and occlusion matter: warehouse roofs, mill fronts, headframes, chimney profiles, lock gates and bridge kits. Materials carry engraving, masonry, terrain grain, water and controlled emissive detail. R3F produces geographically registered surfaces, routes, terrain relief and placement from data. HTML/CSS carries text and controls. See the [element matrix](ASSET_CLASSIFICATION_MATRIX.md) for the primary method and the supporting layers for each feature.

Build a shared set of structural pieces with five regional palettes and silhouette conventions. Each settlement gets a small recipe with a recognizable arrangement and a signature industry profile. Use real section breaks and distinctive roof shapes rather than treating the twelve places as differently colored copies. Keep the placements attached to the frozen coordinates and the art direction independent of network semantics.

## Day and Night

Each view uses the same world version, transforms, asset IDs, route profiles, mesh topology at a fixed quality tier and camera framing. Day uses parchment, muted topography, soft relief and engraved ink. Night uses charcoal, cool banks and terrain contours, warm copper and small pools of industrial light. Keep canal and rail symbols identifiable when emissive lighting is disabled. Use local masks and shared palette parameters rather than reloading a second world. Follow the [visual language](VISUAL_LANGUAGE.md) and [quality standard](VISUAL_QUALITY_STANDARD.md).

Where the freeze leaves widths, elevations, clearance or structural dimensions undecided, make any visual choices in the presentation layer. Use those values for rendering and review. Geography and transport graphs keep their existing meaning. The prototype should establish whether the board scale, height ranges, label spacing and camera permit the design to read as intended.

## Production decision

Approve the strategy and its provisional budgets first. Build one Greyhaven slice to test a reusable warehouse kit and a rail bridge over the Lower Calder Cut. Approve the visual and performance evidence before expanding any kit. See the [roadmap](PHASE_2_ROADMAP.md) and [performance budget](PERFORMANCE_BUDGET.md).
