// 第 1 章「雨巷訊號」：霓都舊城區。x 向東、z 向南，單位公尺
const boxes = [], ramps = [];
const B = (x0, z0, x1, z1, y0, y1, m = 'concrete', o = {}) => { boxes.push({ x0, x1, z0, z1, y0, y1, m, ...o }); };
const bld = (x0, z0, x1, z1, h, m, o = {}) => B(x0, z0, x1, z1, 0, h, m, { bld: true, ...o });
/** 牆上開門：axis 'x' 表示牆沿 x 方向；gaps: [[起, 迄, 門高]] */
function wall(axis, at, from, to, y1, gaps = [], m = 'brick', t = .4, y0 = 0) {
  let p = from; const put = (a, b, lo, hi) => { if (b - a > .01) axis === 'x' ? B(a, at - t / 2, b, at + t / 2, lo, hi, m) : B(at - t / 2, a, at + t / 2, b, lo, hi, m); };
  for (const [a, b, h] of gaps) { put(p, a, y0, y1); put(a, b, h, y1); p = b; } put(p, to, y0, y1);
}
const ramp = (x0, z0, x1, z1, y0, y1, dir, m = 'metal') => ramps.push({ x0, x1, z0, z1, y0, y1, dir, m });
const crate = (x, z, s = 1.2, y = 0, m = 'crate') => B(x - s / 2, z - s / 2, x + s / 2, z + s / 2, y, y + s, m);
const barrier = (x, z, w, d) => B(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 1.05, 'concrete', { trim: true });
const container = (x, z, ax, col, y = 0) => ax === 'x' ? B(x - 3, z - 1.22, x + 3, z + 1.22, y, y + 2.6, 'corr', { col }) : B(x - 1.22, z - 3, x + 1.22, z + 3, y, y + 2.6, 'corr', { col });

/* ===== A 市場小巷 ===== */
bld(-76, -50, -30, -32, 19, 'plaster', { seed: 1 }); bld(-76, 36, -30, 50, 16, 'brick', { seed: 2 });
bld(-68, -24, -36, -8, 14, 'brick', { seed: 3 }); bld(-76, 8, -50, 30, 17, 'plaster', { seed: 4 }); bld(-46, 8, -36, 30, 12, 'concrete', { seed: 5 });
for (const [x, z, w] of [[-60, -6.6, 3.4], [-52, -6.6, 3.4], [-44, -6.6, 3.4], [-62, 6.6, 3.4], [-55, 6.6, 3.2]]) { B(x - w / 2, z < 0 ? -8 : z - .7, x + w / 2, z < 0 ? z + .7 : 8, 0, .95, 'wood', { stall: true }); }   // 攤位靠牆，後面不留縫
barrier(-47, -1.5, 3, .6); barrier(-41, 2.4, 3, .6); crate(-49.5, 4.6); crate(-48.4, 5.4, .9); crate(-49.4, 4.7, .9, 1.2); B(-58.5, -1.2, -54.3, .9, 0, 1.45, 'paint', { car: true, col: 0x6b2320 });
crate(-62, -28.5, 1.3); crate(-60.7, -28.2, 1); B(-48, -31.6, -44, -30, 0, 1.3, 'metal', { dumpster: true }); crate(-40, -26, 1.2);
crate(-44, 33.4, 1.2); barrier(-34, 31, .6, 3); B(-49.6, 20, -48.2, 23, 0, 1.3, 'metal', { dumpster: true });

/* ===== B 廢棄倉庫（室內兩層） ===== */
wall('z', -34, -20, 22, 9, [[-4, 4, 4.2]], 'brick', .5); wall('z', -4, -20, 22, 9, [[-3, 3, 4.2]], 'brick', .5);
wall('x', -20, -34, -4, 9, [[-16, -11, 3.4]], 'brick', .5); wall('x', 22, -34, -4, 9, [[-24, -19, 3.4]], 'brick', .5);
B(-34.2, -20.2, -3.8, 22.2, 9, 9.35, 'metal', { roof: true });
B(-33.7, -19.7, -4.3, -13, 3.35, 3.6, 'metal', { deck: true }); ramp(-32, -13, -24.5, -10.6, 0, 3.6, 'x+'); B(-24.5, -13, -21.5, -10.6, 3.35, 3.6, 'metal', { deck: true });
B(-21.5, -13.08, -4.3, -13, 3.6, 4.65, 'rail'); B(-33.7, -13.08, -24.5, -13, 3.6, 4.65, 'rail'); B(-24.5, -10.68, -21.5, -10.6, 3.6, 4.65, 'rail'); B(-21.58, -13, -21.5, -10.6, 3.6, 4.65, 'rail');
for (const x of [-26, -15]) for (const z of [-6, 8]) B(x - .3, z - .3, x + .3, z + .3, 0, 9, 'metal', { pillar: true });
for (const x of [-27, -20, -13, -7]) B(x - .15, -13.3, x + .15, -13, 0, 3.35, 'metal', { pillar: true });
container(-20, 14, 'x', 0x2c5a6e); container(-28, 12, 'z', 0x7a4a26); container(-11, 6, 'z', 0x54606a); container(-20, 14, 'x', 0x7a2e2a, 2.6);
crate(-29, 3.4); crate(-22, 1.5, 1.3); crate(-20.6, 1.7, 1); crate(-22, -3.2, 1.2); crate(-15, -9, 1.3); crate(-13.7, -9.2, 1); crate(-9, -8); crate(-10, 15, 1.3); crate(-17, 19, 1.2); crate(-12, -16.5, 1.1, 3.6); crate(-28, -17, 1.1, 3.6);
B(-6.3, 12.6, -5.3, 15.4, 0, 2, 'paint', { panel: true, col: 0xa9b6ae });

