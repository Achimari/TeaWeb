# The TeaWeb tea room, authored in Blender (5.3): a sparse, sunlit room around the stoneware set. The editable result
# is teaweb-tea-room.blend beside this file; public/models/room.glb is baked and exported from it
# (scripts/export-room.sh). Everything is modelled and shaded here from numbers: no stock models, scans, HDRIs or
# downloaded textures.
#
# Units are the teapot's: one Blender unit is one model unit, about 50 mm (the pot is 252 mm, about 5 units, handle to
# spout). Blender is Z-up; the glTF exporter turns Z into the page's Y. The tabletop's surface is z = 0, the pot's floor,
# so the set stands on the wood in both. The page's camera looks along (0.12, -1, 0.4) from -Y (src/lib/teapot-scene.ts).
#
# Collections:
#   TeaRoom Export     what ships in room.glb (every mesh baked into one of two textures)
#   TeaRoom Tabletop   the table's top board, exported with the room but baked into its own sharper texture
#   TeaRoom Reference  the pot and cup appended from ../painted-stoneware/blender/teaweb-teapot.blend (never exported)
#   TeaRoom Preview    the preview camera and the sun (the sun is also the bake's light)
#
# Object names are the page's contract: TeaTable, Tabletop, Chair, Sideboard, WindowFrame, RoomWalls, RoomFloor, Outdoors.
#
# In Blender:   exec(open(bpy.path.abspath('//room_build.py')).read()); build_all()
# Headless:     blender -b teaweb-tea-room.blend --python room_build.py -- [--build] [--bake] [--save <file>] [--export <glb>]
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.path.dirname(bpy.data.filepath)
TEAPOT_BLEND = os.path.join(HERE, '..', 'painted-stoneware', 'blender', 'teaweb-teapot.blend')

# ---- The room in numbers (units; 1 = 5 cm) -----------------------------------------------------------------------------
FLOOR_Z = -15.0                                 # a 75 cm table
TABLE = dict(x=(-13.0, 11.0), y=(-3.1, 10.9), top=0.8, leg=1.1, apron=1.8)  # 120 x 70 cm; the front edge just clears the turning set and the tall layouts' cup
WALL_Y, WALL_T, CEILING_Z = 28.0, 6.0, 45.0     # the back wall's inner face, 1.4 m behind the pot; 30 cm thick
# The page's camera looks almost level at the top of every canvas, so the back wall shows only to about 90 cm off the
# floor (z ~ 3.5): the window is a broad one with a low sill (60 cm), and what the page sees of it is the sill, the
# reveal's returns, the sash's bottom rail and stiles, a glazing bar (BARS) and the garden through it.
WINDOW = dict(x=(-15.0, 2.0), z=(-3.0, 37.0), transom=30.0, bar=0.9, bars=(2.2,))  # 85 cm wide; a glazing bar low enough for every crop
SIDE_X = -46.0                                   # the left wall's inner face
SIDEBOARD = dict(x=(10.5, 29.5), y=(22.5, 27.9), top=2.0)  # 95 x 27 cm, 85 cm tall, against the back wall, mostly past the right edge
CHAIR = dict(x=6.9, y=15.0, turn=-14.0, back=19.5)  # pulled up behind the pot and cup, its back's rail and stiles over the table
CUP = (3.33, 0.78)                               # where the page sets the cup (src/lib/framing.ts: CUP_WIDE, page z = -y here)
# Afternoon sun, low (36 deg) from behind left, through the window onto the set: the ray through the window's middle
# lands on the pot. The page uses the same direction for its shadow light (SUN in src/lib/teapot-scene.ts).
SUN_ELEVATION, SUN_TOWARD = math.radians(36.0), Vector((0.2, -0.98, 0.0)).normalized()
SUN_DIR = Vector((SUN_TOWARD.x * math.cos(SUN_ELEVATION), SUN_TOWARD.y * math.cos(SUN_ELEVATION), -math.sin(SUN_ELEVATION)))  # travel


def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5))
def collection(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(c)
    return c
def replace(name, data, coll):
    old = bpy.data.objects.get(name)
    if old:
        was = old.data; bpy.data.objects.remove(old, do_unlink=True)
        if was is not None and was.users == 0 and isinstance(was, bpy.types.Mesh): bpy.data.meshes.remove(was)
    data.name = name  # the mesh is named for its object, so the export's names stay clean across rebuilds
    ob = bpy.data.objects.new(name, data); coll.objects.link(ob); return ob

def box(bm, lo, hi):
    """An axis-aligned box from corner lo to corner hi, added to bm."""
    geom = bmesh.ops.create_cube(bm, size=1.0)['verts']
    size = Vector(hi) - Vector(lo); centre = (Vector(hi) + Vector(lo)) / 2
    bmesh.ops.scale(bm, vec=size, verts=geom); bmesh.ops.translate(bm, vec=centre, verts=geom)
    return geom
def bevel_all(bm, width, segments=3):
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=width, segments=segments, profile=0.5, affect='EDGES', clamp_overlap=True)
def cull(bm, away):
    """Drop the faces no camera in the room can see (away(centre, normal) is true for them), so the bake spends no
    texels on them."""
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if away(f.calc_center_median(), f.normal)], context='FACES')
def mesh(name, coll, build, material, smooth=False):
    bm = bmesh.new(); build(bm)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    me.materials.append(material)
    return replace(name, me, coll)

