"""Draw the Phase 2.1.2 layout and report planar distances in scene units."""
from html import escape
import json
import math
from pathlib import Path

from validate_geographic_crop import distance

HERE = Path(__file__).resolve().parent
DATA = json.loads((HERE / "GEOGRAPHIC_CROP_VALIDATION.json").read_text())
GEO = DATA["geography"]
# Distances measured from centerline to outer edge of illustrative zone.
ZONES = {"canal": (0.45, 0.65), "river": (0.65, 1.10), "rail": (0.35, 0.55)}
COLORS = {"canal": "#24746d", "river": "#506f82", "rail": "#594537"}
SCALE = 65
MAP_X, MAP_Y = 42, 128
LOWER, UPPER = DATA["transform"]["local_bounds_xz"]


def px(point):
    return (MAP_X + (point[0] - LOWER[0]) * SCALE,
            MAP_Y + (point[1] - LOWER[1]) * SCALE)


def coords(points):
    return " ".join(f"{x:.3f},{y:.3f}" for x, y in map(px, points))


def path(points, attrs):
    return f'<polyline points="{coords(points)}" {attrs}/>'


def label(x, y, value, style="small"):
    return f'<text x="{x:.1f}" y="{y:.1f}" class="{style}">{escape(value)}</text>'


def warehouse_point(proposal, along, across):
    x, z = proposal["local_xz"]
    angle = math.radians(proposal["heading_degrees"])
    c, s = math.cos(angle), math.sin(angle)
    return x + along*c - across*s, z + along*s + across*c


def rectangle(proposal, half_width, near, far):
    return [warehouse_point(proposal, a, b)
            for a, b in [(-half_width, near), (half_width, near),
                         (half_width, far), (-half_width, far)]]


def segments(points):
    return zip(points, points[1:] + points[:1])


def side(a, b, p):
    return (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0])


def segment_distance(a, b, c, d):
    if side(a, b, c)*side(a, b, d) < 0 and side(c, d, a)*side(c, d, b) < 0:
        return 0
    return min(distance(a, c, d), distance(b, c, d), distance(c, a, b), distance(d, a, b))


ROUTES = {mode: [] for mode in ZONES}
for route in GEO["routes"].values():
    ROUTES[route["source"]["network_type"]].extend(
        edge["local_xz"] for edge in route["crop_edges"])


def clearance(polygon, mode):
    return min(segment_distance(a, b, c, d) for a, b in segments(polygon)
               for c, d in ROUTES[mode])


