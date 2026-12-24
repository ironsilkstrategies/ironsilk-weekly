"""TheDesk narrators as original 3D characters (designer-toy streetwear look, from the master roster: team nickname + colors, no logos,
no official mascot costumes), built and rendered with Blender (pip install bpy). usage: python narr3d.py <ID> <out.png> [W H samples]"""
import bpy, math, sys, random
from mathutils import Vector, Euler

ID = sys.argv[1]; OUT = sys.argv[2]
RW = int(sys.argv[3]) if len(sys.argv) > 3 else 1080; RH = int(sys.argv[4]) if len(sys.argv) > 4 else 1350
SAMPLES = int(sys.argv[5]) if len(sys.argv) > 5 else 64

def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)

CAST = {
 'NBA_MINNESOTA_TIMBERWOLVES': dict(kind='wolf', jacket='#0C2340', panel='#236192', trim='#78BE20', pants='#1B1F24', fur='#8E959C', fur2='#D9DDE0', eye='#F2A33A', shoe='#E8ECEF', sole='#78BE20', rim1='#236192', rim2='#78BE20', prop=None, pose='point'),
 'NBA_OKLAHOMA_CITY_THUNDER': dict(kind='storm', jacket='#0A5C99', panel='#002D62', trim='#EF3B24', pants='#14181D', fur='#3A4250', fur2='#5B6575', eye='#7FD8FF', shoe='#F4F6F8', sole='#FDBB30', rim1='#007AC1', rim2='#EF3B24', prop='bolt', pose='fist'),
 'NFL_CHICAGO_BEARS': dict(kind='bear', jacket='#0B162A', panel='#0B162A', trim='#C83803', pants='#22262C', fur='#4A3222', fur2='#8A6A50', eye='#1A120C', shoe='#1E2229', sole='#C83803', rim1='#2B5BA8', rim2='#C83803', prop=None, pose='fold', beanie='#16264A', bstripe='#C83803'),
 'NFL_GREEN_BAY_PACKERS': dict(kind='fan', jacket='#203731', panel='#203731', trim='#FFB612', pants='#2A2F2B', fur='#E8B898', fur2='#9C4A24', eye='#3A6B8C', shoe='#3B2A1E', sole='#FFB612', rim1='#FFB612', rim2='#3E7D5A', prop='cheese', pose='point', beanie='#203731', bstripe='#FFB612'),
}
C = CAST[ID]
random.seed(hash(ID) & 0xffff)

# ── scene ──
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.render.resolution_x = RW; sc.render.resolution_y = RH; sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.cycles.max_bounces = 6

