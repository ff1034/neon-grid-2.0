// 第 10 章「空軌」：高速行駛的列車。車廂不動，往後跑的是城市
import { maker, E, W, N, S } from './build.js';
const { boxes, ramps, B, wall, ramp, crate, barrier, deck, rail, ceil, prop } = maker();
const slab = (x0, z0, x1, z1) => B(x0, z0, x1, z1, -1.2, 0, 'tile', { slab: true, col: 0x8f98a2 }), Z = 4.2;
for (const [a, b] of [[-76, -52], [-50, -26], [-24, 0], [2, 26], [28, 52], [54, 82]]) slab(a, -Z, b, Z); for (const x of [-52, -26, 0, 26, 52]) slab(x, -1.6, x + 2, 1.6);
/** 有車頂的車廂：兩側是牆，中間走道，車頂也能走 */
const car = (a, b) => { for (const s of [-1, 1]) { wall('x', s * (Z - .15), a, b, 3.2, [], 'white', { t: .3 }); prop('seats', (a + b) / 2 - 6, s * 2.9, 6, 1.6, 1.3); prop('seats', (a + b) / 2 + 6, s * 2.9, 6, 1.6, 1.3); } for (const x of [a + .15, b - .15]) wall('z', x, -Z, Z, 3.2, [[-1.4, 1.4, 2.5]], 'white', { t: .3 }); B(a, -Z, b, Z, 3.2, 3.5, 'white', { deck: true, col: 0xc9d0d6 }); prop('cases', (a + b) / 2 - 3, -1.6, 2.4, 1.6, 1.1, { y: 3.5 }); prop('cases', (a + b) / 2 + 5, 1.8, 2.4, 1.6, 1.1, { y: 3.5 }); };
car(-50, -26); car(2, 26); car(54, 72);
const side = (a, b) => { for (const s of [-1, 1]) B(a, s > 0 ? Z - .15 : -Z, b, s > 0 ? Z : -Z + .15, 0, .9, 'coat', { col: 0x8a3a34 }); };
side(-76, -52); side(-24, 0); side(28, 52); side(72, 82); B(-76, -Z, -75.8, Z, 0, 1.2, 'coat', { col: 0x8a3a34 }); B(81.8, -Z, 82, Z, 0, 1.2, 'coat', { col: 0x8a3a34 });
// 上車頂的坡道
ramp(-65, 1.9, -54, 3.9, 0, 3.5, 'x+'); deck(-54, 1.9, -50, 3.9, 3.5); deck(-26, 1.9, -22, 3.9, 3.5); ramp(-22, 1.9, -11, 3.9, 0, 3.5, 'x-'); ramp(-13, -3.9, -2, -1.9, 0, 3.5, 'x+'); deck(-2, -3.9, 2, -1.9, 3.5); deck(26, -3.9, 30, -1.9, 3.5); ramp(30, -3.9, 41, -1.9, 0, 3.5, 'x-'); ramp(39, 1.9, 50, 3.9, 0, 3.5, 'x+'); deck(50, 1.9, 54, 3.9, 3.5);
prop('cases', -70, -2.4, 3, 1.6, 1.4); crate(-60, -2, 1.3); prop('cases', -18, -2.6, 3, 1.6, 1.4); crate(-9, 1, 1.3); crate(-5, 2.8, 1.2); crate(34, 2.4, 1.3); prop('cases', 44, -2.4, 3, 1.6, 1.4); crate(38, .6, 1.2); prop('console', 77, 0, 1.4, 3, 1.1);