# ---- Materials: procedural, so the bake carries grain and plaster without any downloaded texture ---------------------
def _mat(name):
    m = bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def wood(name, light, dark, scale=1.0, roughness=0.55, along='X'):
    """Oak: long growth rings stretched along the board, a little figure, and soft pores."""
    m, t, b = _mat(name); L = t.links
    co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.03 * scale, 0.45 * scale, 0.45 * scale) if along == 'X' else (0.45 * scale, 0.03 * scale, 0.45 * scale) if along == 'Y' else (0.45 * scale, 0.45 * scale, 0.03 * scale)
    L.new(co.outputs['Object'], mp.inputs['Vector'])
    warp = t.nodes.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = 1.3; warp.inputs['Detail'].default_value = 3
    L.new(mp.outputs['Vector'], warp.inputs['Vector'])
    add = t.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
    L.new(mp.outputs['Vector'], add.inputs[0]); L.new(warp.outputs['Color'], add.inputs[1])
    rings = t.nodes.new('ShaderNodeTexWave'); rings.wave_type = 'RINGS'; rings.rings_direction = along
    rings.inputs['Scale'].default_value = 1.1; rings.inputs['Distortion'].default_value = 4.0; rings.inputs['Detail'].default_value = 2
    L.new(add.outputs['Vector'], rings.inputs['Vector'])
    pores = t.nodes.new('ShaderNodeTexNoise'); pores.inputs['Scale'].default_value = 140.0; pores.inputs['Detail'].default_value = 2
    L.new(mp.outputs['Vector'], pores.inputs['Vector'])
    ramp = t.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*srgb(dark), 1); ramp.color_ramp.elements[1].color = (*srgb(light), 1)
    ramp.color_ramp.elements[0].position = 0.15; ramp.color_ramp.elements[1].position = 0.95
    mix = t.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.35
    L.new(rings.outputs['Fac'], mix.inputs[0]); L.new(pores.outputs['Fac'], mix.inputs[2])
    shift = t.nodes.new('ShaderNodeMath'); shift.operation = 'MULTIPLY'; shift.inputs[1].default_value = 0.72
    L.new(mix.outputs[0], shift.inputs[0]); L.new(shift.outputs[0], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = roughness
    return m
def boards(name, light, dark, width, along='X', joins=0.012, roughness=(0.5, 0.62), grain=1.0):
    """Joined oak boards: each board (a strip `width` units wide across `along`) gets its own tone, figure offset and
    roughness; the joins are thin, shallow shadow lines. The grain runs along the board, finely, with soft pores."""
    m, t, b = _mat(name); L = t.links
    co = t.nodes.new('ShaderNodeTexCoord'); sep = t.nodes.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'], sep.inputs['Vector'])
    across = sep.outputs['Y' if along == 'X' else 'X']
    # Board index and the place inside the board.
    k = t.nodes.new('ShaderNodeMath'); k.operation = 'DIVIDE'; k.inputs[1].default_value = width; L.new(across, k.inputs[0])
    idx = t.nodes.new('ShaderNodeMath'); idx.operation = 'FLOOR'; L.new(k.outputs[0], idx.inputs[0])
    frac = t.nodes.new('ShaderNodeMath'); frac.operation = 'SUBTRACT'; L.new(k.outputs[0], frac.inputs[0]); L.new(idx.outputs[0], frac.inputs[1])
    rnd = t.nodes.new('ShaderNodeTexWhiteNoise'); rnd.noise_dimensions = '1D'; L.new(idx.outputs[0], rnd.inputs['W'])
    # Each board's own grain: the coordinates shifted by its random value, stretched along the board.
    off = t.nodes.new('ShaderNodeVectorMath'); off.operation = 'MULTIPLY_ADD'; off.inputs[1].default_value = (37.0, 53.0, 11.0)
    L.new(rnd.outputs['Color'], off.inputs[0]); L.new(co.outputs['Object'], off.inputs[2])
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.05 * grain, 1.6 * grain, 1.6 * grain) if along == 'X' else (1.6 * grain, 0.05 * grain, 1.6 * grain)
    L.new(off.outputs[0], mp.inputs['Vector'])
    warp = t.nodes.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = 0.8; warp.inputs['Detail'].default_value = 2
    L.new(mp.outputs['Vector'], warp.inputs['Vector'])
    add = t.nodes.new('ShaderNodeVectorMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = (0.6, 0.6, 0.6)
    L.new(warp.outputs['Color'], add.inputs[0]); L.new(mp.outputs['Vector'], add.inputs[2])
    # Streaks rather than even bands: noise stretched along the board, so the grain wanders and never repeats.
    rings = t.nodes.new('ShaderNodeTexNoise'); rings.inputs['Scale'].default_value = 2.4; rings.inputs['Detail'].default_value = 7; rings.inputs['Roughness'].default_value = 0.62
    L.new(add.outputs['Vector'], rings.inputs['Vector'])
    pores = t.nodes.new('ShaderNodeTexNoise'); pores.inputs['Scale'].default_value = 90.0; pores.inputs['Detail'].default_value = 1
    pmap = t.nodes.new('ShaderNodeMapping'); pmap.inputs['Scale'].default_value = (0.25, 4.0, 4.0) if along == 'X' else (4.0, 0.25, 4.0)
    L.new(co.outputs['Object'], pmap.inputs['Vector']); L.new(pmap.outputs['Vector'], pores.inputs['Vector'])
    # Tone: the grain soft (0.22 of the range), pores fainter, the board's own shift.
    g = t.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY_ADD'; g.inputs[1].default_value = 0.8; g.inputs[2].default_value = 0.0
    L.new(rings.outputs['Fac'], g.inputs[0])
    p = t.nodes.new('ShaderNodeMath'); p.operation = 'MULTIPLY_ADD'; p.inputs[1].default_value = 0.12; L.new(pores.outputs['Fac'], p.inputs[0]); L.new(g.outputs[0], p.inputs[2])
    bshift = t.nodes.new('ShaderNodeMath'); bshift.operation = 'MULTIPLY_ADD'; bshift.inputs[1].default_value = 0.3; L.new(rnd.outputs['Value'], bshift.inputs[0]); L.new(p.outputs[0], bshift.inputs[2])
    ramp = t.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*srgb(dark), 1); ramp.color_ramp.elements[1].color = (*srgb(light), 1)
    ramp.color_ramp.elements[0].position = 0.2; ramp.color_ramp.elements[1].position = 0.95
    L.new(bshift.outputs[0], ramp.inputs['Fac'])
    # The joins: a shallow dark line where frac is within `joins` of a board edge.
    e1 = t.nodes.new('ShaderNodeMath'); e1.operation = 'PINGPONG'; e1.inputs[1].default_value = 0.5; L.new(frac.outputs[0], e1.inputs[0])  # distance to the nearer edge, 0..0.5
    jl = t.nodes.new('ShaderNodeMapRange'); jl.inputs['From Min'].default_value = 0.0; jl.inputs['From Max'].default_value = joins / width
    jl.inputs['To Min'].default_value = 0.55; jl.inputs['To Max'].default_value = 1.0; L.new(e1.outputs[0], jl.inputs['Value'])
    dim = t.nodes.new('ShaderNodeMix'); dim.data_type = 'RGBA'; dim.blend_type = 'MULTIPLY'; dim.inputs['Factor'].default_value = 1.0
    L.new(ramp.outputs['Color'], dim.inputs['A']); L.new(jl.outputs['Result'], dim.inputs['B'])
    L.new(dim.outputs['Result'], b.inputs['Base Color'])
    rr = t.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = roughness[0]; rr.inputs['To Max'].default_value = roughness[1]
    L.new(rnd.outputs['Value'], rr.inputs['Value']); L.new(rr.outputs['Result'], b.inputs['Roughness'])
    return m
