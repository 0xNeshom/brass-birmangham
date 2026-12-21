# Procedural vegetation and industrial props

The kit provides a deciduous tree, a thinner industrial tree from the same branching recipe, a shrub cluster, low grass tufts, a framed crate, a staved barrel with iron hoops, a pointed iron fence section and a Victorian post lamp. The models use native Three.js geometry, muted vertex colors and shared materials. [Component source](../../../src/scene/procedural-environment.tsx) · [Browser preview source](../../../src/app/design-preview/environment-kit/kit-preview.tsx) · [Browser captures](PROCEDURAL_ENVIRONMENT_ASSETS_PREVIEW.png)

Open `/design-preview/environment-kit` in the local Next.js app. The full lineup is an isolated comparison. The preview also supports individual assets, three instances, simplified geometry, and Night lighting.

## Placement API

- `ProceduralEnvironmentAsset` takes `kind`, ordinary R3F group placement props, and optional `width`, `height`, and `depth` scale controls. Height is measured from Y=0. Horizontal controls use the nominal size of the recipe. For fence length, set `width`. For tree foliage, pass `materials={{ foliage }}`. Overrides are caller-owned.
- `ProceduralEnvironmentBatch` takes the same sizing and appearance options plus a read-only array of positive-scale `Matrix4` transforms in the batch parent's frame. Use one batch for nearby copies of the same recipe to keep culling bounds useful.
- Both take `detail="standard" | "simplified"`. `environment="night"` selects an emissive glass material for lamps, with optional `materials.litGlass` override. The environment owns scene lighting. Asset shadow participation is opt-in via `shadows`.

The Y-up asset origin is its local planting or ground anchor. The asymmetric foliage is allowed to extend around that anchor. Asset placement and exclusion masks belong to the assembly layer.

## Measured geometry and instancing

Chrome 149.0.7827.200, SwiftShader WebGL, 1160 × 850 viewport, DPR 1, one pass with no shadows. Each recipe contributes one geometry and draw per active surface after merging. The full kit uses 12 geometries and five active materials.

| Asset | Standard triangles | Simplified triangles | One instance draws | Three instanced copies, triangles / draws |
| --- | ---: | ---: | ---: | ---: |
| Deciduous tree | 408 | 228 | 2 | 1,224 / 2 |
| Industrial tree | 368 | 188 | 2 | 1,104 / 2 |
| Shrub cluster | 140 | 60 | 1 | 420 / 1 |
| Ground vegetation | 72 | 36 | 1 | 216 / 1 |
| Crate | 228 | 156 | 1 | 684 / 1 |
| Barrel | 192 | 112 | 2 | 576 / 2 |
| Fence | 276 | 156 | 1 | 828 / 1 |
| Lamp | 252 | 156 | 2 | 756 / 2 |

Geometry is shared by kind and detail. The palette is shared across active recipes. Instancing adds per-instance matrices and preserves the surface draw count. Cached geometry and materials are released after their final consumers, and instance buffers are disposed on batch removal. Full lineup cost is **1,936 triangles and 12 draws**, in both Day and Night.

## Validation

Chrome checked Y=0 ground contact and the nominal height of every default asset, confirmed that simplified detail retained height, and exercised a three-copy batch for each recipe. The lamp changed only its glass material when Night was selected. The browser measured the same three scene lights for a single lamp, the lamp batch, and the full lineup. Review captures showed the distinct tree canopies, restrained iron and timber details, and the warm lamp lenses.

The browser reported zero console errors and made zero GLB, glTF or KTX2 requests. Targeted ESLint passed. All 19 frozen geography hashes matched. Repository-wide type checking remains blocked by TS2306 at the existing design preview index, which imports an empty component file. The isolated environment preview rendered successfully. Culling across the full geography and hardware frame times remain outside these isolated measurements.
