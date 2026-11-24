# Blender production pipeline

Status — proposed for owner review, 23 November 2026. Applies to `calder-marches-geography-v1.0.0`. Production begins after strategy approval. The proposed budgets below require validation in the first browser slice.

## Source and export ownership

Blender owns reusable architectural silhouettes, trees, structural bridge modules, lock fittings, docks and props. The browser owns canonical placement, route ribbons, terrain relief and city assembly. Keep editable modifiers, Geometry Nodes graphs and bake sources in `.blend` sources. Export evaluated copies with stable triangulation and supported PBR material channels. The existing `art/after-rain.blend` and `art/create_after_rain.py` belong to the existing illustration workflow. Establish a separate proposed `art/brass-world/` library and `public/brass-world/` runtime export directory when production is approved.

Record the exact Blender version, glTF exporter version and MCP tool availability before the first authoring task. The host exposes Blender MCP tooling, but the preparation inspection could not connect to its localhost:9876 endpoint. Record a working connection and validate exporter behavior in an actual fixture round trip before production. Save before MCP mutations, identify target collections explicitly and report the changed objects. Export scripts must accept explicit asset IDs and output directories and fail with a useful error when input is incomplete.

## Scene organization

Use one source file per small family, with collections `REFERENCE`, `SOURCE`, `EXPORT`, `BAKE` and `VALIDATION`. Reference geography is read-only and excluded from export. SOURCE retains editable detail. EXPORT contains evaluated meshes grouped under one asset root per variant and LOD. BAKE contains high-detail donors and cages. VALIDATION holds scale, pivot and asymmetric axis fixtures. Keep lights and camera in a separate preview collection excluded from GLB export.

Name roots `asset_<family>_<variant>_v<major>`, mesh objects `mesh_<family>_<variant>_lod0`, and sockets `socket_<purpose>_<index>`. Use lowercase ASCII identifiers and underscores. Names identify assets rather than cities. Preserve canonical entity IDs in a separate placement manifest, never by renaming reusable roots to settlement names.

## Units, axes and pivots

Adopt a proposed board width of 150 scene units and height of 100. One Blender unit equals one browser scene unit. These are cartographic display units. The canonical source supplies no metre scale or engineered elevations. Model proportions are art direction values with a separate revision from the geography.

Canonical JSON uses `position.x` and `position.y` for normalized east and south coordinates. In the equations below, `u = position.x` and `v = position.y`. Blender board placement is `(150(u − 0.5), 100(0.5 − v), elevation)`. Browser placement is `(150(u − 0.5), elevation, 100(v − 0.5))`. Blender uses +X east, +Y north and +Z up. The glTF axis conversion maps these to browser +X east, −Z north and +Y up. Apply that conversion once through the exporter. Local asset roots receive no extra corrective 90-degree rotation at runtime.

A standalone module remains centered at its own local origin. Buildings, trees, chimneys and props use the ground-contact center. A modular wall uses the left ground joint and extends along local +X. Bridges and aqueduct decks use the span midpoint at deck surface, length along +X, width along +Y and height along +Z in Blender. Lock gates pivot at their hinge. Document sockets in local coordinates. Export root scale is `(1,1,1)` and rotation is identity, with intended dimensions baked into evaluated mesh data. Avoid negative scale.

Set visual building widths initially around 0.4–1.2 scene units and industrial halls around 1–2.5. Match the atlas depth bands at W=150 with engraving relief at or below 0.12 units, ordinary architectural plaques around 0.3–0.6, landmark silhouettes around 0.9–1.5 maximum and a substrate extending 0.9 below the surface. Treat footprint ranges as slice calibration values and preserve those depth limits during calibration. Regional variation changes modules and material recipes. It must preserve settlement anchors and route clearances.

## Geometry and LOD contract

