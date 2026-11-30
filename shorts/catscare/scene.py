"""« It's just the cat » — court métrage brainrot style Roblox (20 s), rendu Cycles.

blender -b --python scene.py -- <dossier_sortie> [image_test]   (env RANGE=a-b pour une plage)
Plans (24 i/s) : teaser porte cuisine (0-1,2 s) · lit (1,2-7,5 s) · escalier lampe de poche (7,5-13 s)
· porte qui s'ouvre + jump scare (13-15,5 s) · lumière : c'est un chat (15,5-20 s).
"""
import bpy, bmesh, math, os, sys, random

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
TEST = int(argv[1]) if len(argv) > 1 else None
FPS = 24
T = lambda s: int(round(s * FPS))
random.seed(4)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = int(os.environ.get('SAMPLES', 28))
sc.cycles.use_denoising = True
try:
    sc.cycles.device = 'GPU' if os.environ.get('GPU') else 'CPU'
except Exception:
    pass
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, T(20) - 1
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 90
sc.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'AgX'
sc.view_settings.look = 'None'
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.01, 0.012, 0.03, 1); bg.inputs[1].default_value = 1.0

def hexc(h):
    h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))

MATS = {}
def mat(rgb, rough=0.38, emit=0.0, name=None):
    key = name or f'{rgb}{rough}{emit}'
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit
    MATS[key] = m; return m

