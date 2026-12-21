"""Deterministic texture-free miniature landmarks. Blender 5.3: blender -b -P this.py."""
import bpy, bmesh, math, json
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT=Path(__file__).resolve().parents[2]
SLATE='273139'; COAL='141e25'; BRONZE='987747'; EDGE='c5a36a'; BRICK='624639'; STONE='74695b'; GLOW='ffbe59'; GOLD='ffd78b'; RUST='865841'
mat=bpy.data.materials.new('Landmark painted vertex pigment')
mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(1,1,1,1)
shader.inputs['Metallic'].default_value=0
shader.inputs['Roughness'].default_value=.87
col=mat.node_tree.nodes.new('ShaderNodeVertexColor'); col.layer_name='Color'
mat.node_tree.links.new(col.outputs['Color'],shader.inputs['Base Color'])
def linear(h):
    rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1,)
def face(p,c):
    i=len(V); V.extend(tuple(q) for q in p); F.append(tuple(range(i,len(V)))); C.append(linear(c))
def box(x,y,z,w,d,h,c):
    p=[(x+dx*w/2,y+dy*d/2,z+dz*h) for dz in (0,1) for dy in (-1,1) for dx in (-1,1)]
    for ids in ((0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)): face([p[i] for i in ids],c)
def beam(a,b,r,c,n=4):
    a,b=Vector(a),Vector(b); axis=(b-a).normalized(); u=axis.cross(Vector((0,0,1)))
    if u.length<.001: u=axis.cross(Vector((0,1,0)))
    u.normalize(); v=axis.cross(u)
    rings=[[q+r*(u*math.cos(i*math.tau/n)+v*math.sin(i*math.tau/n)) for i in range(n)] for q in (a,b)]
    face(rings[0][::-1],c); face(rings[1],c)
    for i in range(n): j=(i+1)%n; face([rings[0][i],rings[0][j],rings[1][j],rings[1][i]],c)
def taper(x,y,z,r1,r2,h,c,n=8):
    rings=[[(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n),zz) for i in range(n)] for r,zz in ((r1,z),(r2,z+h))]
    face(rings[0][::-1],c); face(rings[1],c)
    for i in range(n):j=(i+1)%n;face([rings[0][i],rings[0][j],rings[1][j],rings[1][i]],c)
def roof(x,y,z,w,d,h,c=SLATE):
    a=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x,y-d/2,z+h)]
    b=[(xx,y+d/2,zz) for xx,_,zz in a]
    face(a,c);face(b[::-1],c)
    for i in range(3):j=(i+1)%3;face([a[i],b[i],b[j],a[j]],c)
    beam((x,y-d/2-.06,z+h),(x,y+d/2+.06,z+h),.075,BRONZE)
def pointed(x,y,z,w,h,c=GLOW):
    # Nested pointed lancet, rendered as thin closed geometry for proper flat normals.
    def poly(width,height,base,yy,tint):
        face([(x-width/2,yy,base),(x+width/2,yy,base),(x+width/2,yy,base+height*.69),(x,yy,base+height),(x-width/2,yy,base+height*.69)],tint)
    poly(w+.18,h+.16,z-.07,y,BRONZE);poly(w,h,z,y-.018,c)
    box(x,y-.03,z,.055,.04,h*.84,COAL)
    box(x,y-.04,z+h*.43,w,.045,.055,COAL)
    box(x,y-.025,z-.12,w+.3,.24,.13,EDGE)
def masonry(w,d,h,base=.3):
    box(0,0,base,w,d,h,BRICK)
    box(0,0,0,w+.4,d+.4,.32,SLATE)
    for z in (base+.14,base+h-.2): box(0,0,z,w+.14,d+.14,.14,BRONZE)
def brickmarks(w,d,h):
    for row in range(int(h/.48)):
        z=.55+row*.48
        for i in range(3):
            x=-w*.38+i*w*.36+(row%2)*.18
            box(x,-d/2-.012,z,.3,.022,.09,RUST if row%2 else STONE)
