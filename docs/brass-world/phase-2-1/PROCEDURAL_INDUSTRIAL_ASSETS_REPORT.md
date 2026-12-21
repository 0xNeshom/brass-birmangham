# Procedural industrial factory and workshop

The factory has a long machine hall with a repeated window rhythm, a lower pitched power house, and a tapered brick stack. The smaller workshop uses a street-facing gable, a single wide repair door, and smaller sash windows. Both use terracotta walls, darker structural brick, stone foundations, timber doors, and grey-green roofs to match the warehouse and B1 material family.

- [Factory and workshop components](../../../src/scene/procedural-industrial-buildings.tsx)
- [Browser preview source](../../../src/app/design-preview/industrial-works/works-preview.tsx)
- [Captured browser views](PROCEDURAL_INDUSTRIAL_ASSETS_PREVIEW.png)

Open `/design-preview/industrial-works` in the local Next.js app. The preview offers each building alone, three identical copies, or both together. It also offers front and three-quarter cameras, Day and Night lighting, and simplified geometry.

## Component API

| Component | Default width × depth × height | Options |
| --- | --- | --- |
| `ProceduralIndustrialFactory` | 1.86 × 0.98 × 0.98 | `roof="gable"\|"sawtooth"`, `chimney="tapered"\|"square"\|"none"` |
| `ProceduralIndustrialWorkshop` | 0.90 × 0.62 × 0.51 | `vent` (off by default) |

Both accept `width`, `depth`, `height`, `detail="standard"\|"simplified"`, `environment="day"\|"night"`, `materials` overrides by surface, and ordinary R3F group transforms. The dimensions are provisional scene units. The factory's height includes the stack by default. With the stack omitted, the roof sets the natural height unless a height override is supplied. Both assets use a centered ground pivot, +Y up and +Z facing the door façade.

The environment setting is supplied by the consuming scene. Night selects a shared warm emissive glazing material. Geometry and placement stay identical, and lighting belongs to the scene. Caller-supplied materials remain caller-owned.

## Measurements

Measured with Chrome 149.0.7827.200 and SwiftShader WebGL at 1160 × 850, DPR 1, with a single render pass and no shadows.

| Preview | Triangles | Draw calls | Unique geometries | Active materials | Shared geometry attribute bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| One factory | 716 | 7 | 7 | 7 | 68,736 |
| Three factories | 2,148 | 21 | 7 | 7 | 68,736 |
| One workshop | 264 | 7 | 7 | 7 | 25,344 |
| Three workshops | 792 | 21 | 7 | 7 | 25,344 |
| One of each | 980 | 14 | 14 | 7 | 94,080 |
| Simplified factory | 556 | 7 | 7 | 7 | 53,376 |
| Simplified workshop | 196 | 7 | 7 | 7 | 18,816 |

Warehouse 01 measures 524 triangles and seven draw calls. B1 measures 720 triangles and six. The factory stays close to B1's geometry cost and the small workshop is lighter. Both batch repeated parts by surface and share the resulting geometry for identical shapes. Changing dimensions scales the base geometry. All variants use the same default material palette. The last mounted consumer releases each geometry variant, and the palette is released after the last industrial asset. Attribute bytes exclude mesh objects, shaders, driver allocations, and framebuffers.

## Validation

Inspected the three-quarter, front elevation, and Night captures for both buildings, plus the paired Day and Night views. The factory silhouette reads as a broad hall and stack, while the workshop reads as a compact gabled repair shop. The final captures show closed roof joins, readable glazing under both lighting setups, and shared material character at a common scale.

Chrome checked both default bounds and ground pivots to within 1e-6, verified unchanged bounds and triangle counts after Night switching, and confirmed reuse for the three-instance and mixed displays. The browser logged zero errors and requested zero glTF or GLB files. The measured and captured configurations use the default roof and stack, with the optional workshop vent off. Alternate silhouettes and full-world hardware performance still need review.

Targeted ESLint passed. The crop validator matched all 19 frozen hashes. Repository-wide type checking still reports TS2306 at the pre-existing design preview index because its imported component file is empty. The isolated industrial works route rendered successfully.