def block(name, loc, size, m, bevel=0.04, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    if parent:
        o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def ball(name, loc, scale, m, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    if parent:
        o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def empty(name, loc, parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc
    if parent:
        e.parent = parent; e.matrix_parent_inverse = parent.matrix_world.inverted()
    return e

INK = (0.02, 0.02, 0.02)

def face(head, z, mood, parent):
    """visage façon avatar : yeux ovales noirs + bouche"""
    for s in (-1, 1):
        ball('eye', (s * 0.18, -0.52, z + 0.08), (0.07, 0.03, 0.11 if mood != 'scared' else 0.15), mat(INK, 0.2, name='ink'), parent)
        ball('shine', (s * 0.16, -0.55, z + 0.13), (0.025, 0.01, 0.025), mat((1, 1, 1), 0.2, 2, name='shine'), parent)
        if mood in ('scared', 'serious'):
            b = block('brow', (s * 0.18, -0.53, z + 0.26), (0.18, 0.03, 0.04), mat(INK, name='ink'), 0.005, parent)
            b.rotation_euler[1] = math.radians((14 if mood == 'scared' else -12) * s)
    if mood == 'scared':
        ball('mouth', (0, -0.52, z - 0.18), (0.09, 0.03, 0.12), mat(INK, name='ink'), parent)
    else:
        bpy.ops.mesh.primitive_torus_add(major_radius=0.13, minor_radius=0.025, location=(0, -0.53, z - 0.14), rotation=(math.radians(90), 0, 0))
        mo = bpy.context.object; mo.data.materials.append(mat(INK, name='ink'))
        bm = bmesh.new(); bm.from_mesh(mo.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > 0.003], context='VERTS'); bm.to_mesh(mo.data); bm.free()
        if mood == 'smirk':
            mo.rotation_euler[1] = math.radians(12)
        mo.parent = parent; mo.matrix_parent_inverse = parent.matrix_world.inverted()

def avatar(name, kind, loc, rot=0):
    """avatar blocky : tronc 1x0.5x1, bras/jambes 0.5x0.5x1, tête arrondie"""
    root = empty(name, (0, 0, 0))
    hips = empty(name + '_hips', (0, 0, 1.0), root)
    if kind == 'blondie':
        skin, shirt, pants, hair = hexc('#e7b48c'), hexc('#5f6f45'), hexc('#4b4a52'), hexc('#f2c94c')
    else:
        skin, shirt, pants, hair = hexc('#3fb6d9'), hexc('#f1f1ec'), hexc('#2e5fa8'), None
    for s, nm in ((-1, 'L'), (1, 'R')):
        leg = empty(f'{name}_leg{nm}', (s * 0.25, 0, 1.0), hips)
        block('leg', (s * 0.25, 0, 0.5), (0.48, 0.5, 1.0), mat(pants, 0.5), 0.05, leg)
        block('shoe', (s * 0.25, -0.05, 0.06), (0.5, 0.58, 0.14), mat(hexc('#22201f'), 0.5), 0.04, leg)
    torso = empty(name + '_torso', (0, 0, 1.0), hips)
    block('torso', (0, 0, 1.5), (1.0, 0.5, 1.0), mat(shirt, 0.45), 0.06, torso)
    for s, nm in ((-1, 'L'), (1, 'R')):
        arm = empty(f'{name}_arm{nm}', (s * 0.75, 0, 1.92), torso)
        block('sleeve', (s * 0.75, 0, 1.78), (0.48, 0.5, 0.34), mat(shirt, 0.45), 0.05, arm)
        block('arm', (s * 0.75, 0, 1.42), (0.46, 0.48, 0.74), mat(skin, 0.4), 0.05, arm)
    head = empty(name + '_head', (0, 0, 2.0), torso)
    if kind == 'blondie':
        bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.62, location=(0, 0, 2.38), vertices=48)
        h = bpy.context.object; h.scale = (1.15, 1.1, 1); h.data.materials.append(mat(skin, 0.4))
        bv = h.modifiers.new('b', 'BEVEL'); bv.width = 0.12; bv.segments = 5; bpy.ops.object.shade_smooth()
        h.parent = head; h.matrix_parent_inverse = head.matrix_world.inverted()
        block('hairtop', (0, 0.04, 2.78), (1.0, 0.98, 0.24), mat(hair, 0.55), 0.06, head)
        for i, (x, z, r) in enumerate([(-0.3, 2.86, 25), (-0.05, 2.9, -10), (0.22, 2.88, -30), (0.38, 2.78, -45)]):
            p = block('spike', (x, -0.18, z), (0.28, 0.6, 0.18), mat(hair, 0.55), 0.04, head); p.rotation_euler[1] = math.radians(r)
        block('fringe', (0.12, -0.44, 2.68), (0.6, 0.12, 0.14), mat(hair, 0.55), 0.03, head)
        # foulard vert sauge
        block('scarf', (0, -0.02, 2.06), (1.08, 0.62, 0.2), mat(hexc('#9aa77e'), 0.7), 0.08, torso)
        tri = block('scarftip', (0.05, -0.3, 1.86), (0.42, 0.06, 0.36), mat(hexc('#9aa77e'), 0.7), 0.05, torso); tri.rotation_euler[1] = math.radians(45)
        block('strap', (-0.3, -0.26, 1.5), (0.12, 0.02, 1.0), mat(hexc('#3b2f26'), 0.6), 0.01, torso)
        face(head, 2.38, 'smirk', head)
    else:
        # tête de poisson : ovoïde turquoise, nageoires, grosses lèvres roses, yeux sur les côtés
        ball('fishhead', (0, -0.05, 2.45), (0.5, 0.6, 0.55), mat(skin, 0.3), head)
        ball('belly', (0, -0.33, 2.3), (0.36, 0.3, 0.33), mat(hexc('#d9f4fb'), 0.35), head)
        for s in (-1, 1):
            ball('eyeW', (s * 0.4, -0.25, 2.62), (0.17, 0.15, 0.17), mat((1, 1, 1), 0.2, name='eyeW'), head)
            ball('pupil', (s * 0.43, -0.37, 2.63), (0.08, 0.05, 0.09), mat(INK, 0.2, name='ink'), head)
            fin = ball('sidefin', (s * 0.55, 0.05, 2.25), (0.06, 0.28, 0.18), mat(hexc('#2a8fb3'), 0.35), head); fin.rotation_euler[1] = math.radians(25 * s)
        ball('lips', (0, -0.6, 2.28), (0.22, 0.1, 0.1), mat(hexc('#ff7aa2'), 0.3), head)
        fin = ball('topfin', (0, 0.1, 3.0), (0.06, 0.38, 0.22), mat(hexc('#2a8fb3'), 0.35), head)
    root.location = loc; root.rotation_euler[2] = math.radians(rot)
    return dict(root=root, hips=hips, torso=torso, head=head,
                armL=bpy.data.objects[f'{name}_armL'], armR=bpy.data.objects[f'{name}_armR'],
                legL=bpy.data.objects[f'{name}_legL'], legR=bpy.data.objects[f'{name}_legR'])

def key(o, path, frame, value, index=None):
    if index is None:
        setattr(o, path, value); o.keyframe_insert(path, frame=frame)
    else:
        getattr(o, path)[index] = value; o.keyframe_insert(path, index=index, frame=frame)

def light(kind, loc, energy, color=(1, 1, 1), size=1.0, rot=(0, 0, 0), spot=None):
    l = bpy.data.lights.new(kind, kind); l.energy = energy; l.color = color
    if kind in ('AREA',):
        l.size = size
    if kind == 'POINT':
        l.shadow_soft_size = size
    if kind == 'SPOT':
        l.spot_size = math.radians(spot or 35); l.spot_blend = 0.4; l.shadow_soft_size = 0.05
    o = bpy.data.objects.new(kind, l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o

def camera(name, loc, target, lens=35):
    c = bpy.data.cameras.new(name); c.lens = lens
    o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); o.location = loc
    t = empty(name + '_t', target)
    con = o.constraints.new('TRACK_TO'); con.target = t; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    return o, t

def shake(cam, f0, f1, amp):
    base = cam.location.copy()
    for f in range(f0, f1 + 1, 2):
        cam.location = (base.x + random.uniform(-amp, amp), base.y, base.z + random.uniform(-amp, amp)); cam.keyframe_insert('location', frame=f)
    cam.location = base

WALL = mat(hexc('#2b2f4a'), 0.8); FLOOR = mat(hexc('#6b4e3a'), 0.6)

# ===================== CHAMBRE (x=0) =====================
block('floor', (0, 2, -0.05), (12, 10, 0.1), FLOOR, 0)
block('wall', (0, 4.0, 3), (12, 0.2, 6), WALL, 0)
block('bedframe', (0, 2.2, 0.35), (4.4, 4.2, 0.7), mat(hexc('#7a4a2c'), 0.6), 0.08)
block('headboard', (0, 4.2, 1.3), (4.4, 0.25, 2.0), mat(hexc('#7a4a2c'), 0.6), 0.08)
block('mattress', (0, 2.2, 0.85), (4.2, 4.0, 0.35), mat(hexc('#eeeaf2'), 0.7), 0.12)
block('blanket', (0, 1.4, 1.1), (4.3, 2.6, 0.28), mat(hexc('#c0496b'), 0.7), 0.12)
for x in (-1.0, 1.0):
    block('pillow', (x, 3.6, 1.2), (1.5, 0.8, 0.35), mat(hexc('#fbfbff'), 0.7), 0.15)
block('nightstand', (3.0, 3.4, 0.6), (1.2, 1.0, 1.2), mat(hexc('#5a3a24'), 0.6), 0.05)
block('lampbase', (3.0, 3.4, 1.45), (0.25, 0.25, 0.5), mat(hexc('#d8c3a5'), 0.5), 0.05)
block('lampshade', (3.0, 3.4, 1.9), (0.7, 0.7, 0.5), mat(hexc('#ffcf8a'), 0.6, 1.5), 0.05)
block('window', (-3.2, 3.88, 3.2), (1.8, 0.05, 1.6), mat(hexc('#3a5bb8'), 0.3, 1.2), 0.03)
block('moon', (-3.0, 3.85, 3.5), (0.45, 0.02, 0.45), mat(hexc('#f4f1d6'), 0.3, 6), 0.2)
lamp = light('POINT', (3.0, 3.0, 2.3), 120, hexc('#ffb36b'), 0.6)
moonl = light('AREA', (-3.2, 1.0, 4.5), 220, hexc('#7fa2ff'), 3, (math.radians(-35), 0, 0))
B = avatar('blondie', 'blondie', (-0.75, 2.4, 0.15), 0)
F = avatar('fishy', 'fishy', (0.75, 2.4, 0.15), 0)
for A in (B, F):
    A['legL'].hide_render = A['legR'].hide_render = True  # sous la couverture
camBed, tBed = camera('camBed', (0, -4.5, 2.6), (0, 2.4, 2.1), 40)

# ===================== ESCALIER (x=30) =====================
X2 = 30
block('stairwall', (X2 + 1.8, 2, 3), (0.2, 14, 8), WALL, 0)
block('stairwall2', (X2 - 1.8, 2, 3), (0.2, 14, 8), WALL, 0)
for i in range(10):
    block('step', (X2, -i * 0.9, 3.2 - i * 0.42), (3.4, 0.95, 0.42), mat(hexc('#5b412f'), 0.6), 0.03)
block('rail', (X2 - 1.55, -4, 3.3), (0.12, 10, 0.12), mat(hexc('#3d2a1e'), 0.5), 0.02).rotation_euler[0] = math.radians(25)
for k in range(3):
    block('frame', (X2 + 1.68, -1 - k * 2.6, 4.4 - k * 1.1), (0.04, 0.9, 1.1), mat(hexc('#c9b37e'), 0.4), 0.02)
B2 = avatar('blondie2', 'blondie', (X2 - 0.5, 0.0, 3.4), 0)
F2 = avatar('fishy2', 'fishy', (X2 + 0.6, 0.9, 3.82), 0)
flash = light('SPOT', (X2 - 0.5 + 0.75, -0.7, 4.7), 1400, hexc('#fff1c9'), spot=38, rot=(math.radians(-62), 0, 0))
flash.parent = B2['root']; flash.matrix_parent_inverse = B2['root'].matrix_world.inverted()
light('AREA', (X2, 4, 8), 160, hexc('#5b6dff'), 6, (0, 0, 0))
light('POINT', (X2, -3, 5.5), 40, hexc('#8fa2ff'), 2)
camStairs, tStairs = camera('camStairs', (X2 + 0.2, -6.5, 1.9), (X2, 0, 3.4), 30)

# ===================== CUISINE (x=60) =====================
X3 = 60
block('kfloor', (X3, 2, -0.05), (12, 10, 0.1), mat(hexc('#d9d4c7'), 0.5), 0)
block('kwall', (X3, 4.0, 3), (12, 0.2, 6), mat(hexc('#3a4a43'), 0.8), 0)
block('counter', (X3 + 0.5, 3.2, 0.9), (5, 1.4, 1.8), mat(hexc('#c9c2b4'), 0.5), 0.05)
block('countertop', (X3 + 0.5, 3.2, 1.85), (5.2, 1.5, 0.12), mat(hexc('#f2efe8'), 0.3), 0.03)
block('fridge', (X3 - 3.0, 3.0, 1.9), (1.6, 1.6, 3.8), mat(hexc('#e9eef2'), 0.25), 0.1)
# porte au premier plan (s'ouvre vers la gauche)
doorpivot = empty('doorpivot', (X3 - 1.4, -1.2, 0))
door = block('door', (X3 - 0.55, -1.2, 2.2), (1.7, 0.12, 4.4), mat(hexc('#6e4a33'), 0.55), 0.03, doorpivot)
block('knob', (X3 + 0.15, -1.3, 2.0), (0.12, 0.12, 0.12), mat(hexc('#d4af37'), 0.2), 0.03, doorpivot)
block('doorframeL', (X3 - 1.55, -1.2, 2.2), (0.2, 0.3, 4.6), mat(hexc('#2a2a2a'), 0.6), 0.02)
block('doorframeR', (X3 + 1.45, -1.2, 2.2), (0.2, 0.3, 4.6), mat(hexc('#2a2a2a'), 0.6), 0.02)
block('doorframeT', (X3, -1.2, 4.55), (3.2, 0.3, 0.2), mat(hexc('#2a2a2a'), 0.6), 0.02)
block('wallL', (X3 - 4.0, -1.25, 3), (4.8, 0.2, 6), WALL, 0)
block('wallR', (X3 + 4.0, -1.25, 3), (4.8, 0.2, 6), WALL, 0)
# le chat blocky
cat = empty('cat', (X3 + 0.5, 3.0, 1.92))
orange, cream = mat(hexc('#f08a2a'), 0.55), mat(hexc('#ffe1b8'), 0.55)
block('catbody', (X3 + 0.5, 3.0, 2.25), (0.7, 0.9, 0.55), orange, 0.08, cat)
block('cathead', (X3 + 0.5, 2.45, 2.65), (0.75, 0.6, 0.6), orange, 0.1, cat)
block('catmuzzle', (X3 + 0.5, 2.14, 2.5), (0.3, 0.05, 0.14), cream, 0.03, cat)
block('catnose', (X3 + 0.5, 2.1, 2.58), (0.09, 0.03, 0.06), mat(hexc('#ff7aa2'), 0.4), 0.01, cat)
for s in (-1, 1):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.17, depth=0.3, location=(X3 + 0.5 + s * 0.22, 2.5, 3.08))
    e = bpy.context.object; e.data.materials.append(orange); e.parent = cat; e.matrix_parent_inverse = cat.matrix_world.inverted()
    ball('cateye', (X3 + 0.5 + s * 0.16, 2.14, 2.73), (0.08, 0.03, 0.1), mat(hexc('#9cff6b'), 0.2, 8, name='cateye'), cat)
    ball('catpupil', (X3 + 0.5 + s * 0.16, 2.12, 2.73), (0.025, 0.02, 0.08), mat(INK, name='ink'), cat)