def foliage(name, colour, deep):
    """A sunlit hedge 2-3 m out, drawn: clumps of leaves in two greens, a little lighter towards the top edge."""
    m, t, b = _mat(name); L = t.links
    t.nodes.remove(b); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    em = t.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    co = t.nodes.new('ShaderNodeTexCoord'); sep = t.nodes.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'], sep.inputs['Vector'])
    leaf = t.nodes.new('ShaderNodeTexVoronoi'); leaf.inputs['Scale'].default_value = 0.9; L.new(co.outputs['Object'], leaf.inputs['Vector'])
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 0.35; n.inputs['Detail'].default_value = 4; L.new(co.outputs['Object'], n.inputs['Vector'])
    mix = t.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.5
    L.new(leaf.outputs['Distance'], mix.inputs[0]); L.new(n.outputs['Fac'], mix.inputs[2])
    lift = t.nodes.new('ShaderNodeMapRange'); lift.inputs['From Min'].default_value = -10.0; lift.inputs['From Max'].default_value = 0.5
    lift.inputs['To Min'].default_value = 0.0; lift.inputs['To Max'].default_value = 0.35; L.new(sep.outputs['Z'], lift.inputs['Value'])
    tone = t.nodes.new('ShaderNodeMath'); tone.operation = 'ADD'; L.new(mix.outputs[0], tone.inputs[0]); L.new(lift.outputs['Result'], tone.inputs[1])
    ramp = t.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (*srgb(deep), 1); ramp.color_ramp.elements[1].color = (*srgb(colour), 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 1.0
    L.new(tone.outputs[0], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], em.inputs['Color']); L.new(em.outputs['Emission'], out.inputs['Surface'])
    return m
