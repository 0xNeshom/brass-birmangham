# Phase 2 modular asset library

Proposed library for owner review, 23 November 2026. The frozen [geography](design-source/world.json) supplies all world placements. The [classification matrix](ASSET_CLASSIFICATION_MATRIX.md) supplies production methods and behavior for each element. Asset variants and city compositions are a separate presentation layer with a stable seed and baseline reference.

## Library structure and composition contract

Author small local-space modules with reusable material slots and sockets. A library definition records asset ID, semantic version, source and exported paths, local dimensions, origin, forward axis, bounds, material slots, socket transforms, LOD paths, triangle counts, texture references, license, collision/picking proxy and allowed scale axes. The [Blender pipeline](BLENDER_PRODUCTION_PIPELINE.md) specifies naming and export conventions. The [integration specification](R3F_ASSET_INTEGRATION_SPEC.md) specifies placement and loading.

A city recipe records city ID, geography baseline, regional family, seed, footprint reference, selected module IDs and versions, local offsets, orientations, material palette, importance and visibility tier. Industry, station, basin and dock elements resolve their own canonical IDs before applying decorative local offsets. A city center does not replace a station, freight interchange or quay position. The same recipe serves Day and Night. Selection resolves the canonical city or industry ID through a coarse proxy and a DOM equivalent.

Each composition reserves water, routes, crossing spans and label clearances first. Local packing uses remaining space within approved footprints. If a kit cannot fit, reduce decorative density or module count. A composition conflict is recorded for review before publishing. Canonical positions remain the input authority.

## Reusable families

Module IDs below are proposed semantic identifiers. Inventory is planned work, and counts are initial diversity targets for a later production pass.

| Family | Reusable modules | Assembly and variation | Dependencies and visibility |
| --- | --- | --- | --- |
| Terrain surface | `terrain-ground`, `terrain-hill-profile`, `terrain-scarp-profile`, `terrain-valley-profile` | C surface generated from canonical paths. Two bounded artistic elevation profiles for gentle and steep terrain | Frozen contours and footprints. B shared parchment/terrain material. Relief height follows [visual standard](VISUAL_QUALITY_STANDARD.md) |
| Banks and fields | `bank-ribbon`, `field-fill`, `forest-ground`, `hedge-strip` | C polygon/ribbon generation, seeded pattern direction | Frozen bank, field and forest geometry. Shared material atlas. Merge within spatial chunks |
| Rock and vegetation | `rock-low`, `rock-scarp`, `tree-broadleaf`, `tree-conifer`, `tree-orchard` | A 2 rock shapes and 3 tree silhouettes with restrained scale/yaw variation | Placement excludes routes, waterways and labels. Instance variants and replace distant detail with B hatches |
| Domestic | `house-cottage`, `house-terrace-bay`, `roof-gable`, `roof-hip` | A two wall shells and two roof profiles combine into short rows or isolated cottages | Regional palette and city footprint. Window emission mask shares UV atlas |
| Industrial shell | `hall-bay`, `workshop-bay`, `roof-sawtooth`, `roof-long-gable`, `chimney-shaft`, `chimney-cap` | A repeatable bay lengths with bounded repetitions, interchangeable roof and stack sockets | Industry footprint and material family. Preserve local proportions and shared material slots |
| Textile | `mill-bay`, `mill-front`, `wheel-accent`, `leet-edge` | Long mill composition using shared industrial shell, waterwheel on close LOD | Mill industry and canonical local water reference. Wheel has static overview silhouette |
| Extraction | `mine-headframe`, `mine-shed`, `coal-bin`, `spoil-accent` | One headframe with two silhouette treatments; shared sheds and low spoil forms | Mine footprint and rail access reservation. No underground geometry |
| Trade and storage | `warehouse-bay`, `loading-front`, `quay-cap`, `crane-small`, `bollard` | Stepped warehouse roofs, repeated loading bays and quay edge units | Canonical industry, dock and basin records. Dense detail only near camera |
| Railway service | `station-canopy`, `goods-shed`, `platform-end` | Short/local and extended/junction compositions reuse same parts | Station IDs and rail tangent. C platform strips, tracks and sleepers |
| Brewing and commerce | `malt-kiln`, `brewery-front`, `market-roof`, `barrel-accent` | Kiln or market façade combined with shared hall and yard | Brewing/market industry footprint. Barrel detail is optional close LOD |
| Civic accent | `civic-roof`, `civic-front` | One roof/front pair with capital importance variant | City footprint, label clearance and brass accent material |
| Bridge | `bridge-abutment`, `bridge-arch-bay`, `bridge-deck`, `bridge-parapet` | Registered span length drives bay count. Deck longitudinal dimension may stretch within documented bounds | Canonical physical span endpoints, structure ID and over/under order. Separate B2a and B2b physical spans |
| Viaduct | `viaduct-pier`, `viaduct-arch`, `viaduct-deck` | Repeated pier/arch units support the registered span | V1/V2 canonical span records. Artistic clearance documented separately |
| Canal engineering | `lock-gate`, `lock-wall`, `lock-cap`, `aqueduct-trough`, `aqueduct-pier` | Paired gates and masonry around C water fill. Aqueduct reuses support vocabulary | Canonical lock/connector and aqueduct IDs. Hydraulic dimensions await engineering |
| Atmosphere | `smoke-card`, `window-mask`, `water-response`, `lighting-preset` | C pooled smoke and lighting, B shared response maps | Existing stack sockets, treatment state and quality tier. Freeze motion for reduced-motion preference |
| Cartographic information | `city-anchor`, `industry-plaque`, `selection-outline`, label/legend styles | C shallow anchors and outlines with D text, icons and controls | Canonical IDs, separate label anchors and accessible equivalents. One shared symbol grammar |

