// 擷取單張遊戲畫面（只給開發用）：畫作與監視畫面的底稿
export async function grab(name, p, port = 8899) { v(p); g.frame(.016); const b = await new Promise(r => g.R.domElement.toBlob(r, 'image/jpeg', .95)); await fetch(`http://127.0.0.1:${port}/${name}.jpg`, { method: 'POST', body: b, mode: 'no-cors' }); return errs.length; }
