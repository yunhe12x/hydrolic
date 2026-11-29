"""Reproducible Blender asset. Run in Blender or with the bpy Python module.
Browser coordinates throughout: x right, y up, z forward; metres scaled for teaching.
Dimensions are illustrative, not manufacturing drawings.
"""
import bpy, math, os, json
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def v(p): return Vector((p[0],-p[2],p[1]))
def mat(name, color, metal=0, rough=.35):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    return m
white=mat('Porcelain • polypropylene',(.87,.89,.86),0,.23)
navy=mat('Cap • mineral green',(.035,.13,.135),.15,.27)
black=mat('EPDM • seals',(.025,.035,.032),0,.65)
silver=mat('Brushed stainless',(.58,.65,.64),.85,.24)
carbon=mat('Activated carbon',(.08,.085,.07),0,.95)
ppmat=mat('Melt blown PP',(.8,.79,.69),0,.95)
blue=mat('Permeate blue',(.12,.44,.58),.05,.3)
gold=mat('Polyamide membrane',(.66,.47,.23),.15,.58)
copper=mat('Copper winding',(.58,.21,.075),.65,.3)
teal=mat('Food-grade liner',(.10,.34,.32),0,.5)
parts={}
def group(id,p):
    o=bpy.data.objects.new('component_'+id,None); bpy.context.collection.objects.link(o)
    o.location=v(p); o['component']=id; parts[id]=o; return o
def finish(o,name,p,m,parent=None,kind=None):
    o.name=name; o.location=v(p)
    if parent: o.parent=parent
    if m: o.data.materials.append(m)
    if kind: o['part']=kind
    if o.type=='MESH':
        for f in o.data.polygons:f.use_smooth=True
    return o
def cyl(name,p,r,h,m,parent=None,axis='y',kind=None,verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=h)
    o=finish(bpy.context.object,name,p,m,parent,kind)
    d={'y':(0,0,1),'x':(1,0,0),'z':(0,-1,0)}[axis]
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(Vector(d))
    bevel=o.modifiers.new('Moulded edge','BEVEL');bevel.width=.018;bevel.segments=2
    return o
def box(name,p,s,m,parent=None,kind=None):
    bpy.ops.mesh.primitive_cube_add();o=finish(bpy.context.object,name,p,m,parent,kind)
    o.scale=(s[0]/2,s[2]/2,s[1]/2);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('Edge radii','BEVEL');b.width=.04;b.segments=3
    return o
def torus(name,p,r,t,m,parent=None,axis='y',kind=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=48,minor_segments=8)
    o=finish(bpy.context.object,name,p,m,parent,kind)
    d={'y':(0,0,1),'x':(1,0,0),'z':(0,-1,0)}[axis]
    o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((0,0,1)).rotation_difference(Vector(d));return o
def lathe(name,p,profile,m,parent=None,kind=None,angle=2*math.pi):
    N=64;vs=[];fs=[]
    for y,r in profile:
        for j in range(N+1):
            a=j/N*angle;vs.append((r*math.cos(a),-r*math.sin(a),y))
    for i in range(len(profile)-1):
        for j in range(N):
            a=i*(N+1)+j;fs.append((a,a+1,a+N+2,a+N+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);return finish(o,name,p,m,parent,kind)
def fitting(parent,p,axis='x'):
    cyl('Quick fitting body',p,.115,.23,white,parent,axis,'fittingShell')
    delta={'x':(.13,0,0),'y':(0,.13,0),'z':(0,0,.13)}[axis]
    end=tuple(p[i]+delta[i] for i in range(3))
    torus('Collet retaining clip',end,.083,.023,blue,parent,axis)
    cyl('Tube bore',end,.052,.012,black,parent,axis)
    torus('Internal sealing O-ring',p,.070,.018,black,parent,axis,'fittingInternal')
    torus('Stainless gripper ring',tuple(p[i]+delta[i]*.55 for i in range(3)),.071,.010,silver,parent,axis,'fittingInternal')

# Steel mounting frame and three ten-inch prefilter vessels.
frame=group('frame',(-1.5,3.1,-.63))
box('Folded stainless bracket',(0,.04,0),(4.7,.16,1.15),silver,frame)
box('Rear mounting rail',(0,.42,-.48),(4.7,.75,.08),silver,frame)
for x in [-1.9,0,1.9]:
    cyl('M5 fastener',(x,.5,-.40),.06,.05,silver,frame,'z',verts=6)
for idx,(id,x) in enumerate([('pp',-3.0),('gac',-1.55),('cto',-.10)]):
    g=group(id,(x,1.73,0))
    # Hollow pressure housing with closed rounded base, flange and external ribs.
    lathe('Pressure housing',(0,0,0),[(-1.35,0),(-1.35,.29),(-1.28,.43),(-1.12,.49),(.95,.50),(1.08,.57),(1.20,.57),(1.20,.49),(-1.08,.43),(-1.18,.3),(-1.18,0)],white,g,'shell')
    for j in range(12):
        a=j*math.pi/6
        box('Housing grip rib',(.495*math.cos(a),-.90,.495*math.sin(a)),(.045,.45,.045),white,g,'shell')
    cyl('Filter head',(0,1.36,0),.60,.35,navy,g,kind='cap')
    for j in range(3): torus('Screw thread',(0,1.08+j*.065,0),.49,.025,white,g,kind='shell')
    torus('Head O-ring',(0,1.19,0),.49,.035,black,g,kind='seal')
    cyl('Cartridge top endcap',(0,.98,0),.34,.13,white,g,kind='core')
    cyl('Cartridge bottom endcap',(0,-1.0,0),.34,.14,white,g,kind='core')
    coremat=[ppmat,carbon,carbon][idx]
    cyl('Filter cartridge',(0,0,0),.31,1.92,coremat,g,kind='core')
    cyl('Central permeate bore',(0,1.06,0),.1,.04,black,g,kind='core')
    if idx==0:
        for j in range(32):torus('Wound PP fibre',(0,-.95+j*.060,0),.312,.012,ppmat,g,kind='core')
    elif idx==1:
        for j in range(80):
            a=j*2.399;h=-.88+(j%17)*.106
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.042)
            finish(bpy.context.object,'Granular activated carbon',(.31*math.cos(a),h,.31*math.sin(a)),carbon,g,'core')
    fitting(g,(-.65,1.35,0)); fitting(g,(.65,1.35,0))

