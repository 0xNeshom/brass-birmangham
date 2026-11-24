# Greyhaven Warehouse 01

**Phase 2.2.1 · 24 November 2026 · Ready for owner review**

One reusable late Victorian warehouse with a stone plinth, brick piers and gables, two recessed timber loading bays, a personnel door, clerestory windows and a pitched slate roof with restrained seams. Surface variation is carried by vertex colors.

- [Editable Blender scene](../../../art/greyhaven_warehouse_01.blend)
- [Warehouse GLB](../../../public/greyhaven_warehouse_01.glb)
- [Three-quarter south façade render](../../../art/greyhaven_warehouse_01_preview.png)
- [Parameterized build source](../../../art/create_greyhaven_warehouse_01.py)

## Dimensions and placement

The footprint is **1.25 × 0.70 scene units** at scale 1. The provisional ridge height is **0.58** and the wall eave datum is **0.386**. `HEIGHT` and `EAVE` in the build source control those dimensions. The module pivot is the center of the footprint on Blender Z = 0. The local long axis is +X and the loading façade faces local −Y.

The reusable export has identity rotation. To follow the middle proposal, apply **+33.69° about Blender Z** or **+33.69° about Three.js Y**. This produces a −33.69° long-axis heading in the east/south plane, with the loading face toward the south side of the row. The existing middle placement is local (1.425, −0.1) in the crop. [Placement plan](ASSET_PLACEMENT_PLAN.md)

## Export and validation

| Check | Result |
| --- | --- |
| Source | Blender 5.3.0. Authored and inspected through the connected MCP workflow, then saved as a standalone Blender file and reopened for a Cycles render. |
| Inventory | One root, six mesh objects, six materials, 296 faces and 596 triangles. Camera and lights are kept in the separate preview collection. |
| Blender geometry | Ground min Z = 0. Bounds X ±0.625, Y ±0.35, Z 0–0.58 within 1e-6. The build checked closed, consistently oriented component meshes before export. |
| Export | Blender I/O 5.3.43. GLB, named collection `ASSET_Greyhaven_Warehouse_01`, world origin, +Y up, apply modifiers, export materials and extras. Camera, lights, animation and full intermediate collection hierarchy were disabled. |
| GLB | 52,664 bytes. Valid glTF 2.0 header, JSON and BIN chunks. One root with six mesh children, six PBR materials and vertex colors. Embedded geometry buffers and no external dependencies. |
| Three.js | GLTFLoader r186 parsed the export successfully. Bounds were approximately [−0.625, 0, −0.35] to [0.625, 0.58, 0.35]. Loading doors lie on +Z. Exported triangle winding agrees with the exported normals. The placement rotation yielded long axis (0.83205, 0, −0.55470) and front direction (0.55470, 0, 0.83205). |
| Frozen baseline | The crop validator passed and all 19 frozen artifact hashes matched. |

The preview is a Blender studio render. Runtime verification covered GLTFLoader and numeric checks in Node. Browser shading, Day/Night appearance at atlas zoom, and lower detail meshes remain for later review. The asset uses six small material primitives and no textures. The module is ready for the owner to review before scene assembly.
