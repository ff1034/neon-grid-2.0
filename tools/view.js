// 測試頁的看圖工具（只給開發用）：const { boot } = await import('/tools/view.js'); await boot()
export async function boot() {
  const W = window; W.errs = []; addEventListener('unhandledrejection', e => errs.push((e.reason?.stack || e.reason + '').slice(0, 700))); const ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 1500)); ce(...a); };
  for (let i = 0; i < 150 && !W.__ready && !errs.length; i++) await new Promise(r => setTimeout(r, 200)); if (!W.__ready) throw new Error(JSON.stringify(errs));
  const g = W.g = W.__NG2; W.__stop = true; document.querySelector('#tour').style.opacity = 0;
  W.v = n => { if (Array.isArray(n)) { g.tour.pts[0] = ['t', ...n]; n = 0; } g.tour.go(n); g.view.zn = null; for (let i = 0; i < 20; i++) { g.view.lt = 0; g.frame(.05); } return JSON.stringify([g.tour.pts[n][0], g.R.info.render.calls, g.R.info.render.triangles, errs]); };
  W.T0 = () => { const gl = g.R.getContext(), px = new Uint8Array(4), a = []; let cpu = 0; for (let i = 0; i < 31; i++) { const t = performance.now(); g.frame(1 / 60); const c = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); a.push(performance.now() - t); cpu += c - t; } a.sort((x, y) => x - y); return [+a[15].toFixed(1), +(cpu / 31).toFixed(1), g.R.info.render.triangles, g.R.info.render.calls]; };
  W.grid = L => { document.querySelector('#cc')?.remove(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); L.forEach((p, i) => { v(p); x.drawImage(g.R.domElement, (i % 2) * 640, (i >> 1) * 360, 640, 360); x.fillStyle = '#0f0'; x.font = '16px sans-serif'; x.fillText(p, (i % 2) * 640 + 5, (i >> 1) * 360 + 18); }); c.style.cssText = 'position:fixed;inset:0;z-index:99999;width:' + (W.gw || 100) + 'vw;height:' + (W.gw || 100) + 'vh'; c.id = 'cc'; document.body.append(c); return 1; };
  await new Promise(r => setTimeout(r, 2500)); return v(0);
}