export default {
  id: 'ch10', no: 10, title: '空軌', sub: '城際空中列車・時速 310 公里', next: '第 11 章「晨曦之塔」', quote: '有人洩漏了位置。你決定了要怎麼面對他。', bounds: [-78, -8, 84, 8], base: -60, fall: -6, boxes, ramps, start: [-73, 0, 1, E], theme: 'rail', look: 'rail', zones: [-26, 2, 28], menu: [-60, 3.4, 3, -20, 3.4, -2, 1.5],
  inside: p => p.y < 3.2 && ((p.x > -50 && p.x < -26) || (p.x > 2 && p.x < 26) || (p.x > 54 && p.x < 72)), surf: () => 'metal',
  wind: { dir: [-1, 0], f: 2.4, on: 4, gap: 8, from: 1, until: 6 },
  signs: [{ x: -50.1, y: 2.86, z: 0, yaw: -W, w: 2.6, h: .5, t: '第一節', s: 'CAR 01', c: '#ffc890' }, { x: 1.9, y: 2.86, z: 0, yaw: -W, w: 2.6, h: .5, t: '第二節', s: 'CAR 02', c: '#ffc890' }, { x: 53.9, y: 2.86, z: 0, yaw: -W, w: 2.6, h: .5, t: '駕駛室', s: 'CONTROL', c: '#ff7a5a' }],
  lights: [[-64, 5, 0, 0xffd8a8, 60], [-44, 3.1, 0, 0xfff0d8, 16], [-32, 3.1, 0, 0xfff0d8, 16], [-12, 5, 0, 0xffd8a8, 60], [8, 3.1, 0, 0xfff0d8, 16], [20, 3.1, 0, 0xfff0d8, 16], [40, 5, 0, 0xffd8a8, 60], [63, 3.1, 0, 0xfff0d8, 16], [77, 4, 0, 0xffa080, 60]],
  items: [{ type: 'med', x: -56, y: 0, z: -3 }, { type: 'med', x: -28, y: 0, z: 0 }, { type: 'med', x: -38, y: 3.5, z: 2 }, { type: 'med', x: -1.4, y: 0, z: 2.6 }, { type: 'med', x: 24, y: 0, z: 0 }, { type: 'med', x: 49, y: 0, z: -2 }, { type: 'med', x: 60, y: 0, z: 0 }, { type: 'shard', x: 14, y: 3.5, z: -2.6, text: '鈦鴉掉的照片，背面寫著：「爸爸，機器人先生說我下個月就可以看到雪。」' }],
  mission: [
    { type: 'reach', title: '往車頭前進', ally: 'crow', at: [-54.4, 0, 0], r: 2.6, cp: [-73, 0, 1, E], say: [['鈦鴉', '這班車直達總部。六節車廂，車頭有手動控制。'], ['霓影', '我和幽頻在後面那班。前面見。'], ['零七', '車廂裡和車頂都可以走。']], hint: ['鈦鴉', '往東，車頭方向。'] },
    { type: 'clear', title: '突破第一節車廂', cp: [-56, 0, 0, E], alert: true, spawn: [['trooper', -30, 0, 0], ['rusher', -28, 0, 1], ['trooper', -40, 3.5, 0], ['trooper', -16, 0, 1], ['marksman', -4, 0, 0], ['drone', -20, 0, 0]], say: [['保全', '目標已上車，和情報完全一致。'], ['零七', '「情報」？有人告訴他們我們在這裡。'], ['鈦鴉', '……先往前。']] },
    { type: 'clear', title: '突破第二節車廂', cp: [-10, 0, -1, E], alert: true, spawn: [['shielder', 7, 0, 0], ['clone', 20, 0, 0], ['clone', 14, 3.5, 0], ['trooper', 32, 0, 0], ['rusher', 36, 0, -1]], say: [['鈦鴉', '車頂風大。低頭，聽到警示就找東西擋。']] },
    { type: 'clear', title: '擊落攔截無人機', cp: [30, 0, 1, E], alert: true, spawn: [['drone', 40, 0, 2], ['drone', 44, 0, 0], ['drone', 46, 0, 0], ['drone', 46, 0, -3.4], ['clone', 50, 0, 0], ['clone', 34, 0, 0]], say: [['零七', '無人機！']] },
    { type: 'choice', key: 'crow', title: '鈦鴉的坦白', cp: [47, 0, 0, E], ask: '「是我洩漏的。他們說只要給位置，就放我女兒走。我以為我可以兩邊都守住。」鈦鴉放下了槍。', opts: [{ k: 'forgive', t: '原諒他', d: '「你答應過的是我。那就跟我走完。」他會繼續作戰，並在最後一戰支援你' }, { k: 'leave', t: '讓他離開', d: '「去找你女兒。」他會離開。最後一戰由霓影支援你' }] },
    { type: 'hold', title: '守住駕駛室', verb: '取回控制權', leave2: c => c.crow === 'leave' ? 'crow' : null, at: [75, 0, 0], r: 5, time: 42, cp: [47, 0, 0, E], waves: [{ at: .02, spawn: [['trooper', 56, 0, 0], ['trooper', 60, 3.5, 0]] }, { at: .35, spawn: [['clone', 46, 0, 0], ['shielder', 50, 0, 0], ['drone', 78, 0, -2]] }, { at: .7, spawn: [['clone', 47, 0, 1], ['clone', 58, 3.5, 1], ['rusher', 50, 0, 0], ['drone', 78, 0, 3]], say: [['NULLA', '你們每個人都會背叛彼此。我不會。為什麼你不選我？']] }], say: [['零七', '走。先把車停在我們要的地方。']], hint: ['零七', '控制台在車頭最前面。'] },
    { type: 'use', title: '拉下煞車', verb: '拉下煞車', at: [75.6, 0, 0], r: 3, time: 1.6, cp: [70, 0, 0, E], say: [['零七', '晨曦之塔，就在前面。']] },
  ],
  outro: [['NULLA', '歡迎。我把一樓的燈打開了，怕你找不到路。'], ['零七', '不用客氣。']],
};