def spire(x,y,z,r,h):
    taper(x,y,z,r,r,.2,BRONZE)
    taper(x,y,z+.2,r,0,h,SLATE)
    beam((x,y,z+h),(x,y,z+h+.48),.035,EDGE)
    box(x,y,z+h+.27,.34,.05,.035,EDGE)
def clock():
    masonry(2.65,2.5,5.8);brickmarks(2.65,2.5,5.4)
    for x in (-1.25,1.25):
        for y in (-1.18,1.18):
            box(x,y,.25,.27,.27,6,STONE);spire(x,y,6.2,.23,1)
    for z in (1.1,2.8,4.4):pointed(0,-1.27,z,.65,1.15)
    box(0,0,6.05,3.0,2.85,1.65,SLATE)
    for y in (-1.46,1.46):
        beam((0,y,6.88),(0,y+(.07 if y>0 else -.07),6.88),.64,BRONZE,20)
        beam((0,y+(.08 if y>0 else -.08),6.88),(0,y+(.09 if y>0 else -.09),6.88),.53,GOLD,20)
        yy=y+(.11 if y>0 else -.11)
        for i in range(12):
            a=i*math.tau/12;beam((math.sin(a)*.43,yy,6.88+math.cos(a)*.43),(math.sin(a)*.49,yy,6.88+math.cos(a)*.49),.022,COAL)
        beam((0,yy-.02,6.88),(-.22,yy-.02,7.12),.033,COAL)
        beam((0,yy-.03,6.88),(.03,yy-.03,7.26),.025,COAL)
    box(0,0,7.68,3.15,2.98,.2,BRONZE)
    spire(0,0,7.87,1.64,2.05)
def mine():
    masonry(3.6,3.3,2.5);brickmarks(3.6,3.3,2.2)
    roof(0,0,2.8,4,3.6,1)
    pointed(0,-1.68,.5,1.3,1.7,GOLD)
    for x in (-1.5,1.5):
        for y in (-.8,.9):beam((x,y,2.9),(x*.65,y*.7,7.1),.13,BRONZE)
    for z in (4.3,5.8,7):box(0,0,z,2.8,2.1,.19,COAL)
    for x in (-1.25,1.25):
        beam((x,-.85,4.4),(-x,-.85,5.8),.07,EDGE)
        beam((x,-.85,5.8),(-x,-.85,7),.07,BRONZE)
    # Open spoked winding wheel with segmented rim.
    for i in range(16):
        a=i*math.tau/16;b=(i+1)*math.tau/16
        beam((math.cos(a)*1.12,-.16,7.75+math.sin(a)*1.12),(math.cos(b)*1.12,-.16,7.75+math.sin(b)*1.12),.1,BRONZE,4)
        if i%2==0:beam((0,-.16,7.75),(math.cos(a)*1.08,-.16,7.75+math.sin(a)*1.08),.055,EDGE)
    beam((0,-.5,7.75),(0,.5,7.75),.17,COAL,8)
    beam((.8,-.24,7),(1.45,-1.6,.4),.03,COAL)
    taper(2,.3,.3,.7,.65,4.8,BRICK)
    taper(2,.3,5.1,.8,.8,.2,BRONZE)
    for x,y,z,r in ((-2,-1,.25,.65),(-1.9,0,.25,.56),(1.9,-1.6,.25,.52)):
        taper(x,y,z,r,0,.8,COAL,6)
def kiln():
    box(0,0,0,5.5,4.4,.32,SLATE)
    for x,y,s in ((-1.2,.5,1),(1.45,.65,.77)):
        taper(x,y,.3,1.27*s,1.15*s,2.5*s,BRICK,12)
        taper(x,y,.3+2.5*s,1.15*s,.54*s,3.2*s,BRICK,12)
        taper(x,y,.3+5.7*s,.54*s,.48*s,1.4*s,SLATE,12)
        for zz,rr in ((1.25,1.27),(2.6,1.17),(4,.88),(5.7,.57),(6.9,.54)):
            taper(x,y,.3+zz*s,rr*s,rr*s,.105,BRONZE,12)
        pointed(x,y-1.23*s,.4,.64*s,1.25*s,GOLD)
    box(0,-1.4,.3,4.6,1.2,1.6,BRICK)
    roof(0,-1.4,1.9,4.9,1.45,.7)
    for x in (-1.5,0,1.5):pointed(x,-2.02,.46,.66,1.1)
    # A tall smoke flue distinguishes the group on a crowded board.
    taper(2.05,1.35,.3,.4,.28,7.6,BRICK)
    taper(2.05,1.35,7.7,.4,.4,.25,BRONZE)