block('cattail', (X3 + 0.85, 3.45, 2.6), (0.14, 0.14, 0.8), orange, 0.06, cat).rotation_euler[0] = math.radians(-30)
K1 = avatar('blondie3', 'blondie', (X3 - 1.9, -2.5, 0), 160)
K2 = avatar('fishy3', 'fishy', (X3 + 2.0, -3.0, 0), 200)
kred = light('POINT', (X3 + 0.5, 1.5, 3.4), 0, hexc('#ff2a2a'), 0.5)
kmain = light('AREA', (X3, 1.0, 5.8), 0, hexc('#fff4e0'), 4, (0, 0, 0))
kflash = light('SPOT', (X3 + 0.2, -5.2, 3.6), 1500, hexc('#fff1c9'), spot=26, rot=(math.radians(80), 0, 0))
kflash.data.energy = 1100
light('AREA', (X3, -4, 5), 60, hexc('#6b7cff'), 4, (0, 0, 0))
camK, tK = camera('camKitchen', (X3 + 0.1, -6.4, 2.2), (X3 + 0.3, 2.5, 2.2), 30)
camCat, tCat = camera('camCat', (X3 + 0.5, -1.4, 2.7), (X3 + 0.5, 2.6, 2.45), 50)

# ===================== MONTAGE CAMÉRA =====================
def cut(cam, f):
    m = sc.timeline_markers.new(cam.name, frame=f); m.camera = cam
