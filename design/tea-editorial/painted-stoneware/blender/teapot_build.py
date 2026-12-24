# The TeaWeb stoneware teapot and cup, authored in Blender (5.3). The editable result is teaweb-teapot.blend beside this
# file; public/models/teapot.glb is exported from it (scripts/export-teapot.sh).
#
# Units: one Blender unit is one model unit, about 50 mm. Blender is Z-up; the glTF exporter turns Z into the page's Y,
# so the pot's floor is z = 0, its turn axis is the Z axis, the spout points to +X, the handle to -X and the front
# (angle 0 for stickers) faces -Y here, which is +Z in the page.
#
# Shared numbers come from profiles.json (scripts/teapot-profiles.mjs): the body's outer profile, which the stickers bend
# around (src/lib/teapot-art.ts), and the lid, which the page lifts along src/lib/lid.ts. Everything else lives here.
#
# Names are the page's contract (src/lib/teapot-scene.ts, src/lib/glaze.ts):
#   Teapot > BodyGlaze BodyInside BodyTea Spout SpoutBore SpoutLip HitSpout HitSpoutTip, Lid > LidUnderside LidDome LidKnob KnobTop
#   Cup > CupGlaze CupInside CupTea CupRim HitCup
# Hit* are invisible fat pick volumes. Lid's origin is the centre of the rim. KnobTop, SpoutLip and CupRim mark the parts.
#
# In Blender:   exec(open('<this file>').read()); build_all()      (or one stage at a time: see STAGES)
# Headless:     blender -b --python teapot_build.py -- --build --save <out.blend>
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.path.dirname(bpy.data.filepath)  # exec'd: beside the .blend
P = json.load(open(os.path.join(HERE, 'profiles.json')))
TAU = math.pi * 2
RIM_Y = P['RIM_Y']
BODY = [tuple(p) for p in P['BODY_PROFILE']]

# ---- Shapes authored here --------------------------------------------------------------------------------------
TEA_Y = 1.2
# The glazed interior: the rim turns over and runs down to the tea.
INSIDE = [(0.73, RIM_Y), (0.62, RIM_Y - 0.004), (P['OPENING_R'], RIM_Y - 0.02), (P['OPENING_R'], RIM_Y - 0.07), (0.7, RIM_Y - 0.16), (0.95, RIM_Y - 0.3), (1.06, TEA_Y + 0.02), (1.1, TEA_Y - 0.06)]
# Spout: a broad root low on the belly, one continuous S-rise, a small open tip well above the tea. [x, height].
SPOUT_PATH = [(0.95, 0.66), (1.42, 0.75), (1.8, 0.98), (2.04, 1.3), (2.2, 1.62), (2.33, 1.86), (2.42, 1.98)]
def spout_radius(t): return 0.105 + (0.36 - 0.105) * (1 - t) ** 1.45
WALL, BORE_FROM = 0.034, 0.72
SPOUT_FROM = 0.2  # the open tube starts here, out of the body's filleted root; before it the root is the spout
# An open C handle pulled from the clay, roots extended into the wall so the fillet has something to blend.
HANDLE_PATH = [(-1.1, 1.52), (-1.28, 1.5), (-1.6, 1.62), (-1.98, 1.58), (-2.26, 1.34), (-2.36, 1.02), (-2.26, 0.7), (-2.0, 0.48), (-1.66, 0.4), (-1.34, 0.43), (-1.14, 0.46)]
def ribbon(t):  # [half thickness in the handle's plane, half breadth across it], thicker at the turn
    bow = math.sin(t * math.pi); return 0.118 + 0.022 * bow, 0.15 + 0.03 * bow
# Cup: about 78 mm across, 63 mm tall, low foot ring, thick rounded rim. Placed beside the pot, a little behind the front.
CUP_AT = (3.3, -0.6, 0.0)
CUP_RIM, CUP_R, CUP_TEA = 1.26, 0.78, 1.0
CUP_OUT = [(0, 0.012), (0.33, 0.012), (0.37, 0.03), (0.38, 0.075), (0.37, 0.1), (0.42, 0.125), (0.55, 0.2), (0.66, 0.33), (0.73, 0.5), (0.765, 0.72), (0.78, 0.96), (0.78, 1.14), (0.772, 1.22), (0.752, CUP_RIM)]
CUP_IN = [(0.752, CUP_RIM), (0.722, 1.248), (0.715, 1.2), (0.712, 1.0), (0.685, 0.74), (0.62, 0.5), (0.5, 0.33), (0.3, 0.23), (0, 0.21)]
VOXEL = 0.009  # the SDF body's resolution: about 0.45 mm
# Mesh to SDF Grid in 5.3 returns nothing below a voxel of about 0.016, so the solids are voxelized UPSCALE times larger
# and the surface is scaled back: the same 0.009 grid at the pot's true size.
UPSCALE = 4.0
FILLET = 0.07  # where the handle and spout meet the belly: a closing (dilate, then erode) of this radius, about 3.5 mm.
               # Narrower than the throwing grooves' own curvature, so they survive it.

