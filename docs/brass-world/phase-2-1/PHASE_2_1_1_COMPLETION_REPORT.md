# Phase 2.1.1 completion report

The Greyhaven crop and placement preview are ready for owner review. The crop covers six clipped routes and the Eastern Canal District edge. It retains Greyhaven, the warehouse district anchor, station, basin, lock, freight reference and B1. B1 carries the Basin Trunk Railway above the Lower Calder Cut. The bridge creates no transfer or junction.

The crop is 14.25 × 12.8 scene units. The horizontal transform is `E = 150(u − 0.7875)`, `S = 100(v − 0.604)`. The three warehouse proposals share one footprint and follow the local rail approach. Each requires owner review.

## Files

- [GEOGRAPHIC_CROP.md](GEOGRAPHIC_CROP.md)
- [ASSET_PLACEMENT_PLAN.md](ASSET_PLACEMENT_PLAN.md)
- [GEOGRAPHIC_CROP_VALIDATION.json](GEOGRAPHIC_CROP_VALIDATION.json)
- [validate_geographic_crop.py](validate_geographic_crop.py)
- [PHASE_2_1_1_COMPLETION_REPORT.md](PHASE_2_1_1_COMPLETION_REPORT.md)
- [GREYHAVEN_PLACEMENT_PREVIEW.png](GREYHAVEN_PLACEMENT_PREVIEW.png)

## Validation

Command run from the repository root:

```sh
python3 docs/brass-world/phase-2-1/validate_geographic_crop.py
```

Actual output, exit status 0:

```text
PASS: 19 frozen artifact hashes match.
PASS: 6 clipped routes, valid endpoints, canonical B1 and crop transforms.
PASS: 3 distinct warehouse proposals fit the crop, clear route centerlines, and require owner review.
```

The owner needs to review warehouse positions and dimensions, then confirm the treatment of banks, access, relief, and vegetation. The lock's source marker is offset from its associated canal centerline. Confirm how to depict it before fitting infrastructure. B1's source span and the rail/canal centerline intersection are distinct measurements that both carry into the later fitting step.
