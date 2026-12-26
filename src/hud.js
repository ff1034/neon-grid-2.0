// 對戰畫面上的所有文字與標記
import * as THREE from 'three';
import { WEAPONS, FOES, NADES } from './sim/data.js';
const $ = s => document.querySelector(s), hex = c => '#' + c.toString(16).padStart(6, '0'), txt = (id, v) => { const e = $(id); if (e._t !== v) { e._t = v; e.textContent = v; } };
const v3 = new THREE.Vector3();
const SPEAK = { 零七: '#8fd8ff', 雨刃: '#ff7a8a', 廣播: '#ffd27a', 保全: '#ffab6b', 雜訊: '#b9c2cf', 訊號: '#b9c2cf', 系統: '#9fe6ff', 'K-ROW': '#ffd23a', 霓影: '#ff8ac4', 'VEX-9': '#c79bff', 主播: '#ffd27a', 幽頻: '#7de08f', 鈦鴉: '#ffc070', 赤弦: '#ff7a4a', NULLA: '#e8f4ff' };

export class Hud {
  constructor() { this.q = []; this.bars = new Map(); this.dirs = []; this.sum = 0; this.sumT = 0; this.tint = 0; }
  reset() { this.q = []; this.sayT = 0; $('#sub').classList.remove('on'); for (const b of this.bars.values()) b.remove(); this.bars.clear(); this.dirs.forEach(d => { d.t = 0; d.el.style.opacity = 0; }); this.tint = this.sumT = 0; txt('#dmg', ''); txt('#toast', ''); $('#boss').classList.add('hide'); $('#use').classList.add('hide'); $('#feed').innerHTML = ''; }
  /** 台詞排隊播放；[說話者, 內容, 是否雜訊] */
  say(list) { this.q.push(...list); }
  objective(t) { const o = $('#obj'); txt('#objT', t); o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); }
  toast(t, s = 1.8) { const e = $('#toast'); txt('#toast', t); e.style.opacity = 1; this.toastT = s; }
  feed(a, t) { const d = document.createElement('div'); d.innerHTML = `<b style="color:${a ? (a.team === 1 ? '#7cd4ff' : '#ff8a70') : '#ccc'}">${a ? a.isMe ? '你' : a.name : ''}</b> ▸ <b style="color:${t.team === 1 ? '#7cd4ff' : '#ff8a70'}">${t.isMe ? '你' : t.name}</b>`; $('#feed').prepend(d); while ($('#feed').children.length > 4) $('#feed').lastChild.remove(); setTimeout(() => d.remove(), 4500); }
  hit(t, d, head, kill, w) {
    const h = $('#hit'); h.className = kill ? 'kill' : head ? 'head' : d > 0 ? '' : 'no'; const s = .9 + w.kick * .3; h.animate([{ opacity: 1, transform: `scale(${s * 1.35})` }, { opacity: 1, transform: `scale(${s})`, offset: .35 }, { opacity: 0, transform: `scale(${s * .9})` }], { duration: kill ? 460 : 230 });
    if (d > 0) { if (this.sumT <= 0 || this.sumOf !== t) this.sum = 0; this.sum += d; this.sumOf = t; this.sumT = .9; txt('#dmg', String(Math.round(this.sum))); $('#dmg').className = kill ? 'kill' : head ? 'head' : ''; t.seenBar = 3; }
  }
  hurt(a, me, d) { this.tint = Math.min(1, Math.max(this.tint, .3) + d / 70); if (!a) return; let D = this.dirs.find(k => k.a === a && k.t > 0) || this.dirs.find(k => k.t <= 0); if (!D) { if (this.dirs.length > 3) D = this.dirs[0]; else { const el = document.createElement('i'); $('#hurtdir').append(el); this.dirs.push(D = { el }); } } D.a = a; D.x = a.pos.x; D.z = a.pos.z; D.t = 1.1; }
  update(dt, W, cam, S) {
    const me = W.me, w = WEAPONS[me.wi], st = me.ws[me.wi], pc = (id, v) => { $(id).style.width = Math.max(0, Math.min(100, v)) + '%'; };
    pc('#hpB', 100 * me.hp / me.hpMax); pc('#shB', 100 * me.sh / me.shMax); txt('#hpN', String(Math.ceil(me.hp))); $('#life').classList.toggle('low', me.hp < me.hpMax * .35);
    txt('#wN', w.name); txt('#amN', String(st.ammo)); txt('#amM', '/' + w.mag); $('#wN').style.color = hex(w.color); $('#gun').classList.toggle('low', st.ammo <= w.mag * .25); $('#rl').style.opacity = st.reload > 0 ? 1 : 0; if (st.reload > 0) pc('#rlB', 100 * (1 - st.reload / w.reload));
    const ab = me.op, cd = me.abT / ab.cd; for (const id of ['#abI', '#bAb']) $(id).style.setProperty('--cd', (cd * 360).toFixed(0) + 'deg'); txt('#abN', me.abT > 0 ? String(Math.ceil(me.abT)) : ab.abName); $('#bAb').classList.toggle('rdy', cd <= 0); txt('#bAbT', me.abT > 0 ? String(Math.ceil(me.abT)) : ab.abName.slice(-2)); $('#cross').style.setProperty('--g', (6 + (w.spread * (me.ads ? .4 : 1) + me.spread + w.move * Math.min(1, Math.hypot(me.vel.x, me.vel.z) / 6)) * 520).toFixed(0) + 'px'); $('#cross').classList.toggle('hide', me.sprint || !me.alive || (me.ads && me.wi === 2)); $('#scope').classList.toggle('on', me.ads && me.wi === 2);
    for (const k in NADES) { const n = me.nades[k], c = k === 'smoke' ? 'Smoke' : 'Flash'; txt(`#n${c}`, String(n)); txt(`#b${c} b`, String(n)); $(`#g${c}`).classList.toggle('no', !n); $(`#b${c}`).classList.toggle('no', !n); }
    // 字幕
    this.sayT = (this.sayT || 0) - dt; if (this.sayT <= 0) { const s = this.q.shift(), e = $('#sub'); if (s) { txt('#subW', s[0]); txt('#subT', s[1]); $('#subW').style.color = SPEAK[s[0]] || '#fff'; e.classList.toggle('noise', !!s[2]); e.classList.add('on'); this.sayT = (1.5 + s[1].length * .13) * (this.q.length > 2 ? .68 : 1); this.onSay && this.onSay(s); } else e.classList.remove('on'); }
    this.toastT = (this.toastT || 0) - dt; if (this.toastT < .4) $('#toast').style.opacity = Math.max(0, this.toastT / .4);
    // 目標標記
    const at = W.goal, mk = $('#mark'); if (at) { v3.set(at[0], at[1] + 2, at[2]).project(cam); const d = Math.hypot(at[0] - me.pos.x, at[2] - me.pos.z); let x = v3.x, y = v3.y; const behind = v3.z > 1; if (behind) { x = -x; y = -1; } const ly = y < 0 && S.touch ? .3 : .72, off = behind || Math.abs(x) > .88 || Math.abs(y) > ly + .08, m = Math.max(Math.abs(x) / .88, Math.abs(y) / ly, off ? 1 : 0); if (off && m > 0) { x /= m; y /= m; } mk.style.transform = `translate(${((x * .5 + .5) * innerWidth).toFixed(0)}px,${((-y * .5 + .5) * innerHeight).toFixed(0)}px)`; txt('#markD', d < 2 ? '' : Math.round(d) + ' m'); mk.classList.remove('hide'); } else mk.classList.add('hide');
    // 任務進度
    let p = '', bar = -1; const s = W.st, T = W.S; if (T && !W.over) { if (T.type === 'multi') p = `${s.pts.filter(q => q.done).length} / ${s.pts.length}`; else if (T.type === 'score') { bar = s.score / T.goal; p = `擊倒 ${s.score} / ${T.goal}`; } else if (T.type === 'use' && T.clear && s.left) p = `先清除敵人，剩餘 ${s.left} 名`; else if (T.type === 'clear' && !T.boss) p = `剩餘 ${s.left ?? ''} 名`; else if (T.type === 'hold') { bar = s.prog; p = s.prog >= 1 ? `清除剩餘敵人 ${s.left}` : s.near ? `${T.verb || '下載'} ${Math.floor(s.prog * 100)}%` : `離太遠，${T.verb || '下載'}暫停`; } } if (W.mode === 'tdm') { p = `${W.teams[0]} : ${W.teams[1]}`; txt('#objT', `小隊對抗　${Math.floor(W.clock / 60)}:${String(Math.floor(W.clock % 60)).padStart(2, '0')}`); } txt('#objP', p); $('#objB').parentElement.classList.toggle('hide', bar < 0); if (bar >= 0) pc('#objB', bar * 100);
    const u = $('#use'), can = !W.over && W.can; u.classList.toggle('hide', !can); if (can) { txt('#useT', (S.touch ? '按住 ' : '按住 E ') + can.verb); pc('#useB', can.prog * 100); }
    const boss = W.actors.find(a => a.foe?.boss && a.alive && !a.calm); $('#boss').classList.toggle('hide', !boss); if (boss) { txt('#bossN', boss.inv ? `${boss.name}　無敵：先切斷電纜` : boss.name); $('#boss').classList.toggle('inv', !!boss.inv); pc('#bossH', 100 * boss.hp / boss.hpMax); pc('#bossS', 100 * boss.sh / boss.shMax); }
    // 受傷、傷害數字
    this.tint = Math.max(0, this.tint - dt * 1.4); $('#red').style.opacity = (Math.max(this.tint * .75, me.alive && me.hp < me.hpMax * .3 ? .28 : 0)).toFixed(2); if (this.sumT > 0) { this.sumT -= dt; $('#dmg').style.opacity = Math.min(1, this.sumT * 4); }
    for (const D of this.dirs) if (D.t > 0) { D.t -= dt; D.el.style.transform = `rotate(${(Math.atan2(D.x - me.pos.x, -(D.z - me.pos.z)) + me.yaw).toFixed(3)}rad)`; D.el.style.opacity = Math.max(0, Math.min(1, D.t * 2)); }
    // 敵人血條：只顯示最近打過的
    for (const a of W.actors) { let b = this.bars.get(a.id); if (a.seenBar > 0 && a.alive && !a.foe?.boss && !W.smoked(cam.position, { x: a.pos.x, y: a.pos.y + 1.3, z: a.pos.z })) { a.seenBar -= dt; if (!b) { b = document.createElement('div'); b.className = 'ebar'; b.innerHTML = '<i></i>'; $('#ebars').append(b); this.bars.set(a.id, b); } v3.set(a.pos.x, a.pos.y + 2.1, a.pos.z).project(cam); b.style.display = v3.z < 1 ? '' : 'none'; b.style.transform = `translate(${((v3.x * .5 + .5) * innerWidth).toFixed(0)}px,${((-v3.y * .5 + .5) * innerHeight).toFixed(0)}px)`; b.firstChild.style.width = 100 * (a.hp + a.sh) / (a.hpMax + a.shMax) + '%'; } else if (b) { b.remove(); this.bars.delete(a.id); } }
  }
}
