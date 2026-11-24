# Phase 2 preparation report

**Preparation delivered for owner review · 23 November 2026**

## Repository findings

| Area | Observed state |
| --- | --- |
| App and versions | Next.js App Router under `src/app`. Installed and declared versions matched for Next.js 16.4.5, React 19.2.4, TypeScript 5.9.3, Three.js 0.186.0, React Three Fiber 9.8.2 and Drei 10.7.9. |
| Existing Three.js scene | [IndustrialHero](../../src/scene/industrial-hero.tsx) loads its client canvas dynamically with SSR disabled. It holds React state for visibility, foreground, motion, fallback and focus. [IndustrialCanvas](../../src/scene/industrial-canvas.tsx) uses an orthographic camera, hard-coded procedural primitives, instancing, frame updates, Drei adaptive DPR and performance monitoring. It includes demand rendering when paused and uses a mobile quality tier. It is a separate vignette used by application views. |
| Other rendering and state | [AfterRain](../../src/scene/after-rain.tsx) uses a separate 2D canvas with photo and masks from `public/after-rain/`. The [tournament provider](../../src/features/tournament/provider.tsx) uses React context/state. The inspected world-related paths have no existing canonical world renderer, GLB asset loader, or shared atlas Day/Night state. |
| Art and public assets | `art/after-rain.blend` and `art/create_after_rain.py` are existing source art. `public/after-rain/`, `public/fonts/` and `public/industrial-fallback.svg` are existing runtime assets. Phase 1 source/scripts and review plates are under `docs/brass-world/`. |
| Blender MCP | The Blender tool exposes add-on status and scene inspection. The status probe could not connect to Blender at `localhost:9876`. Blender/add-on versions and exporter behavior remain unverified. The pipeline includes validation on a live session or local Blender after approval. |
| Canonical design | [Frozen world JSON](design-source/world.json) defines the normalized 3:2 map. The committed [validation report](GEOGRAPHY_VALIDATION_REPORT.json) records 12 settlements, 5 regions, 29 segments, 12 crossings and 13 spans with shared Day/Night geometry. [Visual Language](VISUAL_LANGUAGE.md) describes both treatments and relief hierarchy. |

## Deliverables

| Document | Decision captured |
| --- | --- |
| [Asset Production Strategy](PHASE_2_ASSET_PRODUCTION_STRATEGY.md) | Authority, ownership and recommended production split |
| [Asset Classification Matrix](ASSET_CLASSIFICATION_MATRIX.md) | Per-element method, reusability, inputs, Day/Night, interaction and cost |
| [Modular Asset Library](MODULAR_ASSET_LIBRARY.md) | Reusable pieces, regional design and settlement composition |
| [Blender Production Pipeline](BLENDER_PRODUCTION_PIPELINE.md) | Authoring, transforms, export, validation and versioning |
| [R3F Asset Integration Spec](R3F_ASSET_INTEGRATION_SPEC.md) | Registry consumption, procedural geometry, loading, selection, camera and styling |
| [Visual Quality Standard](VISUAL_QUALITY_STANDARD.md) | Greyhaven slice, canonical IDs, review captures and measurable criteria |
| [Performance Budget](PERFORMANCE_BUDGET.md) | Proposed tier budgets and a reproducible profiling protocol |
| [Phase 2 Roadmap](PHASE_2_ROADMAP.md) | Approval gates and executable prototype scope |

The nine-document package proposes a board scale, presentation elevation and width rules, device classes, and performance limits. The prototype will establish whether those assumptions hold. The source registry remains authoritative for geographic and network meaning.

Delivery checks found nine new Markdown documents, valid local link targets, and matching SHA-256 hashes for all 19 frozen artifacts. There were no tracked file changes. Prototype and rendering performance remain unmeasured.

The recommended first implementation after owner approval is one Greyhaven crop with a repeatable warehouse module, a fitted B1 bridge kit, procedural terrain, vegetation, canal and rail, and one shared scene with Day and Night presets. Use the [Gate 1 brief](PHASE_2_ROADMAP.md#gate-1--build-the-smallest-greyhaven-slice) as the implementation handoff.
