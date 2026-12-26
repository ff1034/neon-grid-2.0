// 把「公開網站需要的檔案」複製到 dist/，Cloudflare 只上傳 dist/。
// 劇本、Blender 檔、測試工具都不會出現在網站上。Cloudflare 的 Build command 填：node tools/build-site.mjs
import { cpSync, rmSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist'), ITEMS = ['index.html', 'src', 'vendor', 'models'], LIMIT = 25 * 1024 * 1024;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const item of ITEMS) { const from = join(root, item); if (!existsSync(from)) { console.error(`缺少 ${item}，請確認它有上傳到 GitHub`); process.exit(1); } cpSync(from, join(out, item), { recursive: true, filter: p => !basename(p).startsWith('dev-') }); }
let n = 0, total = 0, big = 0; const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; total += s.size; if (s.size > LIMIT) { big++; console.error(`超過 25 MB，Cloudflare 不收：${p}`); } } } }; walk(out); if (big) process.exit(1);
console.log(`dist/ 完成：${n} 個檔案，${(total / 1048576).toFixed(1)} MB`);