MATS = {}
def mat(name, col, rough=0.5, metal=0.0, sheen=0.0, emit=None, estr=0.0, coat=0.0, bump=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col) if isinstance(col, str) else col
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if sheen: b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = 0.4
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = estr
    if bump:
        tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 180; tex.inputs['Detail'].default_value = 8
        bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = bump; bm.inputs['Distance'].default_value = 0.02
        nt.links.new(tex.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m; return m

def smooth(o, lvl=2):
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = lvl; m.render_levels = lvl
    for p in o.data.polygons: p.use_smooth = True
    return o
def put(o, m): o.data.materials.append(m); return o
def sphere(loc, scale, m, sub=2, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=loc, rotation=rot); o = bpy.context.object; o.scale = scale
    for p in o.data.polygons: p.use_smooth = True
    return put(o, m)
def cube(loc, scale, m, bevel=0.3, sub=2, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot); o = bpy.context.object; o.scale = scale
    bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 4; bv.limit_method = 'NONE'
    smooth(o, sub); return put(o, m)
def cyl(loc, r, depth, m, rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot); o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    return put(o, m)
def cone(loc, r1, r2, depth, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot); o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    return put(o, m)
def torus(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=48, minor_segments=16); o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    return put(o, m)
def limb(a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; mid = (a + b) / 2
    o = cyl(mid, r, L, m); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    sphere(a, (r, r, r), m); sphere(b, (r, r, r), m); return o

def arc(center, w, h, m, thick=0.035, tilt=0.0, n=12, y_push=0.0):
    """a smile: a curved tube, corners up"""
    cu = bpy.data.curves.new('arc', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = thick; cu.bevel_resolution = 4
    sp = cu.splines.new('POLY'); sp.points.add(n - 1)
    for i in range(n):
        t = i / (n - 1) * 2 - 1; x = t * w; z = h * (t * t) + tilt * t; yv = y_push * (t * t)
        sp.points[i].co = (center[0] + x, center[1] + yv, center[2] + z, 1)
    o = bpy.data.objects.new('arc', cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
M = dict(
 jacket=mat('jacket', C['jacket'], 0.55, sheen=0.3, bump=0.15), panel=mat('panel', C['panel'], 0.45, sheen=0.2, bump=0.1), trim=mat('trim', C['trim'], 0.35, coat=0.3),
 pants=mat('pants', C['pants'], 0.8, bump=0.2), fur=mat('fur', C['fur'], 0.85, sheen=0.9, bump=0.6), fur2=mat('fur2', C['fur2'], 0.85, sheen=0.9, bump=0.5),
 eye=mat('eye', C['eye'], 0.15, coat=1.0, emit=C['eye'] if C['kind'] == 'storm' else None, estr=12 if C['kind'] == 'storm' else 0),
 pupil=mat('pupil', '#0A0A0A', 0.1, coat=1.0), white=mat('white', '#F2F2EE', 0.2, coat=0.8), nose=mat('nose', '#141414', 0.25, coat=0.6),
 shoe=mat('shoe', C['shoe'], 0.4, coat=0.2), sole=mat('sole', C['sole'], 0.5), chain=mat('chain', '#D8B25A', 0.18, metal=1.0),
 dark=mat('dark', '#16191D', 0.35, metal=0.3), mic=mat('mic', '#2A2D33', 0.3, metal=0.5), stitch=mat('stitch', '#0E1014', 0.6),
)

# ── backdrop & light ──
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 4, 0)); bd = bpy.context.object
bd.data.materials.append(mat('bd', '#121519', 0.9))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 8, 10), rotation=(math.radians(90), 0, 0)); bw = bpy.context.object; bw.data.materials.append(MATS['bd'])
gl = mat('bglow', C['rim1'], 1.0, emit=C['rim1'], estr=0.6)
bpy.ops.object.light_add(type='SPOT', location=(0.8, 2.5, 4.6)); sp_ = bpy.context.object; sp_.data.energy = 2600; sp_.data.color = hexc(C['rim1'])[:3]; sp_.data.spot_size = math.radians(70); sp_.data.spot_blend = 1.0; sp_.rotation_euler = (math.radians(90), 0, 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.01, 0.012, 0.015, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
def area(loc, energy, col, size=3, target=(0, 0, 4.2)):
    bpy.ops.object.light_add(type='AREA', location=loc); l = bpy.context.object; l.data.energy = energy; l.data.size = size; l.data.color = hexc(col)[:3]
    d = Vector(target) - Vector(loc); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); return l
area((-4.5, -6, 7), 1400, '#FFE9D2', 4)          # warm key
area((5.5, 3, 6.5), 1600, C['rim1'], 2.5)         # rim right
area((-5.5, 3.5, 5.5), 1300, C['rim2'], 2.5)      # rim left
area((0, -4, 1.5), 220, '#9FB4CC', 6)             # low fill

# ── body (designer toy proportions: big head, oversized jacket, chunky shoes) ──
k = C['kind']
# puffer jacket: stacked quilted tubes, a hood behind the head, a raised collar
for i, z in enumerate((2.15, 2.62, 3.09, 3.56)):
    w_ = 1.02 + 0.05 * math.sin(i * 1.3)
    t = cyl((0, 0, z), 1.0, 0.5, M['jacket']); t.scale = (w_, 0.74, 1)
    bv = t.modifiers.new('bev', 'BEVEL'); bv.width = 0.22; bv.segments = 5; smooth(t, 2)
