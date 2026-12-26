from mathutils.bvhtree import BVHTree
"""NEON GRID 2.0 角色工具：布料、硬表面零件、寫實材質、烘焙、輸出。
座標：面朝 -Y、上 +Z、角色左側 +X（骨頭 *_l）。單位公尺。
零件都丟進 Rig.add(...)；cloth=True 的會另外做高模烘皺褶。
"""
import math, os, random
import bmesh, bpy
from mathutils import Matrix, Vector, noise, Euler

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out")
UAL = r"C:\esp\neon-grid-tpc\blender\src\ual.glb"
KEEP = ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Sprint_Loop", "Jump_Loop", "Pistol_Idle_Loop", "Pistol_Shoot", "Pistol_Reload", "Hit_Chest", "Death01", "Roll", "Interact"]
cl = lambda v, a=0., b=1.: max(a, min(b, v))
def sm(a, b, v): t = cl((v - a) / (b - a)) if a != b else float(v > a); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ 幾何
def _new(): return bmesh.new()
def _xf(bm, vs, m): bmesh.ops.transform(bm, matrix=m, verts=vs)
def M(loc=(0, 0, 0), rot=(0, 0, 0)): return Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()

def box(bm, c, s, rot=(0, 0, 0), bv=.004, seg=2, taper=(1, 1), shear=(0, 0)):
    """倒角方塊；taper = 頂面縮放，shear = 頂面位移"""
    r = bmesh.ops.create_cube(bm, size=1)["verts"]
    for v in r:
        t = v.co.z + .5; v.co.x = v.co.x * s[0] * (1 + (taper[0] - 1) * t) + shear[0] * t; v.co.y = v.co.y * s[1] * (1 + (taper[1] - 1) * t) + shear[1] * t; v.co.z *= s[2]
    if bv:
        e = list({e for v in r for e in v.link_edges}); q = bmesh.ops.bevel(bm, geom=e, offset=min(bv, min(s) * .45), segments=seg, profile=.5, affect="EDGES", clamp_overlap=True); r = list({v for f in q["faces"] for v in f.verts} | {v for v in r if v.is_valid})
    _xf(bm, r, M(c, rot)); return r

def rod(bm, a, b, r0, r1=None, n=14, bv=0., cap=True):
    a, b = Vector(a), Vector(b); d = b - a; r1 = r0 if r1 is None else r1
    m = Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    q = bmesh.ops.create_cone(bm, cap_ends=cap, segments=n, radius1=r0, radius2=r1, depth=d.length)["verts"]
    if bv:
        e = [e for e in {e for v in q for e in v.link_edges} if len(e.link_faces) == 2 and any(len(f.verts) > 4 for f in e.link_faces)]
        k = bmesh.ops.bevel(bm, geom=e, offset=bv, segments=2, profile=.5, affect="EDGES", clamp_overlap=True); q = list({v for f in k["faces"] for v in f.verts} | {v for v in q if v.is_valid})
    _xf(bm, q, m); return q

def ring(bm, c, axis, R, r, n=20, k=8):
    m = Matrix.Translation(c) @ Vector(axis).to_track_quat("Z", "Y").to_matrix().to_4x4(); g = []
    for i in range(n):
        a = i / n * math.tau; g.append([bm.verts.new(m @ Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))) for b in (j / k * math.tau for j in range(k))])
    for i in range(n):
        for j in range(k): bm.faces.new((g[i][j], g[(i + 1) % n][j], g[(i + 1) % n][(j + 1) % k], g[i][(j + 1) % k]))

def cable(bm, pts, r, k=7, steps=7):
    """沿控制點的平滑纜線（Catmull-Rom）"""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; L = []
    for i in range(1, len(P) - 2):
        for s in range(steps):
            t = s / steps; a, b, c, d = P[i - 1:i + 3]; L.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    L.append(P[-2]); n = (L[1] - L[0]).normalized().orthogonal().normalized(); R = []
    for i, p in enumerate(L):
        t = (L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]).normalized(); n = (n - t * n.dot(t)).normalized(); b = t.cross(n); R.append([bm.verts.new(p + r * (math.cos(j / k * math.tau) * n + math.sin(j / k * math.tau) * b)) for j in range(k)])
    for q, w in zip(R, R[1:]):
        for j in range(k): bm.faces.new((q[j], q[(j + 1) % k], w[(j + 1) % k], w[j]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])

