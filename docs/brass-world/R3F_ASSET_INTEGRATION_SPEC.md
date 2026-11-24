# R3F asset integration specification

Status — proposed integration architecture for owner review, 23 November 2026. Baseline `calder-marches-geography-v1.0.0`.

## Existing integration and proposed boundaries

The repository declares Next.js 16.4.5, React 19.2.4, React Three Fiber 9.8.2, Drei 10.7.9 and Three.js 0.186.0 in `package.json`. `src/scene/industrial-canvas.tsx` already uses an orthographic Canvas, instanced boxes/cylinders, AdaptiveDpr, PerformanceMonitor and a demand/continuous frame-loop switch. `src/scene/industrial-hero.tsx` dynamically loads that canvas with SSR disabled and manages visibility, reduced motion, readiness and failure through React state. Its hardcoded industrial arrangement provides implementation patterns for a future world view.

Use a dedicated future client world entry and keep loading/error handling at its boundary. Before implementation, read the relevant installed Next.js guides in `node_modules/next/dist/docs/`. Reuse installed libraries first. The architecture below defines contracts for later work and creates no runtime modules in this preparation task.

| Layer | Owns | Inputs and outputs |
| --- | --- | --- |
| Frozen geography | Positions, polygons, ordered segments, endpoints, crossing semantics and IDs | Read-only `design-source/world.json`, baseline ID and source hash |
| Presentation recipes | Asset catalog, module choices, visual dimensions, local offsets, deterministic seed, elevation profiles and palette | Separate versioned data referencing canonical IDs |
| Geography adapter | Unit transform, deterministic derived geometry and anchor resolution | Canonical records to immutable scene records |
| Asset cache | Versioned GLB/texture load lifecycle and shared mesh/material resources | Catalog keys to reusable resources |
| World renderers | Terrain, transport, settlement batches, structures and vegetation | Scene records plus quality and environment state |
| Interaction and camera | Selected canonical ID, focus request, picking and framing | Semantic IDs and bounds, independent of mesh names |
| HTML interface | Accessible settlement list, selected details, environment control and failure/loading status | Shared selection and environment state |

Geography and presentation recipes must load independently of authentication, database records or tournament state. React state at the world boundary initially owns environment, selection and quality. Camera animation uses refs and frame updates rather than causing a React render per frame. Introduce a state library only if later requirements demonstrate a need.

## Canonical coordinates and presentation elevation

The JSON coordinate keys are `x` and `y`, equivalent to normalized east `u` and south `v`. Adopt the proposed display dimensions `W=150`, `H=100`. Browser coordinates are `X=(u−0.5)W`, `Y=elevation`, `Z=(v−0.5)H`. Preserve the 3:2 ratio in every view. Reverse picking on the board uses `u=X/W+0.5`, `v=Z/H+0.5`. Resizing changes camera framing and pixel resolution rather than board scale.

Elevation is presentation data because the freeze intentionally defers engineering heights and gradients. Start shallow relief in the slice, preserving all horizontal paths and anchors. Building placement resolves the canonical settlement point, then adds a versioned local composition offset transformed in scene units. Label offsets resolve from their own label records. A layout offset never writes back to the city record. Shared adapters handle terrain, camera anchors, selection targets and labels so they cannot diverge through separate coordinate formulas.

Use the Blender exporter axis contract from [Blender pipeline](BLENDER_PRODUCTION_PIPELINE.md). Modules arrive Y-up after the exporter's glTF conversion. Apply local yaw, uniform scale and placement once. Treat the exported source-unit contract as authoritative and fail validation when an asset requires unexplained corrective rotation or scale.

## Asset loading and lifecycle

Resolve asset ID and exact version to catalog URLs, with declared LODs, material keys, bounds and socket information. Load GLB resources through the installed Drei GLTF loading facility within a client Suspense boundary. Verify its version-specific API against installed package types before implementation. Preload only the selected slice kit. Lazy-load regional kits when their view or selection needs them.

Cache immutable geometry and textures by versioned URL. For a unique hierarchy, clone its object hierarchy while sharing geometry and shared materials. For repeated compatible meshes, batch using instanced meshes by geometry, material recipe, LOD and shadow policy. Avoid mounting the same scene object under multiple parents. Clone a material only when its parameters truly vary outside instance attributes, and keep the number of recipe variants bounded.

Define ownership explicitly. Scene unmount removes instance containers and listeners. Shared cached geometry/textures stay alive until their final user releases them. Dispose uniquely owned generated geometry, materials and render targets when replaced. Cancel or ignore stale async completions after unmount. Asset failures produce a labeled geometric proxy and an accessible retry control, while successful resources remain usable. A WebGL/context failure exposes a static atlas fallback and settlement navigation in HTML.

## Procedural terrain and transport

Triangulate canonical terrain polygons and derive shallow relief within their existing footprints. Use a bounded tessellation grid only where relief requires it. Mountains and hills use shared silhouette modules or deterministic height fields clipped to the approved terrain geometry. Preserve riverbanks, route corridors and settlement anchors when assigning relief. Flat areas use large shared surfaces and terrain material recipes. Forest and field scatter is deterministic from baseline ID, terrain ID and presentation seed, with explicit exclusions around transport and settlement footprints.