# ---- Curves, matching three.js so the page and Blender agree on every profile ---------------------------------
def _cr(p0, p1, p2, p3, t):  # three.js CatmullRom (uniform, tension 0.5): SplineCurve
    v0, v1 = (p2 - p0) * 0.5, (p3 - p1) * 0.5
    return (2 * p1 - 2 * p2 + v0 + v1) * t ** 3 + (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t ** 2 + v0 * t + p1
def spline2(points, t):  # THREE.SplineCurve.getPoint
    pts = [Vector(p) for p in points]; n = len(pts); p = (n - 1) * t; i = int(math.floor(p)); w = p - i
    if i >= n - 1: i, w = n - 2, 1.0
    p0 = pts[i - 1 if i > 0 else 0]; p3 = pts[min(i + 2, n - 1)]
    return Vector((_cr(p0.x, pts[i].x, pts[i + 1].x, p3.x, w), _cr(p0.y, pts[i].y, pts[i + 1].y, p3.y, w)))
def _nonuniform(x0, x1, x2, x3, d0, d1, d2, t):
    t1 = ((x1 - x0) / d0 - (x2 - x0) / (d0 + d1) + (x2 - x1) / d1) * d1
    t2 = ((x2 - x1) / d1 - (x3 - x1) / (d1 + d2) + (x3 - x2) / d2) * d1
    return x1 + t1 * t + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * t * t + (2 * x1 - 2 * x2 + t1 + t2) * t ** 3
def catmull3(points, t, kind='centripetal'):  # THREE.CatmullRomCurve3.getPoint, open
    pts = [Vector(p) for p in points]; n = len(pts); p = (n - 1) * t; i = int(math.floor(p)); w = p - i
    if w == 0 and i == n - 1: i, w = n - 2, 1.0
    p0 = pts[i - 1] if i > 0 else 2 * pts[0] - pts[1]; p1, p2 = pts[i], pts[i + 1]
    p3 = pts[i + 2] if i + 2 < n else 2 * pts[n - 1] - pts[n - 2]
    if kind == 'catmullrom': return Vector([_cr(p0[k], p1[k], p2[k], p3[k], w) for k in range(len(p1))])
    d0, d1, d2 = ((p1 - p0).length_squared ** .25, (p2 - p1).length_squared ** .25, (p3 - p2).length_squared ** .25)
    if d1 < 1e-4: d1 = 1
    if d0 < 1e-4: d0 = d1
    if d2 < 1e-4: d2 = d1
    return Vector([_nonuniform(p0[k], p1[k], p2[k], p3[k], d0, d1, d2, w) for k in range(len(p1))])
def spaced(get, count, dense=2000):  # getPointAt: equal arc length
    samples = [get(i / dense) for i in range(dense + 1)]
    lengths = [0.0]
    for a, b in zip(samples, samples[1:]): lengths.append(lengths[-1] + (b - a).length)
    out, j = [], 0
    for k in range(count + 1):
        target = lengths[-1] * k / count
        while j < dense - 1 and lengths[j + 1] < target: j += 1
        span = lengths[j + 1] - lengths[j]; f = 0 if span == 0 else (target - lengths[j]) / span
        out.append(samples[j].lerp(samples[j + 1], f))
    return out

# ---- Throwing marks: fine, intermittent rings that wander, as a potter's fingers leave them -------------------
_rng = random.Random(7)
_RINGS = [(_rng.uniform(0.32, 1.52), _rng.uniform(0.0035, 0.0075), _rng.uniform(0.025, 0.05), _rng.uniform(0, TAU), _rng.uniform(0.6, 1.0)) for _ in range(26)]
def throwing(y, theta, lo=0.3, hi=1.55, scale=1.0):
    if y < lo or y > hi: return 0.0
    d = 0.0
    for at, amp, width, phase, reach in _RINGS:
        wander = at + 0.012 * math.sin(theta * 2 + phase) + 0.006 * math.sin(theta * 5 + phase * 1.7)
        fade = max(0.0, math.sin(theta + phase) * 0.5 + 0.5) ** 0.7 * reach  # intermittent round the pot
        d += amp * fade * math.exp(-((y - wander) / width) ** 2)
    edge = min(1.0, (y - lo) / 0.12, (hi - y) / 0.12)
    return -d * scale * edge  # grooves pressed in, never proud of the profile the stickers follow

# ---- Mesh builders ------------------------------------------------------------------------------------------------
def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in (parent or bpy.context.scene.collection).children: (parent or bpy.context.scene.collection).children.link(c)
    return c
def _replace(name, data, coll, parent=None, location=(0, 0, 0)):
    old = bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old, do_unlink=True)
    ob = bpy.data.objects.new(name, data); coll.objects.link(ob); ob.location = location
    if parent: ob.parent = parent
    return ob
