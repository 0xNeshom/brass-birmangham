# Procedural Greyhaven Warehouse 01

The reusable R3F component builds the stone plinth, terracotta walls and piers, three recessed bays, timber doors, clerestory windows, gutter, and pitched grey-green roof from native Three.js geometry. The narrow west bay gives a personnel entrance alongside the two wider loading doors. The wall, roof, and trim colors are lit by the consuming scene. The warehouse has no texture or asset loading dependency.

- [ProceduralWarehouse source](../../../src/scene/procedural-warehouse.tsx)
- [Inspection preview source](../../../src/app/design-preview/warehouse/warehouse-preview.tsx)
- [Browser captures](PROCEDURAL_WAREHOUSE_01_PREVIEW.png)
- [Blender render used for visual comparison](../../../art/greyhaven_warehouse_01_preview.png)
- [Reference GLB used for numerical comparison](../../../public/greyhaven_warehouse_01.glb)

Open `/design-preview/warehouse` on the local Next.js server. The inspection route offers three cameras, Day and Night lighting, one or three instances, and a simplified detail mode. The production component has no camera, lighting, or placement logic.

## Component API

`<ProceduralWarehouse />` defaults to width **1.25**, depth **0.70**, height **0.58**, and unit scale. The ground pivot is `(0, 0, 0)`, up is +Y, and the loading façade faces +Z. Model positions remain local. A consumer can pass group transforms, including `rotation={[0, 33.69 * Math.PI / 180, 0]}` for the approved −33.69° heading in the east/south plane.

`width`, `depth`, and `height` scale the normalized warehouse geometry while retaining the ground pivot. `wallMaterial`, `roofMaterial`, and `doorMaterial` replace their corresponding surfaces. The brick piers retain a separate accent material. The caller owns override materials. `detail` takes `standard` or `simplified`. The simpler version retains the three bays and roof silhouette and reduces seams, mullions, and straps.

## Browser measurements

Measured with Chrome 149.0.7827.200, WebGL via SwiftShader, an 1160 × 850 viewport, DPR 1, and no shadow pass. The counters report the rendered warehouse meshes only.

| Mode | Triangles | Draw calls | Unique geometries | Unique materials | Geometry attribute bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard, one instance | 524 | 7 | 7 | 7 | 50,304 |
| Standard, three instances | 1,572 | 21 | 7 | 7 | 50,304 |
| Simplified, one instance | 292 | 7 | 7 | 7 | 28,032 |

Geometry is merged by surface into seven batches. The cache shares those batches and their default materials among mounted instances of the same detail level. The last consumer releases that variant and disposes its resources. Dimensions and placement are transforms, so they do not create additional geometry variants. Each placement still creates a mesh hierarchy and contributes separate draw submissions. Attribute bytes are the shared typed arrays and exclude object, shader, driver, and framebuffer overhead.

## Validation and review

- Browser bounds matched the reference GLB within 1e-6 in all axes. Both measure approximately `[-0.625, 0, -0.35]` to `[0.625, 0.58, 0.35]`. The +Z south view shows all three bays. Applying +33.69° about +Y yields the expected −33.69° east/south heading.
- Inspected actual browser captures from three-quarter, south, and east, plus the three-quarter Night view. The roof pitch, stepped plinth, and façade align with the reference proportions. Browser lighting gives harder surface transitions than the Blender studio render. Day and Night share the same geometry and materials.
- Switching instance count and detail produced the measurements above. Returning to standard restored the original measurements. The browser logged zero errors and requested zero GLB files.
- Targeted ESLint passed. Repository-wide `tsc --noEmit` still reports TS2306 at the pre-existing `/design-preview` index, which imports the empty `src/features/design-preview/design-preview.tsx` file. The isolated warehouse route rendered successfully.

Colors and relief remain intentionally simple at close range. The preview checks the asset in isolation. Atlas placement, hardware performance, and full-world batching remain for owner review.