/* ===== B 外側：北貨場、南巷 ===== */
bld(-30, -50, 2, -34, 15, 'concrete', { seed: 6 }); bld(-30, 38, 2, 50, 18, 'plaster', { seed: 7 });
container(-26, -27, 'x', 0x8a5a2a); container(-14, -30, 'x', 0x35506a); container(-6, -25, 'z', 0x6a2a2a); crate(-20, -23, 1.2); barrier(-1, -28, .6, 3.4);
crate(-28, 28, 1.3); crate(-26.6, 28.4, 1); container(-14, 34, 'x', 0x2f5b4a); barrier(-8, 28, 3, .6); crate(-3, 33, 1.2);

/* ===== C 中繼站廣場 ===== */
bld(2, -50, 50, -38, 24, 'panel', { seed: 8 }); bld(2, 40, 50, 50, 22, 'panel', { seed: 9 });
B(16, -6, 28, 6, 0, 1.2, 'concrete', { plinth: true }); ramp(12, -2, 16, 2, 0, 1.2, 'x+', 'concrete'); ramp(28, -2, 32, 2, 0, 1.2, 'x-', 'concrete');
B(20, -2, 24, 2, 1.2, 24, 'panel', { tower: true }); for (const [x, z] of [[17, -5], [27, -5], [17, 5], [27, 5]]) B(x - .5, z - .5, x + .5, z + .5, 1.2, 4.2, 'metal', { pylon: true });
B(6, -36, 40, -30, 3.35, 3.6, 'concrete', { deck: true }); ramp(6, -30, 14, -27.4, 0, 3.6, 'x+', 'concrete'); B(14, -30, 17, -27.4, 3.35, 3.6, 'concrete', { deck: true }); ramp(40, -35, 44.6, -31, 0, 3.6, 'x-', 'concrete');
B(17, -30.1, 40, -30, 3.6, 4.6, 'rail'); B(6, -30.1, 14, -30, 3.6, 4.6, 'rail'); for (const x of [8, 16, 24, 32, 39]) B(x - .4, -30.6, x + .4, -29.9 - .2, 0, 3.35, 'concrete', { pillar: true });
B(8, 30, 40, 40, 4.4, 4.8, 'concrete', { roof: true }); for (const x of [9, 17, 25, 33, 39.4]) B(x - .4, 30, x + .4, 30.8, 0, 4.4, 'concrete', { pillar: true });
for (const [x, z, w, d] of [[8, -12, 4, .7], [8, 12, 4, .7], [36, -12, 4, .7], [36, 12, 4, .7], [22, -15, 5, .7], [22, 15, 5, .7]]) barrier(x, z, w, d);
B(5, -21, 9.4, -19, 0, 1.45, 'paint', { car: true, col: 0x2d3a48 }); B(33, 20, 37.4, 22, 0, 1.45, 'paint', { car: true, col: 0x77716a }); B(11, 19.5, 14, 22.5, 0, .7, 'concrete', { planter: true }); B(30, -23, 33, -20, 0, .7, 'concrete', { planter: true });
crate(40.5, -5); crate(41.7, -4.8, .9); crate(40.5, 6, 1.3); crate(3.5, 5.5, 1.2); crate(20, -24, 1.2); crate(26, 25, 1.3); B(14, 34, 18, 35, 0, 1, 'wood', { stall: true }); B(28, 34, 32, 35, 0, 1, 'wood', { stall: true });
B(4, -27, 4.6, -22, 0, 1.05, 'concrete', { trim: true });