def shell(bm, c, r, lon, lat, th=.008, e=(1., 1.), nu=12, nv=8, rot=(0, 0, 0), bv=.0025, warp=None):
    """超橢球面片加厚：lon 0 = 正前方(-Y)、正值往角色左(+X)；lat 上下。e<1 較方、>1 較尖。甲片、頭盔、兜帽都用它"""
    pw = lambda v, p: math.copysign(abs(v) ** p, v); full = abs(lon[1] - lon[0]) >= 359.9; m = M(c, rot)
    def P(u, v, d):
        a, b = math.radians(u), math.radians(v); q = Vector((pw(math.sin(a), e[0]) * pw(math.cos(b), e[1]) * (r[0] + d), -pw(math.cos(a), e[0]) * pw(math.cos(b), e[1]) * (r[1] + d), pw(math.sin(b), e[1]) * (r[2] + d)))
        return m @ (warp(q) if warp else q)
    G = []
    for d in (th, 0.):
        g = [[bm.verts.new(P(lon[0] + (lon[1] - lon[0]) * i / nu, lat[0] + (lat[1] - lat[0]) * j / nv, d)) for j in range(nv + 1)] for i in range(nu if full else nu + 1)]; G.append(g)
    N = len(G[0]); I = range(nu); w = lambda i: i % N
    for i in I:
        for j in range(nv):
            bm.faces.new((G[0][i][j], G[0][w(i + 1)][j], G[0][w(i + 1)][j + 1], G[0][i][j + 1])); bm.faces.new((G[1][i][j], G[1][i][j + 1], G[1][w(i + 1)][j + 1], G[1][w(i + 1)][j]))
        for j in (0, nv): q = (G[0][i][j], G[1][i][j], G[1][w(i + 1)][j], G[0][w(i + 1)][j]); bm.faces.new(q if j == 0 else q[::-1])
    if not full:
        for i in (0, nu):
            for j in range(nv): q = (G[0][i][j], G[0][i][j + 1], G[1][i][j + 1], G[1][i][j]); bm.faces.new(q if i == 0 else q[::-1])
    vs = {v for g in G for r_ in g for v in r_}
    bmesh.ops.remove_doubles(bm, verts=list(vs), dist=1e-5)
    if bv:
        ed = [x for x in bm.edges if x.is_valid and len(x.link_faces) == 2 and x.calc_face_angle(0) > .9 and all(v in vs for v in x.verts)]
        if ed: bmesh.ops.bevel(bm, geom=ed, offset=bv, segments=1, profile=.5, affect="EDGES", clamp_overlap=True)

def tube(bm, prof, n=24, close=(True, True), split=None):
    """一圈圈截面連成的筒：prof = [(中心, (rx, ry), 指數)]，用在大衣下擺、褲管套、頸圈。split=(起角,迄角) 留開口"""
    rows = []; pw = lambda v, p: math.copysign(abs(v) ** p, v); a0, a1 = (0, 360) if not split else (split[1], split[0] + 360); k = n if not split else n + 1
    for c, r, e in prof: rows.append([bm.verts.new((c[0] + pw(math.sin(a), e) * r[0], c[1] - pw(math.cos(a), e) * r[1], c[2])) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(k))])
    for q, w in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % len(q); bm.faces.new((q[i], q[j], w[j], w[i]))
    return rows

