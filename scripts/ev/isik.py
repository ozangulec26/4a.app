"""Three.js sahnesini Cycles ile hesaplar: python3 isik.py KLASOR CIKTI.png [batim|gunduz|model] [genişlik] [örnek]   (pip install bpy numpy)"""
import bpy, json, math, sys, numpy as np
from mathutils import Matrix
K, OUT = sys.argv[1], sys.argv[2]; MOD = sys.argv[3] if len(sys.argv) > 3 else 'batim'; W = int(sys.argv[4]) if len(sys.argv) > 4 else 960; N = int(sys.argv[5]) if len(sys.argv) > 5 else 64
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; J = json.load(open(K + '/ev.json')); B = np.fromfile(K + '/ev.bin', dtype=np.float32)
DUSK = MOD == 'batim'; RAW = MOD == 'model'

def mat(name, col, rough=.6, metal=0, spec=.5, noise=None, bump=0, bscale=30, trans=0, emit=None, alpha_leaf=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n = t.nodes; l = t.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if RAW: return m
    if noise or bump:
        c = n.new('ShaderNodeTexCoord')
        if noise:
            q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = noise[0]; q.inputs['Detail'].default_value = 8; q.inputs['Roughness'].default_value = .65; l.new(c.outputs['Object'], q.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*[x * (1 - noise[1]) for x in col], 1); r.color_ramp.elements[1].color = (*[min(1, x * (1 + noise[1])) for x in col], 1); l.new(q.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
        if bump:
            q2 = n.new('ShaderNodeTexNoise'); q2.inputs['Scale'].default_value = bscale; q2.inputs['Detail'].default_value = 6; l.new(c.outputs['Object'], q2.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .01; l.new(q2.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = (*emit[0], 1); b.inputs['Emission Strength'].default_value = emit[1]
    if trans:
        o = n['Material Output']; tr = n.new('ShaderNodeBsdfTranslucent'); mx = n.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; tr.inputs['Color'].default_value = (*[min(1, x * 1.9) for x in col], 1); l.new(b.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs['Surface'])
        if alpha_leaf:
            g = n.new('ShaderNodeObjectInfo'); h = n.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = (*col, 1); p = n.new('ShaderNodeMapRange'); p.inputs['To Min'].default_value = .65; p.inputs['To Max'].default_value = 1.35; l.new(g.outputs['Random'], p.inputs['Value']); l.new(p.outputs[0], h.inputs['Value']); l.new(h.outputs[0], b.inputs['Base Color'])
    return m

def joints(m, w, h, col, dark, gap, axis='XY', off=.5, vary=.12, depth=.6):
    """plak, taş ve lambri: Three.js koordinatına göre derz"""
    if RAW: return m
    t = m.node_tree; n = t.nodes; l = t.links; b = n['Principled BSDF']; c = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); k = n.new('ShaderNodeCombineXYZ'); l.new(c.outputs['Object'], s.inputs[0])
    if axis == 'DUVAR':
        a = n.new('ShaderNodeMath'); a.operation = 'ADD'; l.new(s.outputs['X'], a.inputs[0]); l.new(s.outputs['Y'], a.inputs[1]); l.new(a.outputs[0], k.inputs['X']); l.new(s.outputs['Z'], k.inputs['Y'])
    else: l.new(s.outputs[axis[0]], k.inputs['X']); l.new(s.outputs[axis[1]], k.inputs['Y'])
    r = n.new('ShaderNodeTexBrick'); r.offset = off; r.inputs['Scale'].default_value = 1; r.inputs['Brick Width'].default_value = w; r.inputs['Row Height'].default_value = h; r.inputs['Mortar Size'].default_value = gap; r.inputs['Mortar Smooth'].default_value = .3; r.inputs['Color1'].default_value = (*[x * (1 - vary) for x in col], 1); r.inputs['Color2'].default_value = (*[min(1, x * (1 + vary)) for x in col], 1); r.inputs['Mortar'].default_value = (*dark, 1); l.new(k.outputs[0], r.inputs['Vector'])
    q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 9; q.inputs['Detail'].default_value = 9; q.inputs['Roughness'].default_value = .7; l.new(c.outputs['Object'], q.inputs['Vector']); mx = n.new('ShaderNodeMixRGB'); mx.blend_type = 'OVERLAY'; mx.inputs[0].default_value = .45; l.new(r.outputs['Color'], mx.inputs[1]); l.new(q.outputs['Fac'], mx.inputs[2]); l.new(mx.outputs[0], b.inputs['Base Color'])
    u = n.new('ShaderNodeBump'); u.invert = True; u.inputs['Strength'].default_value = depth; u.inputs['Distance'].default_value = .012; l.new(r.outputs['Fac'], u.inputs['Height']); u2 = n.new('ShaderNodeBump'); u2.inputs['Strength'].default_value = .25; u2.inputs['Distance'].default_value = .01; l.new(q.outputs['Fac'], u2.inputs['Height']); l.new(u.outputs['Normal'], u2.inputs['Normal']); l.new(u2.outputs['Normal'], b.inputs['Normal']); return m

def wood(m, col, axis, vary=.35, plank=None):
    if RAW: return m
    t = m.node_tree; n = t.nodes; l = t.links; b = n['Principled BSDF']; c = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = {'X': (.6, 14, 14), 'Y': (14, .6, 14), 'Z': (14, 14, .6)}[axis]; l.new(c.outputs['Object'], p.inputs[0]); q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 2.2; q.inputs['Detail'].default_value = 10; q.inputs['Roughness'].default_value = .7; q.inputs['Distortion'].default_value = .6; l.new(p.outputs[0], q.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (*[x * (1 - vary) for x in col], 1); r.color_ramp.elements[1].color = (*[min(1, x * (1 + vary)) for x in col], 1); l.new(q.outputs['Fac'], r.inputs[0]); src = r.outputs[0]
    if plank:
        s = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Object'], s.inputs[0]); k = n.new('ShaderNodeCombineXYZ'); l.new(s.outputs[axis], k.inputs['X']); l.new(s.outputs['Y' if axis == 'X' else 'X'], k.inputs['Y']); br = n.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 2.1; br.inputs['Row Height'].default_value = plank; br.inputs['Mortar Size'].default_value = .0025; br.inputs['Color1'].default_value = (.75, .75, .75, 1); br.inputs['Color2'].default_value = (1.15, 1.1, 1.05, 1); br.inputs['Mortar'].default_value = (.08, .07, .06, 1); l.new(k.outputs[0], br.inputs['Vector']); mx = n.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; l.new(src, mx.inputs[1]); l.new(br.outputs['Color'], mx.inputs[2]); src = mx.outputs[0]
    l.new(src, b.inputs['Base Color']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .18; u.inputs['Distance'].default_value = .006; l.new(q.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal']); return m

WARM = (1, .56, .24); on = 1.5 if DUSK else .25
MT = {
 'taszemin': joints(mat('taszemin', (.36, .33, .29), .42), 1.2, .6, (.36, .33, .29), (.12, .11, .1), .004, vary=.09, depth=.35), 'bordur': mat('bordur', (.42, .39, .35), .5, noise=(6, .15), bump=.15), 'havuz': joints(mat('havuz', (.05, .2, .22), .3), .05, .05, (.045, .2, .23), (.1, .2, .2), .002, off=0, vary=.25, depth=.1),
 'cim': mat('cim', (.05, .085, .022), .95, noise=(.8, .35)), 'beton': mat('beton', (.45, .44, .42), .7, noise=(3, .12), bump=.15), 'parke': wood(mat('parke', (.34, .2, .11), .32), (.34, .2, .11), 'X', .25, .16),
 'tas': joints(mat('tas', (.33, .28, .23), .85), .52, .13, (.33, .28, .23), (.07, .06, .05), .006, 'DUVAR', vary=.33, depth=1), 'siva': mat('siva', (.8, .77, .72), .85, noise=(1.4, .035), bump=.12, bscale=90), 'ahsap': wood(mat('ahsap', (.3, .15, .07), .45), (.3, .15, .07), 'X', .35, .14), 'ahsapdik': wood(mat('ahsapdik', (.31, .16, .075), .5), (.31, .16, .075), 'Z', .4),
 'metal': mat('metal', (.025, .025, .027), .38, .6), 'tavan': mat('tavan', (.82, .79, .74), .9), 'perde': mat('perde', (.85, .8, .72), .9, trans=.55), 'kumas': mat('kumas', (.5, .45, .39), .95, noise=(60, .1), bump=.3, bscale=220), 'kumas2': mat('kumas2', (.2, .17, .15), .95, bump=.3, bscale=220), 'minder': mat('minder', (.42, .16, .07), .95, bump=.3, bscale=200), 'beyazkumas': mat('beyazkumas', (.8, .77, .71), .95, bump=.25, bscale=160),
 'hali': mat('hali', (.48, .42, .35), 1, noise=(25, .2), bump=.5, bscale=140), 'seramik': mat('seramik', (.6, .55, .48), .3), 'siyah': mat('siyah', (.015, .015, .015), .4), 'beyaz': mat('beyaz', (.75, .72, .67), .5), 'tezgah': mat('tezgah', (.62, .59, .54), .15, noise=(3, .25)), 'saksi': mat('saksi', (.23, .22, .21), .8, noise=(5, .15), bump=.25),
 'kitap1': mat('kitap1', (.45, .4, .32), .8), 'kitap2': mat('kitap2', (.12, .16, .2), .8), 'kitap3': mat('kitap3', (.35, .12, .07), .8), 'tablo': mat('tablo', (.5, .32, .2), .8, noise=(1.7, .8)), 'tablo2': mat('tablo2', (.24, .3, .34), .8, noise=(1.2, .8)), 'yaprakic': mat('yaprakic', (.1, .16, .06), .6, trans=.3),
 'abajur': mat('abajur', (.9, .75, .55), .9, emit=(WARM, 9 * on)), 'sarkit': mat('sarkit', (.02, .02, .02), .35, .5), 'ampul': mat('ampul', (1, .8, .6), .5, emit=(WARM, 90 * on)), 'kure': mat('kure', (1, .9, .8), .5, emit=(WARM, 14 * on)),
 'kabuk': mat('kabuk', (.11, .085, .065), .95, noise=(8, .4), bump=.8, bscale=25), 'zeytin': mat('zeytin', (.15, .18, .1), .55, trans=.3, alpha_leaf=True), 'yaprakA': mat('yaprakA', (.075, .13, .03), .5, trans=.45, alpha_leaf=True), 'yaprakB': mat('yaprakB', (.1, .135, .035), .5, trans=.45, alpha_leaf=True), 'servi': mat('servi', (.035, .065, .025), .7, trans=.25), 'susotu': mat('susotu', (.32, .27, .13), .7, trans=.45, alpha_leaf=True), 'cali': mat('cali', (.07, .11, .04), .6, trans=.35, alpha_leaf=True), 'cimot': mat('cimot', (.085, .15, .03), .55, trans=.4, alpha_leaf=True),
}
def glass(name, tint, rough=0, thin=True, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n = t.nodes; l = t.links; o = n['Material Output']; n.remove(n['Principled BSDF']); g = n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = rough; tr = n.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (*tint, 1); f = n.new('ShaderNodeFresnel'); f.inputs['IOR'].default_value = 1.62; mx = n.new('ShaderNodeMixShader'); l.new(f.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(g.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs['Surface'])
    if bump:
        c = n.new('ShaderNodeTexCoord'); q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = bump[0]; q.inputs['Detail'].default_value = bump[2]; l.new(c.outputs['Object'], q.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump[1]; u.inputs['Distance'].default_value = .02; l.new(q.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], g.inputs['Normal']); l.new(u.outputs['Normal'], f.inputs['Normal'])
    return m
MT['cam'] = glass('cam', (.93, .96, .95), bump=(.7, .025, 1)); MT['korkuluk'] = glass('korkuluk', (.9, .96, .94)); MT['su'] = glass('su', (.62, .86, .88), .0, bump=(2.6, .22, 3))
if RAW:
    for k, c in {'cim': (.12, .62, .06), 'cimot': (.12, .62, .06), 'su': (.35, .6, .75), 'cam': (.55, .62, .66), 'korkuluk': (.55, .75, .85), 'taszemin': (.4, .38, .36)}.items(): MT[k] = mat(k + 'r', c, 1, spec=0)

def mesh(name, r, m):
    v = B[r[0]:r[0] + r[1]].reshape(-1, 3); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); q = len(v); me = bpy.data.meshes.new(name); me.vertices.add(q); me.vertices.foreach_set('co', v.ravel()); me.loops.add(q); me.loops.foreach_set('vertex_index', np.arange(q, dtype=np.int32)); me.polygons.add(q // 3); me.polygons.foreach_set('loop_start', np.arange(0, q, 3, dtype=np.int32)); me.update(); me.materials.append(m); return me
def obj(name, me, M=None): o = bpy.data.objects.new(name, me); S.collection.objects.link(o); o.matrix_world = M or Matrix(); return o
for k, r in J['parts'].items():
    me = mesh(k, r, MT[k]); o = obj(k, me)
    if k in ('saksi', 'kure', 'seramik', 'abajur', 'sarkit', 'ampul', 'kumas', 'kumas2', 'minder', 'beyazkumas', 'perde', 'cim'):
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.7) if hasattr(me, 'set_sharp_from_angle') else None
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()
for k, p in J['protos'].items():
    if RAW and k in ('cimparca',): continue
    ms = [mesh(k + str(i), r, MT[m]) for i, (r, m) in enumerate(zip(p['gs'], p['mats']))]
    for a in p['at']:
        M = Matrix([a[i::4] for i in range(4)]); M = C @ M @ Ci
        for me in ms: obj(k, me, M)

# uzak tepeler
if not RAW:
    for d, h, c, sd in ((170, 15, (.035, .045, .03), 1), (330, 34, (.05, .055, .055), 2), (620, 62, (.09, .08, .09), 3)):
        n = 160; xs = np.linspace(-d * 1.6, d * 1.6, n); rs = np.random.RandomState(sd); y = sum(np.sin(xs / d * f + rs.rand() * 6) / f ** .9 for f in (1.3, 2.7, 5.1, 9.7, 21, 47)); y = (y - y.min()) / (y.max() - y.min()) * h * .75 + h * .35; vs = [(x, d, -4) for x in xs] + [(x, d + 30, z) for x, z in zip(xs, y)]; me = bpy.data.meshes.new('tepe'); me.from_pydata(vs, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]); m = bpy.data.materials.new('tepe'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; hz = {170: .035, 330: .1, 620: .2}[d]; b.inputs['Emission Color'].default_value = (1, .55, .38, 1) if DUSK else (.6, .75, 1, 1); b.inputs['Emission Strength'].default_value = hz * (1 if DUSK else 1.6); me.materials.append(m); obj('tepe', me)

# gökyüzü
w = bpy.data.worlds.new('g'); S.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; bg = n['Background']
if RAW: bg.inputs[0].default_value = (.78, .84, .9, 1); bg.inputs[1].default_value = .85
else:
    k = n.new('ShaderNodeTexSky'); k.sky_type = 'MULTIPLE_SCATTERING'; k.sun_elevation = math.radians(1.6 if DUSK else 34); k.sun_rotation = math.radians(38 if DUSK else -128); k.sun_size = math.radians(.6); k.sun_intensity = .55 if DUSK else .75; k.altitude = 50
    c = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Generated'], s.inputs[0]); z = n.new('ShaderNodeMath'); z.operation = 'ADD'; z.inputs[1].default_value = .12; l.new(s.outputs['Z'], z.inputs[0]); v = n.new('ShaderNodeVectorMath'); v.operation = 'DIVIDE'; l.new(c.outputs['Generated'], v.inputs[0]); cc = n.new('ShaderNodeCombineXYZ'); [l.new(z.outputs[0], cc.inputs[i]) for i in range(3)]; l.new(cc.outputs[0], v.inputs[1]); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.5, 0); mp.inputs['Rotation'].default_value = (0, 0, .5); mp.inputs['Location'].default_value = (3.1, 1.7, 0); l.new(v.outputs[0], mp.inputs[0])
    q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 1.15; q.inputs['Detail'].default_value = 12; q.inputs['Roughness'].default_value = .58; q.inputs['Distortion'].default_value = .35; l.new(mp.outputs[0], q.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .5; r.color_ramp.elements[1].position = .78; r.color_ramp.elements[1].color = (.75, .75, .75, 1); l.new(q.outputs['Fac'], r.inputs[0]); fade = n.new('ShaderNodeMapRange'); fade.inputs['From Min'].default_value = .0; fade.inputs['From Max'].default_value = .1; l.new(s.outputs['Z'], fade.inputs['Value']); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(r.outputs[0], mu.inputs[0]); l.new(fade.outputs[0], mu.inputs[1])
    cl = n.new('ShaderNodeValToRGB'); cl.color_ramp.elements[0].position = .02; cl.color_ramp.elements[1].position = .5; cl.color_ramp.elements[0].color = (1.5, .5, .2, 1) if DUSK else (1, 1, 1, 1); cl.color_ramp.elements[1].color = (.5, .24, .3, 1) if DUSK else (.95, .97, 1, 1); l.new(s.outputs['Z'], cl.inputs[0]); vb = n.new('ShaderNodeVectorMath'); vb.operation = 'SCALE'; vb.inputs[3].default_value = CLOUD = 1.0 if DUSK else 5; l.new(cl.outputs[0], vb.inputs[0]); mx = n.new('ShaderNodeMixRGB'); l.new(mu.outputs[0], mx.inputs[0]); l.new(k.outputs[0], mx.inputs[1]); l.new(vb.outputs[0], mx.inputs[2]); hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 1.6 if DUSK else 1.1; l.new(mx.outputs[0], hs.inputs['Color']); l.new(hs.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0 if DUSK else .22
    if DUSK: lp = n.new('ShaderNodeLightPath'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = .34; l.new(lp.outputs['Is Camera Ray'], mr.inputs['Value']); l.new(mr.outputs[0], bg.inputs[1])  # fotoğrafçının gökyüzü filtresi
if RAW: d = bpy.data.lights.new('s', 'SUN'); d.energy = 2.4; d.angle = 0; o = obj('s', d); o.rotation_euler = (math.radians(48), 0, math.radians(-38))

# iç ve dış aydınlatma
def area(x, y, z, sx, sz, e, col=(1, .6, .3)): d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sz; d.energy = e * on; d.color = col; o = obj('a', d); o.location = (x, -z, y); o.visible_camera = False; o.visible_glossy = False
def spot(x, y, z, e, ang=75, up=False): d = bpy.data.lights.new('p', 'SPOT'); d.energy = e * on; d.color = (1, .62, .33); d.spot_size = math.radians(ang); d.spot_blend = .8; d.shadow_soft_size = .03; o = obj('p', d); o.location = (x, -z, y); o.rotation_euler = (math.pi if up else 0, 0, 0)
if not RAW:
    area(-4.2, 2.95, -2.6, 3.4, 4, 75); area(.8, 2.95, -1.8, 3, 4, 45); area(3.4, 2.95, -4.4, 5, 1.6, 65); area(3.4, 1.58, -5.6, 6, .1, 14); area(.2, 6.4, -3, 3.4, 4, 48); area(4.7, 6.4, -2.8, 3, 4, 42)
    for x in (-6.6, -5, -3.4, -1.5, .5, 2.5, 4.2, 6.2, 8.4): spot(x, 3.0, 3.0, 16)
    for x in (-1.2, .8, 2.8, 4.8): spot(x, 6.45, 3.0, 13)
    for z in (-4, -1.5): spot(8.5, 3.0, z, 18)
    for x, z in ((-10.2, 1.9), (13.6, -1.2), (12.2, -5)): spot(x, .05, z, 26, 85, True)
    for x in (-5.5, -1, 3.5): d = bpy.data.lights.new('h', 'AREA'); d.size = .3; d.energy = 26 * on; d.color = (.55, .9, 1); o = obj('h', d); o.location = (x, -(6.62), -.7); o.rotation_euler = (math.radians(-90), 0, 0); o.visible_glossy = False

# kamera
cd = bpy.data.cameras.new('c'); co = obj('c', cd); S.camera = co; co.location = (-10.6, -17.6, 1.55); tx, ty = 1.6, .3; co.rotation_euler = (math.radians(90), 0, math.atan2(-(tx - co.location.x), ty - co.location.y)); cd.lens = 29; cd.sensor_width = 36; cd.shift_y = .085; cd.clip_end = 3000
S.render.resolution_x = W; S.render.resolution_y = int(W * 820 / 1600); S.render.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = N; y.use_adaptive_sampling = True; y.adaptive_threshold = .015; y.use_denoising = True; y.max_bounces = 10; y.transparent_max_bounces = 24; y.sample_clamp_indirect = 6; y.caustics_reflective = False; y.caustics_refractive = False
S.view_settings.view_transform = 'Standard' if RAW else 'AgX'
try: S.view_settings.look = 'AgX - Medium High Contrast' if not RAW else 'None'
except Exception as e: print('look', e)
S.view_settings.exposure = float(sys.argv[6]) if len(sys.argv) > 6 else (0 if RAW else .9 if DUSK else 0); S.render.filepath = OUT; S.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
