"""Validate the Greyhaven review data against the frozen registry (standard library)."""
import hashlib
import json
import math
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
WORLD = HERE.parent
BASELINE = "calder-marches-geography-v1.0.0"
BOUNDS = [0.74, 0.54, 0.835, 0.668]  # west, north, east, south
ORIGIN = [0.7875, 0.604]
SCALE = [150, 100]
EPS = 1e-9
CROSSING = "bridge-greyhaven-rail"
SPAN = "span-bridge-greyhaven-rail-01"
RAIL = "rail-basin-trunk-03"
CANAL = "canal-lower-calder-01"
REGION = "eastern-canal-district"
POINT_IDS = (
    "greyhaven", "greyhaven-warehouses", "label-city-greyhaven",
    "node-settlement-greyhaven", "node-canal-greyhaven-basin",
    "node-rail-station-greyhaven", "node-river-reach-greyhaven",
    "basin-greyhaven", "station-greyhaven", "lock-greyhaven-control",
    "transfer-greyhaven",
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def xy(point):
    return [point["x"], point["y"]]


def local(point):
    return [round((value - zero) * scale, 10)
            for value, zero, scale in zip(point, ORIGIN, SCALE)]


def inside(point):
    x, y = point
    w, n, e, s = BOUNDS
    return w - EPS <= x <= e + EPS and n - EPS <= y <= s + EPS


def clip(a, b):
    """Intersect one source edge with the crop by restricting its parameter t."""
    start, end = 0.0, 1.0
    for origin, target, low, high in zip(a, b, BOUNDS[:2], BOUNDS[2:]):
        delta = target - origin
        if delta == 0:
            if not low <= origin <= high:
                return None
            continue
        entry, exit_ = sorted(((low - origin) / delta, (high - origin) / delta))
        start, end = max(start, entry), min(end, exit_)
    if start >= end:
        return None
    return [[round(x + t * (y - x), 12) for x, y in zip(a, b)]
            for t in (start, end)]


def edges(geometry, closed=False):
    points = [xy(p) for p in geometry]
    if closed and points and points[-1] != points[0]:
        points.append(points[0])
    return [{"source_edge_index": i, "uv": part, "local_xz": [local(p) for p in part]}
            for i, (a, b) in enumerate(zip(points, points[1:]))
            if (part := clip(a, b)) is not None]


def distance(point, a, b):
    direction = [y - x for x, y in zip(a, b)]
    t = sum((p - x) * d for p, x, d in zip(point, a, direction))
    t = min(1, max(0, t / sum(d * d for d in direction)))
    return math.dist(point, [x + t * d for x, d in zip(a, direction)])


def frozen_world():
    manifest_path = WORLD / "GEOGRAPHY_FREEZE_MANIFEST.json"
    manifest = read(manifest_path)
    require(hashlib.sha256(manifest_path.read_bytes()).hexdigest() ==
            "a01b0d96fc9deea5c8364b166a24805f55b39afef290dfea2064c702ef1115f5", "Frozen manifest changed")
    require(manifest["baseline_id"] == BASELINE, "Wrong manifest baseline")
    for entry in manifest["artifacts"]:
        content = (WORLD / entry["path"]).read_bytes()
        require(hashlib.sha256(content).hexdigest() == entry["sha256"],
                f"Frozen artifact changed: {entry['path']}")
    world = read(WORLD / manifest["authority"])
    require(world["baseline_id"] == BASELINE, "Wrong world baseline")
    return world, len(manifest["artifacts"])


def extract(world):
    index = {row["id"]: row for group in world.values() if isinstance(group, list)
             for row in group if isinstance(row, dict) and "id" in row}
    crossing = index[CROSSING]
    span, = crossing["spans"]
    require(crossing["drawing_code"] == span["drawing_code"] == "B1"
            and crossing["structure_kind"] == "bridge" and span["id"] == SPAN
            and crossing["geometry_ref"] == [SPAN] and span["structure_id"] == CROSSING
            and crossing["above"] == span["above"] == RAIL
            and crossing["below"] == span["below"] == CANAL
            and span["physical_crossing"] is True and span["network_transfer"] is False
            and crossing["network_junction"] is False and crossing["transfer"] is False,
            "B1 crossing references or classification mismatch")
    require(index[RAIL]["network_type"] == "rail" and index[CANAL]["network_type"] == "canal",
            "Incorrect B1 route modes")
    require(index["greyhaven"]["region_id"] == REGION
            and "greyhaven" in index[REGION]["settlement_ids"], "Greyhaven region mismatch")
    for key, node in (("station-greyhaven", "node-rail-station-greyhaven"),
                      ("basin-greyhaven", "node-canal-greyhaven-basin")):
        require(index[key]["node_id"] == node
                and index[key]["position"] == index[node]["position"], f"Bad {key} node")
    routes = {}
    for segment in world["segments"]:
        clipped = edges(segment["geometry"])
        if not clipped:
            continue
        key = segment["id"]
        corridor = index[segment["corridor"]]
        require(key in corridor["segments"], f"{key} missing from corridor")
        for node_key, vertex in (("start_node", 0), ("end_node", -1)):
            node = index[segment[node_key]]
            require(node["type"] == "node" and node["position"] == segment["geometry"][vertex],
                    f"{key} has invalid {node_key}")
        routes[key] = {
            "source": segment,
            "source_nodes": {segment[k]: index[segment[k]]["position"]
                             for k in ("start_node", "end_node")},
            "crop_edges": clipped,
        }
    require({RAIL, CANAL, "canal-lower-calder-02"} <= routes.keys(), "Missing required routes")
    points = {key: {"source": index[key], "local_xz": local(xy(index[key]["position"]))}
              for key in POINT_IDS}
    for point in [*(xy(row["source"]["position"]) for row in points.values()),
                  xy(span["position"]), xy(span["label_position"]), *map(xy, span["geometry"])]:
        require(inside(point), f"Required anchor outside crop: {point}")
    return {
        "points": points, "routes": routes,
        "b1": {"source": crossing, "local_anchor_xz": local(xy(span["position"])),
               "local_span_xz": [local(xy(p)) for p in span["geometry"]]},
        "region": {"source": index[REGION], "crop_boundary_edges": edges(index[REGION]["geometry"], True)},
    }


def validate_proposals(proposals, geography):
    require(len(proposals) == 3, "Expected three warehouse proposals")
    ids = set()
    pads = []
    for proposal in proposals:
        key = proposal["id"]
        uv = proposal["uv"]
        point = proposal["local_xz"]
        require(key.startswith("proposal-greyhaven-warehouse-") and key not in ids,
                f"Invalid or duplicate proposal ID: {key}")
        ids.add(key)
        require(proposal["owner_review_required"] is True, f"Owner review flag missing: {key}")
        require(proposal["source_context_id"] == "greyhaven-warehouses"
                and proposal["model_family"] == "greyhaven-warehouse"
                and proposal["scale"] == 1 and proposal["ground_elevation"] is None,
                f"Unexpected placement assumptions: {key}")
        require(inside(uv) and point == local(uv), f"Bad placement coordinates: {key}")
        width, depth = proposal["footprint_scene_units"]
        require(width > 0 and depth > 0 and math.isfinite(proposal["heading_degrees"]),
                f"Invalid footprint or heading: {key}")
        radius = math.hypot(width, depth) / 2
        lower, upper = local(BOUNDS[:2]), local(BOUNDS[2:])
        require(all(lo + radius <= p <= hi - radius for lo, p, hi in zip(lower, point, upper)),
                f"Footprint envelope exceeds crop: {key}")
        for other, other_radius in pads:
            require(math.dist(point, other) > radius + other_radius, f"Footprints overlap: {key}")
        pads.append((point, radius))
        distances = {}
        for route in geography["routes"].values():
            mode = route["source"]["network_type"]
            for edge in route["crop_edges"]:
                gap = distance(point, *edge["local_xz"])
                distances[mode] = min(gap, distances.get(mode, math.inf))
        require(all(gap > radius for gap in distances.values()), f"Footprint hits route centerline: {key}")
        require(proposal["centerline_distances_scene_units"] ==
                {mode: round(gap, 6) for mode, gap in distances.items()},
                f"Stale route distances: {key}")


def transform():
    return {"origin_uv": ORIGIN, "scale_xz": SCALE, "axes": ["east", "south"],
            "units": "scene units", "local_bounds_xz": [local(BOUNDS[:2]), local(BOUNDS[2:])]}


def main():
    world, hashes = frozen_world()
    data = read(HERE / "GEOGRAPHIC_CROP_VALIDATION.json")
    require(data["baseline_id"] == BASELINE and data["crop_bounds_uv"] == BOUNDS
            and data["transform"] == transform(), "Crop metadata mismatch")
    geography = extract(world)
    require(data["geography"] == geography, "Stored crop differs from frozen extraction or local transform")
    validate_proposals(data["warehouse_proposals"], geography)
    print(f"PASS: {hashes} frozen artifact hashes match.")
    print(f"PASS: {len(geography['routes'])} clipped routes, valid endpoints, canonical B1 and crop transforms.")
    print("PASS: 3 distinct warehouse proposals fit the crop, clear route centerlines, and require owner review.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, IndexError) as exc:
        sys.exit(f"FAIL: {exc}")