cube((0, 0, 2.9), (0.95, 0.66, 0.95), M['jacket'], bevel=0.4)                 # core under the tubes
hood = sphere((0, 0.62, 4.35), (1.0, 0.55, 0.62), M['jacket']); hood.rotation_euler = (math.radians(-15), 0, 0)
torus((0, -0.05, 4.02), 0.66, 0.17, M['panel']).scale = (1.05, 0.95, 1)        # collar
torus((0, -0.05, 4.14), 0.6, 0.05, M['trim'])                                   # collar piping
cube((0.62, -0.74, 2.45), (0.2, 0.05, 0.1), M['trim'], bevel=0.04)             # pocket tab
cube((0, -0.745, 2.95), (0.09, 0.02, 0.97), M['trim'], bevel=0.02)             # zipper tape
cube((0, -0.76, 2.95), (0.035, 0.02, 0.95), M['dark'], bevel=0.01)             # zipper
sphere((0, -0.8, 3.9), (0.06, 0.04, 0.1), M['chain'])                          # zip pull
torus((0, -0.2, 3.92), 0.5, 0.045, M['chain'], rot=(math.radians(60), 0, 0))   # chain
# legs
for s in (-1, 1):
    limb((0.45 * s, 0, 2.0), (0.52 * s, -0.05, 0.75), 0.36, M['pants'])
    cube((0.58 * s, -0.55, 0.5), (0.24, 0.13, 0.08), M['pants'], bevel=0.06)       # cargo pocket hint
    cube((0.55 * s, -0.18, 0.28), (0.36, 0.62, 0.26), M['shoe'], bevel=0.22)       # sneaker
    cube((0.55 * s, -0.18, 0.06), (0.4, 0.66, 0.08), M['sole'], bevel=0.06)
# arms
P = C['pose']; hands = {}
def arm(side, sh, el, wr, m=M['jacket']):
    limb(sh, el, 0.34, m); limb(el, wr, 0.3, m); torus(wr, 0.29, 0.07, M['trim'], rot=(math.radians(90), 0, 0)); hands[side] = wr
skin = M['fur'] if k in ('wolf', 'bear') else (M['fur'] if k == 'fan' else M['fur'])
if P == 'point':
    arm('R', (1.15, 0, 3.7), (1.55, -0.6, 3.6), (1.5, -1.55, 3.85))
    arm('L', (-1.15, 0, 3.7), (-1.45, -0.1, 2.7), (-1.15, -0.45, 1.95))
elif P == 'fist':
    arm('R', (1.15, 0, 3.7), (1.75, -0.2, 4.3), (1.6, -0.45, 5.35))
    arm('L', (-1.15, 0, 3.7), (-1.45, -0.1, 2.7), (-1.15, -0.45, 1.95))
else:  # fold
    arm('R', (1.15, 0, 3.7), (1.2, -0.75, 3.0), (-0.35, -0.95, 3.15))
    arm('L', (-1.15, 0, 3.7), (-1.2, -0.75, 2.95), (0.35, -1.0, 3.05))
handm = M['fur'] if k in ('wolf', 'bear', 'fan') else MATS['fur']
for s, p in hands.items():
    h = sphere(Vector(p) + Vector((0, -0.12, 0.05)), (0.27, 0.25, 0.27), handm)
if P == 'point':  # pointing finger
    limb(Vector(hands['R']) + Vector((-0.02, -0.25, 0.08)), Vector(hands['R']) + Vector((-0.08, -0.65, 0.12)), 0.085, handm)

# ── head ──
HZ = 5.25
def eyes(y=-0.98, z=HZ + 0.12, dx=0.36, r=0.17, pup=True, lids=True):
    for s in (-1, 1):
        sphere((dx * s, y, z), (r, r * 0.6, r), M['white'] if k != 'storm' else M['eye'])
        if k != 'storm':
            sphere((dx * s, y - 0.08, z), (r * 0.62, r * 0.35, r * 0.62), M['eye'])
            if pup: sphere((dx * s - 0.01 * s, y - 0.13, z), (r * 0.32, r * 0.2, r * 0.32), M['pupil'])
            sphere((dx * s + 0.04, y - 0.16, z + 0.06), (0.03, 0.02, 0.03), M['white'])
        if lids:  # confident half-lid brow
            b = cube((dx * s, y - 0.06, z + r * 0.95), (r * 1.3, 0.09, 0.055), mat('brow', '#2B2F35' if k != 'fan' else '#8A3A1C', 0.7), bevel=0.045, rot=(0, math.radians(-14 * s), 0))