def empty(name, coll, parent=None, location=(0, 0, 0), size=0.2, keep=False):
    """keep: reuse the existing empty (a root other stages have parented to), only putting it back in place."""
    ob = bpy.data.objects.get(name) if keep else None
    if ob is None or ob.type != 'EMPTY': ob = _replace(name, None, coll, parent, location)
    ob.parent = parent; ob.location = location; ob.empty_display_size = size; ob.empty_display_type = 'PLAIN_AXES'; return ob
def _finish(bm, hint, smooth=True):
    bm.normal_update()
    for f in bm.faces:
        f.smooth = smooth
        if f.normal.dot(hint(f.calc_center_median())) < 0: f.normal_flip()
    bm.normal_update()
def mesh_object(name, bm, coll, material, parent=None, location=(0, 0, 0)):
    me = bpy.data.meshes.get(name) or bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(material)
    return _replace(name, me, coll, parent, location)

def revolve(profile, hint, segments=160, rows=72, shape=None, spline=True, z0=0.0):
    """A surface of revolution through [radius, height] points, seamless (no duplicated seam column), poles on the axis.
    shape(r, y, theta) may push a vertex in or out. hint(p) is the side the surface faces."""
    pts = spaced(lambda t: spline2(profile, t), rows) if spline else [Vector(p) for p in profile]
    bm = bmesh.new(); rings = []
    for p in pts:
        if p.x < 1e-4: rings.append([bm.verts.new((0, 0, p.y + z0))]); continue
        ring = []
        for j in range(segments):
            th = j / segments * TAU; r = shape(p.x, p.y, th) if shape else p.x
            ring.append(bm.verts.new((math.sin(th) * r, -math.cos(th) * r, p.y + z0)))  # angle 0 faces -Y (the page's +Z)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1: continue
        for j in range(segments):
            k = (j + 1) % segments
            if len(a) == 1: bm.faces.new((a[0], b[j], b[k]))
            elif len(b) == 1: bm.faces.new((a[j], a[k], b[0]))
            else: bm.faces.new((a[j], a[k], b[k], b[j]))
    _finish(bm, hint); return bm

def sweep(points, radius, kind, tubular=120, radial=40, t0=0.0, t1=1.0, caps=False, across=None, extend=(0.0, 0.0)):
    """A tube along a path in the XZ plane. radius(t) is the in-plane half width; across(t), if given, the half width
    along Y (an elliptical section). extend pushes the ends out along their tangents (to bury a root in the wall)."""
    path3 = [Vector((x, 0, y)) for x, y in points]
    get = lambda t: catmull3(path3, t, kind)
    bm = bmesh.new(); rings = []; centres = []
    for i in range(tubular + 1):
        t = t0 + (t1 - t0) * i / tubular
        c = get(t); tan = (get(min(1, t + 1e-3)) - get(max(0, t - 1e-3))).normalized()
        if i == 0: c = c - tan * extend[0]
        if i == tubular: c = c + tan * extend[1]
        n = tan.cross(Vector((0, 1, 0))).normalized(); b = Vector((0, 1, 0))
        ra = radius(t); rb = across(t) if across else ra
        rings.append([bm.verts.new(c + n * (ra * math.cos(j / radial * TAU)) + b * (rb * math.sin(j / radial * TAU))) for j in range(radial)])
        centres.append(c)
    for a, b in zip(rings, rings[1:]):
        for j in range(radial): k = (j + 1) % radial; bm.faces.new((a[j], a[k], b[k], b[j]))
    if caps: bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    # Faces point away from the path's centre line.
    def hint(p):
        best = min(centres, key=lambda c: (c - p).length_squared); return p - best
    _finish(bm, hint); return bm

# ---- Materials: plain fallbacks named for what src/lib/glaze.ts paints over them ------------------------------------
def principled(name, color, roughness, coat=0.0, alpha=1.0, double=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; m.use_backface_culling = not double
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*color, 1); bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Coat Weight'].default_value = coat; bsdf.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        try: m.surface_render_method = 'BLENDED'
        except (AttributeError, TypeError): pass
    return m
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5))
def materials():
    return {
        'cobalt': principled('CobaltGlaze', srgb('#2259b4'), 0.45, 0.18),
        'bore': principled('CobaltGlazeBore', srgb('#2259b4'), 0.45, 0.18, double=True),
        'liner': principled('LinerGlaze', srgb('#e9e4d6'), 0.5, 0.12),
        'tea': principled('Tea', srgb('#6b3108'), 0.12),
        'hit': principled('Hit', (1, 1, 1), 1.0, alpha=0.0),
    }

# ---- Stages ----------------------------------------------------------------------------------------------------
def out_hint(p): return Vector((p.x, p.y, 0)).normalized() if Vector((p.x, p.y)).length > 1e-6 else Vector((0, 0, 1))
def in_hint(p): return -out_hint(p) + Vector((0, 0, 0.3))

def stage_roots():
    exp = collection('TeaWeb Export'); src = collection('TeaWeb Source')
    teapot = empty('Teapot', exp, size=0.5, keep=True); cup = empty('Cup', exp, location=CUP_AT, size=0.4, keep=True)
    lid = empty('Lid', exp, teapot, (0, 0, RIM_Y), 0.3, keep=True)
    return exp, src, teapot, cup, lid