Generate river/canal water as ribbons from the frozen ordered segment polyline. Maintain endpoint positions exactly. Tessellation may subdivide a straight segment without moving its centerline. Any smoothing that shifts the approved path requires a separately reviewed geography revision. Water width, bank profile and surface elevation are presentation settings recorded by segment/network type. Connected water surfaces must meet without gaps. An aqueduct preserves separate upper and lower water surfaces.

Generate rails along the frozen railway centerline, with the two rails as offset ribbons and repeated sleepers instanced only at detail distances. Terrain and route elevation profiles must agree at endpoints. At physical crossings the renderer reads the registered `above`, `below`, structure and span IDs. Crossings never imply a graph junction. Connectivity comes from explicit shared node IDs and registered transfers.

For each nested physical span, resolve its fixed midpoint and ordered `geometry` endpoints. Transform those endpoints before computing span length and direction, because the frame has different width and height scales. Align the module's local +X to the endpoint vector in browser XZ. With Three.js Y rotation, use `yaw=atan2(−deltaZ, deltaX)`. Derive this from transformed geometry rather than assuming `orientation_radians` is already a browser yaw. Select a modular deck length or scale only the designated deck section, preserving parapet thickness and abutments. Connect the above route's visual elevation profile continuously to both deck sockets and keep the below route independent. Presentation clearance remains an art parameter until engineering data exists. Validate both over/under order and horizontal canonical endpoints.

The drawn B1 span and railway centerline are distinct frozen geometries. In the 150 × 100 frame, the rail/canal centerline intersection is roughly 0.024 scene units from the registered span center, and the span guide and rail tangent differ slightly. Keep the registered pose and use deck width and socket fit to cover the unchanged railway centerline. Place visual approach joins on the rail at the deck edges and keep the canal open below. If the fit cannot meet the visual standard, adjust the module or presentation dimensions and recheck.

## Settlement composition and selection

Each settlement recipe references a region family, primary industry, station/wharf infrastructure, asset versions and a fixed seed. Compose a small set of shared shells, roofs, chimneys, yards and vegetation, with density and silhouette hierarchy drawn from the registry. The twelve settlements receive individual composition recipes using the five regional kits. Generate layout records once per recipe revision. Keep decoration within approved presentation footprints and exclusion masks.

Every rendered instance maps to a semantic record containing `entityId`, `assetId`, `instanceIndex` and optional parent settlement ID. Picking translates an instance hit through a stable lookup table. LOD or batch reordering rebuilds that lookup atomically. Use coarse selection proxies for settlements and structures, avoiding raycasts against every tree and sleeper. Hover changes an overlay or bounded material attribute. Selection remains available through a keyboard-operable HTML list, with visible focus and accessible details.

## Day/Night and rendering cadence

Keep the same scene records, transforms, LOD policy, seeds and interaction IDs in both environments. A single environment state changes lighting, fog, paper/terrain tint, water parameters and shared window-emissive intensity. Material recipe ownership prevents a mode switch from mutating unrelated cached materials. Transition numeric parameters over a short bounded interval when motion is allowed. Reduced-motion users receive an immediate switch. Switching environment must preserve selected entity, camera pose and loading state.

Use one dominant directional source with restrained ambient/hemisphere fill. Windows provide emissive accents. Add local lights only within the agreed performance budget. Smoke uses a bounded shared particle batch and stops when the scene is hidden or motion is reduced. Demand rendering resumes for camera movement, environment transitions, asset completion and selection updates, then returns to idle. Water and smoke animation can request continuous rendering only while visible and enabled. Quality degradation changes DPR, shadows, particle count and LOD under a stable geographic frame.

## Camera and future consumers

Start with an orthographic, north-oriented oblique view calibrated against the frozen atlas. Store framing intent as camera anchor records referencing canonical IDs plus view offsets. Resolve a selected settlement's composition bounds to frame it while keeping terrain and routes legible. Fit the full board from W/H and viewport aspect. Constrain pan and zoom to approved overview/detail limits after slice measurement, with touch, mouse and keyboard equivalents. Keep click and drag thresholds separate so camera movement does not accidentally select an asset.

Consumers receive canonical entity IDs and immutable scene bounds rather than React component references. Future route inspection can use the same graph and crossing metadata. A detail panel resolves selected geography independently of whether its GLB has loaded.

## First integration acceptance

Use Greyhaven as the first slice, resolving `greyhaven`, `greyhaven-warehouses`, `rail-basin-trunk-03`, `canal-lower-calder-01` and `span-bridge-greyhaven-rail-01` directly from the frozen registry. The bridge must align with its registered upper railway at the crossing, while preserving the canal below.

The approved slice must demonstrate the four corner/center fixtures and at least one real city anchor within `0.00001` scene units of the documented transform. Compare Day/Night scene-record and instance-matrix snapshots for exact equality. Inspect a real physical bridge against its above/below segment records, deck sockets and span endpoints. Confirm stable selection across LOD and mode switches, keyboard access, cached reload, a deliberately failed asset, viewport resize and reduced-motion behavior. Record actual draw calls, triangles, frame times, loaded bytes and texture memory estimates using the methodology in [Performance budget](PERFORMANCE_BUDGET.md). The implementation task and visual thresholds are defined in [Roadmap](PHASE_2_ROADMAP.md) and [Visual quality standard](VISUAL_QUALITY_STANDARD.md).