# Horizontal RO vessel: independent end seal and wound membrane leaves.
ro=group('ro',(-1.65,4.15,0))
lathe('RO pressure shell',(0,0,0),[(-1.62,.02),(-1.62,.24),(-1.52,.32),(1.48,.32),(1.55,.36),(1.65,.36),(1.65,.29),(-1.45,.27),(-1.45,.02)],white,ro,'shell').rotation_euler[1]=math.pi/2
# The lathe begins on Blender Z; rotate around Blender Y to become X.
cyl('RO screw cap',(-1.7,0,0),.38,.26,navy,ro,'x','cap')
torus('RO cap O-ring',(-1.52,0,0),.29,.028,black,ro,'x','seal')
for j in range(2):
    vs=[];fs=[];N=512
    for k in range(N+1):
        t=k/N;theta=t*math.pi*8;r=.09+.145*t+j*.003
        for x in [-1.22,1.22]:vs.append(tuple(v((x,r*math.cos(theta),r*math.sin(theta)))))
    for k in range(N):fs.append((2*k,2*k+1,2*k+3,2*k+2))
    mesh=bpy.data.meshes.new('Rolled membrane sheet');mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new('Spiral membrane leaf',mesh);bpy.context.collection.objects.link(o)
    finish(o,'Spiral membrane leaf',(0,0,0),gold if j else ppmat,ro,'core')
    o.data.materials[0].use_backface_culling=False
cyl('Perforated product tube',(0,0,0),.075,3.05,blue,ro,'x','core')
for x in [-1.05,-.7,-.35,0,.35,.7,1.05]:
    torus('Product tube perforations',(x,0,0),.079,.009,black,ro,'x','core')
torus('Brine seal',(-1.1,0,0),.255,.035,black,ro,'x','seal')
fitting(ro,(-1.94,0,0));fitting(ro,(1.84,0,0));fitting(ro,(1.49,0,-.36),'z')
for x in [-.9,.9]:torus('RO saddle clamp',(x,0,0),.34,.04,silver,ro,'x')
post=group('post',(-1.65,5.15,0))
cyl('Inline polishing shell',(0,0,0),.21,2.5,white,post,'x','shell')
cyl('Post carbon block',(0,0,0),.15,2.12,carbon,post,'x','core')
for x in [-1.25,1.25]:cyl('Post endcap',(x,0,0),.23,.13,navy,post,'x','cap');fitting(post,(x*1.14,0,0))

# Three-chamber diaphragm booster pump and its eccentric mechanism.
pump=group('pump',(.85,3.17,-.55))
cyl('Permanent magnet motor',(0,0,0),.25,.85,silver,pump,'x','shell')
cyl('Rear motor cap',(.45,0,0),.27,.14,black,pump,'x')
cyl('Pump head',(-.61,0,0),.33,.35,navy,pump,'x','shell')
cyl('Armature',(0,0,0),.12,.62,copper,pump,'x','rotor')
cyl('Eccentric drive',(-.4,.05,0),.14,.08,silver,pump,'x','rotor')
for a in range(3):
    t=a*math.pi*2/3;y=.18*math.cos(t);z=.18*math.sin(t)
    cyl('Elastomer diaphragm',(-.62,y,z),.12,.05,black,pump,'x','diaphragm')
    cyl('Pump head bolt',(-.82,y,z),.035,.04,silver,pump,'x',verts=6)
