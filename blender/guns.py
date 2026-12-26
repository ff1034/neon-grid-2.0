"""三把武器。座標：槍口 -Y、上 +Z、原點＝握把頂端（虎口）。blender -b --factory-startup --python guns.py -- gun_pulse"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charlib import *
from charlib import _new
import numpy as np

class Gun(Rig):
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True); self.seed = 3; self.mt = Mats(); self.parts = []; self.cells = []; self.muz = Vector((0, -.4, 0))
    def cell(self, fn): bm = _new(); fn(bm); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new("c"); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(f"Cell_{len(self.cells)}", me); me.materials.append(self.G); bpy.context.scene.collection.objects.link(o); self.cells.append(o)
    def out(self, name, size):
        sc = bpy.context.scene; P = [p["o"] for p in self.parts if not p["glow"]]; Gl = [p["o"] for p in self.parts if p["glow"]]; tri = lambda o: sum(len(q.vertices) - 2 for q in o.data.polygons)
        def sel(o): bpy.ops.object.select_all(action="DESELECT"); [k.select_set(True) for k in o]; bpy.context.view_layer.objects.active = o[0]
        for o in P:
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
            o.data.uv_layers.new(name="UV")
        sel(P); len(P) > 1 and bpy.ops.object.join(); b = bpy.context.view_layer.objects.active; b.name = name + "_Body"
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(60), area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=3. / size, rotate=True); bpy.ops.object.mode_set(mode="OBJECT")
        sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; im = {}
        for k, srgb in (("color", 1), ("normal", 0), ("orm", 0), ("ao", 0)): im[k] = bpy.data.images.new(f"{name}_{k}", size, size, alpha=False); im[k].colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        sc.world = bpy.data.worlds.new("w")
        for k, mode, typ, sp in (("color", "color", "EMIT", 6), ("orm", "orm", "EMIT", 6), ("normal", "bsdf", "NORMAL", 6), ("ao", "bsdf", "AO", 24)):
            self.mt.mode(mode); sc.cycles.samples = sp
            for q in self.mt.d.values(): nt = q["m"].node_tree; n = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage"); n.name = "BAKE"; n.image = im[k]; nt.nodes.active = n; n.select = True
            sel([b]); bpy.ops.object.bake(type=typ)
        a = lambda i: np.array(i.pixels[:], dtype=np.float32).reshape(-1, 4); ao = a(im["ao"])[:, 0]; orm = a(im["orm"]); orm[:, 0] = ao; c = a(im["color"]); c[:, :3] *= (.4 + .6 * ao)[:, None]
        for k, d in (("orm", orm), ("color", c)): im[k].pixels.foreach_set(d.ravel()); im[k].update()
        if Gl: sel(Gl); len(Gl) > 1 and bpy.ops.object.join(); g = bpy.context.view_layer.objects.active; g.name = name + "_Glow"
        e = bpy.data.objects.new("Muzzle", None); sc.collection.objects.link(e); e.location = self.muz
        for tag, sz, bud in (("", size, 0), ("_low", size // 2, 3200)):
            m = bpy.data.materials.new("Body"); m.use_nodes = True; nt = m.node_tree; L = nt.links.new; bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); T = {}
            for k in ("color", "normal", "orm"):
                i = im[k]
                if tag: i = i.copy(); i.scale(sz, sz)
                i.name = f"{name}{tag}_{k}"; i.pack(); T[k] = nt.nodes.new("ShaderNodeTexImage"); T[k].image = i
            s = nt.nodes.new("ShaderNodeSeparateColor"); nm = nt.nodes.new("ShaderNodeNormalMap"); L(T["color"].outputs[0], bs.inputs["Base Color"]); L(T["orm"].outputs[0], s.inputs[0]); L(s.outputs[1], bs.inputs["Roughness"]); L(s.outputs[2], bs.inputs["Metallic"]); L(T["normal"].outputs[0], nm.inputs[1]); L(nm.outputs[0], bs.inputs["Normal"])
            b.data.materials.clear(); b.data.materials.append(m); b.data.polygons.foreach_set("material_index", [0] * len(b.data.polygons))
            if bud and tri(b) > bud: d = b.modifiers.new("d", "DECIMATE"); d.ratio = bud / tri(b); bpy.context.view_layer.objects.active = b; bpy.ops.object.modifier_apply(modifier=d.name)
            if not tag: self.shot(name, b)
            sel([b, *([g] if Gl else []), *self.cells, e]); f = os.path.join(OUT, f"{name}{tag}.glb"); bpy.ops.export_scene.gltf(filepath=f, export_format="GLB", use_selection=True, export_animations=False, export_image_format="WEBP", export_image_quality=88); print("RESULT", name + tag, tri(b), os.path.getsize(f) // 1024)
    def shot(self, name, b):
        sc = bpy.context.scene; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"; sc.render.resolution_x, sc.render.resolution_y = 1100, 620; w = sc.world; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (.05, .06, .08, 1)
        ys = [v.co.y for v in b.data.vertices]; c = Vector((0, (min(ys) + max(ys)) / 2, 0)); d = (max(ys) - min(ys)) * 1.55
        for loc, e, s, col in (((-1, -.6, 1.2), 26, .8, (1, .95, .88)), ((-.6, .9, .2), 14, .4, (1, .3, .6)), ((.8, -1, .6), 16, .4, (.3, .8, 1))): l = bpy.data.lights.new("L", "AREA"); l.energy, l.size, l.color = e, s, col; o = bpy.data.objects.new("L", l); sc.collection.objects.link(o); o.location = c + Vector(loc); o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cam = bpy.data.objects.new("C", bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
        for t, v in (("a", Vector((-1, -.12, .22))), ("b", Vector((.62, .62, .45)))): cam.location = c + v.normalized() * d; cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = os.path.join(OUT, f"pv_{name}_{t}.png"); bpy.ops.render.render(write_still=True)


def mats(R, glow, acc):
    T = R.mt; R.G = T.glow(glow); return type("K", (), dict(blk=T.make("Receiver", (.030, .033, .038), .42, .35, "paint", wear=1.), poly=T.make("Polymer", (.020, .021, .023), .66, kind="rubber"), met=T.make("Steel", (.20, .205, .215), .3, 1., "paint", wear=.7, wcol=(.55, .56, .57)), brt=T.make("Bright", (.52, .52, .53), .22, 1., "paint", wear=.4), acc=T.make("Accent", acc, .42, .15, "paint", wear=1.), cop=T.make("Copper", (.50, .22, .09), .3, 1., "paint", wear=.4, wcol=(.7, .4, .22)), txt=T.make("Print", (.58, .6, .62), .6, kind="rubber", dirt=.2), tape=T.make("Tape", (.07, .055, .04), .85, kind="cloth")))
def grip(R, K, B):
    """人體工學握把：前緣有指槽，外加護弓與扳機"""
    def g(bm):
        rows = []
        for i in range(9):
            t = i / 8; z = -.006 - .112 * t; y = .012 + .036 * t; d = .024 - .002 * math.sin(t * math.pi * 3) + .003 * t; w = .0165 + .0015 * math.sin(t * 5); rows.append(((0, y, z), (w, d), .72))
        q = tube(bm, rows, 18); bm.faces.new(q[-1]); bm.faces.new(q[0][::-1])
    R.add("grip", K.poly, g, B); R.add("gripb", K.met, lambda bm: box(bm, (0, .05, -.122), (.034, .056, .010), (-14, 0, 0), .003), B); R.add("guard", K.blk, lambda bm: cable(bm, [(0, -.014, -.008), (0, -.03, -.042), (0, -.066, -.044), (0, -.082, -.008)], .0042, 8, 5), B); R.add("trig", K.met, lambda bm: box(bm, (0, -.034, -.018), (.007, .008, .026), (14, 0, 0), .002), B)
def rail(bm, y0, y1, z, w=.021):
    n = int(abs(y1 - y0) / .0105); box(bm, (0, (y0 + y1) / 2, z), (w * .8, abs(y1 - y0), .006), bv=.001, seg=1)
    for i in range(n): box(bm, (0, y0 + (y1 - y0) * (i + .5) / n, z + .0045), (w, .0055, .0045), bv=.0008, seg=1)
def side(pts, w, bm, bv=.004, cx=0):
    """側面輪廓 (y,z) 擠出寬度 w，倒角"""
    a = [bm.verts.new((cx - w / 2, y, z)) for y, z in pts]; b = [bm.verts.new((cx + w / 2, y, z)) for y, z in pts]; F = [bm.faces.new(a), bm.faces.new(b[::-1])]
    for i in range(len(pts)): j = (i + 1) % len(pts); F.append(bm.faces.new((a[j], a[i], b[i], b[j])))
    bmesh.ops.recalc_face_normals(bm, faces=F)
    if bv: bmesh.ops.bevel(bm, geom=[e for e in {e for f in F for e in f.edges}], offset=bv, segments=2, profile=.6, affect="EDGES", clamp_overlap=True)

def gun_pulse(R):
    K = mats(R, (.05, .85, 1), (.035, .20, .42)); B = "g"
    R.add("rcv", K.blk, lambda bm: side([(.255, .052), (.262, -.03), (.235, -.052), (.10, -.040), (.075, -.004), (-.10, -.004), (-.125, .004), (-.13, .046), (-.09, .062), (.20, .062)], .046, bm, .005), B); grip(R, K, B)
    R.add("butt", K.poly, lambda bm: (box(bm, (0, .268, .010), (.042, .022, .098), bv=.007), [box(bm, (0, .2805, -.03 + i * .016), (.036, .004, .006), bv=.001, seg=1) for i in range(6)]), B); R.add("cheek", K.poly, lambda bm: box(bm, (0, .175, .066), (.038, .13, .014), bv=.005, seg=2), B)
    R.add("hg", K.poly, lambda bm: (side([(-.11, .048), (-.11, -.006), (-.14, -.02), (-.285, -.012), (-.30, .004), (-.30, .044)], .043, bm, .006), [box(bm, (s * .0215, -.155 - i * .024, .018), (.005, .010, .034), (12, 0, 0), .002) for s in (1, -1) for i in range(6)]), B); R.add("hgm", K.met, lambda bm: [box(bm, (s * .0225, -.215, .040), (.003, .15, .005), bv=.001) for s in (1, -1)], B)
    R.add("brl", K.met, lambda bm: (rod(bm, (0, -.29, .024), (0, -.405, .024), .0125, .0115, 18, .002), rod(bm, (0, -.40, .024), (0, -.447, .024), .0165, n=18, bv=.003), [ring(bm, (0, -.315 - i * .015, .024), (0, 1, 0), .0135, .0028, 18, 6) for i in range(4)]), B); R.add("brlin", K.poly, lambda bm: rod(bm, (0, -.446, .024), (0, -.4485, .024), .009, n=14), B); R.add("mzg", R.G, lambda bm: [ring(bm, (0, -.408 - i * .012, .024), (0, 1, 0), .0168, .0014, 20, 5) for i in range(2)], B, True)
    R.add("coil", K.cop, lambda bm: [ring(bm, (0, -.318 - i * .007, .024), (0, 1, 0), .0155, .0025, 18, 6) for i in range(8)], B)
    # 彈匣（握把後方，無托式）、拋殼口、螺絲、面板線
    R.add("mag", K.poly, lambda bm: side([(.155, -.03), (.215, -.03), (.205, -.145), (.150, -.150)], .026, bm, .004), B); R.add("magb", K.acc, lambda bm: box(bm, (0, .178, -.150), (.031, .066, .012), (4, 0, 0), .003), B); R.add("magw", R.G, lambda bm: [box(bm, (s * .0137, .182, -.088), (.001, .008, .07), (4, 0, 0), 0) for s in (1, -1)], B, True)
    R.add("port", K.brt, lambda bm: box(bm, (-.0228, .145, .032), (.003, .062, .020), bv=.0015), B); R.add("panel", K.acc, lambda bm: [box(bm, (s * .0235, .04, .034), (.004, .10, .028), bv=.0025) for s in (1, -1)], B); R.add("scr", K.met, lambda bm: [rod(bm, (s * .0225, y, z), (s * .0252, y, z), .0036, n=6) for s in (1, -1) for y, z in ((.23, .04), (.225, -.02), (-.09, .012), (-.02, .012), (.085, .012))], B)
    # 上導軌、反射式瞄具、左側彈量螢幕
    R.add("rail", K.met, lambda bm: rail(bm, .09, -.28, .064), B); R.add("sight", K.blk, lambda bm: (box(bm, (0, -.035, .077), (.030, .062, .014), bv=.003), [box(bm, (s * .0175, -.052, .100), (.004, .018, .040), (-8, 0, 0), .0015) for s in (1, -1)], box(bm, (0, -.050, .1205), (.039, .020, .004), (-8, 0, 0), .0015), box(bm, (0, -.014, .086), (.022, .018, .012), bv=.003)), B); R.add("dot", R.G, lambda bm: rod(bm, (0, -.0505, .101), (0, -.0509, .101), .0016, n=10), B, True)
    R.add("frontp", K.met, lambda bm: (box(bm, (0, -.268, .082), (.006, .012, .03), bv=.0015),), B); R.add("disp", K.blk, lambda bm: box(bm, (.0285, .098, .070), (.016, .052, .036), (0, 0, 0), .003), B)
    for i in range(10): R.cell(lambda bm: box(bm, (.0305, .1246, .0565 + 0) if 0 else (.0235 + (i % 5) * .0026, .1244, .063 + (i // 5) * .0125), (.0018, .001, .010), bv=0))
    R.text("AR-7", K.txt, (.0258, .04, .034), (90, 0, 90), .020, B, .0006); R.text("AR-7", K.txt, (-.0258, .04, .034), (90, 0, -90), .020, B, .0006); R.text("脈衝 07", K.txt, (.0232, .195, .018), (90, 0, 90), .018, B, .0006); R.add("tape", K.tape, lambda bm: [side([(.232 - i * .010, .0635), (.226 - i * .010, .0635), (.222 - i * .010, -.0535 + i * .001), (.228 - i * .010, -.0535)], .0475, bm, 0) for i in range(2)], B); R.muz = Vector((0, -.455, .024))
def gun_arc(R):
    K = mats(R, (1, .08, .5), (.40, .05, .14)); B = "g"
    R.add("rcv", K.blk, lambda bm: side([(.135, .050), (.15, .01), (.10, -.018), (.05, -.006), (-.105, -.010), (-.125, .010), (-.125, .058), (.06, .066)], .056, bm, .006), B); grip(R, K, B)
    R.add("stock", K.met, lambda bm: ([rod(bm, (s * .019, .12, .034), (s * .019, .275, .026), .0065, n=12) for s in (1, -1)], box(bm, (0, .135, .034), (.050, .03, .026), bv=.004)), B); R.add("pad", K.poly, lambda bm: box(bm, (0, .286, .004), (.046, .024, .118), (3, 0, 0), .008, 3), B)
    R.add("tube", K.met, lambda bm: rod(bm, (0, -.12, .000), (0, -.335, .000), .0165, n=18, bv=.003), B); R.add("pump", K.poly, lambda bm: (tube(bm, [((0, -.165 - .012 * i, -.001), (.026 + .0025 * (i % 2), .001), 1) for i in range(1)], 4) if 0 else box(bm, (0, -.215, -.004), (.052, .115, .046), bv=.011, seg=3), [box(bm, (0, -.172 - i * .0145, -.004), (.0565, .006, .050), bv=.003) for i in range(7)]), B)
    # 三根電極與線圈
    for i, (x, z) in enumerate(((-.018, .034), (.018, .034), (0, .062))): R.add("el", K.brt, lambda bm: (rod(bm, (x, -.12, z), (x, -.36, z), .0075, n=14, bv=.001), rod(bm, (x, -.36, z), (x * 1.25, -.392, z + (z - .043) * .3), .0072, .0022, 12)), B); R.add("elc", K.cop, lambda bm: [ring(bm, (x, -.150 - j * .0072, z), (0, 1, 0), .0118, .0030, 14, 6) for j in range(20)], B); R.add("eli", K.poly, lambda bm: [rod(bm, (x, y, z), (x, y - .010, z), .0145, n=16, bv=.002) for y in (-.128, -.303, -.325)], B)
    R.add("elg", R.G, lambda bm: [ring(bm, (x, -.319, z), (0, 1, 0), .0125, .0022, 16, 5) for x, z in ((-.018, .034), (.018, .034), (0, .062))], B, True); R.add("shroud", K.acc, lambda bm: (box(bm, (0, -.335, .083), (.05, .022, .012), bv=.003), [box(bm, (s * .0345, -.335, .045), (.010, .022, .08), bv=.003) for s in (1, -1)]), B); R.add("top", K.blk, lambda bm: (box(bm, (0, -.20, .088), (.022, .22, .010), bv=.003), rail(bm, .05, -.09, .069)), B)
    # 電容鼓、外露電纜、警示牌
    R.add("drum", K.met, lambda bm: (rod(bm, (-.030, -.055, .024), (-.052, -.055, .024), .036, n=26, bv=.005), rod(bm, (-.05, -.055, .024), (-.056, -.055, .024), .016, n=6, bv=.002), [rod(bm, (-.045, -.055 + math.cos(a) * .026, .024 + math.sin(a) * .026), (-.0545, -.055 + math.cos(a) * .026, .024 + math.sin(a) * .026), .0045, n=8) for a in (k * math.tau / 6 for k in range(6))]), B); R.add("wire", K.acc, lambda bm: [cable(bm, [(-.038 + i * .008, -.02, .055), (-.046 + i * .01, -.07, .088), (-.036 + i * .008, -.12, .085), (-.022 + i * .008, -.145, .072)], .0036, 7, 6) for i in range(2)], B); R.add("wire2", K.poly, lambda bm: [cable(bm, [(s * .024, .11, .012), (s * .034, .05, -.012), (s * .033, -.04, -.018), (s * .022, -.14, -.012)], .0038, 7, 6) for s in (1, -1)], B)
    R.add("panel", K.acc, lambda bm: box(bm, (.0288, .012, .030), (.004, .10, .036), bv=.0025), B); R.add("scr", K.met, lambda bm: [rod(bm, (s * .027, y, z), (s * .0305, y, z), .004, n=6) for s in (1, -1) for y, z in ((.09, .044), (.10, .012), (-.10, .05), (-.10, .004))], B); R.add("sight", K.met, lambda bm: (box(bm, (0, -.33, .096), (.005, .012, .018), bv=.0015), [box(bm, (s * .009, .035, .082), (.004, .012, .018), bv=.0015) for s in (1, -1)]), B); R.add("sg", R.G, lambda bm: rod(bm, (0, -.3237, .102), (0, -.3233, .102), .002, n=8), B, True)
    R.add("tray", K.blk, lambda bm: box(bm, (.034, -.055, .052), (.012, .092, .020), bv=.003), B)
    for i in range(6): R.cell(lambda bm: rod(bm, (.0405, -.018 - i * .0148, .046), (.0405, -.018 - i * .0148, .058), .0048, n=10) if 0 else rod(bm, (.018, .062 + 0 * i, .0) if 0 else (-.020 + i * .008, .0605, .0745), (-.020 + i * .008, .0505, .0745), .0030, n=10))
    R.text("SG-4", K.txt, (.0312, .012, .034), (90, 0, 90), .022, B, .0006); R.text("高壓危險", K.txt, (.0312, .012, .018), (90, 0, 90), .009, B, .0006); R.text("雷", K.txt, (-.0285, .045, .032), (90, 0, -90), .032, B, .0006); R.add("tape", K.tape, lambda bm: [box(bm, (0, .19 + i * .013, .030), (.058, .010, .019), (-3, 0, 0), .004) for i in range(4)], B); R.muz = Vector((0, -.40, .043))
def gun_rail(R):
    K = mats(R, (1, .5, .08), (.42, .20, .03)); B = "g"
    R.add("rcv", K.blk, lambda bm: side([(.12, .048), (.13, .002), (.09, -.012), (-.17, -.012), (-.20, .004), (-.20, .050), (-.17, .060), (.09, .060)], .050, bm, .005), B); grip(R, K, B)
    R.add("stk", K.blk, lambda bm: (side([(.115, .044), (.115, .020), (.30, -.004), (.31, .018), (.30, .046)], .030, bm, .005), side([(.21, .008), (.295, .000), (.30, -.060), (.275, -.064)], .024, bm, .004)), B); R.add("cheek", K.poly, lambda bm: box(bm, (0, .215, .054), (.040, .125, .022), (2, 0, 0), .008, 3), B); R.add("butt", K.poly, lambda bm: box(bm, (0, .315, -.006), (.042, .024, .125), bv=.008, seg=3), B)
    # 雙軌與分段電容
    R.add("rails", K.brt, lambda bm: [side([(-.19, .048 if s > 0 else .004), (-.19, .034 if s > 0 else .018), (-.80, .032 if s > 0 else .020), (-.835, .034 if s > 0 else .018), (-.825, .046 if s > 0 else .006)], .018, bm, .002) for s in (1, -1)], B); R.add("rshell", K.blk, lambda bm: [box(bm, (s * .0165, -.49, .026), (.007, .56, .034), bv=.002) for s in (1, -1)], B); R.add("rg", R.G, lambda bm: box(bm, (0, -.50, .026), (.004, .60, .005), bv=0), B, True)
    def seg(bm):
        for i in range(7): y = -.235 - i * .078; box(bm, (0, y, .026), (.046, .030, .058), bv=.005); [rod(bm, (s * .022, y, .026), (s * .0275, y, .026), .008, n=6) for s in (1, -1)]
    R.add("caps", K.met, seg, B); R.add("capc", K.cop, lambda bm: [box(bm, (0, -.274 - i * .078, .026), (.041, .034, .049), bv=.004) for i in range(6)], B); R.add("capg", R.G, lambda bm: [box(bm, (s * .0212, -.274 - i * .078, .026), (.0008, .024, .004), bv=0) for i in range(6) for s in (1, -1)], B, True); R.add("muz", K.blk, lambda bm: (box(bm, (0, -.80, .026), (.050, .045, .062), bv=.006), [box(bm, (s * .025, -.80, .026), (.006, .03, .02), bv=.002) for s in (1, -1)]), B)
    R.add("hg", K.poly, lambda bm: (box(bm, (0, -.265, -.010), (.040, .17, .022), bv=.007, seg=3), [box(bm, (0, -.20 - i * .022, -.021), (.034, .008, .005), bv=.002) for i in range(7)]), B); R.add("bip", K.met, lambda bm: [(rod(bm, (s * .018, -.60, -.004), (s * .026, -.42, -.016), .0062, n=10), rod(bm, (s * .026, -.43, -.0155), (s * .029, -.37, -.018), .0045, n=8), box(bm, (s * .0165, -.605, -.004), (.016, .022, .016), bv=.003)) for s in (1, -1)], B)
    # 瞄準鏡
    R.add("mount", K.blk, lambda bm: [box(bm, (0, y, .070), (.030, .024, .026), bv=.004) for y in (.03, -.10)], B); R.add("scope", K.blk, lambda bm: (rod(bm, (0, .115, .101), (0, .06, .101), .0235, .0215, 26, .003), rod(bm, (0, .065, .101), (0, -.11, .101), .017, n=24, bv=.001), rod(bm, (0, -.10, .101), (0, -.13, .101), .017, .029, 26, .001), rod(bm, (0, -.13, .101), (0, -.215, .101), .029, n=28, bv=.004), rod(bm, (0, -.035, .101), (0, -.035, .131), .0125, n=18, bv=.002), rod(bm, (0, -.035, .101), (-.031, -.035, .101), .0125, n=18, bv=.002)), B); R.add("sring", K.acc, lambda bm: (ring(bm, (0, -.150, .101), (0, 1, 0), .0288, .0028, 28, 6), ring(bm, (0, .102, .101), (0, 1, 0), .0236, .0020, 26, 6)), B); R.add("lens", K.poly, lambda bm: (rod(bm, (0, -.2145, .101), (0, -.2165, .101), .025, n=24), rod(bm, (0, .1145, .101), (0, .1165, .101), .019, n=22)), B); R.add("lg", R.G, lambda bm: ring(bm, (0, -.2168, .101), (0, 1, 0), .0225, .0009, 26, 4), B, True)
    R.add("sbox", K.met, lambda bm: (box(bm, (.030, -.055, .104), (.026, .07, .034), bv=.005), cable(bm, [(.034, -.09, .10), (.040, -.14, .075), (.032, -.19, .052)], .0035, 7, 6)), B); R.add("mag", K.poly, lambda bm: side([(-.055, -.005), (-.13, -.005), (-.125, -.082), (-.065, -.085)], .030, bm, .004), B); R.add("magb", K.acc, lambda bm: box(bm, (0, -.095, -.086), (.035, .070, .010), (-2, 0, 0), .003), B)
    R.add("panel", K.acc, lambda bm: [box(bm, (s * .0255, .035, .030), (.004, .09, .026), bv=.0025) for s in (1, -1)], B); R.add("bolt", K.brt, lambda bm: (rod(bm, (-.024, .06, .046), (-.055, .07, .040), .005, n=10), rod(bm, (-.053, .0695, .0405), (-.066, .073, .038), .009, n=14, bv=.003)), B); R.add("scr", K.met, lambda bm: [rod(bm, (s * .0245, y, z), (s * .0275, y, z), .0038, n=6) for s in (1, -1) for y, z in ((.10, .036), (-.05, .012), (-.18, .036), (-.05, .044))], B); R.add("disp", K.blk, lambda bm: box(bm, (.031, .030, .072), (.018, .03, .028), bv=.003), B)
    for i in range(5): R.cell(lambda bm: box(bm, (.0252 + i * .0029, .0455, .072), (.002, .001, .016), bv=0))
    R.text("LR-9", K.txt, (.0278, .035, .030), (90, 0, 90), .020, B, .0006); R.text("LR-9", K.txt, (-.0278, .035, .030), (90, 0, -90), .020, B, .0006); R.text("一發一命", K.txt, (.0152, .245, .026), (90, 0, 90), .016, B, .0006); R.add("tape", K.tape, lambda bm: [box(bm, (0, -.215 - i * .011, -.0105), (.0425, .009, .0245), bv=.006, seg=2) for i in range(4)], B); R.muz = Vector((0, -.85, .026))
for n in sys.argv[sys.argv.index("--") + 1:]: R = Gun(); globals()[n](R); R.out(n, 2048)