def stage_body():
    """BodyGlaze: one glazed surface, the thrown body, the handle pulled from it and the spout's root, unioned as signed
    distance fields with a filleted join (geometry nodes). The sources stay editable in 'TeaWeb Source'."""
    exp, src, teapot, cup, lid = stage_roots(); M = materials()
    # The thrown body as one solid: outer wall (with throwing marks) over the rim and down the inside to below the tea.
    cavity = [(max(0.05, r + 0.02), y) for r, y in INSIDE[2:]]
    outer = spaced(lambda t: spline2(BODY, t), 140)
    inner = spaced(lambda t: spline2(cavity, t), 40)
    floor = TEA_Y - 0.03
    profile = [Vector((0, 0.012))] + outer[1:] + [Vector((0.66, RIM_Y + 0.004))] + inner + [Vector((inner[-1].x, floor)), Vector((0, floor))]
    def thrown(r, y, th):
        return r + throwing(y, th) if r > 0.9 and y < 1.6 else r
    shell = revolve([(p.x, p.y) for p in profile], lambda p: Vector((0, 0, 1)), segments=192, shape=thrown, spline=False)
    bmesh.ops.recalc_face_normals(shell, faces=shell.faces)
    mesh_object('BodySolid_Thrown', shell, src, M['cobalt'])
    ab = lambda t: ribbon(t)
    handle = sweep(HANDLE_PATH, lambda t: ribbon(t)[0], 'centripetal', 160, 32, caps=True, across=lambda t: ribbon(t)[1])
    bmesh.ops.recalc_face_normals(handle, faces=handle.faces)
    mesh_object('BodySolid_Handle', handle, src, M['cobalt'])
    # The root is the spout up to where the open tube begins, a hair proud of it so the tube's first ring is buried, then
    # it tapers steadily inside the tube: the two cross at a clean angle instead of running together and flickering.
    root = sweep(SPOUT_PATH, lambda t: spout_radius(t) + 0.004 - 0.35 * max(0.0, t - SPOUT_FROM), 'catmullrom', 80, 40, 0.0, SPOUT_FROM + 0.12, caps=True, extend=(0.25, 0.0))
    bmesh.ops.recalc_face_normals(root, faces=root.faces)
    mesh_object('BodySolid_SpoutRoot', root, src, M['cobalt'])
    for n in ('BodySolid_Thrown', 'BodySolid_Handle', 'BodySolid_SpoutRoot'): bpy.data.objects[n].hide_viewport = True; bpy.data.objects[n].hide_render = True
    # The union, filleted, as a geometry-nodes modifier on BodyGlaze.
    me = bpy.data.meshes.get('BodyGlaze') or bpy.data.meshes.new('BodyGlaze'); me.clear_geometry(); me.materials.clear(); me.materials.append(M['cobalt'])
    body = _replace('BodyGlaze', me, exp, teapot)
    mod = body.modifiers.new('SDF union', 'NODES'); mod.node_group = sdf_union_group(); set_body_material(M['cobalt'])
    return body
def set_body_material(material):
    mod = bpy.data.objects['BodyGlaze'].modifiers['SDF union']
    key = next(i.identifier for i in mod.node_group.interface.items_tree if getattr(i, 'socket_type', '') == 'NodeSocketMaterial')
    getattr(mod.properties.inputs, key).value = material; bpy.data.objects['BodyGlaze'].data.materials[0] = material; bpy.data.objects['BodyGlaze'].update_tag()