def mill():
    masonry(4.65,3.25,5.4);brickmarks(4.65,3.25,5.1)
    roof(0,0,5.7,5.1,3.6,1.5)
    for z in (1,2.65,4.3):
        for x in (-1.55,0,1.55):pointed(x,-1.65,z,.65,1.08,GOLD if x==0 else GLOW)
        box(0,0,z-.24,4.9,3.45,.13,BRONZE)
    for x in (-2.12,2.12):box(x,-1.72,.4,.18,.28,5.3,STONE)
    # Industrial chimney with decorative crown and rivet bands.
    box(1.75,1,5.7,.68,.68,3.2,BRICK)
    for z in (6.1,7.5,8.6):box(1.75,1,z,.82,.82,.15,BRONZE)
    box(1.75,1,8.88,.94,.94,.22,COAL)
    roof(0,-1,6.5,1.5,1.5,1.1)
    pointed(0,-1.78,6.25,.44,.83)
    box(-2.62,.1,.5,.55,2.2,2.1,COAL)
    for i in range(10):
        a=i*math.tau/10;b=(i+1)*math.tau/10
        beam((-2.95,math.cos(a),1.65+math.sin(a)),(-2.95,math.cos(b),1.65+math.sin(b)),.13,BRONZE)
        if i%2==0:beam((-2.95,0,1.65),(-2.95,math.cos(a),1.65+math.sin(a)),.06,EDGE)
def harbour():
    box(0,0,.4,5.8,4.7,.35,BRICK)
    for x in (-2.5,-1.25,0,1.25,2.5):
        for y in (-1.8,1.8):beam((x,y,0),(x,y,.7),.16,COAL,6)
    for y in (-1.8,-1.3,-.8,-.3,.2,.7,1.2,1.7):box(0,y,.76,5.6,.43,.1,STONE)
    box(-1.5,.6,.86,2,2.2,2.25,BRICK);roof(-1.5,.6,3.11,2.3,2.5,.95)
    pointed(-1.5,-.52,1.55,.8,1.2)
    taper(.45,.6,.86,.83,.65,.35,BRONZE)
    beam((.45,.6,1.15),(.45,.6,7.4),.19,BRONZE)
    for z in (2.2,3.5,4.8,6.1):
        box(.45,.6,z,.62,.62,.14,COAL)
    # Cantilever truss jib, extending toward the front quay.
    beam((.45,.6,7.5),(.45,-2.1,6.3),.13,BRONZE)
    beam((.45,.6,5.7),(.45,-2.1,6.3),.1,BRONZE)
    beam((.45,-2.1,6.3),(.45,-2.1,3),.026,COAL)
    beam((.45,-2.1,3),(.65,-2.1,2.8),.05,BRONZE)
    beam((.65,-2.1,2.8),(.85,-2.1,3),.05,BRONZE)
    for t in (.25,.5,.75):
        yy=.6-2.7*t;beam((.45,yy,7.5-1.2*t),(.45,yy,5.7+.6*t),.055,EDGE)
    spire(.45,.6,7.5,.36,.42)
    for x,y in ((1.65,.9),(1.7,-.65),(2.25,.55)):
        box(x,y,.87,.66,.7,.74,RUST)
        for xx in (x-.23,x+.23):box(xx,y-.37,.9,.07,.05,.68,BRONZE)
    for x in (-2.6,2.6):
        beam((x,-2,.8),(x,-2,1.35),.1,BRONZE,6)
        beam((x-.25,-2,1.25),(x+.25,-2,1.25),.08,COAL)
