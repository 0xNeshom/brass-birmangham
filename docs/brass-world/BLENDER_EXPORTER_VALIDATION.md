# Blender GLB exporter validation

**Status: PASS for the isolated exporter and Three.js loading smoke test.** This validates a simple mesh export only. It does not approve production asset quality.

## Environment

- Blender 5.3.0, MCP add-on 2.0, protocol 16. MCP was connected and live scene inspection succeeded.
- Original unsaved scene `Scene` used EEVEE, metric units, meters, unit scale 1.0. It contained the default `Cube`, `Light` and `Camera`.
- Blender registered `bpy.ops.export_scene.gltf`. Project dependencies already include Three.js 0.186.0 and `three/examples/jsm/loaders/GLTFLoader.js`. No dependencies were added.
- The prior disposable scene `VALIDATION_GLTF_SMOKE` had been removed after its test. Its generated objects were orphaned in Blender data, while the current active scene contained the default cube. Its selection-based export included that cube, demonstrating that viewport selection was not a sufficient isolation boundary.

## Corrected isolated export

A dedicated `SmokeTest_Export` collection was created in the current unsaved scene. It contains exactly `Warehouse_Body`, `Warehouse_Roof` and `Warehouse_Door`. Each is an explicitly created mesh with the shared `SmokeTest_Material`. The default cube, light and camera remain outside the collection. Blender's exporter log reports exactly those three named mesh objects. The original scene was not saved or replaced.

- Output: `/tmp/brass-glb-validation/warehouse_smoke_retry.glb`
- Size: 3,392 bytes; nonzero.
- Operator: `bpy.ops.export_scene.gltf`
- Configuration: `export_format='GLB'`, `collection='SmokeTest_Export'`, `export_yup=True`, `export_apply=True`, `export_materials='EXPORT'`, `export_cameras=False`, `export_lights=False`, `export_extras=False`, `export_hierarchy_full_collections=False`, `collection_center_mode='WORLD_ORIGIN'`.
- Export returned `FINISHED`. No external textures were needed or referenced.

## Independent GLB inspection

A Node script read the binary container and inspected the embedded glTF JSON. The header magic is `glTF` (`0x46546c67`), version 2, declared length 3,392 bytes, matching the file. The root scene is `SmokeTest_Export` and contains only the three expected nodes. Each node references one mesh primitive. Each primitive references the single `SmokeTest_Material`. No cube, light, camera or unexpected geometry is present. The GLB had no texture entries.

| Measurement | Expected in Blender coordinates | Actual in GLB / Three.js coordinates | Result |
| --- | --- | --- | --- |
| Body dimensions | 4 × 2 × 2 m (X east, Y north, Z up) | 4 × 2 × 2 m (X east, Y up, Z north/south) | PASS |
| Roof bounds | X ±2.2, Y ±1.2, Z 2.0–2.6 m | X ±2.2, Y 2.0–2.6, Z ±1.2 m | PASS |
| Door bounds | X ±0.45, Y -1.01, Z 0–1.5 m | X ±0.45, Y 0–1.5, Z 1.01 m | PASS |
| Combined bounds | X ±2.2, Y -1.2–1.2, Z 0–2.6 m | X ±2.2, Y 0–2.6, Z ±1.2 m | PASS |
| Combined dimensions | 4.4 × 2.6 × 2.4 m | 4.4 × 2.6 × 2.4 m | PASS |

**Dimension note:** The roof's horizontal half-depth is 1.2 m. Blender-space combined geometry is X ±2.2, Y -1.2–1.2, Z 0–2.6, giving dimensions 4.4 × 2.6 × 2.4 m, which matches the Three.js bounds. Body origin is its geometric center at (0,0,0), with its base at Z=0. Roof and door origins are mesh-local with object transforms identity; pivots are not yet normalized to production conventions. The door is a thin coplanar mesh attached on the south face. This is adequate for axis/scale smoke testing, not a production modeling contract.

## Three.js load

The installed `GLTFLoader.parse` loaded the new GLB from memory without error. It returned scene `SmokeTest_Export` with exactly `Warehouse_Body`, `Warehouse_Door` and `Warehouse_Roof`. Three.js `Box3` measured minimum `[-2.2, 0, -1.2]`, maximum `[2.2, 2.6, 1.2]`, dimensions `[4.4, 2.6, 2.4]`. The +Z-up Blender geometry became +Y-up Three.js geometry as configured. Material reference remained `SmokeTest_Material`. A visual browser/WebGL render and browser console inspection were not performed, so appearance is verified by material data only.

## Final criteria

1. Collection-scoped export only: PASS.
2. No default cube or unrelated objects: PASS.
3. All three expected objects and no unexpected GLB nodes: PASS.
4. Numerical scale and axis conversion: PASS.
5. Scene hierarchy and material reference: PASS.
6. Independent GLB container/JSON inspection: PASS.
7. Three.js GLTFLoader parse: PASS.
8. Browser-rendered appearance and browser console: NOT RUN.

**Overall: PASS for the requested export and Three.js loading acceptance checks.** Browser-rendered appearance remains unverified. The test GLB stays under `/tmp/brass-glb-validation/` and is not a production asset. No canonical geography, app code, or production scene was changed.