cut(camK, 0)          # teaser : porte qui s'entrouvre dans le noir rouge
cut(camBed, T(1.2))
cut(camStairs, T(7.5))
cut(camK, T(13.0))
cut(camCat, T(15.6))

# --- teaser 0-1,2 s : lumière rouge, porte entrouverte
key(kred.data, 'energy', 0, 250); key(kred.data, 'energy', T(1.15), 250); key(kred.data, 'energy', T(1.2), 0)
key(doorpivot, 'rotation_euler', 0, 0, 2); key(doorpivot, 'rotation_euler', T(1.1), math.radians(18), 2)
key(doorpivot, 'rotation_euler', T(1.2), 0, 2)
key(kflash.data, 'energy', 0, 0); key(kflash.data, 'energy', T(13.0) - 1, 0); key(kflash.data, 'energy', T(13.0), 700)

for A in (K1, K2):
    for o in [A['root'], *A['root'].children_recursive]:
        o.hide_render = True; o.keyframe_insert('hide_render', frame=0)
        o.hide_render = False; o.keyframe_insert('hide_render', frame=T(13.0))
for o in cat.children_recursive:
    if not o.name.startswith(('cateye', 'catpupil')):
        o.hide_render = True; o.keyframe_insert('hide_render', frame=0)
        o.hide_render = False; o.keyframe_insert('hide_render', frame=T(1.2))
        o.hide_render = True; o.keyframe_insert('hide_render', frame=T(13.0))
        o.hide_render = False; o.keyframe_insert('hide_render', frame=T(15.55))