def sdf_union_group():
    g = bpy.data.node_groups.get('TeaWeb SDF Body')
    if g: bpy.data.node_groups.remove(g)
    g = bpy.data.node_groups.new('TeaWeb SDF Body', 'GeometryNodeTree')
    g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    g.interface.new_socket('Material', in_out='INPUT', socket_type='NodeSocketMaterial')
    g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = g.nodes; L = g.links
    out = N.new('NodeGroupOutput'); out.location = (1400, 0); gin = N.new('NodeGroupInput'); gin.location = (900, -200)
    grids = []
    for i, name in enumerate(('BodySolid_Thrown', 'BodySolid_Handle', 'BodySolid_SpoutRoot')):
        info = N.new('GeometryNodeObjectInfo'); info.inputs['Object'].default_value = bpy.data.objects[name]; info.location = (-400, -i * 200)
        up = N.new('GeometryNodeTransform'); up.location = (-275, -i * 200); up.inputs['Scale'].default_value = (UPSCALE,) * 3
        sdf = N.new('GeometryNodeMeshToSDFGrid'); sdf.location = (-150, -i * 200)
        sdf.inputs['Voxel Size'].default_value = VOXEL * UPSCALE; sdf.inputs['Band Width'].default_value = int(FILLET / VOXEL) + 8
        L.new(info.outputs['Geometry'], up.inputs['Geometry']); L.new(up.outputs['Geometry'], sdf.inputs['Mesh']); grids.append(sdf)
    union = N.new('GeometryNodeSDFGridBoolean'); union.location = (150, 0)
    union.operation = 'UNION'
    for s in grids: L.new(s.outputs[0], union.inputs['Grid 2'] if 'Grid 2' in union.inputs else union.inputs[1])
    grow = N.new('GeometryNodeSDFGridOffset'); grow.location = (300, 0); grow.inputs['Distance'].default_value = FILLET * UPSCALE
    fillet = N.new('GeometryNodeSDFGridOffset'); fillet.location = (450, 0); fillet.inputs['Distance'].default_value = -FILLET * UPSCALE
    L.new(union.outputs[0], grow.inputs['Grid']); L.new(grow.outputs[0], fillet.inputs['Grid'])
    to_mesh = N.new('GeometryNodeGridToMesh'); to_mesh.location = (650, 0)
    to_mesh.inputs['Threshold'].default_value = 0.0  # the zero level set: the default 0.1 puffs every surface out
    L.new(fillet.outputs[0], to_mesh.inputs['Grid'])
    down = N.new('GeometryNodeTransform'); down.location = (775, 0); down.inputs['Scale'].default_value = (1 / UPSCALE,) * 3
    L.new(to_mesh.outputs[0], down.inputs['Geometry'])
    smooth = N.new('GeometryNodeSetShadeSmooth'); smooth.location = (900, 0)
    L.new(down.outputs[0], smooth.inputs['Geometry'])
    # Geometry-nodes output carries its own material: the modifier's Material input (CobaltGlaze), which a preview swaps.
    mat = N.new('GeometryNodeSetMaterial'); mat.location = (1150, 0)
    L.new(smooth.outputs[0], mat.inputs['Geometry']); L.new(gin.outputs['Material'], mat.inputs['Material']); L.new(mat.outputs[0], out.inputs[0])
    return g

def stage_inside():
    exp, src, teapot, cup, lid = stage_roots(); M = materials()
    mesh_object('BodyInside', revolve(INSIDE, in_hint, rows=40), exp, M['liner'], teapot)
    # The tea: level, with a restrained meniscus where it meets the liner.
    r = 1.06
    tea = [(0, TEA_Y), (r - 0.09, TEA_Y), (r - 0.03, TEA_Y + 0.003), (r - 0.008, TEA_Y + 0.011), (r + 0.004, TEA_Y + 0.02)]
    mesh_object('BodyTea', revolve(tea, lambda p: Vector((0, 0, 1)), segments=128, rows=24), exp, M['tea'], teapot)

