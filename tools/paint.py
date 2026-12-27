# 把遊戲實景與立體頭像畫成油畫（只給開發用）。用法：python tools/paint.py <來源資料夾> <輸出資料夾> [land|por|all]
import sys, os, numpy as np, cv2
SRC, OUT, WHAT = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else 'all'); ONE = int(sys.argv[4]) if len(sys.argv) > 4 else -1; RAW = len(sys.argv) > 5   # ONE：只畫第幾張；RAW：只出底稿
def fbm(h, w, f, seed, o=5):
    r = np.random.default_rng(seed); s = np.zeros((h, w), np.float32); a = 1; t = 0
    for i in range(o):
        n = r.random((max(2, int(h / w * f) + 2), f + 2)).astype(np.float32); s += a * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); t += a; a *= .5; f *= 2
    return s / t
def paint(img, seed=1, sizes=(26, 13, 7, 4), detail=None, jit=.05, thr=(0, .045, .055, .06)):
    """Hertzmann 式多層筆觸：大筆鋪色、小筆收形；同時記錄顏料厚度，最後打側光"""
    h, w = img.shape[:2]; R = np.random.default_rng(seed); src = img.astype(np.float32) / 255; g = cv2.GaussianBlur(src, (0, 0), 3)
    can = np.clip(np.full_like(src, 0) + src.mean((0, 1)) * .55, 0, 1).astype(np.float32); H = np.zeros((h, w), np.float32)
    for li, s in enumerate(sizes):
        ref = cv2.GaussianBlur(src, (0, 0), s * .45); L = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY); gx = cv2.GaussianBlur(cv2.Sobel(L, cv2.CV_32F, 1, 0, ksize=3), (0, 0), s * .8 + 2); gy = cv2.GaussianBlur(cv2.Sobel(L, cv2.CV_32F, 0, 1, ksize=3), (0, 0), s * .8 + 2)
        flow = fbm(h, w, 3, seed + 9, 2) * 3 - 1.5; err = np.abs(ref - can).mean(2) if li else np.ones((h, w)); st = max(2, int(s * .55)); P = [(x, y) for y in range(0, h, st) for x in range(0, w, st)]; R.shuffle(P)
        for x, y in P:
            x = int(np.clip(x + R.integers(-st, st + 1), 0, w - 1)); y = int(np.clip(y + R.integers(-st, st + 1), 0, h - 1)); k = 1 if detail is None else detail[y, x]
            if li and err[y, x] < thr[li] / max(k, .2): continue
            if li == len(sizes) - 1 and k < .5: continue
            c = ref[y, x] * (1 + R.normal(0, jit)) + R.normal(0, jit * .35, 3); X, Y = float(x), float(y); pts = [(X, Y)]; dx = dy = 0; n = int(R.integers(3, 8))
            for _ in range(n):
                i, j = int(np.clip(Y, 0, h - 1)), int(np.clip(X, 0, w - 1)); a, b = -gy[i, j], gx[i, j]; m = (a * a + b * b) ** .5
                if m < .004: a, b = np.cos(flow[i, j]), np.sin(flow[i, j]); m = 1
                a /= m; b /= m
                if a * dx + b * dy < 0: a, b = -a, -b
                dx, dy = .5 * a + .5 * dx, .5 * b + .5 * dy; X += dx * s * .8; Y += dy * s * .8; pts.append((X, Y))
                if li and np.abs(ref[int(np.clip(Y, 0, h - 1)), int(np.clip(X, 0, w - 1))] - c).mean() > .13: break
            q = (np.array(pts) * 8).astype(np.int32).reshape(-1, 1, 2); t = max(1, int(s * R.uniform(.7, 1.15))); col = tuple(float(v) for v in np.clip(c, 0, 1)); cv2.polylines(can, [q], False, col, t, cv2.LINE_AA, 3)
            hh = float(R.uniform(.25, 1)); cv2.polylines(H, [q], False, hh, t, cv2.LINE_AA, 3)
            if s > 5: # 刷毛痕
                for e in (-.28, .05, .3):
                    q2 = q + np.array([int(-dy * s * e * 8), int(dx * s * e * 8)]); cv2.polylines(can, [q2], False, tuple(float(np.clip(v * R.uniform(.9, 1.12), 0, 1)) for v in col), 1, cv2.LINE_AA, 3); cv2.polylines(H, [q2], False, hh * float(R.uniform(.4, 1.3)), 1, cv2.LINE_AA, 3)
    yy, xx = np.mgrid[0:h, 0:w]; weave = (np.sin(xx * 2.1) * np.sin(yy * 2.1)) * .05; H = cv2.GaussianBlur(H + weave, (0, 0), .7); li = np.clip(1 + (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * .22 + (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * .22, .72, 1.32)
    return np.clip(can * li[..., None] * 255, 0, 255).astype(np.uint8)
def grade(a, warm=0, con=1.0, sat=1.0, gain=1.0):
    f = a.astype(np.float32) / 255 * gain; f = (f - .5) * con + .5; l = f.mean(2, keepdims=True); f = l + (f - l) * sat; f[..., 2] += warm * .06; f[..., 0] -= warm * .06; return np.clip(f * 255, 0, 255).astype(np.uint8)

if WHAT in ('land', 'all'):
    # 名稱, 來源, 裁切中心 x, 寬高, 調色
    for i, (n, f, cx, W, H, kw) in enumerate([('alley', 'p9_25', .47, 480, 720, dict(warm=.5, con=1.12, sat=1.1, gain=1.35)), ('sky', 'p4_21', .60, 480, 720, dict(warm=.4, con=1.1, sat=1.15)), ('sea', 'p7_25', .30, 480, 720, dict(warm=.5, sat=.95)), ('rail', 'p10_0', .52, 480, 720, dict(warm=.6, con=1.1, sat=1.1, gain=1.7)), ('dock', 'p4_18', .5, 720, 400, dict(warm=.6, con=1.1, sat=1.1)), ('lava', 'p5_5', .5, 720, 400, dict(con=1.1, gain=1.2))]):
        if ONE >= 0 and i != ONE: continue
        a = cv2.imread(f'{SRC}/{f}.jpg'); h, w = a.shape[:2]; cw = min(w, h * W / H); ch = cw * H / W; x = int(np.clip(cx * w - cw / 2, 0, w - cw)); y = int((h - ch) / 2); a = cv2.resize(a[y:y + int(ch), x:x + int(cw)], (W * 2, H * 2), interpolation=cv2.INTER_CUBIC); a = grade(a, **kw); cv2.imwrite(f'{OUT}/{n}.png', cv2.resize(paint(a, i + 3, (44, 22, 11, 6)), (W, H), interpolation=cv2.INTER_AREA)); print(n, flush=True)

# ---------- 肖像：有符號距離場的頭部，林布蘭光 ----------
def V(*a): return np.array(a, np.float32)
def ell(p, c, r): q = (p - V(*c)) / V(*r); k = np.linalg.norm(q, axis=-1); k2 = np.linalg.norm(q / V(*r), axis=-1); return k * (k - 1) / np.maximum(k2, 1e-5)
def cap(p, a, b, r, r2=None): a, b = V(*a), V(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (r if r2 is None else r + (r2 - r) * t)
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def ss(a, b, k): return -su(-a, b, k)   # a 減 b
def scene(P, o):
    c, s = np.cos(o['yaw']), np.sin(o['yaw']); p = np.stack([P[..., 0] * c - P[..., 2] * s, P[..., 1], P[..., 0] * s + P[..., 2] * c], -1); m = p.copy(); m[..., 0] = np.abs(m[..., 0]); j, ag = o['jaw'], o['age']
    f = su(ell(p, (0, .30, -.12), (.68, .68, .84)), ell(p, (0, -.24, .10), (.50 * j, .80, .60)), .18); f = su(f, ell(p, (0, -.86, .44), (.20 * j, .15, .17)), .20); f = su(f, ell(m, (.38, -.13, .40), (.17, .12, .19)), .20); f = su(f, ell(m, (.36 * j, -.50, .14), (.12, .20, .27)), .20)
    f = su(f, cap(m, (.06, .21, .69), (.40, .25, .52), .075), .10); f = ss(f, ell(m, (.275, .055, .80), (.17, .105, .17)), .10)
    f = su(f, cap(p, (0, .20, .70), (0, -.20, .93), .055, .085), .09); f = su(f, ell(p, (0, -.235, .93), (.088, .075, .085)), .05); f = su(f, ell(m, (.095, -.255, .82), (.062, .055, .08)), .035); f = ss(f, ell(m, (.05, -.31, .89), (.025, .02, .04)), .015)
    f = su(f, ell(p, (0, -.44, .66), (.27, .16, .14)), .10); f = su(f, ell(p, (0, -.485, .785), (.19, .034, .055)), .03); f = su(f, ell(p, (0, -.575, .775), (.155, .043, .058)), .035); f = ss(f, cap(m, (0, -.527, .84), (.20, -.532, .73), .008), .018)
    f = ss(f, cap(m, (.15, -.26, .82), (.29, -.52, .69), .012 + .012 * ag), .05); f = ss(f, cap(m, (.16, -.075, .72), (.38, -.10, .60), .008 * (1 + ag)), .035)
    if ag > .4:
        for q in range(3): f = ss(f, cap(m, (0, .42 + q * .09, .70 - q * .035), (.32, .43 + q * .09, .58 - q * .04), .006), .022)
    eye = ell(m, (.27, .06, .575), (.13, .13, .13)); lid = ss(ell(m, (.27, .06, .575), (.148, .142, .146)), -(np.maximum(m[..., 1] - .095 + np.abs(m[..., 0] - .27) ** 2 * 2.4, .028 + np.abs(m[..., 0] - .27) ** 2 * 1.4 - m[..., 1] - 0) * -1), .008) if False else np.maximum(ell(m, (.27, .06, .575), (.148, .142, .146)), np.minimum(.092 - (m[..., 0] - .27) ** 2 * 3.2 - m[..., 1], m[..., 1] - .022 - (m[..., 0] - .27) ** 2 * 1.2)); f = su(f, lid, .02)
    ear = ss(ell(m, (.70, -.02, -.10), (.055, .22, .135)), ell(m, (.77, .0, -.06), (.05, .14, .075)), .03); f = su(f, ear, .05); f = su(f, cap(p, (0, -.75, -.16), (0, -1.7, -.28), .37, .42), .14)
    hn = .018 * np.sin(p[..., 0] * 42 + p[..., 2] * 9 + p[..., 1] * 6) + .012 * np.sin(p[..., 0] * 77 + p[..., 1] * 21); hs = o['hair']; hair = np.full(f.shape, 9., np.float32)
    if hs != 'bald':
        hh = ell(p, (0, .36, -.14), (.745, .72 + (.05 if hs != 'short' else 0), .885)) + hn; rc = o.get('rec', 0); top = (.60 + rc * .16 + .06 * np.abs(p[..., 0]) - (.10 * np.sin(p[..., 0] * 3.2 + .6) if hs == 'part' else 0)) - p[..., 1]; line = np.minimum(top, p[..., 2] - (.16 + .10 * np.clip(p[..., 1], 0, .5))); side = np.minimum(p[..., 1] - (-.05 if hs != 'bob' else -.75), 9); hair = np.maximum(np.maximum(hh, line * .8), -side * .8)
        if hs == 'bob': hair = np.minimum(hair, np.maximum(ell(m, (.62, -.18, -.20), (.24, .78, .52)) + hn, p[..., 2] - .32))
        if hs == 'bun': hair = np.minimum(hair, ell(p, (0, .95, -.55), (.34, .30, .34)) + hn)
    if hs in ('bald', 'rim'): hair = np.minimum(hair if hs != 'rim' else 9, np.maximum(ell(m, (.58, .08, -.30), (.20, .34, .50)) + hn, p[..., 2] - .05))
    if o.get('beard'): hair = np.minimum(hair, np.maximum(ell(p, (0, -.66, .28), (.50 * j, .42, .50)) + hn, np.maximum(p[..., 1] + .60 - np.abs(p[..., 0]) * .9, -(ell(p, (0, -.52, .80), (.21, .085, .2))))))
    if o.get('stache'): hair = np.minimum(hair, ell(m, (.09, -.425, .80), (.15, .042, .06)) + hn * .6)
    brow = ell(m, (.27, .235, .665), (.155, .024 + .012 * (1 - o.get('fem', 0)), .06)) + hn * .5 + np.abs(m[..., 0] - .27) * .08; hair = np.minimum(hair, brow)
    HP = P; P = P + V(0, -.42, 0)
    coat = su(ell(P, (0, -2.72, -.32), (1.95, 1.02, .78)), cap(P, (-1.1, -2.15, -.34), (1.1, -2.15, -.34), .38), .25); coat = np.maximum(coat, -(np.maximum(np.abs(P[..., 0]) - (P[..., 1] + 2.95) * .30, -1.0 - P[..., 2]))) if False else coat
    x = np.abs(P[..., 0]); vo = (P[..., 1] + 2.95) * .33; lap = su(coat - .045, 9 * np.ones_like(coat), .01); lap = np.maximum(lap, np.maximum(vo - x, x - vo - .34 - .05 * np.sin(P[..., 1] * 3))); coat2 = np.minimum(coat, lap); shirt = coat - .004 + np.maximum(0, x - vo) * .6
    col = np.maximum(np.abs(cap(P, (0, -1.35, -.24), (0, -1.62, -.27), .46, .50)) - .02, -(P[..., 1] + 1.60) if False else np.maximum(P[..., 1] + 1.30 + .22 * np.clip(P[..., 2], 0, 1) - .10, -(P[..., 1] + 2.05)) ); shirt = np.minimum(shirt, col)
    tie = np.minimum(ell(P, (0, -1.80, .27), (.10, .13, .10)), np.maximum(coat - .05, x - (.07 - (P[..., 1] + 1.75) * .10))) if o['tie'] is not None else 9 * np.ones_like(coat); gl = 9 * np.ones_like(coat)
    if o.get('glass'): r = np.sqrt((m[..., 0] - .275) ** 2 + (m[..., 1] - .05) ** 2); gl = np.sqrt((r - .175) ** 2 + (p[..., 2] - .80) ** 2) - .014; gl = np.minimum(gl, cap(m, (0, .075, .85), (.11, .085, .81), .012)); gl = np.minimum(gl, cap(m, (.45, .07, .79), (.71, .06, -.05), .012))
    D = np.stack([f, eye, hair, coat2, shirt, tie, gl], -1); return D, p, m
def portrait(o, W=320, Hh=480, S=2):
    w, h = W * S, Hh * S; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = (xx / w - .5) * 2.62; v = (.5 - yy / h) * 2.62 * h / w - .62; ro = np.stack([u * .80, v * .80 - .0, np.full_like(u, 6)], -1); rd = np.stack([u * .035, v * .035, -np.ones_like(u)], -1); rd /= np.linalg.norm(rd, axis=-1, keepdims=True); t = np.full((h, w), 3.6, np.float32); act = np.ones((h, w), bool)
    for _ in range(70):
        idx = np.where(act); 
        if not len(idx[0]): break
        d = scene(ro[idx] + rd[idx] * t[idx][:, None], o)[0].min(-1); t[idx] += d * .72; act[idx] = (d > .0015) & (t[idx] < 8.4)
    hit = t < 8.3; P = ro + rd * t[..., None]; I = np.where(hit); q = P[I]; D, p, m = scene(q, o); mat = D.argmin(-1); e = .004; N = np.stack([scene(q + V(*(e * np.eye(3)[k])), o)[0].min(-1) - scene(q - V(*(e * np.eye(3)[k])), o)[0].min(-1) for k in range(3)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6
    L = V(-.66, .50, .62); L /= np.linalg.norm(L); sh = np.ones(len(q), np.float32); tt = np.full(len(q), .04, np.float32)
    for _ in range(26): d = scene(q + N * .012 + L * tt[:, None], o)[0].min(-1); sh = np.minimum(sh, np.clip(7 * d / tt + .25, 0, 1)); tt += np.clip(d, .03, .25)
    ao = np.clip(.35 + 5.0 * scene(q + N * .13, o)[0].min(-1), .3, 1)
    sk = V(*o['skin']); C = np.zeros((len(q), 3), np.float32); red = np.exp(-(((m[:, 0] - .36) / .17) ** 2 + ((p[:, 1] + .22) / .16) ** 2)) + .8 * np.exp(-((p[:, 0] / .11) ** 2 + ((p[:, 1] + .22) / .10) ** 2)) * (p[:, 2] > .6); base = sk * (1 - red[:, None] * V(.02, .16, .17)); lip = (np.exp(-(((p[:, 0]) / .17) ** 2 + ((p[:, 1] + .53) / .062) ** 2) ** 2) * (p[:, 2] > .55))[:, None]; base = base * (1 - lip) + lip * sk * V(.86, .52, .50); base *= 1 - .16 * np.exp(-(((m[:, 0] - .27) / .17) ** 2 + ((p[:, 1] + .06) / .06) ** 2))[:, None] * (1 + o['age'])
    if not o.get('fem'): base *= 1 - .10 * (np.clip((-p[:, 1] - .38) * 4, 0, 1) * (p[:, 1] > -1))[:, None]
    C[:] = base; ir = np.sqrt((m[:, 0] - .27 + .012) ** 2 + (p[:, 1] - .058) ** 2); ey = np.where(ir[:, None] < .024, V(.02, .018, .016), np.where(ir[:, None] < .056, V(*o.get('iris', (.20, .13, .08))), V(.66, .62, .56))); C = np.where((mat == 1)[:, None], ey, C); hc = V(*o['hc']); C = np.where((mat == 2)[:, None], hc * (.8 + .35 * np.sin(p[:, :1] * 60 + p[:, 1:2] * 14)), C); C = np.where((mat == 3)[:, None], V(*o['suit']), C); C = np.where((mat == 4)[:, None], V(.80, .78, .73), C)
    if o['tie'] is not None: C = np.where((mat == 5)[:, None], V(*o['tie']) * (1 + .35 * (np.sin((q[:, :1] + q[:, 1:2]) * 38) > .5)), C)
    C = np.where((mat == 6)[:, None], V(.10, .08, .05), C); nl = np.clip(N @ L, 0, 1); wrap = np.clip((N @ L + .25) / 1.25, 0, 1); Hv = L + V(0, 0, 1); Hv /= np.linalg.norm(Hv); sp = np.clip(N @ Hv, 0, 1); rim = np.clip(N @ V(.86, .25, -.35), 0, 1) ** 2
    lit = (nl * sh)[:, None] * V(1.45, 1.10, .74) * .86 + ((wrap - nl) * sh)[:, None] * V(.55, .20, .10) * ((mat == 0)[:, None]) + (ao * (.55 + .45 * N[:, 1]))[:, None] * V(.13, .125, .14) + (rim * ao)[:, None] * V(.20, .13, .08); C = C * lit; C += ((mat == 0) * sp ** 22 * .10 * sh + (mat == 1) * sp ** 90 * 1.6 + (mat == 2) * sp ** 14 * .10 * sh + (mat == 6) * sp ** 20 * .9 + (mat == 5) * sp ** 10 * .06)[:, None] * V(1, .9, .75)
    bg = V(*o['bg']); r = np.sqrt((u + .55) ** 2 * .8 + (v - .1) ** 2 * .5); n = fbm(h, w, 5, o['seed'], 5); B = bg * (np.exp(-r * 1.05) * 1.35 + .16)[..., None] * (.55 + .9 * n)[..., None]; img = B.astype(np.float32); img[I] = C; img = img * 1.25; img = (img * (2.51 * img + .03)) / (img * (2.43 * img + .59) + .14); img = np.clip(img, 0, 1) ** (1 / 2.2)
    vg = np.clip(1.12 - (u / 1.31) ** 2 * .28 - ((yy / h - .42) / .6) ** 2 * .30, .4, 1); img = img * vg[..., None]; det = np.exp(-((u + .02) ** 2 / .42 + (v + .12) ** 2 / .85)); a = (np.clip(img, 0, 1)[..., ::-1] * 255).astype(np.uint8); return a, np.clip(det * 1.6, .1, 1.6)
if WHAT in ('por', 'all'):
    for i, o in enumerate([
        dict(rec=1, yaw=.42, jaw=1.0, age=1, hair='part', hc=(.36, .35, .33), skin=(.62, .40, .28), suit=(.035, .04, .055), tie=(.26, .03, .03), bg=(.20, .14, .07), beard=0, stache=1),
        dict(yaw=.36, jaw=.90, age=.2, hair='bob', fem=1, hc=(.035, .025, .02), skin=(.66, .43, .32), suit=(.10, .035, .045), tie=None, bg=(.07, .13, .11)),
        dict(yaw=.46, jaw=1.08, age=1, hair='rim', hc=(.50, .49, .46), skin=(.60, .39, .28), suit=(.05, .055, .06), tie=(.24, .16, .04), bg=(.20, .09, .05), glass=1),
        dict(yaw=.34, jaw=1.05, age=.5, hair='short', hc=(.09, .05, .03), skin=(.46, .28, .18), suit=(.08, .06, .05), tie=(.03, .12, .08), bg=(.06, .09, .15), beard=1),
        dict(yaw=.40, jaw=.92, age=.7, hair='bun', fem=1, hc=(.26, .25, .25), skin=(.64, .42, .31), suit=(.03, .035, .05), tie=None, bg=(.13, .09, .13), glass=1)]):
        
        if ONE >= 0 and i != ONE: continue
        a, det = portrait(dict(o, seed=i + 40)); cv2.imwrite(f'{OUT}/raw{i}.png', a)
        if RAW: continue
        b = paint(a, i + 20, (30, 14, 7, 4), det, .035, (0, .035, .035, .035)); cv2.imwrite(f'{OUT}/por{i}.png', cv2.resize(b, (320, 480), interpolation=cv2.INTER_AREA)); print('por', i, flush=True)