if k == 'wolf':
    furd = mat('furd', '#4E555C', 0.85, sheen=0.9, bump=0.6)
    sphere((0, -0.05, HZ), (1.0, 0.95, 0.95), M['fur'])
    sphere((0, -0.42, HZ + 0.32), (0.78, 0.6, 0.42), furd)                              # dark mask over the brow
    sphere((0, -0.62, HZ - 0.38), (0.66, 0.5, 0.48), M['fur2'])                         # light muzzle/cheeks
    sn = cone((0, -1.2, HZ - 0.18), 0.42, 0.2, 0.95, M['fur2'], rot=(math.radians(90), 0, 0)); sn.scale = (1, 1, 0.8); smooth(sn, 2)
    sphere((0, -1.68, HZ - 0.12), (0.19, 0.13, 0.14), M['nose'])
    for s_ in (-1, 1):
        cone((0.6 * s_, 0.1, HZ + 0.95), 0.34, 0.03, 0.95, furd, rot=(math.radians(-10), math.radians(18 * s_), 0))
        cone((0.6 * s_, -0.03, HZ + 0.9), 0.2, 0.01, 0.62, M['fur2'], rot=(math.radians(-10), math.radians(18 * s_), 0))
        for j in range(3): cone((0.92 * s_, -0.25 + 0.15 * j, HZ - 0.45 - 0.08 * j), 0.18, 0.01, 0.5, M['fur'], rot=(0, math.radians(110 * s_), math.radians(-20 * s_)))   # cheek tufts
    eyes(y=-0.86, z=HZ + 0.2, dx=0.37, r=0.16)
    arc((0.05, -1.36, HZ - 0.5), 0.3, 0.12, M['nose'], 0.03, tilt=0.06, y_push=0.25)
elif k == 'bear':
    sphere((0, -0.05, HZ), (1.08, 1.0, 1.0), M['fur'])
    sphere((0, -0.85, HZ - 0.3), (0.55, 0.42, 0.4), M['fur2'])
    sphere((0, -1.22, HZ - 0.15), (0.2, 0.13, 0.15), M['nose'])
    for s in (-1, 1):
        sphere((0.82 * s, 0.05, HZ + 0.8), (0.32, 0.18, 0.32), M['fur']); sphere((0.82 * s, -0.05, HZ + 0.8), (0.18, 0.1, 0.18), M['fur2'])
    eyes(y=-0.9, z=HZ + 0.2, dx=0.38, r=0.13)
    cube((0.35, -0.98, HZ + 0.48), (0.05, 0.02, 0.18), M['fur2'], bevel=0.02, rot=(0, math.radians(20), 0))  # scar
    arc((0.06, -1.12, HZ - 0.5), 0.26, 0.05, M['nose'], 0.03, tilt=0.07, y_push=0.2)  # smirk
elif k == 'storm':
    cloud = mat('cloud', '#2A3140', 0.95, sheen=0.6, bump=0.8); cloud2 = mat('cloud2', '#3C4659', 0.9, sheen=0.6, bump=0.8, emit='#2E7FD9', estr=0.25)
    for i in range(16):
        a = i / 16 * math.tau; rr = 0.78 + 0.18 * random.random()
        sphere((rr * math.cos(a) * 0.85, 0.15 * math.sin(a * 2), HZ + rr * math.sin(a) * 0.8 + 0.05), (0.42 + 0.15 * random.random(),) * 3, cloud if i % 2 else cloud2)
    sphere((0, -0.1, HZ), (0.95, 0.85, 0.9), cloud)
    for i in range(7): sphere((random.uniform(-0.7, 0.7), random.uniform(-0.1, 0.3), HZ + 0.75 + random.uniform(0, 0.45)), (0.4,) * 3, cloud2)
    eyes(y=-0.82, z=HZ + 0.15, dx=0.36, r=0.15, pup=False, lids=True)
    glow = mat('glowm', '#BDEBFF', 0.2, emit='#9EE6FF', estr=9)
    arc((0.0, -0.95, HZ - 0.4), 0.36, 0.16, glow, 0.045, y_push=0.3)      # grin of light
else:  # fan
    sphere((0, -0.05, HZ), (0.88, 0.85, 0.95), M['fur'])
    sphere((0, -0.45, HZ - 0.55), (0.82, 0.62, 0.62), M['fur2'])                      # big beard
    sphere((0, -0.86, HZ - 0.05), (0.15, 0.13, 0.15), mat('nosef', '#D9967A', 0.5))
    for s in (-1, 1): sphere((0.42 * s, -0.7, HZ - 0.12), (0.18, 0.08, 0.13), mat('cheek', '#E79A86', 0.5))
    eyes(y=-0.78, z=HZ + 0.18, dx=0.32, r=0.13)
    arc((0, -0.98, HZ - 0.36), 0.3, 0.13, mat('lip', '#5A1E12', 0.4), 0.045, y_push=0.3)  # grin
    for s_ in (-1, 1): sphere((0.17 * s_, -0.92, HZ - 0.2), (0.22, 0.1, 0.08), M['fur2'], rot=(0, math.radians(-18 * s_), 0))  # mustache