def stage_spout():
    exp, src, teapot, cup, lid = stage_roots(); M = materials()
    mesh_object('Spout', sweep(SPOUT_PATH, spout_radius, 'catmullrom', 100, 40, SPOUT_FROM, 1.0), exp, M['bore'], teapot)
    mesh_object('SpoutBore', sweep(SPOUT_PATH, lambda t: spout_radius(t) - WALL, 'catmullrom', 32, 32, BORE_FROM, 1.0), exp, M['bore'], teapot)
    path3 = [Vector((x, 0, y)) for x, y in SPOUT_PATH]
    tip = catmull3(path3, 1.0, 'catmullrom'); tan = (tip - catmull3(path3, 0.995, 'catmullrom')).normalized()
    bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=8, radius=1)  # placeholder replaced below
    bm.free(); bm = bmesh.new()
    R, r = spout_radius(1) - WALL / 2, WALL / 2
    rings = []
    for i in range(64):
        a = i / 64 * TAU; rings.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in (j / 16 * TAU for j in range(16))])
    for i in range(64):
        A, B = rings[i], rings[(i + 1) % 64]
        for j in range(16): k = (j + 1) % 16; bm.faces.new((A[j], B[j], B[k], A[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    lip = mesh_object('SpoutLip', bm, exp, M['cobalt'], teapot, tip)
    lip.rotation_mode = 'QUATERNION'; lip.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(tan)
    mesh_object('HitSpout', sweep(SPOUT_PATH, lambda t: max(0.32, spout_radius(t) + 0.2), 'catmullrom', 24, 12, caps=True), exp, M['hit'], teapot)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=0.4)
    mesh_object('HitSpoutTip', bm, exp, M['hit'], teapot, tip)
    for n in ('HitSpout', 'HitSpoutTip'): bpy.data.objects[n].hide_render = True; bpy.data.objects[n].display_type = 'WIRE'

def stage_lid():
    exp, src, teapot, cup, lid = stage_roots(); M = materials()
    prof = [tuple(p) for p in P['LID_PROFILE']]
    skirt = next(i for i, (r, y) in enumerate(prof) if r > 0.5 and y > -0.07)
    mesh_object('LidUnderside', revolve(prof[:skirt + 1], lambda p: Vector((0, 0, -1)) + in_hint(p) * 0.2, rows=24), exp, M['liner'], lid)
    # A few faint rings on the dome, where it was turned.
    dome = lambda r, y, th: r + (throwing(y * 6 + 0.5, th, 0.5, 1.5, 0.35) if 0.25 < r < 0.7 else 0)
    # Each face is turned to its hint, and the page draws front faces only, so the hint must be the surface's real side:
    # the flange's flat underside (seen whenever the lid tips open) faces down, the rim out, the dome up.
    def dome_side(p):
        r = Vector((p.x, p.y)).length
        if r >= 0.83 or p.z < 0.005: return out_hint(p)  # the rim's edge, and the skirt's wall below the flange
        return Vector((0, 0, -1)) if p.z < 0.03 else Vector((0, 0, 1)) + out_hint(p) * 0.5
    mesh_object('LidDome', revolve(prof[skirt:], dome_side, rows=56, shape=dome), exp, M['cobalt'], lid)
    mesh_object('LidKnob', revolve([tuple(p) for p in P['KNOB_PROFILE']], lambda p: out_hint(p) + Vector((0, 0, 0.2)), segments=96, rows=48), exp, M['cobalt'], lid)
    empty('KnobTop', exp, lid, (0, 0, P['KNOB_PROFILE'][-1][1]), 0.08)

def stage_cup():
    exp, src, teapot, cup, lid = stage_roots(); M = materials()
    thrown = lambda r, y, th: r + throwing(y * 1.15, th + 1.3, 0.45, 1.35, 0.6) if r > 0.6 else r
    mesh_object('CupGlaze', revolve(CUP_OUT, lambda p: out_hint(p) if Vector((p.x, p.y)).length > 0.2 else Vector((0, 0, -1)), shape=thrown), exp, M['cobalt'], cup)
    mesh_object('CupInside', revolve(CUP_IN, lambda p: in_hint(p) + Vector((0, 0, 0.5)), segments=128, rows=48), exp, M['liner'], cup)
    pts = spaced(lambda t: spline2(CUP_IN, t), 400); r = min(pts, key=lambda p: abs(p.y - CUP_TEA)).x - 0.004
    tea = [(0, CUP_TEA), (r - 0.06, CUP_TEA), (r - 0.02, CUP_TEA + 0.002), (r - 0.005, CUP_TEA + 0.008), (r + 0.002, CUP_TEA + 0.014)]
    mesh_object('CupTea', revolve(tea, lambda p: Vector((0, 0, 1)), segments=96, rows=20), exp, M['tea'], cup)
    empty('CupRim', exp, cup, (0, 0, CUP_RIM), 0.08)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.48, radius2=CUP_R + 0.04, depth=CUP_RIM + 0.06)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, (CUP_RIM + 0.06) / 2))
    hit = mesh_object('HitCup', bm, exp, M['hit'], cup); hit.hide_render = True; hit.display_type = 'WIRE'

STAGES = [stage_body, stage_inside, stage_spout, stage_lid, stage_cup]
def build_all():
    for s in STAGES: s()
    bpy.context.view_layer.update()

# ---- Previews: EEVEE stills from the page's own camera pose, as neutral clay and as painted glaze ---------------------
HOME_YAW = -0.2  # src/lib/rotation.ts
VIEW = Vector((0.12, -1.0, 0.4)).normalized()  # the page's camera direction (src/lib/teapot-scene.ts), Z-up

def _node(m, kind, x, y):
    n = m.node_tree.nodes.new(kind); n.location = (x, y); return n
def clay_material():
    m = bpy.data.materials.get('PreviewClay') or bpy.data.materials.new('PreviewClay'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb('#cfc9bf'), 1); b.inputs['Roughness'].default_value = 0.62; b.inputs['Coat Weight'].default_value = 0
    return m
