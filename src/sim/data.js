// 武器、角色、敵人、難度：所有數值都在這裡。設計理由見 docs/01_DESIGN.md
export const WEAPONS = [
  { id: 'ar', name: 'AR-7 脈衝步槍', short: '步槍', model: 'gun_pulse', color: 0x2ef2ff, dmg: 20, rate: 7.5, mag: 30, reload: 1.7, range: 120, pellets: 1, spread: .008, move: .012, head: 1.6, near: 25, far: 70, min: .55, ads: 1.35, kick: .55, assist: 1 },
  { id: 'sg', name: 'SG-4 電弧霰彈', short: '霰彈', model: 'gun_arc', color: 0xff2fb4, dmg: 10, rate: 1.2, mag: 6, reload: 2.1, range: 26, pellets: 9, spread: .055, move: 0, head: 1.25, near: 5, far: 20, min: .2, ads: 1.15, kick: 1.5, assist: 1.2 },
  { id: 'lr', name: 'LR-9 軌道狙擊', short: '狙擊', model: 'gun_rail', color: 0xffb43a, dmg: 95, rate: .8, mag: 5, reload: 2.8, range: 200, pellets: 1, spread: .012, move: .03, head: 2, near: 999, far: 999, min: 1, ads: 3.2, kick: 2, assist: .7 },
  // 以下三把過關後解鎖（ch），開場前三格自己選。敵人與機器人只用上面三把，所以他們的數值不變
  { id: 'mp', name: 'MP-2 蜂鳴衝鋒槍', short: '衝鋒', model: 'gun_mp', ch: 4, color: 0xb4ff4a, dmg: 14, rate: 13, mag: 36, reload: 1.6, range: 90, pellets: 1, spread: .014, move: 0, head: 1.4, near: 12, far: 30, min: .35, ads: 1.25, kick: .38, assist: 1.1, note: '跑著打也不會散，超過 12 公尺掉得快' },
  { id: 'lm', name: 'LM-6 轟鳴機槍', short: '機槍', model: 'gun_lm', ch: 6, color: 0xff7a34, dmg: 15, rate: 10, mag: 80, reload: 4, range: 140, pellets: 1, spread: .022, move: .016, head: 1.4, near: 40, far: 90, min: .6, ads: 1.4, kick: .75, assist: .9, heat: .045, walk: .82, note: '越打越準，但走得慢、換彈久' },
  { id: 'pl', name: 'PL-1 電漿榴彈', short: '榴彈', model: 'gun_pl', ch: 8, color: 0xa88bff, dmg: 80, rate: .9, mag: 4, reload: 2.3, range: 45, pellets: 1, spread: .004, move: .01, head: 1, near: 999, far: 999, min: 1, ads: 1.2, kick: 1.6, assist: 1.1, arc: { v: 36, g: 9, r: 3.4, min: .45, self: .3 }, note: '拋物線飛行、範圍傷害，太近會炸到自己' },
];
/** 新槍對應到哪一把基本槍（鏡像頭目用） */
export const BASE = [0, 1, 2, 0, 0, 1];
export function dmgAt(w, t) { if (t <= w.near) return w.dmg; const k = t >= w.far ? w.min : 1 - (1 - w.min) * (t - w.near) / (w.far - w.near); return w.dmg * k; }

/** 配件：每把槍一格，有好處也有代價，都不加傷害。ch 是過了哪一章才解鎖；對戰全部開放 */
export const MODS = {
  comp: { id: 'comp', name: '穩定器', ch: 1, good: '後座 −30%', bad: '換彈慢 10%', kick: .7, reload: 1.1 },
  quick: { id: 'quick', name: '快拆彈匣', ch: 3, good: '換彈快 25%', bad: '彈匣 −20%', reload: .75, mag: .8 },
  ext: { id: 'ext', name: '擴充彈匣', ch: 5, good: '彈匣 +35%', bad: '換彈慢 15%', reload: 1.15, mag: 1.35 },
  sup: { id: 'sup', name: '消音器', ch: 7, good: '槍聲只驚動 12 公尺內的敵人', bad: '有效距離 −15%', loud: 12, reach: .85 },
};
/** 槍裝上配件後的實際數值；沒裝就是原本那一把 */
export function gear(w, id) {
  const m = MODS[id]; if (!m) return w; const g = { ...w, mod: id, kick: w.kick * (m.kick || 1), grow: m.kick || 1, reload: +(w.reload * (m.reload || 1)).toFixed(3), mag: Math.round(w.mag * (m.mag || 1)), loud: m.loud };
  if (m.reach && !w.arc) { if (w.near > 900) { g.near = 60; g.far = 130; g.min = .75; } else { g.near = w.near * m.reach; g.far = w.far * m.reach; } } if (m.reach && w.arc) g.arc = { ...w.arc, v: w.arc.v * m.reach }; return g;
}