# --- lit 1,2-7,5 s : ils se rapprochent, BAM à 4,4 s, ils se tournent vers la porte
for A, s in ((B, 1), (F, -1)):
    key(A['torso'], 'rotation_euler', T(1.2), 0, 1)
    key(A['torso'], 'rotation_euler', T(4.3), math.radians(12 * s), 1)
    key(A['torso'], 'rotation_euler', T(4.55), math.radians(-3 * s), 1)
    key(A['head'], 'rotation_euler', T(4.35), 0, 2)
    key(A['head'], 'rotation_euler', T(4.6), math.radians(35), 2)
    key(A['root'], 'location', T(4.4), A['root'].location.z, 2)
    key(A['root'], 'location', T(4.55), A['root'].location.z + 0.25, 2)
    key(A['root'], 'location', T(4.8), A['root'].location.z, 2)
key(camBed, 'location', T(1.2), (0, -4.5, 2.6)); key(camBed, 'location', T(4.3), (0, -2.6, 2.4))
shake(camBed, T(4.4), T(5.0), 0.12)
key(camBed, 'location', T(5.3), (0.4, -2.0, 2.4)); key(tBed, 'location', T(5.3), (0.75, 2.4, 2.5))  # gros plan Fishy
key(tBed, 'location', T(1.2), (0, 2.4, 2.1))
key(lamp.data, 'energy', T(4.35), 120); key(lamp.data, 'energy', T(4.4), 15)  # la lampe faiblit au bruit