def painted_material():
    """The reference's glaze as a preview: a sky-blue ground, overlapping deep-cobalt angular planes with torn edges, a
    few dry-brushed lemon slashes, lemon rims, dark iron speckle and a bare speckled foot, under a satin coat."""
    m = bpy.data.materials.get('PreviewPainted')
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new('PreviewPainted'); m.use_nodes = True; t = m.node_tree; L = t.links; x = [-2600]
    def n(kind, **inputs):
        node = t.nodes.new(kind); x[0] += 120; node.location = (x[0], 0)
        for k, v in inputs.items():
            if k == 'op': node.operation = v
            elif hasattr(v, 'bl_idname') or isinstance(v, bpy.types.NodeSocket): L.new(v, node.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else node.inputs[k])
            else: (node.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else node.inputs[k]).default_value = v
        return node
    def mop(op, a, b=0.0, c=None):
        node = n('ShaderNodeMath', op=op)
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if isinstance(v, bpy.types.NodeSocket): L.new(v, node.inputs[i])
            else: node.inputs[i].default_value = v
        return node.outputs[0]
    co = n('ShaderNodeTexCoord').outputs['Object']
    xyz = n('ShaderNodeSeparateXYZ', Vector=co)
    ang = mop('DIVIDE', mop('ARCTAN2', xyz.outputs['X'], mop('MULTIPLY', xyz.outputs['Y'], -1.0)), math.pi)  # -1..1, 0 at the front (-Y)
    z = xyz.outputs['Z']
    rag = mop('MULTIPLY', n('ShaderNodeTexNoise', Vector=co, Scale=22.0, Detail=10.0, Roughness=0.75).outputs['Fac'], 0.11)  # torn edges
    def band(ka, kz, shift, width):  # a diagonal band round the pot: 1 inside
        f = mop('FRACT', mop('ADD', mop('ADD', mop('MULTIPLY', ang, ka), mop('MULTIPLY', z, kz)), mop('ADD', rag, shift)))
        return mop('LESS_THAN', f, width)
    # Each plane is where two bands cross: an angular wedge, a few of them round the pot.
    a = mop('MULTIPLY', band(1.5, 0.7, 0.05, 0.38), band(-2.5, 0.5, 0.2, 0.58))
    b = mop('MULTIPLY', band(-1.5, 0.9, 0.55, 0.32), band(3.5, -0.4, 0.1, 0.62))
    # The front of the belly stays a calm sky-blue field: where the stickers go, framed by the planes.
    front = mop('MULTIPLY', mop('LESS_THAN', mop('ABSOLUTE', ang), 0.17), mop('MULTIPLY', mop('GREATER_THAN', z, 0.32), mop('LESS_THAN', z, 1.4)))
    calm = mop('SUBTRACT', 1.0, front)
    a = mop('MULTIPLY', a, calm); b = mop('MULTIPLY', b, calm)
    both = mop('MULTIPLY', a, b); either = mop('MAXIMUM', a, b)
    slash = mop('MULTIPLY', band(1.0, 2.4, 0.33, 0.06), mop('GREATER_THAN', n('ShaderNodeTexNoise', Vector=co, Scale=0.9).outputs['Fac'], 0.52))
    slash = mop('MULTIPLY', slash, calm)
    dry = mop('GREATER_THAN', n('ShaderNodeTexNoise', Vector=co, Scale=60.0, Detail=4.0).outputs['Fac'], 0.36)
    slash = mop('MULTIPLY', slash, dry)
    speck = mop('LESS_THAN', n('ShaderNodeTexVoronoi', Vector=co, Scale=42.0).outputs['Distance'], 0.11)
    foot = mop('LESS_THAN', z, 0.075)
    def mixc(fac, a, b):
        node = t.nodes.new('ShaderNodeMix'); node.data_type = 'RGBA'; x[0] += 120; node.location = (x[0], -300)
        L.new(fac, node.inputs['Factor'])
        for sock, v in ((node.inputs[6], a), (node.inputs[7], b)):
            if isinstance(v, bpy.types.NodeSocket): L.new(v, sock)
            else: sock.default_value = (*srgb(v), 1)
        return node.outputs[2]
    c = mixc(either, '#5ba6dc', '#1f4fb4')
    c = mixc(both, c, '#14348c')
    c = mixc(slash, c, '#f3db3c')
    c = mixc(speck, c, '#12245e')
    c = mixc(foot, c, '#cfcabe')
    bsdf = next(nd for nd in t.nodes if nd.type == 'BSDF_PRINCIPLED'); L.new(c, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.3; bsdf.inputs['Coat Weight'].default_value = 0.3; bsdf.inputs['Coat Roughness'].default_value = 0.2
    L.new(mop('ADD', mop('MULTIPLY', foot, 0.5), 0.3), bsdf.inputs['Roughness'])  # the bare foot is matte
    return m
def preview_stage(yaw=HOME_YAW, lens=60):
    """Camera, floor and a soft studio, in their own collection (never exported)."""
    pv = collection('TeaWeb Preview')
    cam = bpy.data.objects.get('PreviewCamera') or bpy.data.objects.new('PreviewCamera', bpy.data.cameras.new('PreviewCamera'))
    if cam.name not in pv.objects: pv.objects.link(cam)
    eye = VIEW.copy(); eye.rotate(__import__('mathutils').Matrix.Rotation(-yaw, 3, 'Z'))
    target = Vector((0.75, -0.2, 0.95)); cam.location = target + eye * 14.5
    cam.rotation_euler = (-eye).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lens
    bpy.context.scene.camera = cam
    floor = bpy.data.objects.get('PreviewFloor')
    if not floor:
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30)
        me = bpy.data.meshes.new('PreviewFloor'); bm.to_mesh(me); bm.free(); floor = bpy.data.objects.new('PreviewFloor', me); pv.objects.link(floor)
        fm = principled('PreviewPaper', srgb('#f3f0ea'), 0.9); me.materials.append(fm)
    for name, loc, energy, size, color in (('PreviewKey', (-5, -6, 9), 900, 6, '#fff6ea'), ('PreviewFill', (8, -3, 4), 260, 8, '#eef2ff'), ('PreviewRim', (2, 7, 5), 320, 4, '#dfe8ff')):
        ob = bpy.data.objects.get(name)
        if not ob:
            ob = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA')); pv.objects.link(ob)
        ob.location = loc; ob.rotation_euler = (Vector((0.8, -0.2, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        ob.data.energy = energy; ob.data.size = size; ob.data.color = srgb(color)
    w = bpy.context.scene.world or bpy.data.worlds.new('World'); bpy.context.scene.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs['Color'].default_value = (*srgb('#f3f0ea'), 1); bg.inputs['Strength'].default_value = 0.55
    return cam

GLAZED = ('BodyGlaze', 'Spout', 'SpoutBore', 'SpoutLip', 'LidDome', 'LidKnob', 'CupGlaze')
def render_preview(kind, path, yaw=HOME_YAW, size=(1600, 1000), lid_open=False):
    """kind: 'clay' (every surface one neutral matte clay) or 'glaze' (the painted glaze). Materials are put back after."""
    preview_stage(yaw)
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError as e: print('engine', e)
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path
    try: sc.eevee.use_shadows = True; sc.eevee.taa_render_samples = 64; sc.eevee.use_raytracing = True
    except AttributeError: pass
    swap = {'clay': clay_material(), 'glaze': painted_material()}[kind]
    saved = {}
    for ob in list(bpy.data.collections['TeaWeb Export'].all_objects):  # a list: assigning materials ends a live iteration
        if ob.type != 'MESH': continue
        ob.hide_render = ob.name.startswith('Hit')
        if (kind == 'clay' and not ob.name.endswith('Tea')) or (kind == 'glaze' and ob.name in GLAZED):
            saved[ob.name] = ob.data.materials[0]; ob.data.materials[0] = swap
    if 'BodyGlaze' in saved: set_body_material(swap)
    lid = bpy.data.objects['Lid']; seated = lid.matrix_basis.copy()
    if lid_open:  # the page's open pose (src/lib/lid.ts, t = 1): lifted REST, tipped 58 degrees back over the far edge
        from mathutils import Matrix
        hinge = Vector((0, P['LID_HINGE']['radius'], P['LID_HINGE']['y']))
        lid.matrix_basis = (Matrix.Translation((0, 0, RIM_Y + 0.02)) @ Matrix.Translation(hinge) @ Matrix.Rotation(math.radians(-58), 4, 'X') @ Matrix.Translation(-hinge))
    print('preview', kind, 'swapped', len(saved))
    try: bpy.ops.render.render(write_still=True)
    finally:
        for name, mat in saved.items(): bpy.data.objects[name].data.materials[0] = mat
        if 'BodyGlaze' in saved: set_body_material(saved['BodyGlaze'])
        lid.matrix_basis = seated
    return path

# ---- Checks: the numbers the page depends on ---------------------------------------------------------------------
def measure():
    """Physical sizes in mm, and the clearances the page relies on, read from the evaluated scene."""
    dg = bpy.context.evaluated_depsgraph_get(); mm = lambda v: round(v * 50, 1)
    def bounds(names):
        lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
        for n in names:
            ob = bpy.data.objects[n].evaluated_get(dg)
            for v in ob.to_mesh().vertices:
                w = ob.matrix_world @ v.co; lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
            ob.to_mesh_clear()
        return lo, hi
    pot = [n for n in ('BodyGlaze', 'Spout', 'SpoutLip', 'LidDome', 'LidKnob')]
    lo, hi = bounds(pot); clo, chi = bounds(['CupGlaze'])
    return {'pot_handle_to_spout_mm': mm(hi.x - lo.x), 'pot_to_knob_mm': mm(hi.z), 'belly_mm': mm(2 * max(r for r, _ in BODY)),
            'cup_mm': (mm(chi.x - clo.x), mm(chi.z)), 'spout_tip_above_tea_mm': mm(SPOUT_PATH[-1][1] - TEA_Y)}

def export_glb(path):
    """The page's model, unoptimized: only the 'TeaWeb Export' collection, modifiers applied (the SDF body), positions and
    normals only (no UVs: src/lib/glaze.ts paints from position), Y up. scripts/optimize-teapot.mjs compresses it."""
    exp = bpy.data.collections['TeaWeb Export']
    for ob in exp.all_objects: ob.hide_set(False); ob.hide_viewport = False
    layer = next(l for l in bpy.context.view_layer.layer_collection.children if l.collection == exp)
    bpy.context.view_layer.active_layer_collection = layer
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_active_collection=True, use_visible=False, export_apply=True,
        export_yup=True, export_texcoords=False, export_normals=True, export_tangents=False, export_materials='EXPORT',
        export_cameras=False, export_lights=False, export_animations=False, export_extras=False, export_draco_mesh_compression_enable=False)
    for n in ('HitSpout', 'HitSpoutTip', 'HitCup'): bpy.data.objects[n].hide_set(True)
    return path

if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    if '--build' in args: build_all()
    if '--save' in args: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args[args.index('--save') + 1]))
    if '--export' in args: export_glb(os.path.abspath(args[args.index('--export') + 1]))
    print(json.dumps(measure()))