/* ===== D 撤離街 ===== */
bld(46, -38, 76, -10, 20, 'brick', { seed: 10 }); bld(46, 10, 76, 40, 18, 'concrete', { seed: 11 });
bld(50, -50, 76, -38, 26, 'panel', { seed: 12 }); bld(50, 40, 76, 50, 20, 'plaster', { seed: 13 });
barrier(51, -4.6, .6, 4); barrier(51, 4.6, .6, 4); crate(57, 6.6, 1.3); crate(56, -7.6, 1.2); B(60, -6, 72, 6, 0, .25, 'metal', { pad: true });
bld(-76, -32, -74.5, 36, 12, 'concrete', { plain: true }); bld(74.5, -10, 76, 10, 14, 'panel', { plain: true });

const E = -Math.PI / 2;
export default {
  id: 'ch01', no: 1, title: '雨巷訊號', sub: '霓都舊城區・23:40・大雨', bounds: [-76, -50, 76, 50], boxes, ramps, start: [-71, 0, 0, E],
  look: 'rainnight', locked: [2], next: '第 2 章「地下電網」', quote: '「不要相信重生。」',
  signs: [
    { x: -52, y: 5.2, z: -7.9, yaw: 0, w: 5.2, h: 1.5, t: '雨巷拉麵', s: 'RAIN ALLEY RAMEN', c: '#ff5a7a' }, { x: -43, y: 7.6, z: -7.9, yaw: 0, w: 3.6, h: 1.2, t: '鐘錶維修', s: 'CLOCK REPAIR', c: '#ffb45a' },
    { x: -60, y: 6.4, z: 7.9, yaw: Math.PI, w: 4.8, h: 1.5, t: '義肢當舖', s: 'LIMB & LOAN', c: '#4ad8ff' }, { x: -41, y: 5.4, z: 7.9, yaw: Math.PI, w: 4, h: 1.2, t: '鷺光電機', s: 'HERON ELECTRIC', c: '#7dffb0' },
    { x: -34.4, y: 6.4, z: 0, yaw: E, w: 6.5, h: 1.4, t: '第七倉庫', s: 'WAREHOUSE 07', c: '#e8d9b0' },
    { x: 14, y: 12, z: -37.9, yaw: 0, w: 14, h: 4.4, t: '更好的明天', s: 'BRIGHTER TOMORROW', c: '#9fe6ff' }, { x: 38, y: 9, z: 39.9, yaw: Math.PI, w: 9, h: 2.8, t: '霓虹競技場', s: 'TONIGHT 23:00  LIVE', c: '#ff4fa0' },
    { x: 45.9, y: 6, z: -20, yaw: E, w: 6, h: 2, t: '晨曦保全', s: 'DAWN SECURITY', c: '#ffd27a' }, { x: 74.4, y: 7, z: 0, yaw: E, w: 7, h: 2, t: '出口', s: 'EXIT', c: '#7dffb0' } ],
  lamps: [[-66, -7.4, 0xffc88a], [-48, 7.4, 0xffc88a], [-38, -7.4, 0xffc88a], [-71.5, -27, 0x9fc4ff], [-54, -31.4, 0xffc88a], [-48, 29, 0x9fc4ff], [-38, 35.4, 0xffc88a], [-20, -33.4, 0xffc88a], [-20, 37.4, 0x9fc4ff],
    [4, -14, 0xd6e6ff], [4, 14, 0xd6e6ff], [40, -14, 0xd6e6ff], [40, 14, 0xd6e6ff], [22, -26, 0xd6e6ff], [22, 26, 0xd6e6ff], [54, -9.4, 0xffc88a], [70, 9.4, 0xffc88a]],
  indoor: [[-26, 8.2, 1, 0xfff0d2], [-13, 8.2, 1, 0xfff0d2], [-26, 8.2, 15, 0xfff0d2], [-13, 8.2, 15, 0xfff0d2], [-20, 3, -16, 0xffc890], [14, 4.1, 35, 0xffd9a8], [32, 4.1, 35, 0xffd9a8]],
  items: [{ type: 'med', x: -50, y: 0, z: -28 }, { type: 'med', x: -8, y: 3.6, z: -16 }, { type: 'med', x: -30, y: 0, z: 18 }, { type: 'med', x: 22, y: 3.6, z: -33 }, { type: 'med', x: 23, y: 0, z: 36 }, { type: 'med', x: 42, y: 0, z: 0 },
    { type: 'shard', x: -31, y: 3.6, z: -17.6, text: '舊選手證：代理人編號 06。照片和你一模一樣。' }],
  // 兩側出生點用自動對戰跑過 40 場調到接近平衡
  spawns: [[-7, 0, 9.5, E, 1], [-6.5, 0, -6, E, 1], [-4, 0, -22.5, E, 1], [-4, 0, 30, E, 1], [-14, 0, -22, E, 1], [56, 0, 3, -E, 2], [54, 0, 7.5, -E, 2], [54, 0, -7.5, -E, 2], [44, 0, 25, -E, 2], [44, 0, -24, -E, 2], [22, 0, 27, 0, 0], [22, 0, -26, Math.PI, 0]],

  mission: [
    { type: 'reach', title: '穿過市場，找出訊號來源', at: [-52, 0, 0], r: 6, cp: [-71, 0, 0, E],
      say: [['廣播', '各位觀眾，今晚的外場賽由七號代理人出戰。更好的明天，由您見證。'], ['零七', '七號就位。雨很大。'], ['雜訊', '……七……聽得到嗎……不要……', 1], ['零七', '誰在這個頻道？']], hint: ['零七', '訊號往東邊去了，順著市場走。'] },
    { type: 'clear', title: '擊退巷口的巡邏隊', cp: [-56, 0, 3, E], spawn: [['trooper', -40, 0, -4], ['trooper', -38, 0, 4], ['trooper', -40, 0, -28]],
      say: [['保全', '目標偏離路線，允許開火。'], ['零七', '這些不是選手，是保全。']], hint: ['零七', '還有人躲著，巷子兩側都看一下。'] },
    { type: 'use', title: '進入第七倉庫，恢復電力', verb: '接通電源', at: [-7.4, 0, 14], r: 2, time: 1.6, cp: [-38, 0, 0, E], spawn: [['trooper', -14, 0, 1], ['rusher', -18, 0, 9]],
      say: [['零七', '訊號要經過中繼站，得先讓這裡有電。'], ['零七', '剛才那個聲音……是我的。']], hint: ['零七', '配電箱在倉庫東側，貨櫃後面。'] },
    { type: 'clear', title: '清空倉庫', cp: [-10, 0, 12, Math.PI / 2], alert: true, event: 'power', spawn: [['trooper', -10, 3.6, -16], ['trooper', -22, 3.6, -17], ['rusher', -30, 0, -2], ['rusher', -21, 0, 20], ['trooper', -31, 0, 6]],
      say: [['雜訊', '……六號也走到這裡……', 1], ['零七', '六號？六號上個月就退役了。'], ['保全', '倉庫有電了，他在裡面！']], hint: ['零七', '二樓的走道也有人。'] },
    { type: 'reach', title: '前往中繼站廣場', at: [12, 0, 0], r: 6, cp: [-8, 0, 0, E], unlock: 2, say: [['零七', '出口在東邊，中繼站就在外面。']], spawn: [['marksman', 34, 3.6, -33], ['trooper', 30, 0, 9], ['trooper', 26, 0, -10]], hint: ['零七', '從倉庫東門出去就是廣場。'] },
    { type: 'hold', title: '守住中繼站，等待訊號下載', at: [22, 1.2, 0], r: 11, time: 60, cp: [10, 0, 8, E],
      say: [['零七', '開始下載。大概要一分鐘。'], ['廣播', '七號，請放下裝置。這是為了您的明天。']],
      waves: [{ at: 0, say: [['保全', '全隊，包圍中繼站！']], spawn: [['trooper', 42, 0, -8], ['trooper', 42, 0, 8], ['rusher', 4, 0, 24]] }, { at: .38, spawn: [['rusher', 43, 0, 22], ['rusher', 6, 0, -25], ['trooper', 24, 3.6, -34], ['marksman', 37, 3.6, -33]] }, { at: .72, say: [['零七', '快好了，再撐一下。']], spawn: [['trooper', 42, 0, 0], ['trooper', 20, 0, 36], ['rusher', 30, 0, 36], ['trooper', 3, 0, -4]] }], hint: ['零七', '離中繼站太遠下載會停，回到塔邊。'] },
    { type: 'clear', title: '擊敗雨刃', boss: '雨刃', cp: [12, 0, 0, E], alert: true, spawn: [['raincut', 38, 0, 0]],
      say: [['雨刃', '每次都是這條巷子。每次你都會走到這裡。'], ['零七', '我沒有見過你。'], ['雨刃', '你見過我六次。']] },
    { type: 'reach', title: '抵達撤離點', at: [66, .25, 0], r: 4, cp: [38, 0, 0, E], say: [['雨刃', '……這次你贏了。那句話，你自己聽吧。'], ['訊號', '這裡是六號。如果你醒來，不要相信重生。', 1], ['零七', '……我們到底有幾個？']], hint: ['零七', '撤離點在東邊的街底。'] },
  ],
};