export const OPS = {
  seven: { id: 'seven', name: '零七', code: 'UNIT 07', role: '突擊', hp: 100, sh: 60, speed: 6, color: 0x2f7fd8, ab: 'dash', cd: 6, abName: '相位衝刺', abDesc: '往移動方向瞬間衝 7 公尺', bio: '在競技場長大，直到聽見自己的聲音求救。' },
  neon: { id: 'neon', name: '霓影', code: 'NEON', role: '偵察', hp: 80, sh: 60, speed: 6.6, color: 0xd8408f, ab: 'scan', cd: 14, abName: '脈衝掃描', abDesc: '5 秒內隔牆看見 35 公尺內的敵人', bio: '競技場前冠軍。笑得越大聲，代表她越緊張。' },
  crow: { id: 'crow', name: '鈦鴉', code: 'TI-CROW', role: '重裝', hp: 140, sh: 80, speed: 5.2, color: 0xc98a2e, ab: 'wall', cd: 16, abName: '能量壁壘', abDesc: '前方展開擋子彈的牆，維持 8 秒', bio: '前晨曦保全隊長。答應過的事一定做到。' },
  ghost: { id: 'ghost', name: '幽頻', code: 'GHOSTBAND', role: '支援', hp: 90, sh: 60, speed: 6, color: 0x54b06a, ab: 'heal', cd: 18, abName: '修復力場', abDesc: '半徑 5 公尺持續回復生命 6 秒', bio: '駭客。什麼都能算出百分比，除了天黑以後。' },
};
// 敵人：skill 是瞄準誤差倍率（越小越準），pref 是喜歡的交戰距離
export const FOES = {
  trooper: { name: '巡邏兵', hp: 70, sh: 0, speed: 4.2, wi: 0, dmg: .42, rate: 5.5, burst: [3, 5], rest: [.9, 1.7], pref: 16, skill: 1, color: 0x59606b, glow: 0xffa12e },
  rusher: { name: '突擊兵', hp: 90, sh: 0, speed: 5.4, wi: 1, dmg: .42, rate: 1, burst: [1, 1], rest: [.9, 1.4], pref: 5, skill: 1, color: 0x7c2f2f, glow: 0xff3b2e },
  marksman: { name: '精準兵', hp: 60, sh: 0, speed: 3.8, wi: 2, dmg: .5, rate: .5, burst: [1, 1], rest: [2, 3], pref: 34, skill: .45, color: 0x4d4468, glow: 0xb06bff, aimT: 1.1 },
  drone: { name: '蜂群無人機', hp: 26, sh: 0, speed: 5.2, wi: 0, dmg: .24, rate: 4, burst: [2, 3], rest: [1.1, 2.2], pref: 9, skill: 1.3, color: 0xcfe4ff, glow: 0x7fc4ff, fly: true },
  shielder: { name: '盾兵', model: 'trooper', hp: 90, sh: 0, speed: 3.3, wi: 0, dmg: .36, rate: 4, burst: [2, 4], rest: [1.3, 2.2], pref: 9, skill: 1.2, color: 0x55606b, glow: 0x4ad8ff, guard: 170 },
  rival: { name: '挑戰者', model: 'ghost', hp: 80, sh: 20, speed: 5.4, wi: 0, dmg: .42, rate: 6, burst: [3, 6], rest: [.7, 1.4], pref: 13, skill: 1, color: 0x54b06a, glow: 0x7dffb0 },
  bruiser: { name: '重裝挑戰者', model: 'crow', hp: 120, sh: 30, speed: 4.6, wi: 1, dmg: .42, rate: 1, burst: [1, 1], rest: [.9, 1.5], pref: 6, skill: 1, color: 0xc98a2e, glow: 0xffb43a },
  krow: { name: 'K-ROW', model: 'rusher', rig: 'krow', size: 1.22, boss: true, hp: 520, sh: 240, speed: 3.6, wi: 0, dmg: .42, rate: 7, burst: [5, 9], rest: [1.4, 2.2], pref: 12, skill: 1, color: 0x8a7a3a, glow: 0xffd23a, ring: 6.5 },
  champ: { name: '霓影', model: 'neon', boss: true, hp: 420, sh: 200, speed: 6.4, wi: 0, dmg: .4, rate: 7, burst: [4, 7], rest: [1, 1.7], pref: 11, skill: .85, color: 0xd8408f, glow: 0xff4fa8, dash: 4, yield: .2 },
  vex: { name: 'VEX-9', model: 'marksman', rig: 'vex', boss: true, hp: 460, sh: 220, speed: 5.4, wi: 2, dmg: .42, rate: .7, burst: [1, 1], rest: [1.5, 2.3], pref: 24, skill: .42, color: 0xb9c4d6, glow: 0xb06bff, aimT: 1, dash: 4.5, yield: .15 },
  clone: { name: '複製體', model: 'seven', hp: 85, sh: 25, speed: 5.4, wi: 0, dmg: .42, rate: 6, burst: [3, 5], rest: [.8, 1.5], pref: 14, skill: 1, color: 0x2f8fd0, glow: 0xff4a5a },
  valve: { name: '冷卻閥', hp: 130, sh: 0, speed: 0, wi: 0, dmg: 0, rate: 1, burst: [0, 0], rest: [9, 9], pref: 1, skill: 1, color: 0x59c8ff, glow: 0x59c8ff, fly: true, still: true },
  worker: { name: '工人', model: 'trooper', hp: 100, sh: 0, speed: 5.2, wi: 0, dmg: 0, rate: 1, burst: [0, 0], rest: [9, 9], pref: 1, skill: 1, color: 0xff9a3a, glow: 0x7dffb0, tint: 0xffb060 },
  crimson: { name: '赤弦', model: 'rusher', rig: 'crimson', size: 1.12, boss: true, hp: 560, sh: 220, speed: 4.8, wi: 1, dmg: .4, rate: 1.4, burst: [2, 3], rest: [1.2, 1.9], pref: 8, skill: .85, color: 0xd0402a, glow: 0xff6a2a, ring: 9, swap: [1, 0, 2] },
  crow2: { name: '鈦鴉', model: 'crow', boss: true, hp: 520, sh: 280, speed: 4.4, wi: 1, dmg: .4, rate: 1, burst: [1, 2], rest: [1.2, 1.9], pref: 8, skill: .9, color: 0xc98a2e, glow: 0xffb43a, ring: 8, yield: .2 },
  rain2: { name: '雨刃', model: 'raincut', boss: true, hp: 540, sh: 240, speed: 6.4, wi: 1, dmg: .4, rate: 1.2, burst: [1, 2], rest: [1.1, 1.8], pref: 7, skill: .8, color: 0x8d9aa8, glow: 0xff2f55, dash: 4, yield: .18 },
  nulla: { name: 'NULLA', model: 'seven', rig: 'nulla', size: 1.08, boss: true, hp: 600, sh: 160, speed: 6.2, wi: 0, dmg: .34, rate: 5, burst: [3, 6], rest: [1.2, 2], pref: 13, skill: .95, color: 0xe8f4ff, glow: 0xffffff, dash: 5, ring: 11, yield: .03 },
  raincut: { name: '雨刃', boss: true, hp: 480, sh: 220, speed: 6, wi: 1, dmg: .4, rate: 1.2, burst: [1, 2], rest: [1.3, 2], pref: 7, skill: .8, color: 0x8d9aa8, glow: 0xff2f55, dash: 5 },
};
export const DIFFS = {
  story: { id: 'story', name: '體驗', desc: '享受劇情，敵人傷害低', take: .4, err: 1.7, react: .9, tokens: 1, foeHp: .8 },
  normal: { id: 'normal', name: '標準', desc: '有挑戰，但不刁難', take: .65, err: 1, react: .55, tokens: 2, foeHp: 1 },
  hard: { id: 'hard', name: '硬派', desc: '每一槍都很痛', take: 1, err: .65, react: .32, tokens: 3, foeHp: 1.15 },
};
export const TDM = { score: 40, time: 480, size: 4, respawn: 4 };

/** 干擾裝備：每人各帶 n 顆。煙霧擋視線不擋子彈；閃光看有沒有正對著它 */
export const NADES = {
  smoke: { id: 'smoke', name: '煙霧彈', key: 'G', n: 2, fuse: 1.7, r: 4.6, grow: 1.1, time: 13 },
  flash: { id: 'flash', name: '閃光彈', key: 'T', n: 2, fuse: 1.35, r: 17, time: 3.4 },
};
