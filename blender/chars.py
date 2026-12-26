"""八個角色的服裝與改造。用法：blender -b --factory-startup --python chars.py -- seven [neon ...] [--fast] [--nobake]"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charlib import *

ga = lambda v, c, w: math.exp(-((v - c) / w) ** 2)
UP, DN = (0, 0, 1), (0, 0, -1)

# ================================================================== 共用服裝
def pants(R, mat, hem=.26, off=.012, loose=.016, tris=3600, top=1.03, fold=.017, sides=(1, 1)):
    R.cloth("pants", mat, [((0, 0, top), UP), ((0, 0, hem), UP)], lambda p: hem < p.z < top and abs(p.x) < .27 and (sides[0] or p.x > 0 or p.z > .86) and (sides[1] or p.x < 0 or p.z > .86), off, fold=fold,
            folds=lambda p: .22 + .9 * ga(p.z, .53, .10) + 1.25 * ga(p.z, hem + .05, .07) + .75 * ga(p.z, .87, .07) * (1 - sm(.0, .16, abs(p.x)) * .4), loose=lambda p: loose * (sm(.2, .5, 1.03 - p.z) * .8 + .5 * ga(p.z, .72, .14)), tris=tris)
def jacket(R, mat, hem=.93, cl=.72, cr=.72, col=1.505, off=.014, loose=.014, tris=5200, fold=.017, flare=.0, name="jacket"):
    R.cloth(name, mat, [((0, 0, hem), UP), ((0, 0, col), UP), ((cl, 0, 0), (1, 0, 0)), ((-cr, 0, 0), (1, 0, 0))], lambda p: p.z > hem and (p.z < col or abs(p.x) > .115) and p.z < 1.56 and -cr < p.x < cl, off, fold=fold,
            folds=lambda p: .25 + 1.0 * ga(abs(p.x), .47, .07) + .9 * ga(abs(p.x), .24, .05) + .8 * ga(abs(p.x), .70, .06) * (abs(p.x) > .55) + .75 * ga(p.z, 1.06, .07) * (abs(p.x) < .24) + .3 * ga(p.z, 1.3, .1) * (abs(p.x) < .24),
            loose=lambda p: loose * (.4 + .6 * sm(.2, .45, abs(p.x))) + flare * sm(1.12, hem, p.z) * (abs(p.x) < .3), tris=tris)
def neck(R, mat): R.cloth("neck", mat, [((0, 0, 1.47), UP), ((0, 0, 1.615), UP)], lambda p: 1.47 < p.z < 1.615 and abs(p.x) < .12, .006, fold=.004, tris=420, fine=.001)
def boots(R, mat, sole, metal, top=.33, tris=1900, plate=None, glow=None):
    """高筒軍靴：包在褲管外面，鞋頭另有護片，三條綁帶"""
    def ed(bm):
        for v in bm.verts: v.co.z = max(v.co.z, .034)
    R.cloth("boots", mat, [((0, 0, top), UP)], lambda p: p.z < top, .021, fold=.005, folds=lambda p: .3 + 1.3 * ga(p.z, .13, .03), loose=lambda p: .010 * sm(.12, .3, p.z), tris=tris, edit=ed)
    R.cloth("toe", plate or sole, [((0, -.155, 0), (0, 1, 0)), ((0, 0, .11), UP)], lambda p: p.y < -.155 and p.z < .11, .026, fold=0, tris=360, fine=0, edit=ed)
    R.cloth("heel", plate or sole, [((0, .052, 0), (0, 1, 0)), ((0, 0, .15), UP)], lambda p: p.y > .052 and p.z < .15, .026, fold=0, tris=240, fine=0, edit=ed)
    for z in (.165, .225, .285): R.band("bstrap", mat, z, z + .024, lambda p: True, .031 + (z - .165) * .05, 420)
    for s, k in ((1, "l"), (-1, "r")):
        x = s * .089
        def so(bm): box(bm, (x, .045, .021), (.104, .128, .042), bv=.012, seg=2); box(bm, (x, -.055, .018), (.096, .14, .034), bv=.01); [box(bm, (x + a * .05, .045 + b * .035, .012), (.012, .018, .024), bv=.003) for a in (-1, 1) for b in (-1, 0, 1)]
        R.add("sole", sole, so, "foot_" + k); R.add("sole", sole, lambda bm: (box(bm, (x, (R.toe - .125) / 2 - .008, .019), (.108, abs(R.toe + .125) + .034, .036), bv=.015), [box(bm, (x + a * .052, -.13 - b * .032, .012), (.012, .02, .024), bv=.003) for a in (-1, 1) for b in range(3)]), "ball_" + k)
        R.add("bbuck", metal, lambda bm: [box(bm, (x + s * .048, .0 + i * .006, .177 + i * .06), (.014, .026, .02), (0, 0, s * 12), .003) for i in range(3)], "calf_" + k)
        if glow: R.add("bglow", glow, lambda bm: box(bm, (x + s * .0535, .045, .022), (.003, .07, .006), bv=0), "foot_" + k, True)
def ringstrap(R, mat, metal, c, r, bone, h=.034, tilt=0, buckle=None):
    """繞一圈的織帶加扣具"""
    R.add("strap", mat, lambda bm: shell(bm, c, (r[0], r[1], 1.), (0, 360), (-math.degrees(h / 2), math.degrees(h / 2)), .004, (.9, 1), 20, 1, (tilt, 0, 0), .001), bone)
    if buckle: R.add("buckle", metal, lambda bm: (box(bm, buckle, (.036, .01, h + .008), bv=.003), box(bm, Vector(buckle) + Vector((0, -.004, 0)), (.02, .008, h * .55), bv=.002)), bone)
def pouch(R, mat, metal, c, s, bone, rot=(0, 0, 0), flap=True):
    def f(bm):
        box(bm, c, s, rot, .008, 2, (.96, .9)); m = M(c, rot)
        if flap: box(bm, m @ Vector((0, -.004, s[2] * .33)), (s[0] * 1.06, s[1] * 1.06, s[2] * .4), rot, .006)
    R.add("pouch", mat, f, bone); R.add("snap", metal, lambda bm: rod(bm, M(c, rot) @ Vector((0, -s[1] * .5 - .006, s[2] * .2)), M(c, rot) @ Vector((0, -s[1] * .5 + .004, s[2] * .2)), .0055, n=8), bone)
def vest(R, mat, plate, metal, z0=1.07, z1=1.43, off=.034, w=.165, tris=1700):
    R.cloth("vest", mat, [((0, 0, z0), UP), ((0, 0, z1), UP), ((w, 0, 0), (1, 0, 0)), ((-w, 0, 0), (1, 0, 0))], lambda p: z0 < p.z < z1 and abs(p.x) < w, off, fold=.004, folds=lambda p: .4, tris=tris, fine=.001)
    for s in (1, -1): R.add("vstrap", mat, lambda bm: shell(bm, (s * .105, .012, 1.40), (.03, .148, .108), (0, 360), (0, 0.1), .006, n if 0 else (1, 1), 4, 1) if 0 else cable_flat(bm, [(s * .098, -.135, 1.40), (s * .104, -.098, 1.475), (s * .108, -.02, 1.525), (s * .108, .07, 1.515), (s * .1, .14, 1.44), (s * .095, .165, 1.38)], .046, .008), "spine_03")
def cable_flat(bm, pts, w, t):
    """扁平織帶"""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; L = []
    for i in range(1, len(P) - 2):
        for k in range(5): q = k / 5; a, b, c, d = P[i - 1:i + 3]; L.append(.5 * ((2 * b) + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q ** 3))
    L.append(P[-2]); rows = []
    for i, p in enumerate(L): d = (L[min(i + 1, len(L) - 1)] - L[max(0, i - 1)]).normalized(); x = Vector((1, 0, 0)); n = d.cross(x).normalized(); rows.append([bm.verts.new(p + x * a * w / 2 + n * b * t / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(rows, rows[1:]):
        for j in range(4): bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])

# ================================================================== 改造
def cyber_arm(R, side, frame, plate, metal, rubber, heavy=1., glow=None, start=.2):
    """全機械手臂：骨架、外殼、活塞、纜線、機械手"""
    s = 1 if side == "l" else -1; X = lambda x, y, z: (s * x, .067 + y, 1.441 + z); U, L = "upperarm_" + side, "lowerarm_" + side; h = heavy
    def ucore(bm):
        rod(bm, X(start, 0, 0), X(.44, 0, 0), .030 * h, .026 * h, 16, .003)
        for i in range(5): ring(bm, X(start + .05 + i * .032, 0, 0), (1, 0, 0), .031 * h, .0045, 16, 6)
    R.add("ucore", frame, ucore, U)
    R.add("shoulder", metal, lambda bm: (rod(bm, X(start - .025, -.062 * h, .005), X(start - .025, .062 * h, .005), .046 * h, n=22, bv=.006), rod(bm, X(start - .025, -.07 * h, .005), X(start - .025, .07 * h, .005), .024 * h, n=6, bv=.003)), U)
    for a in (0, 120, 240): R.add("uplate", plate, lambda bm: shell(bm, X(.325, 0, 0), (.05 * h, .05 * h, .13), (a - 42, a + 42), (-46, 44), .006, (.85, .55), 7, 6, (0, 90 * s, 0), .002), U)
    R.add("bolt", metal, lambda bm: [rod(bm, X(x, y, .052 * h), X(x, y, .062 * h), .005, n=6) for x in (.27, .38) for y in (-.018, .018)], U)
    R.add("elbow", metal, lambda bm: (rod(bm, X(.466, -.05 * h, 0), X(.466, .05 * h, 0), .036 * h, n=20, bv=.005), rod(bm, X(.466, -.058 * h, 0), X(.466, .058 * h, 0), .018 * h, n=6, bv=.003)), L)
    def lcore(bm): rod(bm, X(.49, 0, 0), X(.735, 0, 0), .025 * h, .021, 14, .003); [rod(bm, X(.50, y, .022 * h), X(.70, y * .8, .02), .006, n=8) for y in (-.022 * h, .022 * h)]
    R.add("lcore", frame, lcore, L)
    def lplate(bm):
        for a, b in ((-75, 60), (105, 250)): shell(bm, X(.60, 0, 0), (.049 * h, .054 * h, .125), (a, b), (-52, 48), .007, (.8, .5), 9, 7, (0, 90 * s, 0), .002)
    R.add("lplate", plate, lplate, L); R.add("cuff", metal, lambda bm: (ring(bm, X(.735, 0, 0), (1, 0, 0), .031, .008, 20, 8), ring(bm, X(.752, 0, 0), (1, 0, 0), .028, .005, 18, 6)), L)
    R.add("piston", metal, lambda bm: (rod(bm, X(.30, -.045 * h, -.028), X(.40, -.043 * h, -.02), .009 * h, n=10), rod(bm, X(.36, -.044 * h, -.024), X(.455, -.043 * h, -.016), .005 * h, n=8)), U)
    R.add("cab", rubber, lambda bm: [cable(bm, [X(.24, .04 * h, -.02 + i * .013), X(.35, .058 * h, -.03 + i * .014), X(.45, .05 * h, -.036 + i * .012), X(.52, .053 * h, -.02 + i * .012), X(.58, .035 * h, -.012 + i * .01)], .0052, 6, 5) for i in range(3)], "auto")
    if glow: R.add("aglow", glow, lambda bm: (box(bm, X(.60, -.0605 * h, 0), (.10, .004, .006), bv=.001, seg=1), box(bm, X(.325, -.058 * h, 0), (.05, .004, .005), bv=.001, seg=1)), L, True)
    R.hand(side, metal, .0008, .742); H = "hand_" + side
    R.add("knuck", plate, lambda bm: (box(bm, X(.812, -.004, .018), (.066, .068, .012), (0, 0, 0), .005, 2, (.85, .85)), [box(bm, X(.862, y, .013), (.02, .017, .014), bv=.004) for y in (-.032, -.007, .016, .039)]), H)
def spinejack(R, metal, rubber, glow, n=4):
    """後頸神經接孔與纜線：每個角色都有"""
    R.add("jack", metal, lambda bm: [box(bm, (0, .073 + i * .012, 1.565 - i * .026), (.05 - i * .003, .022, .017), (-18, 0, 0), .004) for i in range(n)], "neck_01")
    R.add("jackg", glow, lambda bm: [box(bm, (sx * .012, .088 + i * .012, 1.565 - i * .026), (.006, .006, .006), bv=0) for i in range(n) for sx in (-1, 1)], "neck_01", True)
    R.add("jackc", rubber, lambda bm: [cable(bm, [(sx * .02, .085, 1.55), (sx * .045, .118, 1.525), (sx * .075, .145, 1.47), (sx * .06, .17, 1.40)], .005, 6, 5) for sx in (-1, 1)], "auto")

# ================================================================== 零七：立領短外套、全機械左臂
def seven(R):
    T = R.mt; char = T.make("Jacket", (.055, .062, .075), .78, kind="nylon", col2=(.036, .041, .05)); pan = T.make("Pants", (.095, .092, .08), .86, kind="cloth", col2=(.062, .06, .053)); knit = T.make("Knit", (.016, .017, .02), .92, kind="knit"); lea = T.make("Leather", (.05, .038, .03), .46, kind="leather"); web = T.make("Web", (.026, .028, .028), .85, kind="nylon")
    blk = T.make("BlackPaint", (.028, .031, .036), .4, .25, "paint", wear=.8); wh = T.make("GreyPaint", (.30, .32, .33), .42, .15, "paint", col2=(.24, .26, .27), wear=1.); blu = T.make("BluePaint", (.028, .12, .30), .38, .2, "paint", wear=1.); met = T.make("Metal", (.34, .35, .36), .3, 1., "paint", wear=.5, wcol=(.62, .63, .64)); fr = T.make("Frame", (.05, .053, .058), .38, .9, "paint", wear=.9); rub = T.make("Rubber", (.013, .013, .014), .62, kind="rubber"); G = T.glow((.12, .62, 1)); txt = T.make("Print", (.62, .66, .68), .7, kind="rubber", dirt=.2)
    pants(R, pan); boots(R, lea, rub, met, plate=blk, glow=G); neck(R, knit); R.cloth("gasket", rub, [((.15, 0, 0), (1, 0, 0)), ((.30, 0, 0), (1, 0, 0)), ((0, 0, 1.24), UP)], lambda p: .15 < p.x < .30 and p.z > 1.24, .008, fold=.006, tris=700); jacket(R, char, hem=.955, cl=.262, cr=.70, loose=.016)
    # 立領、下襬羅紋、袖口
    R.add("collar", char, lambda bm: shell(bm, (0, .004, 1.50), (.082, .092, .11), (24, 336), (-6, 38), .008, (1, .5), 24, 4, (6, 0, 0), .002), "spine_03"); R.add("colpipe", G, lambda bm: shell(bm, (0, .004, 1.50), (.085, .095, .114), (30, 330), (35, 37.5), .007, (1, .5), 24, 1, (6, 0, 0), 0), "spine_03", True)
    R.cloth("rib", knit, [((0, 0, .925), UP), ((0, 0, .985), UP)], lambda p: .925 < p.z < .985 and abs(p.x) < .28, .022, fold=.003, tris=420, fine=.001); R.cloth("cuffr", knit, [((-.735, 0, 0), (1, 0, 0)), ((-.69, 0, 0), (1, 0, 0))], lambda p: -.735 < p.x < -.69, .012, fold=.003, tris=200, fine=.001)
    vest(R, web, blk, met, 1.10, 1.40, .036, .150)
    R.add("chestpl", blk, lambda bm: shell(bm, (0, .015, 1.315), (.158, .178, .16), (-42, 42), (-26, 34), .012, (.62, .7), 12, 8, bv=.004), "spine_03"); R.add("chestpl2", blu, lambda bm: shell(bm, (0, .015, 1.315), (.168, .189, .17), (12, 38), (8, 30), .006, (.62, .7), 6, 4, bv=.002), "spine_03")
    R.text("07", txt, (-.066, -.199, 1.352), (84, 0, -13), .062, "spine_03"); R.text("UNIT SEVEN  外場代理人", txt, (-.004, -.2055, 1.262), (92, 0, 0), .0135, "spine_03")
    for x in (-.092, -.031, .031, .092): pouch(R, web, met, (x, -.166 + abs(x) * .22, 1.155), (.054, .036, .096), "spine_02", (0, 0, x * 170))
    R.add("backpl", blk, lambda bm: (shell(bm, (0, .015, 1.315), (.165, .172, .16), (140, 220), (-34, 38), .014, (.62, .7), 10, 8, bv=.004), box(bm, (0, .215, 1.30), (.17, .055, .23), (0, 0, 0), .016, 3, (.86, .9))), "spine_03"); R.add("backg", G, lambda bm: [box(bm, (x, .2435, 1.32), (.008, .006, .13), bv=.001) for x in (-.045, .045)], "spine_03", True); R.add("backf", met, lambda bm: [rod(bm, (x, .20, 1.18), (x, .20, 1.215), .02, n=14, bv=.003) for x in (-.05, 0, .05)], "spine_03")
    ringstrap(R, web, met, (0, .012, 1.0), (.158, .132), "pelvis", .042, 0, (0, -.126, 1.0)); pouch(R, web, met, (.158, -.02, .955), (.075, .05, .11), "pelvis", (0, 0, 82)); pouch(R, web, met, (-.155, -.035, .965), (.07, .05, .085), "pelvis", (0, 0, -78))
    # 大腿槍套、膝甲、小腿綁帶
    R.add("holster", lea, lambda bm: box(bm, (-.178, .0, .76), (.034, .078, .17), (0, 0, 0), .01, 2, (1, .8)), "thigh_r"); R.add("grip", blk, lambda bm: box(bm, (-.182, .022, .862), (.026, .04, .075), (-16, 0, 0), .007), "thigh_r"); R.band("tstrap", web, .79, .82, lambda p: p.x < -.004, .030); R.band("tstrap", web, .69, .715, lambda p: p.x < 0, .031)
    for s, k in ((1, "l"), (-1, "r")):
        R.add("knee", blk, lambda bm: (shell(bm, (s * .089, .0, .515), (.074, .092, .088), (-62, 62), (-48, 50), .01, (.75, .8), 8, 7, bv=.003), shell(bm, (s * .089, .0, .515), (.05, .104, .05), (-40, 40), (-40, 40), .008, (.7, .8), 5, 4, bv=.002)), "calf_" + k);
    R.band("kstrap", web, .435, .46, lambda p: True, .031, 480); R.band("kstrap", web, .585, .61, lambda p: True, .03, 480)
    R.add("shin", wh, lambda bm: shell(bm, (.089, .014, .33), (.066, .082, .15), (-56, 56), (-40, 48), .008, (.75, .6), 8, 7, bv=.003), "calf_l")
    R.add("pipe", G, lambda bm: box(bm, (-.40, -.013, 1.441), (.12, .003, .004), bv=0), "upperarm_r", True)
    cyber_arm(R, "l", fr, wh, met, rub, 1., G); [R.add("shpad", blk, lambda bm: shell(bm, (s * .222, .066, 1.45), (.104, .10, .092), (0, 180) if s > 0 else (180, 360), (-24, 89), .009, (.85, .85), 12, 8, (0, s * 14, 0), .003), "upperarm_" + k) for s, k in ((1, "l"), (-1, "r"))]; R.add("shglow", G, lambda bm: shell(bm, (-.222, .066, 1.45), (.1145, .1105, .1025), (222, 318), (-14, -9), .004, (.85, .85), 10, 1, (0, -14, 0), 0), "upperarm_r", True); R.add("shglow", G, lambda bm: shell(bm, (.222, .066, 1.45), (.1145, .1105, .1025), (42, 138), (-14, -9), .004, (.85, .85), 10, 1, (0, 14, 0), 0), "upperarm_l", True); R.add("shpad2", blu, lambda bm: shell(bm, (-.222, .066, 1.45), (.1145, .1105, .1025), (215, 325), (6, 40), .006, (.85, .85), 8, 4, (0, -14, 0), .002), "upperarm_r")
    R.hand("r", lea, .0022, .728); R.add("glov", blk, lambda bm: (box(bm, (-.812, .063, 1.462), (.07, .07, .012), bv=.005), [box(bm, (-.866, y, 1.4565), (.022, .017, .012), bv=.004) for y in (.035, .06, .083, .106)]), "hand_r"); ringstrap2 = None
    # 外套上的霓虹滾邊、全像標籤、警語條碼
    R.cloth("hemglow", G, [((0, 0, .980), UP), ((0, 0, .992), UP)], lambda p: .980 < p.z < .992 and abs(p.x) < .28, .043, fold=0, tris=900, fine=0, lip=False, glow=True)
    R.cloth("slglow", G, [((-.602, 0, 0), (1, 0, 0)), ((-.592, 0, 0), (1, 0, 0))], lambda p: -.602 < p.x < -.592, .034, fold=0, tris=500, fine=0, lip=False, glow=True)
    R.cloth("slblue", T.make("BlueCloth", (.02, .12, .34), .7, kind="nylon", col2=(.015, .08, .24)), [((-.59, 0, 0), (1, 0, 0)), ((-.50, 0, 0), (1, 0, 0))], lambda p: -.59 < p.x < -.50, .034, fold=.004, tris=420)
    R.text("晨曦競技", txt, (-.175, -.128, 1.37), (88, 0, -52), .024, "spine_03"); R.text("|||||| || |||| |", txt, (.085, -.193, 1.235), (92, 0, 24), .016, "spine_03")
    helmet_seven(R, blk, wh, blu, met, rub, G); spinejack(R, met, rub, G)
def helmet_seven(R, blk, wh, blu, met, rub, G):
    C = (0, -.008, 1.705); H = "Head"
    R.add("skull", wh, lambda bm: shell(bm, C, (.098, .124, .128), (48, 312), (-22, 90), .008, (.9, .92), 26, 14, bv=.003), H); R.add("brow", wh, lambda bm: shell(bm, C, (.099, .127, .128), (-50, 50), (24, 90), .009, (.86, .92), 14, 9, bv=.003), H)
    R.add("crest", blk, lambda bm: shell(bm, C, (.03, .137, .139), (0, 360), (30, 90), .006, (.7, .95), 14, 9, bv=.003), H)
    R.add("visorb", blk, lambda bm: shell(bm, C, (.095, .121, .12), (-62, 62), (-20, 27), .006, (.84, .9), 18, 8, bv=.002), H); R.add("visor", G, lambda bm: (shell(bm, C, (.0985, .1262, .126), (-50, 50), (3, 11), .003, (.84, .9), 18, 2, bv=0), shell(bm, C, (.0985, .1262, .126), (14, 30), (-4, -1), .003, (.84, .9), 4, 1, bv=0)), H, True)
    def jaw(bm):
        shell(bm, (0, -.018, 1.655), (.079, .104, .085), (-74, 74), (-54, 16), .009, (.72, .8), 16, 9, bv=.003, warp=lambda q: Vector((q.x * (1 - .28 * sm(0, -.07, q.z)), q.y - .012 * sm(0, -.05, q.z), q.z)))
    R.add("jaw", blk, jaw, H); R.add("vents", met, lambda bm: [rod(bm, (s * .042, -.112, 1.625), (s * .050, -.128, 1.622), .0165, n=18, bv=.003) for s in (-1, 1)], H); R.add("ventin", rub, lambda bm: [box(bm, (s * .050, -.1295, 1.622 + i * .008 - .008), (.022, .003, .003), (0, 0, s * 32), .001, 1) for s in (-1, 1) for i in range(3)], H)
    R.add("chin", wh, lambda bm: box(bm, (0, -.128, 1.612), (.034, .022, .05), (-14, 0, 0), .007, 2, (.8, .8)), H); R.add("ears", met, lambda bm: [rod(bm, (s * .088, .0, 1.70), (s * .112, .0, 1.70), .032, .028, 22, .004) for s in (-1, 1)], H); R.add("ears2", blu, lambda bm: [rod(bm, (s * .11, .0, 1.70), (s * .117, .0, 1.70), .019, n=6, bv=.002) for s in (-1, 1)], H)
    R.add("ant", blk, lambda bm: (box(bm, (.112, .034, 1.755), (.008, .026, .11), (22, 0, 0), .003, 2, (1, .35)), box(bm, (-.112, .034, 1.735), (.008, .024, .06), (22, 0, 0), .003, 2, (1, .5))), H); R.add("hose", rub, lambda bm: [cable(bm, [(s * .055, -.105, 1.61), (s * .085, -.075, 1.575), (s * .078, -.02, 1.545), (s * .055, .04, 1.535)], .0085, 8, 6) for s in (-1, 1)], "auto")
    R.add("back", blk, lambda bm: box(bm, (0, .112, 1.665), (.075, .03, .075), (8, 0, 0), .01, 2, (.8, .8)), H)


# ================================================================== 更多共用件
def skirt(R, mat, z0=1.0, z1=.40, r0=(.172, .142), r1=(.27, .25), split=(-16, 16), wave=.02, n=52, rows=12, glow=None, name="skirt", back=0.):
    """大衣下襬：跟著骨盆和大腿擺動；split 是前開口的角度"""
    def f(bm):
        g = []; a0, a1 = split[1], split[0] + 360
        for d in (.004, -.004):
            G = []
            for j in range(rows + 1):
                t = j / rows; z = z0 + (z1 - z0) * t; row = []
                for i in range(n + 1):
                    a = math.radians(a0 + (a1 - a0) * i / n); w = wave * t * (math.sin(a * 9 + R.seed) * .6 + math.sin(a * 17 + 2) * .4) + noise.noise(Vector((math.sin(a) * 3, math.cos(a) * 3, z * 5 + R.seed))) * .02 * t; rx, ry = r0[0] + (r1[0] - r0[0]) * t ** 1.15 + w + d, r0[1] + (r1[1] - r0[1]) * t ** 1.15 + w + d; row.append(bm.verts.new((math.sin(a) * rx, .012 - math.cos(a) * ry + back * t * t, z + .012 * math.sin(a * 5) * t)))
                G.append(row)
            g.append(G)
        for j in range(rows):
            for i in range(n): bm.faces.new((g[0][j][i], g[0][j + 1][i], g[0][j + 1][i + 1], g[0][j][i + 1])); bm.faces.new((g[1][j][i], g[1][j][i + 1], g[1][j + 1][i + 1], g[1][j + 1][i]))
            for i in (0, n): bm.faces.new((g[0][j][i], g[1][j][i], g[1][j + 1][i], g[0][j + 1][i]))
        for i in range(n): bm.faces.new((g[0][rows][i], g[1][rows][i], g[1][rows][i + 1], g[0][rows][i + 1]))
    def w(p):
        s = sm(z0 - .06, .62, p.z) * .82; l = sm(-.11, .11, p.x); k = sm(.56, .36, p.z) * .4 * (p.y > -.05); return {"pelvis": 1 - s, "thigh_l": s * l * (1 - k), "thigh_r": s * (1 - l) * (1 - k), "calf_l": s * l * k, "calf_r": s * (1 - l) * k}
    R.add(name, mat, f, w, smooth=70)
    if glow:
        def e(bm):
            rs = []; a0, a1 = split[1], split[0] + 360
            for zz in (0, .009): rs.append([bm.verts.new((math.sin(a) * (r1[0] + .008 + (wave * (math.sin(a * 9 + R.seed) * .6 + math.sin(a * 17 + 2) * .4) + noise.noise(Vector((math.sin(a) * 3, math.cos(a) * 3, z1 * 5 + R.seed))) * .02)), .012 - math.cos(a) * (r1[1] + .008 + (wave * (math.sin(a * 9 + R.seed) * .6 + math.sin(a * 17 + 2) * .4) + noise.noise(Vector((math.sin(a) * 3, math.cos(a) * 3, z1 * 5 + R.seed))) * .02)) + back, z1 + .02 + zz + .012 * math.sin(a * 5))) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))])
            for i in range(n): bm.faces.new((rs[0][i], rs[0][i + 1], rs[1][i + 1], rs[1][i]))
        R.add(name + "g", glow, e, w, True)
def hood(R, mat, up=True, glow=None, c=(0, .012, 1.70), r=(.118, .142, .15), op=56):
    """兜帽：罩住頭，前面開口；下緣接到肩膀"""
    R.add("hood", mat, lambda bm: shell(bm, c, r, (op, 360 - op), (-62, 90), .009, (.95, .95), 28, 14, (0, 0, 0), .003, warp=lambda q: Vector((q.x * (1 + .32 * sm(-.05, -.15, q.z)), q.y * (1 + .12 * sm(-.05, -.15, q.z)) + .03 * sm(.03, .15, q.z) * (q.y > 0) + .006 * math.sin(q.z * 60 + q.x * 30), q.z + .004 * math.sin(q.y * 70)))), lambda p: {"Head": sm(1.54, 1.63, p.z), "spine_03": 1 - sm(1.54, 1.63, p.z)})
    if glow: R.add("hoodg", glow, lambda bm: shell(bm, c, (r[0] + .003, r[1] + .003, r[2] + .003), (op - .5, op + 2.6), (-40, 70), .009, (.95, .95), 1, 14, (0, 0, 0), 0), "Head", True); R.add("hoodg2", glow, lambda bm: shell(bm, c, (r[0] + .003, r[1] + .003, r[2] + .003), (360 - op - 2.6, 360 - op + .5), (-40, 70), .009, (.95, .95), 1, 14, (0, 0, 0), 0), "Head", True)
def gloves(R, sides, mat, plate, wrist=.728):
    for k in sides:
        s = 1 if k == "l" else -1; R.hand(k, mat, .0022, wrist); R.add("glov", plate, lambda bm: (box(bm, (s * .812, .063, 1.462), (.07, .07, .012), bv=.005), [box(bm, (s * .866, y, 1.4565), (.022, .017, .012), bv=.004) for y in (.035, .06, .083, .106)]), "hand_" + k)
def kneepads(R, plate, web, k=1.): 
    for s, b in ((1, "l"), (-1, "r")): R.add("knee", plate, lambda bm: (shell(bm, (s * .089, .0, .515), (.074 * k, .092 * k, .088 * k), (-62, 62), (-48, 50), .01, (.75, .8), 8, 7, bv=.003), shell(bm, (s * .089, .0, .515), (.05 * k, .104 * k, .05 * k), (-40, 40), (-40, 40), .008, (.7, .8), 5, 4, bv=.002)), "calf_" + b)
    R.band("kstrap", web, .435, .46, lambda p: True, .031, 480); R.band("kstrap", web, .585, .61, lambda p: True, .03, 480)
def shpads(R, plate, k=1., glow=None, th=.009, top=89):
    for s, b in ((1, "l"), (-1, "r")):
        R.add("shpad", plate, lambda bm: shell(bm, (s * .222, .066, 1.45), (.094 * k, .09 * k, .083 * k), (0, 180) if s > 0 else (180, 360), (-24, top), th, (.8, .8), 12, 7, (0, s * 14, 0), .003), "upperarm_" + b)
        if glow: R.add("shglow", glow, lambda bm: shell(bm, (s * .222, .066, 1.45), (.094 * k + th, .09 * k + th, .083 * k + th), (42, 138) if s > 0 else (222, 318), (-14, -9), .003, (.8, .8), 10, 1, (0, s * 14, 0), 0), "upperarm_" + b, True)
def chest(R, plate, c=(0, .015, 1.315), r=(.158, .178, .16), lon=42, lat=(-26, 34), th=.012): R.add("chestpl", plate, lambda bm: shell(bm, c, r, (-lon, lon), lat, th, (.62, .7), 12, 8, bv=.004), "spine_03"); R.add("backpl", plate, lambda bm: shell(bm, c, (r[0] + .006, r[1] - .004, r[2]), (180 - lon, 180 + lon), (lat[0] - 8, lat[1] + 4), th, (.62, .7), 10, 8, bv=.004), "spine_03")
def base(T, cloth=(.034, .037, .043), pan=(.05, .05, .05), paint=(.05, .054, .058), wear=.9):
    d = dict(jk=T.make("Jacket", cloth, .78, kind="nylon", col2=[v * .66 for v in cloth]), pn=T.make("Pants", pan, .86, kind="cloth", col2=[v * .66 for v in pan]), kn=T.make("Knit", (.016, .017, .02), .92, kind="knit"), lea=T.make("Leather", (.05, .038, .03), .46, kind="leather"), web=T.make("Web", (.026, .028, .028), .85, kind="nylon"), pt=T.make("Paint", paint, .42, .2, "paint", wear=wear), blk=T.make("BlackPaint", (.026, .029, .034), .4, .25, "paint", wear=.8), met=T.make("Metal", (.34, .35, .36), .3, 1., "paint", wear=.5, wcol=(.62, .63, .64)), fr=T.make("Frame", (.05, .053, .058), .38, .9, "paint", wear=.9), rub=T.make("Rubber", (.013, .013, .014), .62, kind="rubber"), txt=T.make("Print", (.62, .66, .68), .7, kind="rubber", dirt=.2)); return type("K", (), d)
def gasket(R, m, sides=(1, -1)):
    for s in sides: R.cloth("gasket", m, [((s * .15, 0, 0), (1, 0, 0)), ((s * .30, 0, 0), (1, 0, 0)), ((0, 0, 1.24), UP)], lambda p: .15 < p.x * s < .30 and p.z > 1.24, .008, fold=.006, tris=600)
def collar(R, m, G=None, h=36): R.add("collar", m, lambda bm: shell(bm, (0, .004, 1.50), (.082, .092, .11), (24, 336), (-6, h), .008, (1, .5), 24, 4, (6, 0, 0), .002), "spine_03"); G and R.add("colpipe", G, lambda bm: shell(bm, (0, .004, 1.50), (.085, .095, .114), (30, 330), (h - 3, h - .5), .007, (1, .5), 24, 1, (6, 0, 0), 0), "spine_03", True)
HC = (0, -.008, 1.705)

# ================================================================== 霓影：連帽亮面短外套、跑者刀鋒義肢
def neon(R):
    T = R.mt; K = base(T, (.02, .018, .024), (.022, .021, .026), (.30, .05, .16)); G = T.glow((1, .16, .55)); vin = T.make("Vinyl", (.075, .018, .052), .24, .1, kind="vinyl", col2=(.03, .012, .026)); pink = T.make("PinkCloth", (.42, .03, .17), .6, kind="nylon", col2=(.3, .02, .12)); wh = T.make("White", (.42, .42, .43), .36, .1, "paint", wear=.9)
    pants(R, K.pn, hem=.50, off=.006, loose=.002, tris=1900, fold=.007); neck(R, K.kn); jacket(R, vin, hem=1.10, cl=.70, cr=.70, off=.013, loose=.013, fold=.016, tris=5000)
    R.cloth("top", K.kn, [((0, 0, .96), UP), ((0, 0, 1.16), UP)], lambda p: .96 < p.z < 1.16 and abs(p.x) < .25, .006, fold=.005, tris=700); R.cloth("hemg", G, [((0, 0, 1.108), UP), ((0, 0, 1.119), UP)], lambda p: 1.108 < p.z < 1.119 and abs(p.x) < .26, .029, fold=0, tris=700, fine=0, lip=False, glow=True)
    for s in (1, -1):
        R.cloth("slp", pink, [((s * .50, 0, 0), (1, 0, 0)), ((s * .60, 0, 0), (1, 0, 0))], lambda p, s=s: .50 < p.x * s < .60, .038, fold=.004, tris=420); R.cloth("slg", G, [((s * .612, 0, 0), (1, 0, 0)), ((s * .622, 0, 0), (1, 0, 0))], lambda p, s=s: .612 < p.x * s < .622, .037, fold=0, tris=420, fine=0, lip=False, glow=True)
    hood(R, vin, glow=G); gloves(R, "lr", K.lea, K.blk); R.add("facesk", K.blk, lambda bm: shell(bm, HC, (.082, .108, .12), (-88, 88), (-20, 89), .005, (.9, .9), 16, 9, bv=.002), "Head")
    def mask(bm): shell(bm, (0, -.018, 1.655), (.075, .102, .082), (-78, 78), (-56, 14), .008, (.78, .8), 16, 9, bv=.003, warp=lambda q: Vector((q.x * (1 - .3 * sm(0, -.07, q.z)), q.y - .008 * sm(0, -.05, q.z), q.z)))
    R.add("mask", wh, mask, "Head"); R.add("mfil", K.met, lambda bm: [rod(bm, (s * .048, -.098, 1.628), (s * .064, -.118, 1.624), .02, n=18, bv=.003) for s in (1, -1)], "Head"); R.add("mfg", G, lambda bm: [ring(bm, (s * .0645, -.1185, 1.624), (s * .6, -.8, 0), .0125, .0018, 16, 5) for s in (1, -1)], "Head", True)
    R.add("goggle", K.blk, lambda bm: shell(bm, HC, (.09, .118, .118), (-70, 70), (-2, 26), .009, (.85, .9), 18, 5, bv=.003), "Head"); R.add("gogg", G, lambda bm: [shell(bm, HC, (.0995, .1275, .1275), (a, b), (z, z + 4.5), .002, (.85, .9), 10, 1, bv=0) for a, b, z in ((-56, -6, 12), (6, 56, 12), (-40, 40, 3))], "Head", True)
    # 刀鋒義肢
    for s, k in ((1, "l"), (-1, "r")):
        x = s * .089; C, F = "calf_" + k, "foot_" + k
        R.add("kj", K.met, lambda bm: (rod(bm, (x - .058, .004, .515), (x + .058, .004, .515), .043, n=22, bv=.005), rod(bm, (x - .064, .004, .515), (x + .064, .004, .515), .02, n=6, bv=.003)), C); R.add("shin", wh, lambda bm: shell(bm, (x, .012, .345), (.052, .058, .17), (-96, 96), (-58, 58), .007, (.8, .6), 12, 9, bv=.003), C); R.add("shin2", K.blk, lambda bm: shell(bm, (x, .012, .345), (.046, .056, .16), (100, 260), (-56, 56), .006, (.8, .6), 10, 8, bv=.003), C)
        R.add("pst", K.met, lambda bm: [(rod(bm, (x + a * .026, .066, .44), (x + a * .024, .062, .30), .009, n=10), rod(bm, (x + a * .024, .062, .32), (x + a * .018, .052, .19), .005, n=8)) for a in (1, -1)], C); R.add("sg", G, lambda bm: box(bm, (x, -.0535, .35), (.006, .004, .15), bv=0), C, True)
        def bl(bm):
            P = [(.03, .215), (.062, .17), (.076, .115), (.055, .062), (.005, .032), (-.06, .017), (-.13, .012), (-.185, .02)]; rows = []
            for i, (y, z) in enumerate(P): a, b = Vector(P[max(0, i - 1)]), Vector(P[min(len(P) - 1, i + 1)]); d = (b - a).normalized(); n = Vector((-d.y, d.x)); w = .03 + .012 * sm(.12, .02, z); rows.append([bm.verts.new((x + q * w, y + n.x * h * .006, z + n.y * h * .006)) for q, h in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for q, w in zip(rows, rows[1:]): [bm.faces.new((q[j], q[(j + 1) % 4], w[(j + 1) % 4], w[j])) for j in range(4)]
            bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < .001 and e.calc_length() > .02], cuts=2, smooth=1.)
        R.add("blade", K.blk, bl, lambda p, C=C, F=F, k=k: {C: sm(.09, .17, p.z), F: (1 - sm(.09, .17, p.z)) * sm(-.14, -.08, p.y), "ball_" + k: (1 - sm(.09, .17, p.z)) * (1 - sm(-.14, -.08, p.y))}); R.add("tread", K.rub, lambda bm: [box(bm, (x, -.03 - i * .03, .008), (.082, .02, .012), bv=.003) for i in range(2)], F); R.add("tread", K.rub, lambda bm: [box(bm, (x, -.105 - i * .027, .006), (.084, .018, .012), bv=.003) for i in range(3)], "ball_" + k); R.add("ank", K.met, lambda bm: rod(bm, (x - .034, .03, .2), (x + .034, .03, .2), .021, n=16, bv=.003), C)
    ringstrap(R, K.web, K.met, (0, .012, .99), (.150, .124), "pelvis", .036, 0, (0, -.118, .99)); pouch(R, K.web, K.met, (.146, .01, .945), (.065, .045, .1), "pelvis", (0, 0, 84)); R.band("thst", K.web, .74, .765, lambda p: p.x < 0, .013); pouch(R, K.lea, K.met, (-.172, .0, .75), (.07, .034, .15), "thigh_r", (0, 0, -90))
    R.text("霓影", G, (.0, .152, 1.36), (90, 0, 180), .085, "spine_03"); R.parts[-1]["glow"] = True; R.text("NO.1", K.txt, (.085, -.158, 1.36), (88, 0, 24), .034, "spine_03"); spinejack(R, K.met, K.rub, G, 3)

# ================================================================== 鈦鴉：鳥喙面罩、液壓外骨骼、厚重防彈甲
def exo(R, side, fr, met, rub, G):
    s = 1 if side == "l" else -1; X = lambda x, y, z: (s * x, .067 + y, 1.441 + z); U, L, T_, C = ("%s_" % n + side for n in ("upperarm", "lowerarm", "thigh", "calf"))
    R.add("ex", fr, lambda bm: (box(bm, X(.33, .073, 0), (.24, .018, .03), bv=.005), rod(bm, X(.466, .055, 0), X(.466, .098, 0), .03, n=18, bv=.004)), U); R.add("ex", fr, lambda bm: box(bm, X(.60, .066, 0), (.23, .016, .026), bv=.005), L); R.add("exp", met, lambda bm: (rod(bm, X(.25, .088, .02), X(.38, .09, .024), .011, n=12, bv=.002), rod(bm, X(.36, .09, .024), X(.46, .09, .018), .006, n=8)), U)
    x = lambda z, o=0: s * (.089 + .108 + o); R.add("ex", fr, lambda bm: (box(bm, (x(0), .0, .74), (.02, .034, .36), bv=.005), rod(bm, (x(0, -.02), .0, .53), (x(0, .022), .0, .53), .036, n=20, bv=.004), rod(bm, (x(0, -.03), .0, .93), (x(0, .016), .0, .93), .038, n=20, bv=.004)), T_); R.add("ex", fr, lambda bm: box(bm, (x(0, -.008), .012, .33), (.018, .03, .36), bv=.005), C); R.add("exp", met, lambda bm: (rod(bm, (x(0, .014), -.022, .86), (x(0, .014), -.026, .70), .013, n=12, bv=.002), rod(bm, (x(0, .014), -.025, .72), (x(0, .012), -.02, .56), .007, n=8)), T_); R.add("exg", G, lambda bm: box(bm, (x(0, .024), .0, .53), (.003, .012, .012), bv=0), T_, True); R.add("exc", rub, lambda bm: cable(bm, [(x(0, .01), .02, .92), (x(0, .02), .045, .75), (x(0, .02), .04, .56), (x(0, .01), .035, .40)], .006, 6, 5), "auto")
def crow(R):
    T = R.mt; K = base(T, (.082, .075, .06), (.07, .064, .052), (.085, .083, .078)); G = T.glow((1, .55, .10)); amb = T.make("Amber", (.42, .20, .03), .42, .15, "paint", wear=1.)
    pants(R, K.pn, loose=.02); boots(R, K.lea, K.rub, K.met, plate=K.fr); neck(R, K.kn); jacket(R, K.jk, hem=.94, off=.018, loose=.018, tris=4300); vest(R, K.web, K.pt, K.met, 1.06, 1.43, .042, .17); chest(R, K.pt, (0, .015, 1.31), (.18, .198, .18), 58, (-30, 36), .018)
    R.add("chest3", amb, lambda bm: shell(bm, (0, .015, 1.31), (.198, .216, .198), (14, 40), (12, 32), .007, (.62, .7), 6, 4, bv=.002), "spine_03"); R.add("abd", K.blk, lambda bm: [shell(bm, (0, .012, 1.13 - i * .055), (.166, .158, .08), (-44, 44), (-18, 20), .013, (.7, .8), 10, 3, bv=.003) for i in range(2)], "spine_01")
    shpads(R, K.pt, 1.32, G, .013); [R.add("shp2", amb, lambda bm: shell(bm, (s * .235, .066, 1.47), (.142, .134, .128), (30, 150) if s > 0 else (210, 330), (26, 44), .007, (.8, .8), 9, 3, (0, s * 14, 0), .002), "upperarm_" + b) for s, b in ((1, "l"), (-1, "r"))]
    for s, b in ((1, "l"), (-1, "r")): R.add("thp", K.pt, lambda bm: shell(bm, (s * .092, .0, .735), (.112, .124, .16), (-58, 58), (-46, 46), .012, (.75, .6), 9, 7, bv=.003), "thigh_" + b); R.add("shn", K.pt, lambda bm: shell(bm, (s * .089, .014, .33), (.074, .092, .15), (-60, 60), (-46, 50), .011, (.75, .6), 8, 7, bv=.003), "calf_" + b); R.add("fore", K.pt, lambda bm: shell(bm, (s * .60, .067, 1.441), (.066, .062, .125), (150, 330) if s > 0 else (30, 210), (-50, 48), .01, (.8, .5), 9, 7, (0, 90 * s, 0), .003), "lowerarm_" + b); exo(R, b, K.fr, K.met, K.rub, G)
    kneepads(R, K.blk, K.web, 1.12); gloves(R, "lr", K.lea, K.pt); skirt(R, K.lea, .99, .66, (.178, .150), (.235, .205), (-62, 62), .008, 40, 6); ringstrap(R, K.web, K.met, (0, .012, 1.0), (.178, .150), "pelvis", .05, 0, (0, -.146, 1.0)); [pouch(R, K.web, K.met, (x, -.152, .955), (.062, .042, .09), "pelvis") for x in (-.1, .1)]
    R.add("pack", K.pt, lambda bm: (box(bm, (0, .245, 1.29), (.24, .10, .30), bv=.02, seg=3, taper=(.86, .8)), [rod(bm, (s * .075, .27, 1.40), (s * .10, .285, 1.56), .028, .034, 16, .004) for s in (1, -1)]), "spine_03"); R.add("packg", G, lambda bm: [box(bm, (0, .294, 1.22 + i * .035), (.12, .004, .008), bv=0) for i in range(3)], "spine_03", True)
    # 鳥喙面罩
    R.add("skull", K.pt, lambda bm: shell(bm, HC, (.101, .127, .13), (52, 308), (-26, 90), .01, (.88, .92), 24, 14, bv=.003), "Head"); R.add("brow", K.blk, lambda bm: shell(bm, HC, (.101, .128, .13), (-54, 54), (14, 90), .011, (.84, .92), 16, 10, bv=.003), "Head"); R.add("face", K.blk, lambda bm: shell(bm, HC, (.09, .114, .125), (-64, 64), (-52, 16), .007, (.84, .85), 16, 9, bv=.002), "Head")
    def beak(bm):
        rows = []
        for i in range(8): t = i / 7; y = -.108 - .135 * t; z = 1.672 - .075 * t * t - .008 * t; w, h = .043 * (1 - t) ** .75 + .004, .042 * (1 - t) ** .6 + .004; rows.append([bm.verts.new((math.copysign(abs(math.sin(a)) ** .8, math.sin(a)) * w, y, z + math.cos(a) * h * (1.1 if math.cos(a) > 0 else .7))) for a in (k / 14 * math.tau for k in range(14))])
        for q, w in zip(rows, rows[1:]): [bm.faces.new((q[j], q[(j + 1) % 14], w[(j + 1) % 14], w[j])) for j in range(14)]
        bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1])
    R.add("beak", K.pt, beak, "Head"); R.add("beakl", amb, lambda bm: box(bm, (0, -.17, 1.706), (.008, .10, .008), (18, 0, 0), .002), "Head"); R.add("nost", K.rub, lambda bm: [rod(bm, (s * .022, -.15, 1.672), (s * .036, -.156, 1.67), .009, n=12) for s in (1, -1)], "Head"); R.add("eyes", K.met, lambda bm: [rod(bm, (s * .038, -.10, 1.724), (s * .046, -.13, 1.724), .024, n=20, bv=.003) for s in (1, -1)], "Head"); R.add("eyeg", G, lambda bm: [rod(bm, (s * .046, -.128, 1.724), (s * .0468, -.1325, 1.724), .017, n=18) for s in (1, -1)], "Head", True)
    R.add("hose", K.rub, lambda bm: [cable(bm, [(s * .035, -.13, 1.635), (s * .085, -.10, 1.585), (s * .105, .02, 1.55), (s * .085, .20, 1.50)], .011, 8, 6) for s in (1, -1)], "auto"); R.text("鴉", K.txt, (-.09, -.226, 1.36), (86, 0, -22), .06, "spine_03"); R.text("TI-CROW 03", K.txt, (.06, -.233, 1.268), (92, 0, 12), .017, "spine_03"); spinejack(R, K.met, K.rub, G, 3)

# ================================================================== 幽頻：長雨衣、多鏡片護目鏡、背上天線
def ghost(R):
    T = R.mt; K = base(T, (.05, .062, .055), (.055, .06, .057), (.07, .085, .078)); G = T.glow((.18, 1, .45)); coat = T.make("Rain", (.055, .105, .084), .26, .0, kind="vinyl", col2=(.034, .064, .052), dirt=.5)
    pants(R, K.pn, off=.003, loose=.003, fold=.006); boots(R, K.lea, K.rub, K.met, glow=G); neck(R, K.kn); jacket(R, coat, hem=.985, off=.022, loose=.02, fold=.018, tris=5000); skirt(R, coat, 1.0, .36, (.205, .176), (.30, .285), (-14, 14), .022, 60, 13, G); hood(R, coat, glow=G); collar(R, coat); gloves(R, "lr", K.kn, K.blk)
    R.cloth("lap", K.web, [((.012, 0, 0), (1, 0, 0)), ((-.012, 0, 0), (1, 0, 0)), ((0, 0, 1.0), UP), ((0, 0, 1.46), UP)], lambda p: abs(p.x) < .012 and 1.0 < p.z < 1.46 and p.y < 0, .046, fold=0, tris=160, fine=0); R.add("btn", K.met, lambda bm: [rod(bm, (0, -.178 + ga(z, 1.3, .2) * -.012, z), (0, -.19 - ga(z, 1.3, .2) * .012, z), .008, n=10) for z in (1.06, 1.16, 1.26, 1.36)], "spine_02")
    R.add("facesk", K.blk, lambda bm: shell(bm, HC, (.084, .110, .122), (-86, 86), (-54, 89), .005, (.9, .88), 18, 12, bv=.002), "Head"); R.add("gog", K.met, lambda bm: (box(bm, (0, -.112, 1.722), (.15, .032, .05), bv=.012), [rod(bm, p, (p[0] * 1.06, p[1] - q, p[2]), r, n=20, bv=.003) for p, q, r in (((.036, -.118, 1.726), .034, .025), ((-.034, -.118, 1.73), .022, .019), ((-.066, -.108, 1.708), .026, .012), ((-.018, -.118, 1.69), .02, .010))]), "Head"); R.add("gogl", G, lambda bm: [rod(bm, (p[0] * 1.06, p[1] - q + .004, p[2]), (p[0] * 1.06, p[1] - q - .0015, p[2]), r * .72, n=16) for p, q, r in (((.036, -.118, 1.726), .034, .025), ((-.034, -.118, 1.73), .022, .019), ((-.066, -.108, 1.708), .026, .012), ((-.018, -.118, 1.69), .02, .010))], "Head", True)
    R.add("resp", K.blk, lambda bm: (box(bm, (0, -.112, 1.632), (.07, .045, .055), bv=.014, seg=3, taper=(.8, .8)), [rod(bm, (s * .032, -.118, 1.628), (s * .058, -.126, 1.622), .017, n=16, bv=.003) for s in (1, -1)]), "Head")
    R.add("pack", K.pt, lambda bm: (box(bm, (0, .225, 1.27), (.25, .11, .34), bv=.014), [box(bm, (x, .287, z), (.10, .018, .07), bv=.004) for x in (-.056, .056) for z in (1.18, 1.27, 1.36)], [rod(bm, (x, .23, 1.42), (x * 1.15, .25, h), .004, .0025, 6) for x, h in ((-.10, 1.98), (-.07, 1.82), (.10, 1.90))], rod(bm, (.10, .23, 1.44), (.102, .232, 1.50), .012, n=10)), "spine_03"); R.add("packg", G, lambda bm: [box(bm, (x + dx, .2975, z), (.007, .004, .007), bv=0) for x in (-.056, .056) for z in (1.165, 1.255, 1.345) for dx in (-.034, -.018, -.002, .03)] + [rod(bm, (-.115, .2525, 1.976), (-.1152, .2527, 1.99), .006, n=8)], "spine_03", True)
    R.add("wires", K.rub, lambda bm: [cable(bm, [(s * (.05 + i * .014), .17, 1.42 - i * .02), (s * (.10 + i * .012), .16, 1.50), (s * (.20 + i * .01), .115, 1.485), (s * .34, .10, 1.475 - i * .012), (s * .52, .095, 1.46 - i * .012), (s * .66, .09, 1.455 - i * .01)], .0055, 6, 5) for s in (1, -1) for i in range(3)], "auto"); R.add("deck", K.blk, lambda bm: box(bm, (.60, .020, 1.455), (.16, .035, .075), (0, 0, 0), .006), "lowerarm_l"); R.add("deckg", G, lambda bm: (box(bm, (.60, .0015, 1.46), (.115, .003, .04), bv=0), [box(bm, (.545 + i * .018, .0015, 1.428), (.008, .003, .006), bv=0) for i in range(6)]), "lowerarm_l", True)
    ringstrap(R, K.web, K.met, (0, .012, 1.0), (.214, .186), "pelvis", .04, 0, (0, -.18, 1.0)); [pouch(R, K.web, K.met, (x, -.17 + abs(x) * .3, .965), (.06, .04, .085), "pelvis", (0, 0, x * 200)) for x in (-.13, .13)]; R.text("幽頻 GHOSTBAND", K.txt, (.0, .3, 1.445), (90, 0, 180), .022, "spine_03"); spinejack(R, K.met, K.rub, G, 4)

# ================================================================== 敵人
def guardhelm(R, K, G, face="band", pt=None):
    pt = pt or K.pt; R.add("skull", pt, lambda bm: shell(bm, HC, (.105, .130, .132), (0, 360), (4, 90), .01, (.92, .92), 30, 11, bv=.003), "Head"); R.add("rim", pt, lambda bm: shell(bm, HC, (.106, .130, .13), (66, 294), (-34, 6), .01, (.9, .9), 20, 6, bv=.003), "Head"); R.add("face", K.blk, lambda bm: shell(bm, HC, (.092, .119, .13), (-70, 70), (-58, 10), .007, (.8, .82), 18, 10, bv=.002), "Head")
    R.add("jawp", K.fr, lambda bm: (box(bm, (0, -.122, 1.622), (.062, .03, .05), (-10, 0, 0), .009, 2, (.85, .85)), [rod(bm, (s * .05, -.105, 1.632), (s * .066, -.122, 1.628), .017, n=16, bv=.003) for s in (1, -1)]), "Head"); R.add("rail", K.fr, lambda bm: (box(bm, (0, -.134, 1.775), (.036, .02, .034), (-24, 0, 0), .004), [box(bm, (s * .112, .0, 1.715), (.018, .075, .03), bv=.004) for s in (1, -1)]), "Head")
    if face == "band": R.add("vis", G, lambda bm: shell(bm, HC, (.0995, .1265, .1375), (-52, 52), (-6, 4), .003, (.8, .82), 18, 2, bv=0), "Head", True)
def trooper(R):
    T = R.mt; K = base(T, (.075, .083, .096), (.062, .068, .08), (.13, .137, .145)); G = T.glow((1, .56, .10)); yel = T.make("Yellow", (.50, .30, .03), .5, .1, "paint", wear=1.)
    pants(R, K.pn); boots(R, K.lea, K.rub, K.met, plate=K.blk); neck(R, K.kn); jacket(R, K.jk, tris=4300); vest(R, K.web, K.pt, K.met, 1.06, 1.42, .038, .162); chest(R, K.pt, (0, .015, 1.31), (.170, .190, .17), 46, (-32, 34), .014); shpads(R, K.pt, 1.17, None); kneepads(R, K.pt, K.web); gloves(R, "lr", K.lea, K.blk); collar(R, K.jk, None, 26)
    [pouch(R, K.web, K.met, (x, -.182 + abs(x) * .25, 1.13), (.066, .042, .11), "spine_02", (0, 0, x * 170)) for x in (-.078, 0, .078)]; ringstrap(R, K.web, K.met, (0, .012, 1.0), (.172, .144), "pelvis", .046, 0, (0, -.14, 1.0)); pouch(R, K.web, K.met, (.17, .0, .95), (.085, .055, .12), "pelvis", (0, 0, 86)); pouch(R, K.web, K.met, (-.17, .0, .95), (.075, .05, .10), "pelvis", (0, 0, -86))
    R.text("晨曦", K.txt, (-.048, -.2105, 1.352), (86, 0, -10), .056, "spine_03"); R.text("DAWN SECURITY", K.txt, (.0, -.2115, 1.292), (91, 0, 0), .0185, "spine_03"); R.text("晨曦保全", K.txt, (0, .2075, 1.36), (90, 0, 180), .055, "spine_03"); R.add("tab", yel, lambda bm: shell(bm, (0, .015, 1.31), (.186, .206, .186), (16, 34), (16, 24), .004, (.62, .7), 4, 2, bv=0), "spine_03"); R.add("radio", K.blk, lambda bm: (box(bm, (.118, -.142, 1.395), (.04, .03, .07), (-8, 0, 30), .005), rod(bm, (.13, -.13, 1.42), (.138, -.12, 1.52), .003, n=6)), "spine_03"); R.add("cg", G, lambda bm: box(bm, (.112, -.159, 1.405), (.012, .004, .012), (0, 0, 30), 0), "spine_03", True)
    [R.cloth("arm", yel if 0 else K.web, [((s * .33, 0, 0), (1, 0, 0)), ((s * .37, 0, 0), (1, 0, 0))], lambda p: .33 < p.x * s < .37, .034, fold=0, tris=300, fine=0) for s in (1, -1)]; [R.cloth("armg", G, [((s * .344, 0, 0), (1, 0, 0)), ((s * .356, 0, 0), (1, 0, 0))], lambda p: .344 < p.x * s < .356, .0365, fold=0, tris=360, fine=0, lip=False, glow=True) for s in (1, -1)]
    guardhelm(R, K, G); R.text("D-17", K.txt, (-.105, -.0, 1.775), (62, 0, -90), .03, "Head"); spinejack(R, K.met, K.rub, G)
def rusher(R):
    T = R.mt; K = base(T, (.08, .06, .055), (.066, .054, .05), (.17, .035, .028), 1.1); G = T.glow((1, .14, .08)); wh = K.fr
    pants(R, K.pn, loose=.02); boots(R, K.lea, K.rub, K.met, plate=K.pt); neck(R, K.kn); jacket(R, K.jk, hem=.94, cl=.262, cr=.262, off=.02, loose=.018, tris=3300); gasket(R, K.rub); vest(R, K.web, K.pt, K.met, 1.05, 1.43, .046, .175); chest(R, K.pt, (0, .015, 1.31), (.192, .208, .185), 62, (-36, 38), .02)
    R.add("riv", K.met, lambda bm: [rod(bm, (x, -.226 + abs(x) ** 2 * 2.2, z), (x, -.236 + abs(x) ** 2 * 2.2, z), .008, n=8) for x in (-.11, -.05, .05, .11) for z in (1.22, 1.41)], "spine_03"); shpads(R, K.pt, 1.55, G, .018, 89); [R.add("spk", K.fr, lambda bm: [rod(bm, (s * (.31 + i * .012), .02 + i * .045, 1.545 - i * .012), (s * (.345 + i * .014), .015 + i * .05, 1.60 - i * .012), .014, .001, 8) for i in range(3)], "upperarm_" + b) for s, b in ((1, "l"), (-1, "r"))]
    cyber_arm(R, "l", K.fr, K.pt, K.met, K.rub, 1.38, G); cyber_arm(R, "r", K.fr, K.pt, K.met, K.rub, 1.38, G); kneepads(R, K.pt, K.web, 1.2); [R.add("thp", K.pt, lambda bm: shell(bm, (s * .092, .0, .735), (.114, .126, .16), (-58, 58), (-46, 46), .014, (.75, .6), 9, 7, bv=.003), "thigh_" + b) for s, b in ((1, "l"), (-1, "r"))]
    ringstrap(R, K.web, K.met, (0, .012, 1.0), (.180, .152), "pelvis", .055, 0, (0, -.148, 1.0)); [pouch(R, K.web, K.met, (x, -.155, .95), (.06, .04, .09), "pelvis") for x in (-.09, .09)]; R.add("tank", K.pt, lambda bm: [(rod(bm, (s * .068, .235, 1.18), (s * .068, .235, 1.42), .058, n=22, bv=.018), rod(bm, (s * .068, .235, 1.42), (s * .068, .235, 1.46), .02, n=12, bv=.003)) for s in (1, -1)], "spine_03"); R.add("tkb", K.fr, lambda bm: [box(bm, (0, .232, z), (.26, .125, .022), bv=.006) for z in (1.23, 1.37)], "spine_03"); R.add("those", K.rub, lambda bm: [cable(bm, [(s * .068, .235, 1.455), (s * .13, .20, 1.53), (s * .21, .12, 1.53), (s * .30, .11, 1.49), (s * .43, .115, 1.455)], .012, 8, 6) for s in (1, -1)], "auto")
    guardhelm(R, K, G, None); R.add("grill", K.fr, lambda bm: [box(bm, (x, -.128, 1.665), (.009, .02, .085), (-6, 0, 0), .003) for x in (-.044, -.022, 0, .022, .044)], "Head"); R.add("eyes", G, lambda bm: [box(bm, (s * .036, -.1385, 1.716), (.036, .012, .013), (0, s * 14, s * 14), 0) for s in (1, -1)], "Head", True); R.text("危險", K.txt, (-.05, -.2375, 1.335), (87, 0, -9), .06, "spine_03"); R.text("BREACH UNIT", K.txt, (.02, -.2385, 1.27), (91, 0, 3), .018, "spine_03"); spinejack(R, K.met, K.rub, G)
def marksman(R):
    T = R.mt; K = base(T, (.040, .044, .050), (.052, .053, .056), (.075, .073, .085)); G = T.glow((.62, .25, 1)); clk = T.make("Cloak", (.12, .108, .088), .92, kind="cloth", col2=(.036, .034, .036), dirt=.8)
    pants(R, K.pn); boots(R, K.lea, K.rub, K.met); neck(R, K.kn); jacket(R, K.jk, tris=4000, hem=.94); hood(R, clk); gloves(R, "r", K.lea, K.blk); vest(R, K.web, K.pt, K.met, 1.08, 1.40, .034, .15)
    # 斗篷：披在背後，肩上圍一圈
    def cape(bm):
        n, rows = 40, 16; G_ = []
        for d in (.004, -.004):
            g = []
            for j in range(rows + 1):
                t = j / rows; z = 1.50 - 1.0 * t; row = []
                for i in range(n + 1):
                    a = math.radians(78 + 204 * i / n); w = (math.sin(a * 11 + 1) * .5 + math.sin(a * 19) * .35) * .022 * sm(.05, .5, t) + noise.noise(Vector((a * 2, z * 4, 3))) * .03 * t; rx = .10 + .15 * sm(0, .12, t) + .06 * t + w + d; ry = .10 + .10 * sm(0, .14, t) + .09 * t + w + d; row.append(bm.verts.new((math.sin(a) * rx, .03 - math.cos(a) * ry, z - .03 * abs(math.sin(a * 6)) * (t > .9) - .02 * (1 - abs(math.cos(a))) * (t < .2))))
                g.append(row)
            G_.append(g)
        for j in range(rows):
            for i in range(n): bm.faces.new((G_[0][j][i], G_[0][j + 1][i], G_[0][j + 1][i + 1], G_[0][j][i + 1])); bm.faces.new((G_[1][j][i], G_[1][j][i + 1], G_[1][j + 1][i + 1], G_[1][j + 1][i]))
    R.add("cape", clk, cape, lambda p: {"spine_03": sm(1.0, 1.3, p.z), "pelvis": (1 - sm(1.0, 1.3, p.z)) * (1 - sm(.95, .6, p.z) * .5), "thigh_l": sm(.95, .6, p.z) * .5 * sm(-.1, .1, p.x), "thigh_r": sm(.95, .6, p.z) * .5 * (1 - sm(-.1, .1, p.x))}, smooth=70); R.add("scarf", clk, lambda bm: [shell(bm, (0, .012, 1.505 + i * .018), (.112 - i * .008, .118 - i * .008, .06), (0, 360), (-30, 34), .012, (1, .9), 26, 4, (6 - i * 5, i * 5 - 4, 0), .003, warp=lambda q: Vector((q.x, q.y, q.z + .008 * math.sin(math.atan2(q.x, q.y) * 5 + i)))) for i in range(2)], "spine_03")
    cyber_arm(R, "l", K.fr, K.pt, K.met, K.rub, .95, G, .26) if 0 else gloves(R, "l", K.lea, K.blk); kneepads(R, K.pt, K.web); R.add("facesk", K.blk, lambda bm: shell(bm, HC, (.084, .110, .122), (-86, 86), (-54, 89), .005, (.9, .88), 18, 12, bv=.002), "Head"); R.add("wrap", clk, lambda bm: [shell(bm, (0, -.012, 1.63 + i * .016), (.082, .108, .05), (-84, 84), (-26, 26), .007, (.9, .85), 14, 3, (0, 0, i * 3 - 3), .002) for i in range(3)], "Head")
    R.add("lens", K.met, lambda bm: (rod(bm, (-.034, -.095, 1.728), (-.038, -.215, 1.728), .027, .022, 22, .004), rod(bm, (-.038, -.20, 1.728), (-.0385, -.232, 1.728), .029, n=22, bv=.004), box(bm, (-.034, -.13, 1.762), (.018, .05, .018), bv=.004), box(bm, (-.07, -.07, 1.728), (.03, .06, .05), bv=.007)), "Head"); R.add("lensg", G, lambda bm: (rod(bm, (-.0385, -.2315, 1.728), (-.0386, -.234, 1.728), .021, n=20), box(bm, (.034, -.1165, 1.726), (.026, .004, .006), bv=0), ring(bm, (-.0365, -.165, 1.728), (0, 1, 0), .0245, .0018, 20, 5)), "Head", True); R.add("lcab", K.rub, lambda bm: [cable(bm, [(-.075, -.05, 1.715 + i * .012), (-.098, .0, 1.70), (-.09, .07, 1.63), (-.05, .10, 1.56)], .005, 6, 6) for i in range(3)], "Head")
    ringstrap(R, K.web, K.met, (0, .012, 1.0), (.166, .138), "pelvis", .04, 0, (0, -.134, 1.0)); R.add("bando", K.web, lambda bm: cable_flat(bm, [(.12, -.10, 1.47), (.075, -.172, 1.36), (.0, -.188, 1.24), (-.08, -.16, 1.12), (-.14, -.08, 1.03)], .045, .008), "spine_03"); R.add("shells", K.met, lambda bm: [rod(bm, (.09 - i * .03, -.176 - .014 * math.sin(i * .55), 1.385 - i * .04 - .028), (.09 - i * .03 + .012, -.176 - .014 * math.sin(i * .55), 1.385 - i * .04 + .028), .0085, .006, 10, .001) for i in range(6)], "spine_03"); R.text("眼", G, (0, .25, 1.37), (84, 0, 180), .12, "spine_03"); R.parts[-1]["glow"] = True; R.text("EYE-04", K.txt, (.05, -.172, 1.15), (90, 0, 12), .022, "spine_02"); spinejack(R, K.met, K.rub, G)
def raincut(R):
    T = R.mt; K = base(T, (.03, .03, .036), (.036, .036, .042), (.055, .058, .064)); G = T.glow((1, .08, .14)); coat = T.make("Coat", (.034, .034, .042), .34, kind="vinyl", col2=(.02, .02, .026), dirt=.6); hat = T.make("Hat", (.20, .205, .21), .3, .85, "paint", col2=(.13, .13, .14), wear=1., wcol=(.6, .6, .6)); red = T.make("RedLac", (.20, .012, .016), .24, .0, "paint", wear=.6)
    pants(R, K.pn, off=.003, loose=.003, fold=.006); boots(R, K.lea, K.rub, K.met, plate=K.fr, glow=G); neck(R, K.kn); jacket(R, coat, hem=.98, cl=.70, cr=.70, off=.02, loose=.018, fold=.017, tris=4600); skirt(R, coat, 1.0, .27, (.202, .174), (.32, .30), (-22, 22), .024, 60, 14, G, back=.03); collar(R, coat, G, 44)
    for k in "lr": s = 1 if k == "l" else -1; R.hand(k, K.met, .001, .735); R.add("wr", K.fr, lambda bm: (ring(bm, (s * .735, .067, 1.441), (1, 0, 0), .034, .008, 20, 8), box(bm, (s * .812, .063, 1.461), (.066, .068, .012), bv=.005)), "hand_" + k); R.add("brac", K.pt, lambda bm: shell(bm, (s * .625, .067, 1.441), (.064, .062, .10), (150, 330) if s > 0 else (30, 210), (-50, 48), .008, (.8, .5), 9, 7, (0, 90 * s, 0), .003), "lowerarm_" + k); R.add("bracg", G, lambda bm: box(bm, (s * .63, -.006, 1.452), (.12, .004, .005), bv=0), "lowerarm_" + k, True)
    shpads(R, K.pt, 1.2, G, .01); [R.add("sode", K.pt, lambda bm: [shell(bm, (s * .222, .066, 1.45 - 0), (.126 + i * .008, .121 + i * .008, .112), (40, 140) if s > 0 else (220, 320), (-34 - i * 15, -20 - i * 15), .007, (.8, .8), 9, 2, (0, s * 14, 0), .002) for i in range(2)], "upperarm_" + b) for s, b in ((1, "l"), (-1, "r"))]
    # 外露的機械脊椎
    R.add("spine", K.met, lambda bm: [(box(bm, (0, .172 + .02 * math.sin((1.46 - z) * 5), z), (.06, .034, .026), (0, 0, 0), .007), [rod(bm, (s * .02, .176, z), (s * .062, .172, z - .012), .006, n=8) for s in (1, -1)]) for z in (1.44 - i * .042 for i in range(9))], lambda p: {"spine_03": sm(1.24, 1.32, p.z), "spine_02": (1 - sm(1.24, 1.32, p.z)) * sm(1.1, 1.18, p.z), "spine_01": 1 - sm(1.1, 1.18, p.z)}); R.add("sping", G, lambda bm: [box(bm, (0, .1905 + .02 * math.sin((1.46 - z) * 5), z), (.010, .004, .012), bv=0) for z in (1.44 - i * .042 for i in range(9))], lambda p: {"spine_03": sm(1.24, 1.32, p.z), "spine_02": (1 - sm(1.24, 1.32, p.z)) * sm(1.1, 1.18, p.z), "spine_01": 1 - sm(1.1, 1.18, p.z)}, True)
    # 腰帶與刀
    ringstrap(R, K.web, K.met, (0, .012, 1.0), (.212, .184), "pelvis", .06, 0, (0, -.178, 1.0)); R.add("obi", red, lambda bm: shell(bm, (0, .012, 1.045), (.192, .166, 1.), (0, 360), (-1.6, 1.6), .006, (.9, 1), 28, 1, (0, 0, 0), .001), "spine_01")
    R.add("saya", red, lambda bm: cable_flat(bm, [(.185, -.22, 1.03), (.205, .05, .95), (.215, .33, .83), (.215, .55, .70)], .022, .042), "pelvis"); R.add("tsuka", K.lea, lambda bm: (cable_flat(bm, [(.185, -.225, 1.032), (.175, -.34, 1.065), (.165, -.45, 1.10)], .02, .032), rod(bm, (.1855, -.222, 1.031), (.1852, -.23, 1.0335), .042, n=6)), "pelvis"); R.add("sayag", G, lambda bm: cable_flat(bm, [(.2175, .0, .967), (.2225, .2, .895), (.227, .42, .782)], .002, .005), "pelvis", True)
    # 金屬斗笠與面具
    def kasa(bm):
        n = 40; prof = [(.0, 1.945), (.018, 1.94), (.05, 1.918), (.12, 1.872), (.21, 1.822), (.30, 1.784), (.306, 1.776), (.298, 1.774), (.21, 1.808), (.12, 1.855), (.05, 1.90)]; g = [[bm.verts.new((math.sin(i / n * math.tau) * r, .0 - math.cos(i / n * math.tau) * r, z + .004 * math.sin(i / n * math.tau * 20) * (r > .06))) for i in range(n)] for r, z in prof[1:]]; top = bm.verts.new((0, 0, prof[0][1]))
        for i in range(n): bm.faces.new((top, g[0][i], g[0][(i + 1) % n]))
        for q, w in zip(g, g[1:]): [bm.faces.new((q[i], w[i], w[(i + 1) % n], q[(i + 1) % n])) for i in range(n)]
    R.add("kasa", hat, kasa, "Head", smooth=50); R.add("kasaf", K.fr, lambda bm: [box(bm, (math.sin(a) * .155, -math.cos(a) * .155, 1.8525), (.012, .30, .008), (27, 0, math.degrees(a)), .002) for a in (k * math.tau / 8 for k in range(8))] + [ring(bm, (0, 0, 1.778), (0, 0, 1), .302, .006, 40, 6)], "Head"); R.add("kasag", G, lambda bm: ring(bm, (0, 0, 1.7715), (0, 0, 1), .286, .0022, 44, 5), "Head", True)
    R.add("skull", K.blk, lambda bm: shell(bm, HC, (.092, .117, .122), (0, 360), (-24, 88), .006, (.92, .9), 26, 12, bv=.002), "Head"); R.add("menpo", red, lambda bm: shell(bm, (0, -.02, 1.652), (.08, .106, .086), (-80, 80), (-58, 18), .009, (.76, .8), 18, 10, bv=.003, warp=lambda q: Vector((q.x * (1 - .3 * sm(0, -.07, q.z)), q.y - .016 * sm(-.0, -.05, q.z) - .010 * ga(q.x, 0, .018) * ga(q.z, .008, .02), q.z))), "Head"); R.add("teeth", K.met, lambda bm: [box(bm, (x, -.131 + abs(x) * .35, 1.628), (.008, .012, .02 - abs(x) * .12), bv=.002) for x in (-.04, -.024, -.008, .008, .024, .04)], "Head"); R.add("eye", G, lambda bm: shell(bm, HC, (.0995, .1245, .13), (-46, 46), (4, 8.5), .003, (.84, .9), 16, 1, bv=0), "Head", True)
    R.text("雨", G, (-.0, .1995, 1.52) if 0 else (.105, -.165, 1.34), (88, 0, 30), .05, "spine_03"); R.parts[-1]["glow"] = True

CH = {k: v for k, v in globals().items() if callable(v) and k in ("seven", "neon", "crow", "ghost", "trooper", "rusher", "marksman", "raincut")}
def run():
    ar = sys.argv[sys.argv.index("--") + 1:]; fast = "--fast" in ar; os.makedirs(OUT, exist_ok=True)
    for n in [a for a in ar if not a.startswith("--")]:
        import time; t = time.time(); R = Rig(list(CH).index(n) + 1); CH[n](R)
        if "--nobake" in ar: R.skin(); [m.modifiers.new("A", "ARMATURE").__setattr__("object", R.arm) for m in [p["o"] for p in R.parts]]; R.arm.data.pose_position = "POSE"; R.man.hide_render = True; print("TRI", sum(sum(len(q.vertices) - 2 for q in p["o"].data.polygons) for p in R.parts))
        else: print("RESULT", n, R.finish(n, 1024 if fast else 2048))
        R.shoot(n, views=(("f", -14), ("tq", 40), ("b", 205)) if fast or "--nobake" in ar else (("f", 0), ("tq", 32), ("s", 90), ("b", 205))); print("DONE", n, round(time.time() - t), "s")
run()
