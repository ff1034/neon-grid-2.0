// 第 12 章近照：每件道具離一公尺多拍一張
const boxes = (await import('/src/levels/ch12.js')).default.boxes.filter(b => /mem|sample|dais|chair|junction/.test(b.f));
export const list = boxes.map(b => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0, a = b.f === 'chair' || b.f === 'junction' ? -1.57 : b.a || 0, s = Math.sin(a), c = Math.cos(a), out = Math.abs(s) > .7 ? w / 2 : d / 2, L = Math.max(w, d), D = out + 1.1 + L * .42, k = L * .28; return [(b.p || b.f) + (b.n || '') + ' ' + x + ',' + z, [x + s * D + c * k, Math.max(1.6, b.y1 * .62), z + c * D - s * k, x, Math.min(1.3, b.y1 * .5), z]]; });
export const sheet = async (n, a, b) => mk(n, list.slice(a, b));