def plaster(name, colour):
    """Lime plaster: one warm off-white, a faint trowelled cloud and a fine tooth."""
    m, t, b = _mat(name); L = t.links
    cloud = t.nodes.new('ShaderNodeTexNoise'); cloud.inputs['Scale'].default_value = 0.08; cloud.inputs['Detail'].default_value = 5
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*[c * 0.93 for c in srgb(colour)], 1); ramp.color_ramp.elements[1].color = (*srgb(colour), 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.65
    L.new(cloud.outputs['Fac'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], b.inputs['Base Color'])
    tooth = t.nodes.new('ShaderNodeTexNoise'); tooth.inputs['Scale'].default_value = 6.0; tooth.inputs['Detail'].default_value = 8
    bump = t.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.08
    L.new(tooth.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.92
    return m
def paint(name, colour, roughness=0.5):
    m, t, b = _mat(name); b.inputs['Base Color'].default_value = (*srgb(colour), 1); b.inputs['Roughness'].default_value = roughness
    return m
def outdoors_material():
    """What the window looks out on: a soft afternoon haze, brighter and warmer high up, a band of far trees low down.
    Emission only, so it lights nothing and nothing shades it."""
    m, t, b = _mat('Outdoors'); L = t.links
    t.nodes.remove(b)
    out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    em = t.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    co = t.nodes.new('ShaderNodeTexCoord'); sep = t.nodes.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Object'], sep.inputs['Vector'])
    trees = t.nodes.new('ShaderNodeTexNoise'); trees.inputs['Scale'].default_value = 0.09; trees.inputs['Detail'].default_value = 6
    L.new(co.outputs['Object'], trees.inputs['Vector'])
    h = t.nodes.new('ShaderNodeMath'); h.operation = 'MULTIPLY_ADD'; h.inputs[1].default_value = 9.0; L.new(trees.outputs['Fac'], h.inputs[0]); L.new(sep.outputs['Z'], h.inputs[2])
    norm = t.nodes.new('ShaderNodeMapRange'); norm.inputs['From Min'].default_value = -22.0; norm.inputs['From Max'].default_value = 30.0  # the window's view (z ~ 0..4) falls in the pale, hazy middle
    L.new(h.outputs[0], norm.inputs['Value'])
    ramp = t.nodes.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements
    # The far layer: a soft canopy of distant trees low down, paling into a warm afternoon sky.
    e[0].position = 0.0; e[0].color = (*srgb('#7d8a6c'), 1); e[1].position = 1.0; e[1].color = (*srgb('#eef0e8'), 1)
    mid = e.new(0.36); mid.color = (*srgb('#a9b59a'), 1); hi = e.new(0.6); hi.color = (*srgb('#dfe4d8'), 1)
    L.new(norm.outputs['Result'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], em.inputs['Color'])
    L.new(em.outputs['Emission'], out.inputs['Surface'])
    return m
def materials():
    return dict(
        # Pale, matte oak: five boards of 14 cm across the top, grain along the length; the frame and chair a shade
        # deeper, so the top stays the lightest wood and the cobalt the strongest colour.
        tabletop=boards('TabletopOak', '#dac6a8', '#c0a786', width=2.8, along='X', roughness=(0.55, 0.68)),
        oak=wood('TableOak', '#c9ab84', '#ad8c66', scale=1.0, roughness=0.62, along='Z'),
        chair=wood('ChairOak', '#b8956d', '#987551', scale=1.2, roughness=0.6, along='Z'),
        walnut=wood('SideboardWalnut', '#7d6450', '#64503f', scale=0.9, roughness=0.55),
        floor=boards('FloorBoards', '#bba68c', '#a28b70', width=3.6, along='Y', joins=0.03, roughness=(0.6, 0.72), grain=0.7),
        plaster=plaster('LimePlaster', '#ece4d6'),
        frame=paint('WindowPaint', '#efebe3', 0.5),
        outdoors=outdoors_material(),
        hedge=foliage('Hedge', '#94a87c', '#5f7550'),
    )

# ---- Stages ----------------------------------------------------------------------------------------------------------
def stage_collections():
    for name in ('TeaRoom Export', 'TeaRoom Tabletop', 'TeaRoom Reference', 'TeaRoom Preview'): collection(name)

def stage_reference():
    """The pot and the cup, appended (a local copy) from the teapot's own .blend, only to judge scale, contact and light."""
    ref = collection('TeaRoom Reference')
    if bpy.data.objects.get('Teapot'): return
    with bpy.data.libraries.load(os.path.abspath(TEAPOT_BLEND), link=False) as (src, dst):
        dst.collections = [c for c in src.collections if c == 'TeaWeb Export']
    exp = dst.collections[0]
    for ob in list(exp.all_objects):
        ref.objects.link(ob)
        if ob.name.startswith('Hit'): ob.hide_render = True; ob.hide_set(True)
    bpy.data.collections.remove(exp)

def stage_table(M):
    exp, top = collection('TeaRoom Export'), collection('TeaRoom Tabletop')
    (x0, x1), (y0, y1), t, leg, apron = TABLE['x'], TABLE['y'], TABLE['top'], TABLE['leg'], TABLE['apron']
    def board(bm):
        box(bm, (x0, y0, -t), (x1, y1, 0.0)); bevel_all(bm, 0.14, 3)
    mesh('Tabletop', top, board, M['tabletop'], smooth=True)
    def frame(bm):
        inset = 1.3
        for (lx, ly) in ((x0 + inset, y0 + inset), (x1 - inset - leg, y0 + inset), (x0 + inset, y1 - inset - leg), (x1 - inset - leg, y1 - inset - leg)):
            g = box(bm, (lx, ly, FLOOR_Z), (lx + leg, ly + leg, -t))
            foot = [v for v in g if v.co.z < FLOOR_Z + 0.01]  # a gentle taper to the floor
            c = sum((v.co for v in foot), Vector()) / len(foot)
            for v in foot: v.co.xy = c.xy + (v.co.xy - c.xy) * 0.72
        a = inset + leg * 0.35
        box(bm, (x0 + a, y0 + a, -t - apron), (x1 - a, y0 + a + 0.45, -t))
        box(bm, (x0 + a, y1 - a - 0.45, -t - apron), (x1 - a, y1 - a, -t))
        box(bm, (x0 + a, y0 + a, -t - apron), (x0 + a + 0.45, y1 - a, -t))
        box(bm, (x1 - a - 0.45, y0 + a, -t - apron), (x1 - a, y1 - a, -t))
        bevel_all(bm, 0.06, 1)
    mesh('TeaTable', exp, frame, M['oak'])

def stage_walls(M):
    exp = collection('TeaRoom Export')
    (wx0, wx1), (wz0, wz1) = WINDOW['x'], WINDOW['z']
    def walls(bm):
        y0, y1 = WALL_Y, WALL_Y + WALL_T
        box(bm, (SIDE_X, y0, FLOOR_Z), (wx0, y1, CEILING_Z))           # back wall, left of the window
        box(bm, (wx1, y0, FLOOR_Z), (70.0, y1, CEILING_Z))             # right of it
        box(bm, (wx0, y0, FLOOR_Z), (wx1, y1, wz0 - 0.6))              # under the sill board
        box(bm, (wx0, y0, wz1), (wx1, y1, CEILING_Z))                  # over the head
        box(bm, (SIDE_X - WALL_T, -60.0, FLOOR_Z), (SIDE_X, y1, CEILING_Z))  # the left wall
        box(bm, (SIDE_X - WALL_T, -60.0, CEILING_Z), (70.0, y1, CEILING_Z + 1.0))  # a ceiling, for the bounce
        box(bm, (SIDE_X, WALL_Y - 0.5, FLOOR_Z), (70.0, WALL_Y, FLOOR_Z + 2.2))  # skirting board
        cull(bm, lambda c, n: (n.y > 0.9 and c.y > y1 - 0.01) or (n.x < -0.9 and c.x < SIDE_X - WALL_T + 0.01) or (n.z > 0.9 and c.z > CEILING_Z + 0.5)
             or (n.z < -0.9 and c.z < FLOOR_Z + 0.01) or (n.y < -0.9 and c.y < -59.9) or (n.x > 0.9 and c.x > 69.9))
    mesh('RoomWalls', exp, walls, M['plaster'])
    def floor(bm):
        box(bm, (SIDE_X, -60.0, FLOOR_Z - 1.0), (70.0, WALL_Y + 0.5, FLOOR_Z))
        cull(bm, lambda c, n: n.z < 0.9)
    mesh('RoomFloor', exp, floor, M['floor'])

def stage_window(M):
    exp = collection('TeaRoom Export')
    (wx0, wx1), (wz0, wz1), bar, tr = WINDOW['x'], WINDOW['z'], WINDOW['bar'], WINDOW['transom']
    yf0, yf1 = WALL_Y + 2.6, WALL_Y + 3.6  # the frame stands in the middle of the reveal: the recess shows
    def frame(bm):
        box(bm, (wx0, yf0, wz0), (wx0 + bar, yf1, wz1)); box(bm, (wx1 - bar, yf0, wz0), (wx1, yf1, wz1))   # jambs
        box(bm, (wx0, yf0, wz1 - bar), (wx1, yf1, wz1)); box(bm, (wx0, yf0, wz0), (wx1, yf1, wz0 + bar * 1.3))  # head, bottom rail
        box(bm, (wx0, yf0 - 0.15, tr - bar / 2), (wx1, yf1 + 0.15, tr + bar / 2))                          # transom
        mid = (wx0 + wx1) / 2
        box(bm, (mid - bar * 0.6, yf0 - 0.1, wz0), (mid + bar * 0.6, yf1 + 0.1, tr))                          # the meeting stiles of the two casements
        for z in WINDOW['bars']:  # glazing bars: the window's divisions, the low one in every crop
            box(bm, (wx0, yf0 + 0.25, z - bar * 0.22), (wx1, yf1 - 0.25, z + bar * 0.22))
        for f in (1 / 4, 3 / 4):  # the upper lights' bars, over the transom: out of the sun's way to the set
            x = wx0 + (wx1 - wx0) * f; box(bm, (x - bar * 0.22, yf0 + 0.25, tr), (x + bar * 0.22, yf1 - 0.25, wz1))
        box(bm, (wx0 - 1.4, WALL_Y - 1.3, wz0 - 0.6), (wx1 + 1.4, yf0, wz0))  # the sill board, standing proud of the wall
        bevel_all(bm, 0.08, 1)
    mesh('WindowFrame', exp, frame, M['frame'])
    def outdoors(bm):
        box(bm, (wx0 - 30.0, WALL_Y + 40.0, FLOOR_Z - 10.0), (wx1 + 30.0, WALL_Y + 40.5, CEILING_Z + 20.0))
        cull(bm, lambda c, n: n.y > -0.9)
    ob = mesh('Outdoors', exp, outdoors, M['outdoors'])
    ob.visible_shadow = False; ob.visible_diffuse = False; ob.visible_glossy = False  # seen through the window, never in the way of the sun
    def garden(bm):
        # The near layer, 2-3 m out: a clipped hedge, as one strip whose top edge is broken into clumps. It is drawn
        # (emission), not lit: seen from inside, the sun is behind it, and what the eye reads is its tone against the haze.
        import random; rnd = random.Random(7)
        y, x0g, x1g, n = WALL_Y + 16.0, wx0 - 26.0, wx1 + 26.0, 96
        top = []
        for i in range(n + 1):
            x = x0g + (x1g - x0g) * i / n
            top.append(-0.7 + 0.18 * math.sin(i * 0.9) + 0.14 * math.sin(i * 2.3 + 1.0) + 0.2 * math.sin(i * 0.11) + rnd.uniform(-0.1, 0.1))  # clipped: nearly level, in small clumps
        vs = [(bm.verts.new((x0g + (x1g - x0g) * i / n, y, FLOOR_Z - 4.0)), bm.verts.new((x0g + (x1g - x0g) * i / n, y, top[i]))) for i in range(n + 1)]
        for i in range(n): bm.faces.new((vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]))
        bm.normal_update()
        for f in bm.faces:
            if f.normal.y > 0: f.normal_flip()
    ob = mesh('Garden', exp, garden, M['hedge'])
    ob.visible_shadow = False; ob.visible_diffuse = False; ob.visible_glossy = False  # seen, never in the sun's way

def stage_furniture(M):
    exp = collection('TeaRoom Export')
    (x0, x1), (y0, y1), top = SIDEBOARD['x'], SIDEBOARD['y'], SIDEBOARD['top']
    def sideboard(bm):
        box(bm, (x0, y0, FLOOR_Z + 1.2), (x1, y1, top - 0.6))                    # carcass on a plinth
        box(bm, (x0 + 0.6, y0 + 0.6, FLOOR_Z), (x1 - 0.6, y1 - 0.2, FLOOR_Z + 1.2))
        box(bm, (x0 - 0.3, y0 - 0.3, top - 0.6), (x1 + 0.3, y1, top))             # top board
        w = (x1 - x0) / 3
        for i in range(3):  # three doors, each a shallow raised panel with a groove round it
            box(bm, (x0 + i * w + 0.25, y0 - 0.12, FLOOR_Z + 1.6), (x0 + (i + 1) * w - 0.25, y0, top - 1.2))
            box(bm, (x0 + (i + 0.5) * w - 0.15, y0 - 0.45, top - 4.5), (x0 + (i + 0.5) * w + 0.15, y0 - 0.12, top - 3.2))  # pull
        bevel_all(bm, 0.07, 1)
    mesh('Sideboard', exp, sideboard, M['walnut'])
    def chair(bm):
        seat, back, w, d, leg = FLOOR_Z + 9.0, FLOOR_Z + CHAIR['back'], 9.0, 8.6, 0.8
        box(bm, (-w / 2, -d / 2, seat - 0.6), (w / 2, d / 2, seat))
        for sx in (-1, 1):
            for sy in (-1, 1):
                lx, ly = sx * (w / 2 - 0.5) - leg / 2, sy * (d / 2 - 0.5) - leg / 2
                box(bm, (lx, ly, FLOOR_Z), (lx + leg, ly + leg, back if sy > 0 else seat - 0.6))
        box(bm, (-w / 2 + 0.4, d / 2 - 1.0, back - 2.6), (w / 2 - 0.4, d / 2 - 0.2, back))  # top rail
        for i in range(4):  # spindles
            x = -w / 2 + 1.6 + i * (w - 3.2) / 3; box(bm, (x - 0.22, d / 2 - 0.82, seat), (x + 0.22, d / 2 - 0.38, back - 2.6))
        box(bm, (-w / 2 + 0.5, -d / 2 + 0.4, FLOOR_Z + 3.0), (w / 2 - 0.5, -d / 2 + 0.9, FLOOR_Z + 3.6))  # stretcher
        bevel_all(bm, 0.12, 2)
    ob = mesh('Chair', exp, chair, M['chair'])
    ob.location = (CHAIR['x'], CHAIR['y'], 0.0); ob.rotation_euler = (0, 0, math.radians(CHAIR['turn']))

def stage_light():
    pv = collection('TeaRoom Preview')
    sun = bpy.data.objects.get('Sun') or bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    if sun.name not in pv.objects: pv.objects.link(sun)
    sun.data.energy = 2.4; sun.data.angle = math.radians(4.5); sun.data.color = srgb('#ffe4c4')  # softer edges, longer penumbra away from the foot
    sun.rotation_euler = SUN_DIR.to_track_quat('-Z', 'Y').to_euler()
    sun.location = Vector((0, 0, 0)) - SUN_DIR * 40
    w = bpy.data.worlds.get('TeaRoom World') or bpy.data.worlds.new('TeaRoom World'); bpy.context.scene.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (*srgb('#d9d6cf'), 1); bg.inputs['Strength'].default_value = 0.7  # the room's fill: the unlit side stays readable, never black
    # The sky through the window: a broad, cool area light filling the opening, facing into the room.
    (wx0, wx1), (wz0, wz1) = WINDOW['x'], WINDOW['z']
    sky = bpy.data.objects.get('SkyFill') or bpy.data.objects.new('SkyFill', bpy.data.lights.new('SkyFill', 'AREA'))
    if sky.name not in pv.objects: pv.objects.link(sky)
    sky.data.shape = 'RECTANGLE'; sky.data.size = wx1 - wx0; sky.data.size_y = wz1 - wz0
    sky.data.energy = 9000.0; sky.data.color = srgb('#dfe7ee')
    sky.location = ((wx0 + wx1) / 2, WALL_Y + 4.2, (wz0 + wz1) / 2); sky.rotation_euler = (math.radians(-90), 0, 0)  # pointing -Y, into the room
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0.0

def build_all():
    stage_collections(); M = materials()
    stage_reference(); stage_table(M); stage_walls(M); stage_window(M); stage_furniture(M); stage_light()
    for ob in collection('TeaRoom Reference').all_objects: ob.hide_select = True
    cup = bpy.data.objects.get('Cup')
    if cup: cup.location = (CUP[0], CUP[1], 0.0)  # where the page sets it

# ---- Preview camera: the page's own camera (src/lib/teapot-scene.ts) ----------------------------------------------------
# A page camera, as the stage reports it in data-camera: its position (page coordinates, Y-up), the frame's vertical
# field (26 deg) and the canvas as an offset view of the frame. Blender sees the same image through a shifted lens.
PRESETS = {  # the running page's data-camera at each size: x y z, then the frame's left top width height, then the canvas
    'wide': '1.513 4.568 8.291 150 160.97 865.75 554.06 1081 900',      # 1440 x 900
    'desktop': '1.405 4.356 8.020 150 153.55 576.42 368.89 776 700',    # 1100 x 700
    'tablet': '1.991 6.137 10.587 131.84 112 556.3 445.03 820 1262',    # 820 x 1180
    'phone': '1.954 5.943 10.316 17.55 73.81 354.91 283.91 390 859',    # 390 x 844
    'small': '1.720 4.749 8.668 16 24 288 190.08 320 508',              # 320 x 568
    'landscape': '1.295 3.514 6.862 64 75.17 400.67 171.81 495 375',    # 667 x 375
}
def page_camera(pos, frame):
    """pos: the page camera's position, Y-up. frame: (left, top, width, height) of the frame inside the canvas, then the
    canvas's (width, height), in CSS px. The page's camera looks along -(0.12, 0.4, 1) and has a 26 deg vertical field over
    the frame's height; the canvas shows more around it with the same projection (setViewOffset)."""
    pv = collection('TeaRoom Preview')
    cam = bpy.data.objects.get('RoomCamera') or bpy.data.objects.new('RoomCamera', bpy.data.cameras.new('RoomCamera'))
    if cam.name not in pv.objects: pv.objects.link(cam)
    x, y, z = pos; cam.location = (x, -z, y)
    view = Vector((0.12, -1.0, 0.4)).normalized()  # from the target to the eye, Z-up
    cam.rotation_euler = (-view).to_track_quat('-Z', 'Y').to_euler()
    fl, ft, fw, fh, cw, ch = frame
    tan_v = math.tan(math.radians(13.0)); tan_h = tan_v * fw / fh
    # The canvas's half extents and its centre's offset from the axis, as slopes.
    half_w, half_h = tan_h * cw / fw, tan_v * ch / fh
    cx = ((cw / 2 - (fl + fw / 2)) / (fw / 2)) * tan_h  # canvas centre right of the axis
    cy = (((ft + fh / 2) - ch / 2) / (fh / 2)) * tan_v  # canvas centre above the axis (CSS y runs down)
    c = cam.data; c.sensor_fit = 'HORIZONTAL' if cw >= ch else 'VERTICAL'; c.clip_end = 400
    c.sensor_width = c.sensor_height = 36.0
    span = 2 * half_w if cw >= ch else 2 * half_h
    c.lens = 36.0 / span
    c.shift_x = cx / span; c.shift_y = cy / span
    bpy.context.scene.camera = cam
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = round(cw), round(ch)
    return cam

GLAZED = ('BodyGlaze', 'Spout', 'SpoutBore', 'SpoutLip', 'LidDome', 'LidKnob', 'CupGlaze')
def glaze_reference():
    """The teapot script's own painted preview glaze on the reference set."""
    ns = {'__file__': os.path.abspath(os.path.join(HERE, '..', 'painted-stoneware', 'blender', 'teapot_build.py')), '__name__': 'teapot_build'}
    exec(open(ns['__file__']).read(), ns)
    m = ns['painted_material']()
    for name in GLAZED:
        ob = bpy.data.objects.get(name)
        if ob and ob.type == 'MESH': ob.data.materials[0] = m
    if 'set_body_material' in ns:
        try: ns['set_body_material'](m)
        except Exception as e: print('body glaze', e)
    return m

def preset_camera(preset):
    v = [float(n) for n in PRESETS[preset].split()]
    return page_camera(tuple(v[:3]), tuple(v[3:]))
def render_preview(path, preset='wide', samples=64):
    preset_camera(preset)
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError as e: print('engine', e)
    sc.render.film_transparent = False; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path
    try: sc.eevee.taa_render_samples = samples; sc.eevee.use_shadows = True; sc.eevee.use_raytracing = True
    except AttributeError: pass
    bpy.ops.render.render(write_still=True)
    return path

def clay_preview(path, preset='wide', samples=32):
    """The same preview in one neutral clay, to judge the blocking (contacts, silhouettes, the window's planes) before
    any material."""
    vl = bpy.context.view_layer
    clay = bpy.data.materials.get('Clay') or paint('Clay', '#c9c4bb', 0.7)
    vl.material_override = clay
    try: return render_preview(path, preset, samples)
    finally: vl.material_override = None

# ---- Bake and export ----------------------------------------------------------------------------------------------------
# Every room mesh is lit once, in Cycles, into one of two textures: Tabletop alone into tabletop (it is close, large and
# under the pot), the rest into room. The page draws them unlit (MeshBasicMaterial), so the sun patch, the soft shadows
# of the window and the furniture and the bounce are the bake's, and only the set's own shadows are drawn live.
BAKES = {'tabletop': (('Tabletop',), (2048, 1024)), 'room': (('TeaTable', 'RoomWalls', 'RoomFloor', 'WindowFrame', 'Sideboard', 'Chair', 'Outdoors', 'Garden'), (2048, 2048))}

def _select(names):
    bpy.ops.object.select_all(action='DESELECT')
    for n in names: bpy.data.objects[n].select_set(True)
    bpy.context.view_layer.objects.active = bpy.data.objects[names[0]]

# Texels per unit, relative: what is near and detailed gets more, the far haze and the big plain planes less.
DENSITY = {'Chair': 2.6, 'WindowFrame': 2.6, 'Sideboard': 1.6, 'TeaTable': 1.8, 'RoomWalls': 0.75, 'RoomFloor': 0.7, 'Outdoors': 0.18, 'Garden': 0.35}
def unwrap(names, margin=0.003):
    """One UV layout shared by the objects, each at its own texel density (DENSITY), so one texture holds them all."""
    _select(names)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for n in names:  # smart_project keeps every island in proportion to its area in 3D: weight each object's
        k = DENSITY.get(n, 1.0)
        for d in bpy.data.objects[n].data.uv_layers.active.data: d.uv = d.uv * k
    _select(names)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=margin, rotate=True, shape_method='CONCAVE', scale=True)
    bpy.ops.object.mode_set(mode='OBJECT')