Shared brick, pale stone, dark stone, soot, roof slate, timber, iron, brass and copper material slots cover all architectural families. A regional palette changes material parameters and chosen façade/roof combinations. Asset surface wear uses reusable atlas masks. Day/Night choices use material and lighting presets with the same mesh, LOD availability, placement seed and entity identity.

## Five regional architectural families

| Region / family | Shared architectural language | Reused kit choices and regional variation | Terrain and Day/Night response |
| --- | --- | --- | --- |
| `northern-uplands` / upland stone and extraction | Compact stone cottages, steep dark roofs, skeletal headframes, low handling sheds | Domestic, extraction, railway and stone bridge modules. Dark stone walls, slate caps and coal bins | Tight scarp hatches, exposed rock and sparse lower-slope trees. Small amber work points preserve dark upland space |
| `western-textile-district` / valley mills and terraces | Long mill façades, repetitive windows, waterwheel accents, modest worker terraces | Textile, domestic, railway and trade modules. Pale stone/brick, long gables and timber details | Soft Weaver-valley contours and pasture. Mill windows stay subordinate to water and label ink |
| `central-industrial-basin` / foundry and civic works | Compact dense halls, sawtooth roofs, furnace stacks, bounded civic roof accents | Industrial, civic, domestic, extraction supply and trade modules. Soot-gray brick, iron and limited brass | Open flood meadow stays clear around dense works. Selected Ironhaven/Copperfield furnace masks carry warm Night accents |
| `eastern-canal-district` / warehouses and waterfronts | Stepped warehouse roofs, long quays, low crane silhouettes and masonry water interfaces | Trade, railway, canal engineering and domestic modules. Clay brick, weathered timber, slate and copper | Low flood terraces, reeds and estuary margins. Selective warehouse/dock light reflects locally in dark water |
| `southern-lowlands` / agricultural market and brewing | Low brewery yards, malt-kiln profiles, market roofs, cottages and orchards | Brewing, domestic, industrial shell and trade modules. Warm brick, pale plaster and muted green | Open fields and wide contours dominate. Sparse town windows retain the quiet southern hierarchy |

## Twelve settlement recipes

Counts are relative composition guidance. Exact module quantities require the vertical slice's camera and density review. Twelve recipes draw from the common modules above.

| Canonical city ID | Family and composition | Distinctive identity and reservations |
| --- | --- | --- |
| `ironhaven` | Central, largest civic roof group, shared factory halls, furnace stacks, warehouses | Capital double-ring marker and compact civic core. Canal basin, rail junction, natural confluence and separate downstream connector each retain their own canonical reference |
| `copperfield` | Central, paired long workshops with sawtooth roofs and modest stack group | Manufacturing gear plaque. Raised saddle remains readable around works and rail approach |
| `millbrook` | Western, long mill with wheel accent and short domestic row | Textile plaque and leats. Canal access and mill reach define frontage. Recipe has no railway station |
| `blackridge` | Northern, two headframe silhouettes, coal bins and compact cottages | Principal mining cluster below dark scarp. Keep broad mine-yard silhouette distinct from factory halls |
| `westford` | Western, station canopy, goods shed, loading warehouse and domestic row | Branching railway yard with freight interchange. Bridge, canal wharf and rail junction remain separate entities |
| `rivermouth` | Eastern, long low warehouses, quay modules, small crane and customs/civic front | Only sea-facing settlement. Shipping frontage, canal terminal and sea-lock are separately anchored |
| `foundry-vale` | Central, compact furnace group, casting hall, yard and settling-pond context | Heavy-forging silhouette with open industrial floor. Reservoir and canal approach remain legible |
| `ashbourne` | Southern, market roof, low brewery hall, small warehouse and cottages | Commercial terminal-basin composition. Reserve field transition and canal terminus |
| `greyhaven` | Eastern, three stepped warehouse roof groups, crane and station goods shed | Raised inland freight terrace. Rail/canal bridge and freight interchange retain separate identity |
| `brackenford` | Northern, one small headframe, spoil accent, stone cottages | Small extraction settlement with generous surrounding terrain. Feeder rail uses canonical route |
| `dunmere` | Southern, malt kiln, low brewery yard, cottages and orchard instances | Agricultural brewing identity. Mere meadow and two registered bridge spans east of town remain clear |
| `calderwick` | Northern, compact handling yard, modest mill and domestic group | Scarp-foot gateway. River crossing and registered viaduct read before buildings |

The historical city registry and visual-language headers still describe proposal status. The final freeze report and canonical source establish the accepted Phase 1 geography authority. These recipes preserve the documented identities while leaving detailed module styling for owner-reviewed prototype work.

## Production order and reuse evidence

Start with one industrial shell, one roof, one chimney, one domestic module, one bridge kit, two tree silhouettes and shared terrain/water materials. The [roadmap](PHASE_2_ROADMAP.md) chooses the representative slice and approval sequence. Measure reuse by reporting unique meshes/materials, placed instances, draw calls and texture memory for that slice. Expand specialist kits only after proportions, readable routes and Day/Night consistency pass [visual review](VISUAL_QUALITY_STANDARD.md).

Production review must demonstrate at least three repeated placements of a shared building component and a shared bridge or vegetation component without copied geometry files. A regional kit review compares its silhouette beside another regional palette at the same camera and scale. Performance acceptance uses [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md), including mobile quality tier and loading behavior.