box('Rubber isolation foot',(0,-.32,0),(.65,.12,.65),black,pump)
fitting(pump,(-.63,.36,0),'y');fitting(pump,(-.63,-.36,0),'y')

# Normally closed solenoid; hydraulic body, coil and spring plunger.
valve=group('valve',(-4.05,3.20,0))
box('NC water valve body',(0,0,0),(.45,.24,.32),white,valve,'shell')
cyl('Electromagnetic coil',(0,.28,0),.19,.35,black,valve,kind='shell')
cyl('Copper coil winding',(0,.28,0),.14,.29,copper,valve,kind='core')
cyl('Spring returned plunger',(0,.16,0),.055,.35,silver,valve,kind='plunger')
for j in range(6):torus('Return spring',(0,.35+j*.025,0),.067,.009,silver,valve,kind='core')
fitting(valve,(-.34,0,0));fitting(valve,(.34,0,0))

# Hydropneumatic storage tank: water inside bladder, compressed air outside.
tank=group('tank',(2.35,1.63,.15))
profile=[(-1.48,0),(-1.48,.48),(-1.38,.73),(-1.1,.83),(.93,.83),(1.20,.72),(1.4,.42),(1.43,0)]
lathe('Powder coated tank shell',(0,0,0),profile,white,tank,'shell')
lathe('Food grade water bladder',(0,0,0),[(-.7,0),(-.65,.3),(-.35,.60),(.35,.68),(.8,.53),(1.25,.1),(1.33,.1)],teal,tank,'bladder')
cyl('Tank base ring',(0,-1.43,0),.66,.18,navy,tank)
cyl('Tank water neck',(0,1.55,0),.12,.25,silver,tank)
box('Tank ball valve',(0,1.74,0),(.32,.2,.26),white,tank)
box('Quarter turn valve handle',(0,1.91,0),(.55,.06,.13),blue,tank)
fitting(tank,(-.27,1.74,0))
cyl('Schrader air valve',(.60,-.95,.59),.055,.2,silver,tank,'z')

for id,p in [('lps',(-4.0,2.2,-.15)),('hps',(.5,4.8,-.55)),('check',(.5,4.12,.2)),('restrictor',(.5,4.12,-1.05)),('flush',(.5,4.75,-1.25))]:
    g=group(id,p)
    box(id+' body',(0,0,0),(.40,.28,.27),black if id in ['lps','hps','flush'] else white,g,'shell')
    fitting(g,(-.3,0,0));fitting(g,(.3,0,0))
    if id in ['lps','hps']:
        cyl('Pressure sensing diaphragm',(0,-.15,0),.14,.08,teal,g,kind='core')
        for x in [-.09,.09]:box('Spade terminal',(x,.2,0),(.05,.16,.02),silver,g)

# Dedicated drinking faucet, base and curved stainless spout.
tap=group('tap',(4.0,3.05,.20))
cyl('Faucet mounting base',(0,0,0),.24,.12,silver,tap)
cyl('Faucet riser',(0,.6,0),.085,1.2,silver,tap)
curve=bpy.data.curves.new('Gooseneck spout','CURVE');curve.dimensions='3D';curve.bevel_depth=.073;curve.bevel_resolution=3
sp=curve.splines.new('POLY');sp.points.add(32)
for j in range(33):
    a=math.pi-j/32*math.pi;point=v((.45+.45*math.cos(a),1.18+.45*math.sin(a),0));sp.points[j].co=(*point,1)
o=bpy.data.objects.new('Gooseneck spout',curve);bpy.context.collection.objects.link(o);o.parent=tap;curve.materials.append(silver)
cyl('Spout outlet',(.9,1.08,0),.074,.22,silver,tap)
cyl('Valve handle',(.21,.30,0),.045,.38,silver,tap,'x')

# Low-voltage controller housing, terminal strip and example harness endpoints.
controller=group('controller',(.88,2.10,-.85))
box('Control enclosure',(0,0,0),(.75,.60,.25),navy,controller,'shell')
box('PCB substrate',(0,0,.03),(.64,.48,.05),teal,controller,'core')
for j in range(6):
    box('24V terminal',(j*.085-.21,.20,.08),(.06,.09,.07),silver,controller,'core')
box('Power protection fuse',(-.17,0,.12),(.19,.06,.06),white,controller,'core')
for j in range(3):box('MOSFET driver',(j*.16-.16,-.14,.09),(.09,.12,.06),black,controller,'core')

# Hero lighting is authored in Three.js; retain useful scene lighting in Blender.
bpy.ops.object.light_add(type='AREA', location=(0,-5,9));bpy.context.object.data.energy=1800;bpy.context.object.data.shape='DISK';bpy.context.object.data.size=8
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'public','models','water-system.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'public','models','water-system.glb'),export_format='GLB',export_extras=True,export_lights=False,export_cameras=False)
print('WATER_MODEL_READY',len(bpy.data.objects),'objects')