def tabletop_uv():
    """The board's own layout: its top over most of the texture, at its own aspect; the front edge, which the page
    sees, in a strip under it; the other edges and the underside, rarely seen, in a thinner one."""
    (x0, x1), (y0, y1), t = TABLE['x'], TABLE['y'], TABLE['top']
    me = bpy.data.objects['Tabletop'].data
    uv = (me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')).data
    for poly in me.polygons:
        n = poly.normal
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co; u = (co.x - x0) / (x1 - x0)
            if n.z > 0.5: v = 0.14 + 0.86 * (co.y - y0) / (y1 - y0)
            elif n.y < -0.5 or (n.z > -0.5 and abs(n.x) < 0.5 and n.y < 0): v = 0.07 * (co.z + t) / t
            else: v = 0.08 + 0.05 * (0.5 + 0.5 * max(-1.0, min(1.0, (co.y - y0) / (y1 - y0) if abs(n.x) > 0.5 else (co.z + t) / t)))
            uv[li].uv = (u, v)

def _reference_out(out=True):
    """The pot and cup (and the hidden solids their body is built from) take no part in a bake: their shadows are live."""
    for layer in bpy.context.view_layer.layer_collection.children:
        if layer.collection.name == 'TeaRoom Reference': layer.exclude = out
    for ob in bpy.data.objects:
        if ob.name.startswith('BodySolid'): ob.hide_render = out or True

def bake(name, samples=384):
    names, (w, h) = BAKES[name]
    _reference_out(True)
    img = bpy.data.images.get(f'bake-{name}')
    if img and img.source == 'FILE': bpy.data.images.remove(img); img = None  # the saved PNG: bake into a fresh float image
    img = img or bpy.data.images.new(f'bake-{name}', w, h, alpha=False, float_buffer=True)
    img.scale(w, h)
    for n in names:
        for m in bpy.data.objects[n].data.materials:
            t = m.node_tree; node = next((x for x in t.nodes if x.name == 'BakeTarget'), None) or t.nodes.new('ShaderNodeTexImage')
            node.name = 'BakeTarget'; node.image = img; t.nodes.active = node
    sc = bpy.context.scene
    try: sc.render.engine = 'CYCLES'
    except TypeError as e: print('engine', e)
    sc.cycles.samples = samples; sc.cycles.use_denoising = False
    try: sc.cycles.device = 'GPU'
    except TypeError: pass
    sc.render.bake.margin = 8; sc.render.bake.use_clear = True
    if name == 'tabletop': tabletop_uv()
    else: unwrap(list(names))
    _select(list(names))
    try: bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'EMIT'}, margin=8)
    finally: _reference_out(False)
    return img