# beanie
if C.get('beanie'):
    bn = mat('beanie', C['beanie'], 0.9, sheen=0.5, bump=0.9); st = mat('bstripe', C.get('bstripe', C['trim']), 0.9, sheen=0.5, bump=0.9)
    R_ = 0.95 if k == 'fan' else 1.06
    sphere((0, 0.0, HZ + 0.55), (R_, 0.92, 0.66), bn)
    torus((0, 0.0, HZ + 0.32), R_ * 0.93, 0.15, bn).scale = (1, 0.95, 1)
    torus((0, 0.0, HZ + 0.62), R_ * 0.86, 0.06, st).scale = (1, 0.95, 1)
    sphere((0, 0.0, HZ + 1.25), (0.28, 0.28, 0.24), st)                          # pom
# headset: band, cups, mic boom
hs = M['mic']; R0 = 1.12 if k != 'fan' else 0.98
torus((0, 0.22, HZ + 0.05), R0, 0.075, hs, rot=(0, math.radians(90), 0)).scale = (1, 0.9, 1.07)
for s in (-1, 1): cyl((R0 * s, 0.12, HZ - 0.05), 0.28, 0.2, hs, rot=(0, math.radians(90), 0)); torus((R0 * s * 1.05, 0.12, HZ - 0.05), 0.2, 0.04, M['trim'], rot=(0, math.radians(90), 0))
limb((R0 * 0.98, -0.1, HZ - 0.15), (0.55, -0.95, HZ - 0.55), 0.035, hs); sphere((0.42, -1.0, HZ - 0.55), (0.09, 0.09, 0.09), M['dark'])

# ── props ──
if C['prop'] == 'cheese':
    ch = mat('cheese', '#F5B51E', 0.45, coat=0.4, bump=0.3); rind = mat('rind', '#D98B1A', 0.5)
    rot_ = (math.radians(90), 0, math.radians(-35))
    c = cyl((-1.35, -0.6, 2.55), 0.75, 0.42, ch, rot=rot_); bv = c.modifiers.new('b', 'BEVEL'); bv.width = 0.05; bv.segments = 3
    torus((-1.35, -0.6, 2.55), 0.75, 0.09, rind, rot=rot_)
    hole = mat('hole', '#C98A12', 0.6)
    for (dx, dz) in ((0.25, 0.2), (-0.2, -0.1), (0.05, -0.35), (-0.3, 0.3)):
        sphere((-1.35 + dx * 0.82 - 0.12, -0.6 - 0.22 + dx * 0.57, 2.55 + dz), (0.08, 0.05, 0.08), hole, rot=rot_)
elif C['prop'] == 'bolt':
    glow = MATS['glowm']; x, y, z = hands['R']
    pts = [(0, 0, 0), (0.2, 0, 0.4), (-0.05, 0, 0.55), (0.25, 0, 1.0), (0.0, 0, 1.1), (0.3, 0, 1.6)]
    for a, b in zip(pts, pts[1:]): limb(Vector((x + a[0], y - 0.3, z + 0.2 + a[2])), Vector((x + b[0], y - 0.3, z + 0.2 + b[2])), 0.045, glow)
    bpy.ops.object.light_add(type='POINT', location=(x, y - 0.6, z + 0.9)); pl = bpy.context.object; pl.data.energy = 220; pl.data.color = hexc('#8FDDFF')[:3]
    # sparks around shoulders
    for i in range(10):
        a = random.uniform(0, math.tau); r = random.uniform(1.4, 2.0)
        sphere((r * math.cos(a), -0.4 + random.uniform(-0.3, 0.3), 3.6 + r * math.sin(a) * 0.6), (0.04,) * 3, glow)

# ── camera: three-quarter, upper body (the host-camera crop) ──
bpy.ops.object.camera_add(location=(4.4, -11.4, 5.2)); cam = bpy.context.object; sc.camera = cam
cam.data.lens = 70; tgt = Vector((0.1, 0, 4.4)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (tgt - cam.location).length - 1.0; cam.data.dof.aperture_fstop = 4.0
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('ok', OUT)
