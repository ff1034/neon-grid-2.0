// 掛著的外套近照機位（只給開發用）：n 是第幾件，r 距離，a 側轉角，h 高度偏移
import { COATS } from '/src/gfx/coat.js';
export const list = () => COATS.map((c, i) => [i, ...c.map(v => +v.toFixed(2))]);
export const cam = (n, r = 1.1, a = 0, h = -.38, dy = 0) => { const [t, x, y, z, nx, nz] = COATS[n], c = Math.cos(a), s = Math.sin(a), X = nx * c + nz * s, Z = nz * c - nx * s; return [`#${n} 款${t}`, [x + X * r, y + h + dy, z + Z * r, x + nx * .1, y + h, z + nz * .1]]; };