EXPOSURE = 0.35  # stops, applied as the bakes are saved: the page draws them as they are, so the room is lit here
def save_bakes(folder):
    """The bakes as 8-bit sRGB PNGs beside the .blend (bakes/), for the export to embed."""
    os.makedirs(folder, exist_ok=True); out = {}
    for name in BAKES:
        img = bpy.data.images[f'bake-{name}']; path = os.path.join(folder, f'{name}.png')
        img.filepath_raw = path; img.file_format = 'PNG'
        sc = bpy.context.scene; s = sc.render.image_settings
        s.file_format = 'PNG'; s.color_mode = 'RGB'; s.color_depth = '8'
        if img.source != 'FILE':
            sc.view_settings.exposure = EXPOSURE
            try: img.save_render(path, scene=sc)
            finally: sc.view_settings.exposure = 0.0  # through the scene's Standard view: what the page draws unlit
            img.filepath = f'//bakes/{name}.png'; img.source = 'FILE'; img.reload()  # the .blend keeps a reference, not the pixels
        out[name] = path
    return out

def export_glb(path, folder):
    """room.glb: the TeaRoom Export and Tabletop collections, each mesh on one plain material that carries its bake."""
    paths = save_bakes(folder)
    shared = {}
    for name, (names, _) in BAKES.items():
        m = bpy.data.materials.get(f'Baked-{name}') or bpy.data.materials.new(f'Baked-{name}'); m.use_nodes = True
        t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
        tex = next((x for x in t.nodes if x.type == 'TEX_IMAGE'), None) or t.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(paths[name], check_existing=False); tex.image.name = f'room-{name}'
        t.links.new(tex.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1.0
        shared[name] = m
    saved = {}
    for name, (names, _) in BAKES.items():
        for n in names:
            me = bpy.data.objects[n].data; saved[n] = list(me.materials)
            me.materials.clear(); me.materials.append(shared[name])
    keep = {ob.name: ob.hide_get() for ob in bpy.context.view_layer.objects}
    try:
        bpy.ops.object.select_all(action='DESELECT')
        for name, (names, _) in BAKES.items():
            for n in names: bpy.data.objects[n].hide_set(False); bpy.data.objects[n].select_set(True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
            export_texcoords=True, export_normals=False, export_tangents=False, export_materials='EXPORT', export_image_format='WEBP',
            export_image_quality=82, export_cameras=False, export_lights=False, export_animations=False, export_extras=False)
    finally:
        for n, mats in saved.items():
            me = bpy.data.objects[n].data; me.materials.clear()
            for m in mats: me.materials.append(m)
    return path

if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    if '--build' in args: build_all()
    if '--bake' in args:
        for name in BAKES: bake(name)
    if '--save' in args: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args[args.index('--save') + 1]))
    if '--export' in args: export_glb(os.path.abspath(args[args.index('--export') + 1]), os.path.join(HERE, 'bakes'))