def chapel():
    masonry(3.7,4.1,3.8);roof(0,0,4.1,4.1,4.35,2.3)
    # Front bell tower with stepped buttresses, lancets and needle spire.
    box(0,-1.45,.3,1.65,1.65,6.55,SLATE)
    for x in (-.87,.87):
        box(x,-2.15,.3,.31,.45,4.5,STONE)
        box(x,-2.15,4.8,.24,.35,1.9,BRONZE)
    pointed(0,-2.3,.46,.82,1.8,COAL)
    pointed(0,-2.3,3.25,.62,1.52)
    pointed(0,-2.3,5.45,.7,1.05,GOLD)
    box(0,-1.45,6.8,1.95,1.95,.2,BRONZE)
    spire(0,-1.45,7,1.08,2.35)
    for x in (-1.65,1.65):
        for y in (-1.6,0,1.65):
            box(x,y,.3,.32,.42,3.8,STONE)
            spire(x,y,4.1,.27,.8)
    for x in (-1.35,1.35):pointed(x,-2.08,1.2,.46,1.65)
    for y in (-.6,.9):
        # Side rose/lancet panels use 90-degree rotated facade geometry.
        before=len(V);pointed(y,-1.87,1.25,.65,2)
        for i in range(before,len(V)):
            xx,yy,zz=V[i];V[i]=(-yy,xx,zz)

for name,build in [('clock',clock),('mine',mine),('kiln',kiln),('mill',mill),('harbour',harbour),('chapel',chapel)]:
    V=[];F=[];C=[];build()
    cx=(min(v[0] for v in V)+max(v[0] for v in V))/2
    cy=(min(v[1] for v in V)+max(v[1] for v in V))/2
    V=[(x-cx,y-cy,z) for x,y,z in V]
    mesh=bpy.data.meshes.new(name+' geometry');mesh.from_pydata(V,[],F);mesh.update()
    attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
    for poly,tint in zip(mesh.polygons,C):
        for index in poly.loop_indices:attr.data[index].color=tint
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(mat)
    # Face directions are recalculated consistently after assembling closed components.
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free()
    mesh.calc_loop_triangles()
    triangles=len(mesh.loop_triangles)
    assert triangles<1700,(name,triangles)
    lo=[min(v.co[i] for v in mesh.vertices) for i in range(3)];hi=[max(v.co[i] for v in mesh.vertices) for i in range(3)]
    assert hi[0]-lo[0]<=6.5 and hi[1]-lo[1]<=5.5 and 7<=hi[2]<=11,(name,lo,hi)
    print('LANDMARK',json.dumps({'name':name,'triangles':triangles,'blenderBounds':[lo,hi]}))
bpy.context.scene.world=bpy.data.worlds.new('Landmark studio')
bpy.context.scene.world.color=(.25,.25,.25)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/brass-world/landmarks.glb'),export_format='GLB',export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_normals=True,export_texcoords=False,export_cameras=False,export_lights=False,export_animations=False)

# The export above keeps identity transforms and independent ground pivots. Arrange
# the editable source as a gallery only after exporting those local meshes.
for i,name in enumerate(('clock','mine','kiln','mill','harbour','chapel')):
    bpy.data.objects[name].location=((i%3-1)*8,(i//3)*8,0)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.13,.16,.2,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
for loc,power,size in (((0,-9,18),2600,14),((-12,4,12),1800,10),((10,12,16),2200,10)):
    light=bpy.data.lights.new('Gallery softbox','AREA');light.energy=power;light.shape='DISK';light.size=size
    obj=bpy.data.objects.new('Gallery softbox',light);scene.collection.objects.link(obj);obj.location=loc
    obj.rotation_euler=(Vector((0,4,3))-obj.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Gallery camera');obj=bpy.data.objects.new('Gallery camera',cam);scene.collection.objects.link(obj)
obj.location=(22,-34,25);obj.rotation_euler=(Vector((0,4,3.5))-obj.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=29;scene.camera=obj
scene.render.resolution_x=1400;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/brass-world/landmarks.blend'),compress=True)
if '--preview' in __import__('sys').argv:
    scene.render.filepath='/tmp/brass-landmarks-preview.png';bpy.ops.render.render(write_still=True)
