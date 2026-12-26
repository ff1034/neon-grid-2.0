// 手機按鍵的自訂位置：存「按鍵中心佔畫面的比例」和大小倍率。
// 一律以右手配置儲存，左手模式由 CSS 整組鏡射，所以切換慣用手不會弄亂。
const $ = s => document.querySelector(s), cl = (v, a, b) => Math.max(a, Math.min(b, v));
/** 名稱、半寬、半高 */
export const KEYS = { bFire: ['開火', 42, 42], bAds: ['瞄準', 30, 30], bAb: ['技能', 34, 34], bJump: ['跳', 30, 30], bSwap: ['換槍', 30, 30], bReload: ['換彈', 30, 30], bSmoke: ['煙霧彈', 28, 28], bFlash: ['閃光彈', 28, 28], bUse: ['互動', 48, 28] };
const MIN = .7, MAX = 1.6, ok = v => v && [v.x, v.y, v.s].every(Number.isFinite);

export function applyKeys(keys) {
  for (const id in KEYS) { const st = $('#' + id).style, v = keys?.[id], [, w, h] = KEYS[id]; if (!ok(v)) { st.left = st.top = st.right = st.bottom = st.translate = st.scale = ''; continue; }
    const s = cl(v.s, MIN, MAX), a = w * s + 4, b = h * s + 4; st.right = st.bottom = 'auto'; st.left = `clamp(${a}px,${v.x * 100}%,calc(100% - ${a}px))`; st.top = `clamp(${b}px,${v.y * 100}%,calc(100% - ${b}px))`; st.translate = '-50% -50%'; st.scale = s; }
}

/** 開啟編輯畫面。done(儲存?) 在關閉後呼叫 */
export function editKeys(S, save, done) {
  const body = document.body, hud = $('#hud'), wasHidden = hud.classList.contains('hide'); let draft = JSON.parse(JSON.stringify(S.keys || {})), sel = 'bFire', drag = null;
  // 還沒進遊戲時戰鬥介面是空的，先填上示意數字，離開時還原
  const fake = wasHidden ? [['#hpN', '100'], ['#amN', '30'], ['#amM', '/30'], ['#bAbT', '技能'], ['#bSmoke b', '2'], ['#bFlash b', '2']].map(([q, t]) => { const e = $(q), o = e.textContent; e.textContent = t; return () => { e.textContent = o; }; }) : [], bars = wasHidden ? ['#shB', '#hpB'].map(q => { const e = $(q), o = e.style.width; e.style.width = '100%'; return () => { e.style.width = o; }; }) : [];
  const use = $('#bUse'), useT = use.textContent; use.textContent = '互動';
  const el = document.createElement('div'); el.id = 'kedit'; el.innerHTML = `<div class="kz mv">這半邊：移動</div><div class="kz lk">這半邊空白處：滑動轉視角</div><div class="kbar"><p>拖曳按鍵到順手的位置</p><label><b></b><input type="range" min="${MIN}" max="${MAX}" step=".05" aria-label="按鍵大小"><span></span></label><div class="kb"><button data-k="cancel">取消</button><button data-k="reset">全部重設</button><button data-k="ok" class="pri">完成</button></div></div>`;
  body.append(el); body.classList.add('editing'); hud.classList.remove('hide'); const bar = el.querySelector('.kbar'), msg = bar.querySelector('p'), rng = bar.querySelector('input');
  const box = id => $('#' + id).getBoundingClientRect(), mid = r => [r.left + r.width / 2, r.top + r.height / 2];
  const cur = id => { if (ok(draft[id])) return draft[id]; const [x, y] = mid(box(id)); return { x: (S.lefty ? innerWidth - x : x) / innerWidth, y: y / innerHeight, s: 1 }; };
  const hitR = (a, b, m = 0) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  const touching = (a, b) => { const A = box(a), B = box(b); if (a === 'bUse' || b === 'bUse') return hitR(A, B, 3); const [x, y] = mid(A), [u, v] = mid(B); return Math.hypot(x - u, y - v) < (A.width + B.width) / 2 - 2; };
  const paint = () => {
    applyKeys(draft); const ids = [...Object.keys(KEYS), 'bPause'], bad = new Set(); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (touching(ids[i], ids[j])) { bad.add(ids[i]); bad.add(ids[j]); }
    for (const id of ids) { $('#' + id).classList.toggle('bad', bad.has(id)); $('#' + id).classList.toggle('sel', id === sel); }
    msg.textContent = bad.size ? '橘色的按鍵疊在一起，容易按錯' : '拖曳按鍵到順手的位置'; msg.classList.toggle('warn', !!bad.size); const s = cur(sel).s; bar.querySelector('b').textContent = KEYS[sel][0]; rng.value = s; bar.querySelector('span').textContent = Math.round(s * 100) + '%';
  };
  /** 工具列壓到按鍵時換到畫面下方，免得按鍵被蓋住拿不回來 */
  const dodge = () => { const cover = () => Object.keys(KEYS).filter(id => hitR(box(id), bar.getBoundingClientRect())).length; bar.classList.remove('low'); const a = cover(); if (a) { bar.classList.add('low'); if (cover() >= a) bar.classList.remove('low'); } };
  el.addEventListener('pointerdown', e => {
    if (drag || bar.contains(e.target)) return; e.preventDefault(); let best = null, bd = 1e9; for (const id in KEYS) { const r = box(id), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), [x, y] = mid(r), d = Math.hypot(dx, dy) * 50 + Math.hypot(x - e.clientX, y - e.clientY); if (Math.hypot(dx, dy) < 10 && d < bd) { bd = d; best = id; } }
    if (!best) return; sel = best; const [x, y] = mid(box(best)); drag = { id: e.pointerId, ox: x - e.clientX, oy: y - e.clientY, sx: e.clientX, sy: e.clientY, on: false }; try { el.setPointerCapture(e.pointerId); } catch (x) { } paint();
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return; if (!drag.on && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return; drag.on = true; el.classList.add('drag'); const s = cur(sel).s, [, w, h] = KEYS[sel], a = w * s + 4, b = h * s + 4, x = cl(e.clientX + drag.ox, a, innerWidth - a), y = cl(e.clientY + drag.oy, b, innerHeight - b);
    draft[sel] = { x: (S.lefty ? innerWidth - x : x) / innerWidth, y: y / innerHeight, s }; paint();
  });
  const up = e => { if (e.pointerId !== drag?.id) return; drag = null; el.classList.remove('drag'); dodge(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  rng.oninput = () => { draft[sel] = { ...cur(sel), s: +rng.value }; paint(); }; rng.onchange = dodge;
  const close = keep => { removeEventListener('resize', paint); if (keep) { S.keys = draft; save(); } applyKeys(S.keys); for (const id of [...Object.keys(KEYS), 'bPause']) $('#' + id).classList.remove('sel', 'bad'); use.textContent = useT; [...fake, ...bars].forEach(f => f()); hud.classList.toggle('hide', wasHidden); body.classList.remove('editing'); el.remove(); done(keep); };
  el.querySelector('[data-k=cancel]').onclick = () => close(false); el.querySelector('[data-k=ok]').onclick = () => close(true); el.querySelector('[data-k=reset]').onclick = () => { draft = {}; sel = 'bFire'; paint(); dodge(); }; addEventListener('resize', paint); paint(); dodge();
}
