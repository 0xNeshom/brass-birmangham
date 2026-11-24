# Phase 2 roadmap

## Gate 0 · Approve the preparation package

Review classification, scale, relief, canal and rail legibility, one warehouse module and one fitted bridge as the proposed production experiment. The owner approves the strategy and Greyhaven scope before production starts.

## Gate 1 · Build the smallest Greyhaven slice

**Input:** frozen `calder-marches-geography-v1.0.0`, [visual quality standard](VISUAL_QUALITY_STANDARD.md), [Blender pipeline](BLENDER_PRODUCTION_PIPELINE.md), [R3F integration spec](R3F_ASSET_INTEGRATION_SPEC.md) and [performance budget](PERFORMANCE_BUDGET.md).

1. Confirm Blender and exporter versions. Start Blender MCP if desired and verify round-trip orientation and scale using a pivot fixture. Check the frozen input against the manifest and use a read-only data adapter.
2. Create an isolated prototype entry point with a client canvas and fallback. Use a north-up and shallow oblique camera. Render the Greyhaven crop using one terrain tile, procedural canal and rail strips, and a sparse procedural vegetation motif. Keep the full world transform before clipping. Confirm the alignment of the crossing with guide or proxy geometry first.
3. Author one reusable warehouse mesh and one reusable bridge kit with editable source and a small GLB per module. Compose three warehouse instances at `greyhaven-warehouses` and fit the bridge to the registered B1 span with canal below rail. Keep local composition offsets in a separate recipe. Use silhouette proxies where needed at low detail.
4. Add Day/Night presets, Greyhaven label and pointer/keyboard selection, and fallback controls. Keep both treatments on the same scene, quality tier and camera. Keep the initial slice limited to two authored module types and the listed procedural layers.
5. Deliver the isolated demo, editable sources, exports with a small asset manifest, paired captures at both target viewports, identity and crossing checks, and performance traces. Present open production choices with the data from the captures.

**Exit:** meet the [visual criteria](VISUAL_QUALITY_STANDARD.md) and [slice performance gates](PERFORMANCE_BUDGET.md), record the round-trip fixtures, and obtain owner approval of the captures before expanding the kits. If a gate misses, fix or rescope the affected prototype layer within the same footprint.

## Gate 2 · Expand by reusable family

Build the minimum terrain and transport set first, then extend the Greyhaven warehouse kit to a second settlement in the same region to prove variation. Add one kit at a time in other regions. Verify that each kit meets pivot, material, LOD, placement and provenance rules before publishing a version. Stress-test full-board instance density and record what changes the performance envelope.

## Gate 3 · Assemble and integrate the full atlas

Compose the remaining settlements from approved kits. Audit all 12 anchors, 29 segments and 13 crossing spans, full board Day/Night parity, keyboard summaries, mobile behavior and fallback. Review the full board and regional close-ups before integrating the atlas with any application entry point beyond the prototype.