# ------------------------------------------------------------------ 材質（Cycles 節點，最後烘成貼圖）
class Mats:
    """每種材質都給出 顏色 / 粗糙 / 金屬 / 凹凸，烘焙時輪流接到發光輸出"""
    def __init__(self): self.d = {}
    def make(self, name, col, rough=.7, metal=0., kind="cloth", col2=None, wear=0., dirt=.35, wcol=(.45, .46, .47)):
        if name in self.d: return self.d[name]["m"]
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t, **k: self._n(nt, t, k); L = nt.links.new
        tc = N("ShaderNodeTexCoord"); O = tc.outputs["Object"]
        def nz(sc, det=6., ro=.6, st=(1, 1, 1)): mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = st; L(O, mp.inputs[0]); t = N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = sc; t.inputs["Detail"].default_value = det; t.inputs["Roughness"].default_value = ro; L(mp.outputs[0], t.inputs["Vector"]); return t.outputs["Fac"] if "Fac" in t.outputs else t.outputs[0]
        def rmp(x, a, b, lo=0., hi=1.): t = N("ShaderNodeMapRange"); t.interpolation_type = "SMOOTHSTEP"; L(x, t.inputs[0]); [setattr(t.inputs[i + 1], "default_value", v) for i, v in enumerate((a, b, lo, hi))]; return t.outputs[0]
        def mth(op, a, b=None): t = N("ShaderNodeMath"); t.operation = op; [(L(v, t.inputs[i]) if hasattr(v, "is_output") else setattr(t.inputs[i], "default_value", v)) for i, v in enumerate((a, b)) if v is not None]; return t.outputs[0]
        def mix(f, a, b): t = N("ShaderNodeMix"); t.data_type = "RGBA"; S = [s for s in t.inputs if s.type == "RGBA"]; L(f, t.inputs[0]) if hasattr(f, "is_output") else setattr(t.inputs[0], "default_value", f); [(L(v, s) if hasattr(v, "is_output") else setattr(s, "default_value", (*v, 1))) for v, s in zip((a, b), S)]; return next(o for o in t.outputs if o.type == "RGBA")
        def mf(f, a, b): return mth("ADD", mth("MULTIPLY", mth("SUBTRACT", 1., f), a), mth("MULTIPLY", f, b))
        big, mid, fine = nz(3.5), nz(22.), nz(160., 3.); R, Mt = rough, metal
        if kind in ("cloth", "nylon", "knit"):
            sc = {"cloth": 420., "nylon": 260., "knit": 330.}[kind]; w = []
            for d in ("X", "Z"): t = N("ShaderNodeTexWave"); t.bands_direction = d; t.inputs["Scale"].default_value = sc / 6.283 * .5; t.inputs["Distortion"].default_value = .4; L(O, t.inputs["Vector"]); w.append(t.outputs["Fac"] if "Fac" in t.outputs else t.outputs[1])
            weave = mth("MULTIPLY", w[0], w[1]); c = mix(rmp(big, .35, .7), col, col2 or [v * .72 for v in col]); c = mix(rmp(mid, .5, .8, 0, .3), c, [min(1, v * 1.5 + .015) for v in col]); h = mth("ADD", mth("MULTIPLY", weave, .35), mth("MULTIPLY", fine, .5)); bump = (.0009, h); R = mf(rmp(mid, .4, .7), rough, rough * .88)
        elif kind == "leather":
            v = N("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = 330; L(O, v.inputs["Vector"]); cr = rmp(v.outputs[0], 0., .12); c = mix(rmp(mid, .35, .7), col, col2 or [v * .6 for v in col]); h = mth("ADD", mth("MULTIPLY", cr, .22), mth("MULTIPLY", mid, .6)); bump = (.0008, h); R = mf(rmp(big, .4, .65), rough, rough * .7)
        elif kind == "vinyl":   # 防水亮面布：平滑、帶細碎折光與水痕
            c = mix(rmp(big, .35, .68), col, col2 or [v * .6 for v in col]); h = mth("ADD", mth("MULTIPLY", nz(48., 3.), .8), mth("MULTIPLY", fine, .06)); bump = (.0016, h); R = mf(rmp(nz(14., 4., .65, (3, 3, .5)), .45, .62), rough, min(1, rough * 1.8))
        elif kind == "rubber": c = mix(rmp(mid, .4, .7), col, [v * 1.4 + .01 for v in col]); bump = (.0005, fine)
        else:   # 漆面 / 金屬：邊緣磨損、刮痕
            sc1 = nz(9., 4., .7, (1, 1, 14)); sc2 = nz(11., 4., .7, (14, 2, 1)); scr = mth("MAXIMUM", rmp(sc1, .66, .70), rmp(sc2, .67, .71)); c = mix(rmp(big, .3, .7), col, col2 or [v * .8 for v in col])
            geo = N("ShaderNodeNewGeometry"); bv = N("ShaderNodeBevel"); bv.samples = 6; bv.inputs[0].default_value = .0035; dt = N("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; L(bv.outputs[0], dt.inputs[0]); L(geo.outputs["Normal"], dt.inputs[1])   # 倒角後的法線跟原本差越多＝越靠近稜邊
            edge = mth("MULTIPLY", rmp(mth("SUBTRACT", 1., dt.outputs["Value"]), .01, .07), rmp(mid, .38, .56)); w = mth("MINIMUM", mth("MULTIPLY", mth("MAXIMUM", edge, mth("MULTIPLY", scr, .55)), wear), 1.)
            c = mix(w, c, wcol); R = mf(w, mf(rmp(mid, .35, .7), rough, min(1, rough * 1.3)), .32); Mt = mf(w, metal, .95); bump = (.0006, mth("SUBTRACT", mth("MULTIPLY", fine, .25), mth("MULTIPLY", w, .5)))
        if dirt:   # 髒污：凹處與下半身比較多
            ao = N("ShaderNodeAmbientOcclusion"); ao.samples = 6; ao.inputs["Distance"].default_value = .05; sep = N("ShaderNodeSeparateXYZ"); L(O, sep.inputs[0]); low = rmp(sep.outputs[2], .55, .0, 0, .55); dm = mth("MULTIPLY", mth("MINIMUM", mth("ADD", mth("SUBTRACT", 1., ao.outputs["AO"]), low), 1.), mth("MULTIPLY", rmp(mid, .3, .65), dirt)); c = mix(dm, c, (.075, .062, .05)); R = mf(dm, R, .88) if hasattr(R, "is_output") else mth("ADD", R, mth("MULTIPLY", dm, .15))
        b = N("ShaderNodeBsdfPrincipled"); o = N("ShaderNodeOutputMaterial"); bp = N("ShaderNodeBump"); bp.inputs["Distance"].default_value = bump[0]; bp.inputs["Strength"].default_value = 1.; L(bump[1], bp.inputs["Height"]); L(bp.outputs[0], b.inputs["Normal"])
        put = lambda v, s: L(v, s) if hasattr(v, "is_output") else setattr(s, "default_value", v)
        L(c, b.inputs["Base Color"]) if hasattr(c, "is_output") else None; put(R, b.inputs["Roughness"]); put(Mt, b.inputs["Metallic"]); L(b.outputs[0], o.inputs[0])
        cmb = N("ShaderNodeCombineColor"); cmb.inputs[0].default_value = 1; put(R, cmb.inputs[1]); put(Mt, cmb.inputs[2]); em = N("ShaderNodeEmission"); self.d[name] = dict(m=m, c=c, orm=cmb.outputs[0], em=em, b=b, o=o); return m
    def _n(self, nt, t, k): n = nt.nodes.new(t); [setattr(n, a, v) for a, v in k.items()]; return n
    def mode(self, w):
        for q in self.d.values():
            L = q["m"].node_tree.links.new
            if w == "bsdf": L(q["b"].outputs[0], q["o"].inputs[0])
            else: L(q["c"] if w == "color" else q["orm"], q["em"].inputs[0]); L(q["em"].outputs[0], q["o"].inputs[0])
    def glow(self, col): m = bpy.data.materials.get("Glow") or bpy.data.materials.new("Glow"); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = 4; return m

# ------------------------------------------------------------------ 角色
class Rig:
    def __init__(self, seed=1):
        bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(seed); self.seed = seed; bpy.ops.import_scene.gltf(filepath=UAL)
        self.arm = bpy.data.objects["Armature"]; self.man = bpy.data.objects["Mannequin"]; bpy.data.objects.remove(bpy.data.objects["Icosphere"], do_unlink=True)
        for a in list(bpy.data.actions):
            if a.name not in KEEP: bpy.data.actions.remove(a)
        if self.arm.animation_data: self.arm.animation_data.action = None
        self.arm.data.pose_position = "REST"; bpy.context.view_layer.update(); self.B = {b.name: (self.arm.matrix_world @ b.head_local, self.arm.matrix_world @ b.tail_local) for b in self.arm.data.bones}
        self.mt = Mats(); self.parts = []; self.body = self._body(); self.toe = min(v.co.y for v in self.body.vertices if v.co.z < .1)
    def _body(self):
        """把假人的關節縫填平，變成連續的人體表面（布料的底）"""
        o = self.man.copy(); o.data = self.man.data.copy(); o.modifiers.clear(); o.parent = None; bpy.context.scene.collection.objects.link(o); o.matrix_world = self.man.matrix_world.copy(); bpy.context.view_layer.objects.active = o
        r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = .0085; s = o.modifiers.new("s", "CORRECTIVE_SMOOTH") if 0 else o.modifiers.new("s", "SMOOTH"); s.factor = .5; s.iterations = 9
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); bpy.data.objects.remove(o, do_unlink=True); return me
    def add(self, name, mat, fn, bone="auto", glow=False, smooth=40, tint=False):
        """fn(bm) 建零件；bone = 單一骨頭、或 'auto'（從人體表面取蒙皮）、或函式 v -> {骨頭: 權重}"""
        bm = _new(); fn(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); self._obj(name, me, mat, bone, glow, smooth)
    def _obj(self, name, me, mat, bone, glow=False, smooth=40, high=None):
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.clear(); me.materials.append(mat); me.shade_smooth()
        if smooth: me.set_sharp_from_angle(angle=math.radians(smooth))
        self.parts.append(dict(o=o, bone=bone, glow=glow, high=high)); return o
    def cloth(self, name, mat, cuts, keep, off, fold=.006, folds=None, loose=None, tris=3500, fine=.0022, freq=1., bone="auto", edit=None, lip=True, glow=False):
        """從人體表面長出衣服。cuts = 裁切平面 [(點, 法線)]（法線側保留）；keep(p) 決定保留哪些面；off 離身體距離；
        folds(p) = 皺褶強度倍率；loose(p) = 額外鬆份向量或純量"""
        bm = _new(); bm.from_mesh(self.body)
        for c, n in cuts: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=c, plane_no=n, clear_inner=False, clear_outer=False)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context="FACES")
        # 只留最大的一到兩塊，去掉零碎
        seen, isl = set(), []
        for f in bm.faces:
            if f in seen: continue
            st, g = [f], []; seen.add(f)
            while st: q = st.pop(); g.append(q); [(seen.add(k), st.append(k)) for e in q.edges for k in e.link_faces if k not in seen]
            isl.append(g)
        mx = max(map(len, isl)); bmesh.ops.delete(bm, geom=[f for g in isl if len(g) < mx * .2 for f in g], context="FACES")
        bm.normal_update(); nr = {v: v.normal.copy() for v in bm.verts}; leg = {v: math.copysign(1, v.co.x) for v in bm.verts if v.co.z < .82 and abs(v.co.x) < .3}
        for v in bm.verts: k = loose(v.co) if loose else 0; v.co += nr[v] * (off + (k if isinstance(k, (int, float)) else 0)) + (k if isinstance(k, Vector) else Vector())
        for _ in range(5): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        if edit: edit(bm)
        def apart():   # 左右腿的布不要越過中線
            for v, s in leg.items():
                if v.is_valid and v.co.x * s < .003: v.co.x = s * .003
        apart(); bm.normal_update(); rx = self.seed * 7.3
        def ridge(p, st, k): n = noise.noise(Vector((p.x * st[0] + rx, p.y * st[1], p.z * st[2])) * k); return (1 - min(1, abs(n) * 3.2)) ** 2
        def disp(p, f, big):
            limb = abs(p.x) > .2 and p.z > 1.2; st = (1.0, .32, .32) if limb else (.42, .42, 1.0)          # 皺褶繞著肢體走
            a = ridge(p, st, 21 * freq) * .65 + ridge(p + Vector((3, 1, 2)), (st[0] * .8 + .2, st[1] + .25, st[2] * .8 + .2), 34 * freq) * .35 + noise.noise(p * 9 * freq) * .3
            b = ridge(p + Vector((9, 4, 1)), st, 70 * freq) + noise.noise(p * 60) * .35; return f * a * fold + (0 if big else b * fine * (.35 + f))
        F = folds or (lambda p: 1.)
        for v in bm.verts: v.co += v.normal * disp(v.co, F(v.co), True)
        apart(); lo = bm.copy()
        # 高模：細分後加細皺褶
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True, smooth=.6); bm.normal_update()
        for v in bm.verts: v.co += v.normal * (disp(v.co, F(v.co), False) - disp(v.co, F(v.co), True))
        hm = bpy.data.meshes.new(name + "_H"); bm.to_mesh(hm); bm.free(); hm.materials.append(mat); hm.shade_smooth(); ho = bpy.data.objects.new(name + "_H", hm); bpy.context.scene.collection.objects.link(ho); ho.hide_render = True
        me = bpy.data.meshes.new(name); lo.to_mesh(me); lo.free(); o = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new("d", "DECIMATE"); n = sum(len(p.vertices) - 2 for p in me.polygons); d.ratio = min(1, tris / n)
        me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o, do_unlink=True)
        if not lip:
            bpy.data.objects.remove(ho, do_unlink=True); return self._obj(name, me2, mat, bone, glow, 0)
        # 開口邊緣往內折，看起來有厚度
        bm = _new(); bm.from_mesh(me2); bm.normal_update(); be = [e for e in bm.edges if e.is_boundary]; q = bmesh.ops.extrude_edge_only(bm, edges=be)["geom"]; nv = [g for g in q if isinstance(g, bmesh.types.BMVert)]; bm.normal_update()
        src = {v: next((e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in nv), v) for v in nv}
        for v, s in src.items(): v.co -= s.normal * (off * .75 + .004)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if False else None; bm.to_mesh(me2); bm.free(); return self._obj(name, me2, mat, bone, False, 0, ho)
    def band(self, name, mat, z0, z1, keep, off, tris=260, fold=.001):
        """貼身的一圈帶子（綁腿、護踝），形狀跟著身體"""
        return self.cloth(name, mat, [((0, 0, z0), (0, 0, 1)), ((0, 0, z1), (0, 0, 1))], lambda p: z0 < p.z < z1 and keep(p), off, fold=fold, tris=tris, fine=.0004)
    def hand(self, side, mat, off=.0016, wrist=.745, region=None):
        """用假人的手（手指分明）做手套或機械手"""
        bm = _new(); bm.from_mesh(self.man.data); bm.transform(self.man.matrix_world); s = 1 if side == "l" else -1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(s * wrist, 0, 0), plane_no=(1, 0, 0))
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().x * s < wrist], context="FACES"); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bm.normal_update()
        for v in bm.verts: v.co += v.normal * off
        for uv in list(bm.loops.layers.uv.values()): bm.loops.layers.uv.remove(uv)
        for l in list(bm.verts.layers.deform.values()): bm.verts.layers.deform.remove(l)
        me = bpy.data.meshes.new("hand_" + side); bm.to_mesh(me); bm.free(); return self._obj("hand_" + side, me, mat, "auto", False, 40)
    def text(self, body, mat, loc, rot, size, bone, th=.0012, font=r"C:\Windows\Fonts\msjhbd.ttc"):
        cu = bpy.data.curves.new("t", "FONT"); cu.body = body; cu.size = size; cu.extrude = th / 2; cu.resolution_u = 2; cu.align_x = cu.align_y = "CENTER"
        try: cu.font = bpy.data.fonts.load(font, check_existing=True)
        except Exception: pass
        o = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(o); o.matrix_world = M(loc, rot); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); bpy.data.objects.remove(o, do_unlink=True)
        bm = _new(); bm.from_mesh(me); bmesh.ops.dissolve_limit(bm, angle_limit=.12, verts=bm.verts, edges=bm.edges)
        # 把字貼到底下零件的曲面上（最靠外的那一層）
        n = (M(loc, rot).to_3x3() @ Vector((0, 0, 1))).normalized(); T = []
        for p in self.parts:
            if p["glow"] or p["o"].name.startswith("text"): continue
            t = bmesh.new(); t.from_mesh(p["o"].data); T.append(BVHTree.FromBMesh(t)); t.free()
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .02], cuts=1)
        for v in bm.verts:
            h = max(0, (v.co - Vector(loc)).dot(n)); q = v.co - n * (v.co - Vector(loc)).dot(n); best = None
            for t in T:
                c = t.ray_cast(q + n * .05, -n, .09)
                if c[0] and (best is None or c[3] < best): best = c[3]
            if best is not None: v.co = q + n * (.05 - best + .0008 + h)
        bm.to_mesh(me); bm.free(); self._obj("text", me, mat, bone, False, 30)
    # -------------------------------------------------------------- 蒙皮
    def skin(self):
        for p in self.parts:
            o, b = p["o"], p["bone"]
            if b == "auto":
                bpy.context.view_layer.objects.active = o
                for g in self.man.vertex_groups: o.vertex_groups.new(name=g.name)
                d = o.modifiers.new("w", "DATA_TRANSFER"); d.object = self.man; d.use_vert_data = True; d.data_types_verts = {"VGROUP_WEIGHTS"}; d.vert_mapping = "POLYINTERP_NEAREST"; d.layers_vgroup_select_src = "ALL"; d.layers_vgroup_select_dst = "NAME"
                with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier=d.name)
                # 腿部只跟自己那一側，否則內側會被另一條腿拉走
                nm = {g.index: g.name for g in o.vertex_groups}
                if p["high"] and len(o.data.vertices) > 60:   # 布料權重抹平，肩胛和手肘才不會拉出尖刺
                    import numpy as np
                    nv = len(o.data.vertices); W = np.zeros((nv, len(nm)), np.float32); E = np.array([e.vertices[:] for e in o.data.edges])
                    for v in o.data.vertices:
                        for g in v.groups: W[v.index, g.group] = g.weight
                    dg_ = np.bincount(E.ravel(), minlength=nv).clip(1)[:, None]
                    for _ in range(14): A = np.zeros_like(W); np.add.at(A, E[:, 0], W[E[:, 1]]); np.add.at(A, E[:, 1], W[E[:, 0]]); W = W * .4 + A / dg_ * .6
                    W[W < .004] = 0; W /= W.sum(1, keepdims=True).clip(1e-6)
                    for g in o.vertex_groups:
                        w = W[:, g.index]; [g.add([int(i)], float(w[i]), "REPLACE") for i in np.nonzero(w)[0]]; z = np.nonzero(w == 0)[0].tolist(); z and g.remove(z)
                for v in o.data.vertices:
                    if v.co.z < .84 and abs(v.co.x) < .32:
                        bad = "_r" if v.co.x > 0 else "_l"; k = [(g.group, g.weight) for g in v.groups if g.weight > 0]; keep = sum(w for i, w in k if not nm[i].endswith(bad))
                        for i, w in k: o.vertex_groups[i].add([v.index], 0 if nm[i].endswith(bad) else w / max(keep, 1e-4), "REPLACE")
            elif callable(b):
                W = {}
                for v in o.data.vertices:
                    for n, w in b(v.co).items():
                        if w > .001: W.setdefault(n, []).append((v.index, w))
                for n, l in W.items(): g = o.vertex_groups.new(name=n); [g.add([i], w, "REPLACE") for i, w in l]
            else: o.vertex_groups.new(name=b).add(range(len(o.data.vertices)), 1., "REPLACE")
    # -------------------------------------------------------------- UV、烘焙、合併
    def finish(self, name, size=2048, budget=25000, low=8000, preview=True):
        sc = bpy.context.scene; col = sc.collection; self.skin(); P = [p for p in self.parts if not p["glow"]]; G = [p for p in self.parts if p["glow"]]; self.man.hide_render = True
        tri = lambda o: sum(len(q.vertices) - 2 for q in o.data.polygons); tot = sum(tri(p["o"]) for p in self.parts); print("TRIS", name, tot, {p["o"].name: tri(p["o"]) for p in self.parts if tri(p["o"]) > 700})
        if tot > budget:
            k = (budget - 0.) / tot
            for p in P:
                o = p["o"]
                if tri(o) < 120: continue
                d = o.modifiers.new("d", "DECIMATE"); d.ratio = max(.25, k * .96)
                with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.modifier_apply(modifier=d.name)
        def sel(objs, act): bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = act
        # 所有零件一起攤 UV；頭部放大、鞋底縮小
        O = [p["o"] for p in P]
        for o in O:
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
            o.data.uv_layers.new(name="UV")
        sel(O, O[0]); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0, area_weight=.3); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=3. / size, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
        sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False; bk = sc.render.bake; bk.margin = 6; bk.use_clear = False
        im = {}
        for k, srgb in (("color", 1), ("normal", 0), ("orm", 0), ("ao", 0)): im[k] = bpy.data.images.new(f"{name}_{k}", size, size, alpha=False, float_buffer=False); im[k].colorspace_settings.name = "sRGB" if srgb else "Non-Color"; im[k].generated_color = (.5, .5, 1, 1) if k == "normal" else (1, 1, 1, 1) if k == "ao" else (.05, .05, .05, 1)
        def target(k):
            for q in self.mt.d.values():
                nt = q["m"].node_tree; n = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage"); n.name = "BAKE"; n.image = im[k]; nt.nodes.active = n; n.select = True
        hi = [p for p in P if p["high"]]; hard = [p["o"] for p in P if not p["high"]]
        for k in ("color", "orm"):
            self.mt.mode(k); target(k); sc.cycles.samples = 4; sel(O, O[0]); bpy.ops.object.bake(type="EMIT", use_selected_to_active=False)
        self.mt.mode("bsdf"); target("normal"); sc.cycles.samples = 4
        if hard: sel(hard, hard[0]); bpy.ops.object.bake(type="NORMAL", use_selected_to_active=False)
        for p in hi:
            h = p["high"]; h.hide_render = False; vis = [(q, q.hide_render) for q in bpy.data.objects if q.type == "MESH"]; [setattr(q, "hide_render", q not in (h, p["o"])) for q, _ in vis]
            sel([h, p["o"]], p["o"]); bpy.ops.object.bake(type="NORMAL", use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.03); [setattr(q, "hide_render", v) for q, v in vis]; h.hide_render = True
        target("ao"); sc.cycles.samples = 24; sc.world = sc.world or bpy.data.worlds.new("w"); sel(O, O[0]); bpy.ops.object.bake(type="AO", use_selected_to_active=False)
        import numpy as np
        a = lambda i: np.array(i.pixels[:], dtype=np.float32).reshape(-1, 4); ao = a(im["ao"])[:, 0]; orm = a(im["orm"]); orm[:, 0] = ao; c = a(im["color"]); c[:, :3] *= (.45 + .55 * ao)[:, None]
        for k, d in (("orm", orm), ("color", c)): im[k].pixels.foreach_set(d.ravel()); im[k].update()
        # 合併成「主體＋發光」兩個材質
        def final(tag, sz):
            m = bpy.data.materials.new("Body"); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); T = {}
            for k in ("color", "normal", "orm"):
                i = im[k]
                if sz != size: i = i.copy(); i.scale(sz, sz)
                i.name = f"{name}{tag}_{k}"; i.pack(); n = nt.nodes.new("ShaderNodeTexImage"); n.image = i; T[k] = n
            L = nt.links.new; L(T["color"].outputs[0], b.inputs["Base Color"]); s = nt.nodes.new("ShaderNodeSeparateColor"); L(T["orm"].outputs[0], s.inputs[0]); L(s.outputs[1], b.inputs["Roughness"]); L(s.outputs[2], b.inputs["Metallic"]); nm = nt.nodes.new("ShaderNodeNormalMap"); L(T["normal"].outputs[0], nm.inputs[1]); L(nm.outputs[0], b.inputs["Normal"])
            g = bpy.data.node_groups.get("glTF Material Output")
            if not g: g = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree"); g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat"); g.nodes.new("NodeGroupInput")
            q = nt.nodes.new("ShaderNodeGroup"); q.node_tree = g; L(s.outputs[0], q.inputs[0]); return m
        def join(objs, nm):
            c = []
            for o in objs: k = o.copy(); k.data = o.data.copy(); col.objects.link(k); c.append(k)
            sel(c, c[0])
            if len(c) > 1: bpy.ops.object.join()
            o = bpy.context.view_layer.objects.active; o.name = nm; return o
        res = {}
        for tag, sz, bud in (("", size, None), ("_low", size // 2, low)):
            b = join([o for o in O if not (tag and o.name.startswith("text"))], name + "_Body"); b.data.materials.clear(); b.data.materials.append(final(tag, sz)); b.data.polygons.foreach_set("material_index", [0] * len(b.data.polygons)); g = join([p["o"] for p in G], name + "_Glow") if G else None
            for o in filter(None, (b, g)):
                if bud and tri(o) > (bud if o is b else 500): d = o.modifiers.new("d", "DECIMATE"); d.ratio = (bud - 400 if o is b else 400) / tri(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=d.name)
                sel([o], o); bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False); o.parent = self.arm; o.modifiers.new("Armature", "ARMATURE").object = self.arm
            sel(list(filter(None, (self.arm, b, g))), self.arm); f = os.path.join(OUT, f"{name}{tag}.glb"); self.arm.data.pose_position = "POSE"
            bpy.ops.export_scene.gltf(filepath=f, export_format="GLB", use_selection=True, export_animations=False, export_image_format="WEBP", export_image_quality=88 if not tag else 82, export_skins=True, export_tangents=False)
            res[tag] = (tri(b) + (tri(g) if g else 0), os.path.getsize(f) // 1024); print("EXPORT", f, res[tag])
            if tag: [bpy.data.objects.remove(o, do_unlink=True) for o in (b, g) if o]
            else: self.final = [o for o in (b, g) if o]
        for p in self.parts: p["o"].hide_render = True
        return res
    def shoot(self, name, views=(("f", 0), ("tq", 38), ("s", 90), ("b", 180)), pose="Pistol_Idle_Loop", frame=8, size=(560, 900), head=True):
        sc = bpy.context.scene; ad = self.arm.animation_data_create(); act = bpy.data.actions[pose]; ad.action = act
        try: ad.action_slot = act.slots[0]
        except Exception: pass
        sc.frame_set(frame); sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"; sc.render.resolution_x, sc.render.resolution_y = size
        w = sc.world or bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.012, .016, .024, 1); bg.inputs[1].default_value = 1
        for n in [o for o in bpy.data.objects if o.name.startswith("SH_")]: bpy.data.objects.remove(n, do_unlink=True)
        def area(loc, e, s, c): l = bpy.data.lights.new("SH_", "AREA"); l.energy, l.size, l.color = e, s, c; o = bpy.data.objects.new("SH_", l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
        cam = bpy.data.objects.new("SH_c", bpy.data.cameras.new("SH_c")); sc.collection.objects.link(cam); sc.camera = cam; piv = bpy.data.objects.new("SH_p", None); sc.collection.objects.link(piv)
        for a in (area((-1.8, -2.4, 2.6), 300, 1.2, (1, .93, .84)), area((2.6, -.6, 1.6), 90, .7, (.25, .75, 1)), area((-2.2, 1.8, 1.9), 120, .7, (1, .25, .6)), area((0, -3, .3), 40, 2, (.7, .8, 1)), cam): a.parent = piv
        fl = bpy.data.meshes.new("SH_f"); fl.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new("SH_f", fl); sc.collection.objects.link(fo); fm = bpy.data.materials.new("SH_f"); fm.use_nodes = True; fb = next(n for n in fm.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); fb.inputs["Base Color"].default_value = (.03, .033, .04, 1); fb.inputs["Roughness"].default_value = .25; fl.materials.append(fm)
        fs = []
        for t, ang in list(views) + ([("h", 28)] if head else []):
            hd = t == "h"; piv.rotation_euler = (0, 0, math.radians(ang)); cam.data.lens = 85 if hd else 70; cam.location = (0, -1.5, 1.63) if hd else (0, -4.6, 1.15); cam.rotation_euler = ((Vector((0, -.05, 1.5 if hd else .9)) - cam.location).to_track_quat("-Z", "Y")).to_euler(); sc.render.filepath = os.path.join(OUT, f"pv_{name}_{t}.png"); bpy.ops.render.render(write_still=True); fs.append(sc.render.filepath)
        return fs
