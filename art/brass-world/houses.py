"""Run blender -b --factory-startup --python-exit-code 1 -P art/brass-world/houses.py"""
import bpy
import numpy as np
from pathlib import Path

source = Path(__file__).resolve().parent
out = source.parents[1] / 'public/brass-world'
out.mkdir(parents=True, exist_ok=True)
assert bpy.app.background and not bpy.data.filepath
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mat = bpy.data.materials.new('mat_handpainted_masonry_v1')
mat.use_nodes = True
tree = mat.node_tree
color = tree.nodes.new('ShaderNodeVertexColor')
color.layer_name = 'Pigment'
shader = tree.nodes.get('Principled BSDF')
# A single packed greyscale atlas modulates the painted brick and slate.
# Lower 320 rows are running bond, upper courses are staggered Welsh slates.
rng = np.random.default_rng(1851)
row, col = np.indices((512,512))
def courses(width, height):
    course = row // height
    shift = col + width//2 * (course%2)
    block = rng.uniform(.68,1,(512//height+1,512//width+1))[course,shift//width]
    return np.where((row%height==0)|(shift%width==0),.49,block)
tone = np.where(row<320,courses(16,7),courses(21,13))
tone = np.round(tone*22)/22
tone[488:] = 1
pixels = np.ones((512,512,4),dtype=np.float32)
pixels[:,:,:3] = np.clip(tone[:,:,None],0,1)
atlas = bpy.data.images.new('Bond and slate',512,512,alpha=False)
atlas.pixels.foreach_set(pixels.ravel())
atlas.pack()
tex = tree.nodes.new('ShaderNodeTexImage')
tex.image = atlas
mix = tree.nodes.new('ShaderNodeMixRGB')
mix.blend_type = 'MULTIPLY'
mix.inputs[0].default_value = 1
tree.links.new(tex.outputs['Color'],mix.inputs[1])
tree.links.new(color.outputs['Color'],mix.inputs[2])
tree.links.new(mix.outputs[0],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .91

slate, lead, coal = '42494b', '555957', '202324'
cream, stone, wood = 'b7a68d', '776e62', '392f28'
brick, clay, iron = '944f39', '894935', '293031'
light, glass = 'd29b59', '657170'
walls = {'cottage':'92634b','terrace':'a1553e','merchant':'784636'}

# Coordinates in twentieths of a board unit. Local facade faces -Y.
def face(points, tint):
    i = len(vertices)
    vertices.extend(tuple(v / 20 for v in point) for point in points)
    faces.append(tuple(range(i, len(vertices))))
    colors.append(tint)

def prism(profile, start, end, tint, across=False):
    def section(t):
        return [(t, u, z) if across else (u, t, z) for u, z in profile]
    a, b = section(start), section(end)
    if across:
        a, b = b, a
    face(a, tint)
    face(b[::-1], tint)
    for i in range(len(a)):
        face([a[i-1], b[i-1], b[i], a[i]], tint)

def box(x, y, z, w, d, h, tint):
    l, r = x-w/2, x+w/2
    prism([(l,z),(r,z),(r,z+h),(l,z+h)], y-d/2, y+d/2, tint)

def panel(x, y, z, w, h, tint, side=False):
    points = [(x-w/2,z),(x+w/2,z),(x+w/2,z+h),(x-w/2,z+h)]
    poly = [(y,u,v) if side else (u,y,v) for u,v in points]
    face(poly if (y > 0) == side else poly[::-1], tint)

def window(x, y, z, w=1.75, h=2.1, lit=False, side=False):
    def layer(offset, dx, dz, width, height, tint):
        panel(x+dx, y+offset*(1 if y>0 else -1), z+dz, width, height, tint, side)
    layer(.03,0,0,w,h,coal)
    layer(.05,0,.16,w-.32,h-.32,light if lit else glass)
    layer(.07,0,.1,.085,h-.2,coal)
    layer(.09,0,h*.34,w-.2,.095,coal)
    layer(.09,0,h*.66,w-.2,.095,coal)
    layer(.11,0,-.16,w+.34,.19,cream)
    layer(.11,0,h,w+.26,.17,stone)

def door(x, y, tint):
    panel(x,y-.04,.2,2.08,3.58,wood)
    panel(x,y-.06,.25,1.68,3.26,tint)
    panel(x,y-.08,2.75,1.36,.56,glass)
    panel(x,y-.08,.55,1.22,1.83,coal)
    panel(x,y-.1,.68,1,1.56,tint)
    panel(x+.53,y-.12,1.54,.18,.18,cream)
    box(x,y-.35,0,2.48,.91,.29,stone)
    box(x,y-.1,3.74,2.52,.48,.23,cream)

def roof(x, y, length, span, eave, rise, tint, along_x=True):
    # Closed folded roof with overhanging eaves and a raised ridge.
    a, b = (x,y) if along_x else (y,x)
    half = span/2+.38
    peak = eave+rise
    edge = eave-.76*rise/span
    profile = [(b-half,edge),(b,peak),(b+half,edge),(b+half,edge+.33),
               (b,peak+.33),(b-half,edge+.33)]
    prism(profile,a-length/2-.32,a+length/2+.32,tint,along_x)
    w,d = (length+.74,.42) if along_x else (.42,length+.74)
    box(x,y,peak+.17,w,d,.27,lead if tint==slate else brick)
    for sign in (-1,1):
        # Eaves gutter
        u = b+sign*half
        if along_x:
            box(a,u,edge-.12,length+.68,.18,.21,coal)
        else:
            box(u,a,edge-.12,.18,length+.68,.21,coal)

def stack(x,y,top):
    box(x,y,top-5.5,1.65,1.08,5.5,brick)
    box(x,y,top-.64,1.83,1.26,.22,wood)
    box(x,y,top-.24,1.98,1.4,.25,coal)
    for dx in (-.4,.4):
        box(x+dx,y,top,.47,.52,1,clay)
        box(x+dx,y,top+.8,.59,.64,.24,wood)
        face([(x+dx+i,y+j,top+1.05) for i,j in [(-.2,-.2),(.2,-.2),(.2,.2),(-.2,.2)]],coal)

def house(kind):
    cottage, merchant = kind=='cottage', kind=='merchant'
    w,d,e,r = {'cottage':(12,7.6,5.1,2.34),
               'terrace':(18,8,8.55,2.42),
               'merchant':(9,8.6,9.3,2.75)}[kind]
    y = -d/2
    span,length = (w,d) if merchant else (d,w)
    s = span/2
    prism([(-s,0),(s,0),(s,e),(0,e+r),(-s,e)],-length/2,length/2,walls[kind],not merchant)
    box(0,0,0,w+.15,d+.16,.53,'49443e')
    roof(0,0,length,span,e,r,slate,not merchant)
    for sign in (-1,1):
        for z in ([1.4] if cottage else [1.35,5.32]):
            window(0,sign*w/2,z,1.48,2.29,False,True)
            window(sign*w*.23,-y,z,1.54,2.29,False)
        box(sign*(w/2-.26),y-.15,.14,.16,.2,e-.16,coal)
    if cottage:
        stack(-4.86,0,9.64)
        door(1.32,y,iron)
        window(3.95,y,1.24,1.64,2.47,True)
        window(-2.61,y,1.23,3.66,2.48)
        for x in (-3.46,-1.76):
            panel(x,y-.095,1.32,.09,2.3,coal)
        # Coal hatch and a short iron canopy over the entry
        panel(-2.6,y-.12,.11,2.02,.59,coal)
        for i in range(8):
            panel(-3.45+i*.24,y-.14,.15,.06,.48,stone)
        prism([(y-.96,3.78),(y,4.08),(y,4.25),(y-.96,3.95)],.07,2.57,iron,True)
        for x in (.28,2.36):
            prism([(y-.83,3.8),(y,3.11),(y,3.87)],x,x+.1,wood,True)
    elif merchant:
        stack(-2.97,1.93,12.15)
        door(2.42,y,wood)
        # Cast-iron shopfront below the merchant's rooms
        box(0,y-.18,4.04,w+.2,.62,.93,iron)
        panel(0,y-.51,4.19,8.63,.62,'574636')
        for z in (4.16,4.78):
            panel(0,y-.54,z,8.64,.055,cream)
        for x in (-3.93,1.03,3.86):
            box(x,y-.21,.37,.35,.45,3.74,iron)
            box(x,y-.21,3.74,.52,.57,.27,stone)
        window(-1.45,y,.99,4.64,2.78,True)
        for i in (-1.43,-.71,.71,1.43):
            panel(-1.45+i,y-.13,1.07,.09,2.56,coal)
        for x in (-2.51,0,2.51):
            window(x,y,5.62,1.57,2.63,x==0)
        window(0,y,9.39,1.22,1.52)
        # Projecting iron hoist above the loft
        box(0,y-.6,11.17,.26,1.54,.25,coal)
        box(0,y-1.25,10.54,.09,.09,.64,iron)
    else:
        for sign in (-1,1):
            stack(sign*7.68,0,12.33)
            door(sign*1.85,y,iron if sign<0 else '49302a')
            window(sign*5.83,y,1.22,1.96,2.57,sign<0)
            for x in (1.85,5.83):
                window(sign*x,y,5.11,1.79,2.57,x<3 and sign>0)
            panel(sign*5.83,y-.12,.11,1.85,.52,coal)
        box(0,y-.11,.5,.18,.28,7.91,coal)
        for z in (4.39,7.99):
            panel(0,y-.04,z,w,.16,'603e35')

for kind, offset in [('cottage',-.91),('terrace',0),('merchant',.84)]:
    vertices, faces, colors = [], [], []
    house(kind)
    mesh = bpy.data.meshes.new(f'mesh_house_{kind}_lod0')
    mesh.from_pydata(vertices,[],faces)
    assert not mesh.validate()
    mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name='Masonry')
    attr = mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    for poly, tint in zip(mesh.polygons,colors):
        assert poly.area>0
        for index in poly.loop_indices:
            x,y,z = vertices[mesh.loops[index].vertex_index]
            u,v,shade = 256,500,1
            if tint in walls.values() or tint==brick:
                u = 256 + (x if abs(poly.normal.y)>.5 else y)*520
                v = 4 + z*480
                if tint==brick:
                    shade = min(1,.55+1.7*(max(vertices[j][2] for j in poly.vertices)-z))
                else:
                    shade = .64 if z<.03 else (.78 if z>.43 else 1)
            elif tint==slate:
                u = 256 + (y if kind=='merchant' else x)*520
                v = 328 + abs(x if kind=='merchant' else y)*620
            uv.data[index].uv = (u/512,v/512)
            attr.data[index].color_srgb = (*[shade*v/255 for v in bytes.fromhex(tint)],1)
    obj = bpy.data.objects.new(f'asset_house_{kind}_v1',mesh)
    scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    mesh.calc_loop_triangles()
    print(kind,len(mesh.loop_triangles),flush=True)
    assert len(mesh.loop_triangles)<=600
    bpy.ops.export_scene.gltf(filepath=str(out/f'house_{kind}_v1.1.0_lod0.glb'),
        use_selection=True,export_vertex_color='ACTIVE',export_format='GLB',export_animations=False,export_yup=True)
    obj.select_set(False)
    obj.location.x = offset

for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.type = 'MATERIAL'
        area.spaces.active.region_3d.view_distance = 3
        area.spaces.active.region_3d.view_location = (0,0,.24)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(source/'houses.blend'),compress=True)