def render():
    right, bottom = px(UPPER)
    items = [f'''<svg xmlns="http://www.w3.org/2000/svg" width="1490" height="1024" viewBox="0 0 1490 1024" role="img" aria-labelledby="title desc">
<title id="title">Greyhaven warehouse layout refinement</title>
<desc id="desc">North-up plan showing frozen routes, illustrative bank envelopes, three unchanged warehouse footprints, shallow loading courts and freight handoff directions.</desc>
<defs>
  <clipPath id="map"><rect x="{MAP_X}" y="{MAP_Y}" width="{right-MAP_X}" height="{bottom-MAP_Y}"/></clipPath>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-2,2 L2,-2 M0,7 L7,0 M5,9 L9,5" stroke="#945d49" opacity=".52" stroke-width="1"/></pattern>
  <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 Z" fill="#805229"/></marker>
</defs>
<style>
text {{ fill:#2e302a; font: 16px 'DejaVu Sans', sans-serif; }}
.title {{ font: bold 36px 'DejaVu Serif', serif; }}
.heading {{ font: bold 22px 'DejaVu Serif', serif; }}
.note {{ fill:#655e50; }}
.map-label {{ font-weight:bold; paint-order:stroke; stroke:#eee7d3; stroke-width:4px; stroke-linejoin:round; }}
.number {{ fill:#fff8e8; font-weight:bold; text-anchor:middle; dominant-baseline:middle; }}
</style>
<rect width="1490" height="1024" fill="#f7efde"/>
<rect x="{MAP_X}" y="{MAP_Y}" width="{right-MAP_X}" height="{bottom-MAP_Y}" fill="#eee7d3" stroke="#8a7964"/>
<g clip-path="url(#map)" fill="none" stroke-linejoin="round" stroke-linecap="round">''']
    for mode, (base, wide) in ZONES.items():
        for edge in ROUTES[mode]:
            items.append(path(edge, f'stroke="{COLORS[mode]}" stroke-opacity=".14" stroke-width="{2*wide*SCALE}"'))
            items.append(path(edge, f'stroke="{COLORS[mode]}" stroke-opacity=".20" stroke-width="{2*base*SCALE}"'))
    for edge in GEO["region"]["crop_boundary_edges"]:
        items.append(path(edge["local_xz"], 'stroke="#827967" stroke-width="2" stroke-dasharray="6 6"'))
    for mode, edges in ROUTES.items():
        for edge in edges:
            items.append(path(edge, f'stroke="{COLORS[mode]}" stroke-width="3"'))
    items.append(path(GEO["b1"]["local_span_xz"], 'stroke="#f7efde" stroke-width="11"'))
    items.append(path(GEO["b1"]["local_span_xz"], 'stroke="#925027" stroke-width="6"'))
    proposal_row = DATA["warehouse_proposals"]
    for i, proposal in enumerate(proposal_row, 1):
        width, depth = proposal["footprint_scene_units"]
        body = rectangle(proposal, width/2, -depth/2, depth/2)
        south_court = rectangle(proposal, .525, depth/2, depth/2 + .60)
        court = rectangle(proposal, .525, -.95, -.35) if i == 1 else south_court
        print(proposal["id"])
        for mode in ZONES:
            print(f"  {mode}: footprint {clearance(body, mode):.3f}, court {clearance(court, mode):.3f}")
        if i == 1:
            print(f"  rejected south court to canal: {clearance(south_court, 'canal'):.3f}")
            items.append(f'<polygon points="{coords(south_court)}" fill="url(#hatch)" stroke="#945d49" stroke-dasharray="3 3"/>')
        items.append(f'<polygon points="{coords(court)}" fill="#dcc089" stroke="#806639" stroke-width="1.4" stroke-dasharray="4 3"/>')
        items.append(f'<polygon points="{coords(body)}" fill="#a65d39" stroke="#713f2a" stroke-width="2"/>')
        if any(clearance(body, mode) < ZONES[mode][1] for mode in ZONES):
            items.append(f'<polygon points="{coords(body)}" fill="url(#hatch)"/>')
        sign = -1 if i == 1 else 1
        items.append(path([warehouse_point(proposal, 0, sign*.42), warehouse_point(proposal, 0, sign*.81)],
                          'stroke="#805229" stroke-width="2" marker-end="url(#arrow)"'))
        items.append(label(*px(proposal["local_xz"]), str(i), "number"))
    west, middle, east = proposal_row
    # Direction only: the bend wraps the west building on the landward side.
    spine = [warehouse_point(west, 0, -.70), warehouse_point(west, .90, -.70),
             warehouse_point(west, .90, .73), warehouse_point(middle, 0, .73),
             warehouse_point(east, 0, .73)]
    items.append(path(spine, 'stroke="#805229" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#arrow)"'))
    for key, tag, start in [("basin-greyhaven", "C", spine[-2]), ("station-greyhaven", "R", spine[-1])]:
        target = GEO["points"][key]["local_xz"]
        tip = [a + .34*(b-a) for a,b in zip(start,target)]
        items.append(path([start, tip], 'stroke="#805229" stroke-width="2" stroke-dasharray="3 4" marker-end="url(#arrow)"'))
        x,y = px(tip)
        items.append(label(x+7, y+17, tag, "map-label"))
    items.append('</g>')
    for key, caption, dx, dy in [
        ("greyhaven", "Greyhaven", -38, -30), ("basin-greyhaven", "Basin", -88, 28),
        ("station-greyhaven", "Station", 11, 6), ("lock-greyhaven-control", "Lock marker", -102, 57),
        ("node-river-reach-greyhaven", "Calder River", 12, -10),
    ]:
        x, y = px(GEO["points"][key]["local_xz"])
        items.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="#322f27" stroke="#f7efde" stroke-width="1.5"/>')
        if key == "greyhaven":
            dx, dy = -110, -47
        if key in {"greyhaven", "lock-greyhaven-control", "basin-greyhaven"}:
            items.append(f'<path d="M{x},{y} l{dx*.66},{dy*.77}" stroke="#746853" fill="none"/>')
        items.append(label(x+dx, y+dy, caption, "map-label"))
    items.append(label(*[v+d for v, d in zip(px(GEO["b1"]["local_anchor_xz"]), (-40, -13))], "B1", "map-label"))
    items.append(label(MAP_X+15, MAP_Y+30, "N ↑", "map-label"))
    items.append(label(42, 55, "Greyhaven | Warehouse layout", "title"))
    items.append(label(43, 87, "Phase 2.1.2  /  North-up plan  /  Owner review", "note"))
    x = 1000
    items.append(label(x, 151, "Map key", "heading"))
    for i,(caption,color) in enumerate([
        ("Lower Calder Cut centerline",COLORS["canal"]),("Calder River centerline",COLORS["river"]),
        ("Basin Trunk Railway centerline",COLORS["rail"]),("B1 source span","#925027"),
        ("District boundary","#827967"),("Proposed footprint","#a65d39"),
        ("Proposed loading court","#bc965b"),("Cart movement concept","#805229"),
    ]):
        y=184+i*33
        extra = 'stroke-dasharray="5 4"' if i in (4,7) else ''
        items.append(f'<path d="M{x},{y-5} h32" stroke="{color}" stroke-width="4" {extra}/>')
        items.append(label(x+43,y,caption))
    items.append(label(x, 465, "Illustrative zones", "heading"))
    for i, value in enumerate([
        "Canal  0.45 / 0.65", "River  0.65 / 1.10", "Rail  0.35 / 0.55",
        "Distances outward from the centerline.",
        "Darker inner zone / lighter wider scenario.",
        "Hatching flags rejected or width-sensitive areas.",
        "Plain ground is candidate land; grade is unknown.",
    ]):
        items.append(label(x,499+i*26,value))
    items.append(label(x, 707, "Warehouse review", "heading"))
    for i,value in enumerate([
        "1  West — ADJUST to landward court",
        "2  Middle — APPROVE reference placement",
        "3  East — HOLD for river setback",
        "C → basin / R → station (handoff directions).",
        "Short arrows end before mapped infrastructure.",
    ]):
        items.append(label(x,741+i*27,value))
    items.append(label(43,992,"Frozen geography v1.0.0  •  Plan scale: 65 px per scene unit  •  Provisional zones carry no engineering dimensions", "note"))
    items.append('</svg>')
    (HERE / "GREYHAVEN_PLACEMENT_PREVIEW.svg").write_text("\n".join(items)+"\n", encoding="utf-8")


if __name__ == "__main__":
    render()
