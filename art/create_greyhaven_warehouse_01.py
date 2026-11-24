import bpy, bmesh, json, sys
from pathlib import Path
from mathutils import Vector

repo = Path(__file__).resolve().parent.parent
asset = "ASSET_Greyhaven_Warehouse_01"
standalone = "--warehouse-standalone" in sys.argv
if standalone and (not bpy.app.background or bpy.data.filepath):
    raise RuntimeError("Run standalone generation in a fresh factory-startup background process")
old = bpy.context.window.scene
scene = bpy.data.scenes.new("Greyhaven Warehouse 01")
bpy.context.window.scene = scene
collection = bpy.data.collections.new(asset)
scene.collection.children.link(collection)
studio = bpy.data.collections.new("PREVIEW_Studio")
scene.collection.children.link(studio)
root = bpy.data.objects.new("Greyhaven_Warehouse_01", None)
collection.objects.link(root)
# Adjust ridge height here before rebuilding. All dimensions use scene units.
HEIGHT = .58
EAVE = .386
root["height_scene_units"] = HEIGHT
root["placement_blender_z_degrees"] = 33.69
root["placement_three_y_degrees"] = 33.69
root["loading_front"] = "Blender -Y / Three +Z"
root["asset_version"] = "1.0.0"
root["footprint"] = [1.25, .70]


def material(name, color, roughness=.79, metal=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    vertex_color = m.node_tree.nodes.new("ShaderNodeVertexColor")
    vertex_color.layer_name = "AtlasTint"
    m.node_tree.links.new(vertex_color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    return m


stone = material("mat_stone_yard_v1", (.27,.235,.185))
brick = material("mat_brick_oxide_v1", (.34,.139,.084))
slate = material("mat_slate_weathered_v1", (.105,.151,.157))
wood = material("mat_timber_tarred_v1", (.115,.078,.043))
iron = material("mat_iron_soot_v1", (.063,.083,.079), .53, .25)
glass = material("mat_glass_smoked_v1", (.155,.205,.185), .42)

# Packed vertex colors retain restrained panel variation in glTF without textures.
class Parts:
    def __init__(self):
        self.v, self.f = [], []

    def prism(self, vertices, faces, tint=1):
        offset = len(self.v)
        self.v.extend(vertices)
        self.f.extend(([offset+i for i in face], tint) for face in faces)

    def box(self, x0,x1,y0,y1,z0,z1,tint=1):
        self.prism([(x,y,z) for z in (z0,z1) for x,y in
                    ((x0,y0),(x1,y0),(x1,y1),(x0,y1))],
                   [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],tint)

    def end_profile(self, x0, x1, cross, tint=1):
        n = len(cross)
        self.prism([(x,y,z) for x in (x0,x1) for y,z in cross],
                   [tuple(range(n)), tuple(range(n,2*n))] +
                   [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)], tint)

    def finish(self, name, mat):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], [face for face,_ in self.f])
        mesh.materials.append(mat)
        color = mesh.color_attributes.new(name="AtlasTint", type="FLOAT_COLOR", domain="CORNER")
        for polygon, (_, tint) in zip(mesh.polygons, self.f):
            for li in polygon.loop_indices:
                color.data[li].color = (*[component * tint for component in mat.diffuse_color[:3]], 1)
        mesh.color_attributes.active_color = color
        mesh.color_attributes.render_color_index = 0
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges), name
        assert bm.calc_volume(signed=True) > 0, name
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        collection.objects.link(obj)
        obj.parent = root
        return obj


p = Parts()
p.box(-.625,.625,-.35,.35,0,.053)
p.box(-.613,.613,-.341,.341,.053,.069,.85)
p.finish("Foundation_Stone_Platform",stone)

# Break up the south wall into piers and lintel so door faces sit inside actual recesses.
p = Parts()
for a,b in [(-.60,-.516),(-.398,-.286),(-.020,.066),(.332,.60)]:
    p.box(a,b,-.321,-.282,.069,EAVE-.071,.88+(a+.6)*.15)
p.box(-.60,.60,-.321,-.282,EAVE-.071,EAVE)
p.box(-.60,.60,.303,.336,.069,EAVE,.88)
for x0,x1,tint in [(-.605,-.561,.91),(.561,.605,1)]:
    p.end_profile(x0,x1,[(-.317,.069),(.332,.069),(.332,EAVE),(0,HEIGHT-.025),(-.317,EAVE)],tint)
# Eave belt and visually legible loading-bay lintels.
p.box(-.602,.602,-.335,-.321,EAVE-.017,EAVE-.004,.71)
for a,b in [(-.528,-.386),(-.299,-.007),(.052,.345)]:
    p.box(a,b,-.332,-.321,.303,.320,.74)
p.finish("Walls_Brick_Piers_And_Gables",brick)

p = Parts()
# Two closed roof slopes with a narrow standing ridge cap.
for sign in (-1,1):
    p.end_profile(-.62,.62,[(0,HEIGHT-.008),(sign*.35,EAVE+.004),
                   (sign*.35,EAVE+.024),(0,HEIGHT-.001)],.91 if sign < 0 else .80)
