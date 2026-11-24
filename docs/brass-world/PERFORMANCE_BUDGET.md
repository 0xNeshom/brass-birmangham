# Phase 2 performance budget

These are initial allocations, pending measurements on the Greyhaven slice and then a full-board load rehearsal. Count actual rendered geometry and passes at the busiest supported overview and close views. All byte limits below use MiB.

| Metric | Full board desktop | Full board mobile | Greyhaven slice desktop / mobile |
| --- | ---: | ---: | ---: |
| Draw submissions per frame, all passes | 160 | 80 | 45 / 30 |
| Triangles submitted per frame, all passes | 250,000 | 100,000 | 35,000 / 20,000 |
| Resident texture estimate, including mips and texture-backed targets | 64 MiB | 32 MiB | 16 / 8 MiB |
| Geometry memory estimate, GPU buffers | 32 MiB | 16 MiB | 6 / 4 MiB |
| Combined initial asset transfer, including map data, models and textures | 5 MiB | 3 MiB | 1.5 / 1 MiB |
| Largest individual near-detail GLB, including embedded maps | 0.75 MiB | 0.40 MiB | 0.40 / 0.30 MiB |
| p95 frame interval during camera motion | ≤20 ms | ≤34 ms | ≤20 / ≤34 ms |
| Cold navigation to interactive map | ≤4 s | ≤6 s | ≤3 / ≤4 s |
| DPR cap | 1.5 | 1.0 | 1.5 / 1.0 |
| Real-time shadow maps | One 1024² map, local caster set | Zero | One / zero |

This is an asset transfer budget. Record app JS and total transfer separately. Count downloaded bytes from the browser, decoded geometry by attribute and index sizes, and texture bytes using actual GPU formats and mip levels. RGBA8 1024² with a full mip chain uses about 5.33 MiB before array layers or cube faces. Count shared textures once and include duplicated textures if separate GLBs create separate allocations. Record approximate memory when the browser cannot expose reliable GPU totals.

## Allocation and degradation

- Batch repeated architecture, ties and vegetation by geometry, material, LOD and spatial cell. Count shadow and material passes too. Keep batch bounds local enough to cull individual districts. Merge static strips in chunks that share a material.
- Start LOD changes near projected bounds of 40 and 12 CSS pixels, with 20% hysteresis. Calibrate against legibility and actual zoom ranges. A smaller mesh, silhouette or engraved mark carries the same canonical anchor. Compare mode parity at a fixed camera and tier.
- Use one shared surface set per regional group, sparse emissive masks and bounded screen coverage for smoke. Defer reflections, bloom, animated water and smoke in the slice. Use baked or material contact cues on mobile and downgrade desktop shadow count before reducing cartographic detail.
- Load map data and the minimum overview art first, then visible detail. Reuse in-flight and cached resources across modes, and cap concurrent GLB requests initially at four desktop and two mobile. Cancel obsolete scheduled work, retry missing assets via a bounded action, and use a same-anchor fallback. Degrade decorative effects, shadows, DPR and mesh detail before reducing the readability of routes and controls.
- Render on demand when still. Idle should settle without continuous submissions during a 10-second observation. Suspend rendering when hidden, and restore a usable fallback on context loss.

## Measurement protocol

1. Use a production build. Record the device, OS, browser, GPU, viewport, DPR, quality tier and build revision. Start with an integrated-GPU desktop and a midrange Android physical device. Use desktop Chrome and Android Chrome first, with an iOS Safari compatibility pass before full board rollout. Desktop and mobile viewport targets are 1440 × 900 and 390 × 844 CSS pixels.
2. Use three cold and three warm loads per target with Day as default. Record the median and worst time to the first frame with terrain, both routes and usable controls. Gate every cold slice run against the table. For repeatability, start at 20 Mbps/40 ms RTT desktop and 8 Mbps/100 ms RTT mobile. Report network shaping and cache mode.
3. For each mode and device, capture three 30-second runs of zoom-in, pan across the crossing, select the settlement, switch mode, and zoom out. Include mobile touch and reduced motion. Record p95 frame interval in each moving segment, draw calls, triangles, long tasks and asset decode/upload spikes. Use renderer counters aggregated across all passes and a browser trace for corroboration.
4. Repeat Day/Night switching ten times at one camera and verify network requests and resident resource estimates stabilize. Verify the fallback and remount, and compare captures at LOD thresholds for flicker and loss of key labels.
5. After slice approval, distribute repeated slice assets in representative spatial chunks for a full-board stress run. Run real full-world checks as regions are added. Do not extrapolate frame rate from the slice by multiplying its size. Calibrate texture formats, shadow cost, thresholds, limits and device coverage from these captures before production scale-up.

Test the budgets for both geographic overview and highest supported detail. Record open assumptions about texture formats/decoders, projected LOD thresholds, cold bandwidth, thermal behavior, and cost of whole-board overlays with each gate decision.
