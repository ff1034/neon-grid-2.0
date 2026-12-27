# 把油畫、肖像、監視畫面拼成 models/art/tower.webp（只給開發用）：python tools/bake_tower.py <擷取資料夾>
import sys, cv2, numpy as np
S = sys.argv[1]; D = 'tools/dev-art/'; C = np.zeros((1088, 2048, 3), np.uint8)
def put(a, x, y, w, h): C[y:y + h, x:x + w] = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
for i, n in enumerate(['alley', 'sky', 'sea', 'rail']): put(cv2.imread(D + n + '.png'), i * 360, 0, 360, 540)
put(cv2.imread(D + 'dock.png'), 1440, 0, 540, 300); put(cv2.imread(D + 'lava.png'), 1440, 300, 540, 240)
for i in range(5): put(cv2.imread(f'{D}por{i}.png'), i * 256, 544, 256, 384)
R = np.random.default_rng(1)
for i, f in enumerate(['cc0', 'cc1', 'cc2', 'cc3', 'cc4', 'cc5', 'cc6', 'cc7', 'p9_24', 'p1_23', 'p9_5', 'p10_12']):
    a = cv2.resize(cv2.imread(f'{S}/{f}.jpg'), (256, 144), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; a = np.clip(a * 1.1, 0, 1) ** (.72 if i > 7 else .92); g = a.mean(2, keepdims=True); a = g + (a - g) * .45; a *= np.array([1.0, 1.02, .94]); a += R.normal(0, .018, a.shape)
    k = np.mgrid[0:144, 0:256]; v = 1 - (((k[1] - 128) / 128) ** 2 + ((k[0] - 72) / 72) ** 2) * .16; a = np.clip(a * v[..., None], 0, 1) * 255; x, y = (1280 + i % 3 * 256, 608 + i // 3 * 144) if i < 6 else ((i - 6) * 256, 936); put(a.astype(np.uint8), x, y, 256, 144)
cv2.imwrite('models/art/tower.webp', C, [cv2.IMWRITE_WEBP_QUALITY, 88])