p.end_profile(-.62,.62,[(-.021,HEIGHT-.013),(0,HEIGHT),(.021,HEIGHT-.013),(0,HEIGHT-.02)],.64)
# Raised transverse seams read at atlas distance without individual slate tiles.
for x in (-.31,.31):
    for sign in (-1,1):
        p.end_profile(x-.004,x+.004,[(0,HEIGHT-.007),(sign*.345,EAVE+.023),
                       (sign*.345,EAVE+.033),(0,HEIGHT-.0005)],.69)
p.finish("Roof_Slate_Gable_And_Seams",slate)

p = Parts()
for a,b in [(-.516,-.398),(-.286,-.020),(.066,.332)]:
    p.box(a+.006,b-.006,-.303,-.279,.069,.300)
    mid=(a+b)/2
    if b-a > .2:
        p.box(mid-.004,mid+.004,-.309,-.303,.074,.296,.57)
    p.box(a+.013,b-.013,-.308,-.303,.111,.124,.66)
    p.box(a+.013,b-.013,-.308,-.303,.258,.269,.78)
p.finish("Doors_Recessed_Timber_Loading_And_Personnel",wood)

p = Parts()
q = Parts()
for x in (-.465,-.155,.198,.467):
    p.box(x-.055,x+.055,-.327,-.319,.330,.365,.91)
    q.box(x-.005,x+.005,-.332,-.327,.329,.366)
for x in (-.43,-.14,.14,.43):
    p.box(x-.065,x+.065,.336,.339,.219,.310,.84)
    q.box(x-.006,x+.006,.339,.344,.218,.311)
p.finish("Windows_Clerestory_And_Rear_Glazing",glass)
q.box(-.58,.58,-.344,-.334,.375,.387,.94)
q.finish("Details_Iron_Mullions_And_Gutter",iron)

meshes = [o for o in collection.objects if o.type == "MESH"]
positions = [v.co for o in meshes for v in o.data.vertices]
bbox = [[min(v[i] for v in positions) for i in range(3)], [max(v[i] for v in positions) for i in range(3)]]
expected = [[-.625,-.35,0],[.625,.35,HEIGHT]]
assert all(abs(a-b)<1e-6 for actual,ref in zip(bbox,expected) for a,b in zip(actual,ref)), bbox
for o in meshes:
    assert o.location.length == 0 and o.scale[:] == (1,1,1)
    o.data.calc_loop_triangles()

# Studio fixtures live in a separate collection and never enter the GLB.
def camera_direction(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

camera = bpy.data.objects.new("Preview_Camera",bpy.data.cameras.new("Preview_Camera"))
studio.objects.link(camera)
camera.location=(1.75,-2.85,1.72)
camera_direction(camera,(0,0,.26))
camera.data.type="ORTHO"
camera.data.ortho_scale=1.88
scene.camera=camera
for name,pos,power,size,color in [
    ("Key",(-1.4,-2.2,3.2),190,2.7,(1,.87,.72)),
    ("Fill",(2,-1.5,1.7),70,2.2,(.74,.86,1)),
    ("Rim",(.8,2,2.3),160,2.5,(1,.82,.62)),
]:
    light=bpy.data.lights.new("Preview_"+name,"AREA")
    light.energy=power
    light.shape="DISK"
    light.size=size
    light.color=color
    ob=bpy.data.objects.new(light.name,light)
    studio.objects.link(ob)
    ob.location=pos
    camera_direction(ob,(0,0,.24))

scene.world=bpy.data.worlds.new("Preview_Warm_Paper")
scene.world.use_nodes=True
bg=next(n for n in scene.world.node_tree.nodes if n.type=="BACKGROUND")
bg.inputs["Color"].default_value=(.27,.229,.173,1)
bg.inputs["Strength"].default_value=.83
scene.render.engine="CYCLES"
scene.cycles.samples=32
scene.cycles.use_denoising=True
scene.render.resolution_x=1200
scene.render.resolution_y=950
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.filepath=str(repo/"art/greyhaven_warehouse_01_preview.png")

export_options = dict(export_format="GLB",collection=asset,collection_center_mode="WORLD_ORIGIN",
                      export_yup=True,export_apply=True,export_materials="EXPORT",export_cameras=False,
                      export_lights=False,export_animations=False,export_extras=True,
                      export_hierarchy_full_collections=False)
try:
    result=bpy.ops.export_scene.gltf(filepath=str(repo/"public/greyhaven_warehouse_01.glb"),**export_options)
    assert "FINISHED" in result
    source_path = str(repo/"art/greyhaven_warehouse_01.blend")
    if standalone:
        # This mode is for a separate background process with a factory scene.
        bpy.data.scenes.remove(old)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=source_path, compress=True)
    else:
        bpy.data.libraries.write(source_path, {scene}, compress=True)
    print(json.dumps(dict(bbox=bbox,mesh_objects=len(meshes),materials=len({o.data.materials[0] for o in meshes}),
          triangles=sum(len(o.data.loop_triangles) for o in meshes),faces=sum(len(o.data.polygons) for o in meshes),
          engine=scene.render.engine,options=export_options)))
finally:
    if not standalone:
        bpy.context.window.scene=old