| Family | LOD0 triangle ceiling per reusable module | LOD1 target | LOD2 target |
| --- | --- | --- | --- |
| House or warehouse shell | 600 | 40–60% of LOD0 | 80–150 triangles |
| Factory or textile hall | 2,500 | 40–60% | 200–400 triangles |
| Tree | 300 | 100–150 triangles | 20–40 triangles |
| Bridge or viaduct span | 1,500 | 40–60% | 150–300 triangles |
| Chimney, lock fitting or dock section | 400 | 40–60% | 40–100 triangles |
| Small prop | 120 | 40–60% | omit below visibility threshold |

Count evaluated triangles, including repeated submeshes, after modifiers and export. A complex structure comprises a bounded number of these modules and still obeys the scene limits in [Performance budget](PERFORMANCE_BUDGET.md). Keep silhouettes, abutment sockets and span bounds identical across LODs. Use one material per common module, with a maximum of two when an emissive window layer is necessary. Window recesses and brickwork belong in material detail at atlas distance. LOD selection uses projected size and hysteresis defined by the performance budget. glTF file naming alone does not enable runtime LOD selection.

## Materials and textures

Name shared materials `mat_<surface>_<variant>_v<major>`, for example `mat_brick_ochre_v1`, `mat_slate_dark_v1` and `mat_iron_soot_v1`. Use glTF-compatible base color, metallic, roughness, normal and emissive channels. Bake unsupported Blender node effects. Base color and emissive textures carry color data. Normal and roughness/metallic masks carry numeric data. Record channel packing and color interpretation in the asset record.

Start common materials at 512 square pixels, architecture atlas sheets at 1024 and a maximum of 2048 only after the slice proves a visible need. Use shared atlases and padding sufficient for the mip chain. Avoid one texture set per settlement. Keep source textures with the editable family. GLB exports embed only required runtime images. Runtime material recipes control Day/Night exposure, water tint, fog and window emission, with the same mesh and UVs in both treatments.

## Export and versioning

Export selected EXPORT roots to individual binary glTF files using stable, explicit settings. Include meshes, UVs, normals and required material channels. Exclude preview lighting, cameras, helpers and high-detail bake objects. Realize only required Geometry Nodes geometry on the export copy. Export one prototype per reusable module and let R3F create instances.

Use immutable versioned names such as `factory_hall_a_v1.0.0_lod0.glb`. A sidecar asset record contains asset ID, semantic version, source path, Blender/exporter versions, content hash, scene-unit bounds, pivot/socket definitions, triangle/material counts, texture dimensions, license/provenance, LOD paths and dependency list. A pivot, socket or scale change requires a major revision. Geometry refinements with compatible assembly behavior use a minor revision. Material corrections use a patch revision. Placements pin exact versions. Replace an approved file through a new version and update the explicit manifest reference.

## Coordinate preservation and validation gate

Import a disposable reference collection from canonical data using the documented transform and retain baseline ID and source SHA-256 in the export report. Export reusable models in local coordinates. Global placement stays in the browser manifest. Terrain and transport paths derive from the canonical registry. Artist fitting may adjust a module within a visual footprint, with a documented offset, while the canonical anchor and crossing coordinates remain fixed.

Before accepting each export, verify unique names, identity root transform, dimensions, origin, normals, visible seams, UV padding, supported materials, missing images, evaluated triangle count and LOD bounds. Check manifold geometry where a closed solid is required. Open foliage and ribbon surfaces are allowed when intentional. Reopen the GLB in the target browser renderer and compare its bounds and material channels with Blender.

The first round trip must use an asymmetric fixture showing east, north and up, a known 1-unit dimension, a ground pivot and distinct material channels. Check all four board corners and center against the frozen frame. Top-left becomes `(-75, elevation, -50)` in the browser, bottom-right becomes `(75, elevation, 50)`, and the center becomes `(0, elevation, 0)`. Require positional agreement within `0.00001` scene units for transformed canonical points. Check Day/Night matrices for exact equality. Record the source hash before and after production tooling. Any mismatch fails acceptance and requires correcting the adapter/export settings before further assets.

The validation report records actual browser/device, exporter settings, bounds, counters, captures and outstanding failures. Scene performance and visual acceptance follow [Performance budget](PERFORMANCE_BUDGET.md) and [Visual quality standard](VISUAL_QUALITY_STANDARD.md).