# --- escalier 7,5-13 s : ils descendent, lampe de poche, caméra qui tremble
for A, d in ((B2, 0), (F2, -0.9)):
    for i, f in enumerate(range(T(7.5), T(13.0), 9)):
        step = i * 0.3
        A['root'].location = (A['root'].location.x, -(step + d) * 0.95, A['root'].location.z)
        key(A['root'], 'location', f, (A['root'].location.x, -(step) * 0.9 - d, 3.4 - step * 0.42 + (0.42 if A is F2 else 0)))
        for leg, ph in ((A['legL'], 0), (A['legR'], math.pi)):
            key(leg, 'rotation_euler', f, math.radians(25 * math.sin(i * math.pi + ph)), 0)
        for arm, ph in ((A['armL'], math.pi), (A['armR'], 0)):
            if not (A is B2 and arm is A['armR']):
                key(arm, 'rotation_euler', f, math.radians(18 * math.sin(i * math.pi + ph)), 0)
key(B2['armR'], 'rotation_euler', T(7.5), math.radians(-70), 0)
tStairs.parent = B2['root']; tStairs.location = (0.55, 0.4, 2.3)
shake(camStairs, T(7.5), T(13.0), 0.04)
key(camStairs, 'location', T(7.5), (X2 + 0.2, -6.5, 1.9)); key(camStairs, 'location', T(12.9), (X2 + 0.6, -9.5, 1.2))

# --- cuisine 13-15,5 s : la porte grince lentement, jump scare à 15,3 s
key(doorpivot, 'rotation_euler', T(13.0), 0, 2)
key(doorpivot, 'rotation_euler', T(15.2), math.radians(55), 2)
key(doorpivot, 'rotation_euler', T(15.35), math.radians(100), 2)
key(camK, 'location', T(13.0), (X3 + 0.1, -6.4, 2.2)); key(camK, 'location', T(15.2), (X3 + 0.1, -4.6, 2.1))
shake(camK, T(15.3), T(15.6), 0.15)
for A in (K1, K2):
    key(A['root'], 'location', T(15.3), A['root'].location.z, 2)
    key(A['root'], 'location', T(15.45), A['root'].location.z + 0.6, 2)
    key(A['root'], 'location', T(15.65), A['root'].location.z, 2)
# lumière allumée : c'est juste le chat
key(kmain.data, 'energy', T(15.55), 0); key(kmain.data, 'energy', T(15.6), 900)
key(kflash.data, 'energy', T(15.55), 700); key(kflash.data, 'energy', T(15.6), 0)
key(camCat, 'location', T(15.6), (X3 + 0.5, -1.4, 2.7)); key(camCat, 'location', T(16.6), (X3 + 0.5, -0.4, 2.66))
key(cat, 'rotation_euler', T(16.8), 0, 2); key(cat, 'rotation_euler', T(17.4), math.radians(-12), 2); key(cat, 'rotation_euler', T(18.2), math.radians(10), 2)

sc.render.filepath = os.path.join(OUT, 'f_')
if TEST is not None:
    sc.frame_set(TEST); bpy.ops.render.render(write_still=True)
    bpy.data.images['Render Result'].save_render(os.path.join(OUT, f'test_{TEST}.jpg'))
else:
    if os.environ.get('RANGE'):
        a, b = map(int, os.environ['RANGE'].split('-')); sc.frame_start, sc.frame_end = a, b
    bpy.ops.render.render(animation=True)
print('OK')
