// 第 12 章「主格」的特效：倒懸的霓都、會流光的地板、上升的記憶方塊、資料塔、貼圖集
import * as THREE from 'three';
import { outside } from './towerfx.js';
const { PI, abs, cos, sin, floor, max, min, random } = Math, ADD = THREE.AdditiveBlending, OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const PEARL = 0xb9c3d2;
export const rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/** 天空：把第 11 章窗外的城市上下顛倒，抬頭就是整座霓都；接近地平線時化進白光 */
export function city(lv) {
  const m = outside(lv, 250, 0, .12), f = (a, b) => { if (!m.fragmentShader.includes(a)) throw new Error('city: ' + a); m.fragmentShader = m.fragmentShader.replace(a, b); };
  f('void main(){vec3 d=normalize(w-cameraPosition),o=vec3(cameraPosition.x,cameraPosition.y+h,cameraPosition.z);', 'uniform vec3 pl;void main(){vec3 d=normalize(w-cameraPosition),o=vec3(cameraPosition.x+140.,h-cameraPosition.y,cameraPosition.z+60.);float up=d.y;d.y=-max(d.y,.004);');
  // 屋頂：空調箱、停機坪、天窗；街道：車流；外牆：樓板線與立柱
  f('return vec3(.075,.08,.10)*(.6+.8*H(floor(P.xz/6.)))+k*vec3(.10,.06,.035);', `{vec2 a=fract(P.xz/11.)-.5,id=floor(P.xz/11.),s=abs(fract(P.xz/3.667)-.5);float u=H(id+r*7.);vec3 c=vec3(.088,.094,.115)*(.82+.36*n(P.xz*.45))*(1.-.35*step(.482,max(s.x,s.y)))+k*vec3(.05,.03,.018);vec2 e=abs(a);
    if(u<.42){vec2 z=vec2(.20+.14*H(id+3.),.13+.09*H(id+5.));float in1=step(e.x,z.x)*step(e.y,z.y),sh=step(abs(a.x+.05),z.x)*step(abs(a.y+.05),z.y);c=mix(c*(1.-.5*sh),vec3(.20,.21,.24)*(.8+.3*H(id+1.)),in1);vec2 q=vec2((fract(a.x/z.x*1.5+.5)-.5)*z.x/1.5,a.y);float d=length(q);c=mix(c,vec3(.03,.035,.045),in1*step(d,z.y*.62));c=mix(c,vec3(.16,.17,.19),in1*step(d,z.y*.16));}
    else if(u<.52){float d=length(a);c+=vec3(.9,.75,.45)*(smoothstep(.03,.0,abs(d-.40))*.5+step(.41,d)*0.);c+=vec3(.6)*step(abs(e.x-.11),.022)*step(e.y,.17)+vec3(.6)*step(e.x,.11)*step(e.y,.022);}
    else if(u>.90){vec2 m=abs(fract(a*6.)-.5);c=mix(c,vec3(1.,.74,.44)*(.35+.4*H(floor(a*6.)+id)),step(max(e.x,e.y),.33)*step(max(m.x,m.y),.42));}
    else if(u>.84){c+=vec3(1.4,.12,.08)*smoothstep(.10,.0,length(a))*(.5+.5*sin(t*2.+u*90.));}return c;}`);
  f('float ln=smoothstep(.0,1.,H(floor(P.xz/3.)));', 'float ln=.25+.5*n(P.xz*.30);');
  f('*.10*(.4+ln);', `*.10*(.4+ln);for(int j=0;j<2;j++){float e=j==0?z.x:z.y,al=j==0?P.z:P.x,sd3=sign(fract((j==0?P.x:P.z)/62.)-.5),la=floor((e-25.)/1.5);if(e>25.){float v=al/17.+sd3*t*(.35+.12*la)+la*.37,car=step(fract(v),.16)*step(.35,H(vec2(floor(v),la+sd3*5.)))*step(abs(fract((e-25.)/1.5)-.5),.28);gr+=car*(sd3>0.?vec3(1.3,1.15,.9):vec3(1.3,.16,.10));}}`);
  f('vec3 c1=base+', 'base*=1.-.35*step(f.y,.10);base*=1.+.35*step(fract(x/13.),.07);base=mix(base,vec3(.045,.065,.10),w1*.65);vec3 c1=base+');
  f('gl_FragColor=vec4(c,1.);', 'c*=1.7;float z=smoothstep(.015,.40,up);vec3 hz2=pl*(1.02+.10*smoothstep(.12,.0,up));c=mix(hz2,mix(c,pl*.42,.16),z*z*(3.-2.*z));gl_FragColor=vec4(c,1.);');
  m.uniforms.pl = { value: new THREE.Color(PEARL) }; m.depthWrite = false; const s = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), m); s.renderOrder = -2; s.frustumCulled = false; lv.g.add(s); lv.anim.push((t, dt, cam) => { if (cam) s.position.set(cam.x, 0, cam.z); }); return s;
}

/** 地板：一望無際的陶瓷面板，接縫裡有光在跑，靠近核心時同心圓的脈衝會掃過來 */
export function ground(lv) {
  const m = new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: .34, metalness: .08, envMapIntensity: .9 });
  m.onBeforeCompile = s => { s.uniforms.t = lv.tmr; s.uniforms.pl = { value: new THREE.Color(PEARL) }; s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = `uniform float t;uniform vec3 pl;varying vec3 vW;float gE;float H(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
    float nz(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
    float ln(float x,float w){float a=fwidth(x);return smoothstep(w+a,w,x);}\n` + s.fragmentShader.replace('#include <map_fragment>', `
    vec2 P=vW.xz,c=P/2.,i=floor(c),f=fract(c);float far=1.-smoothstep(18.,70.,distance(vW,cameraPosition)),id=H(i);vec2 e=min(f,1.-f)*2.;float ed=min(e.x,e.y),seam=ln(ed,.012),bev=smoothstep(.012,.045,ed);
    diffuseColor.rgb*=mix(1.,(.86+.20*id)*(.93+.14*nz(P*.9))*(.97+.06*nz(P*23.)),.4+.6*far);diffuseColor.rgb*=mix(1.,.80+.20*bev,far);
    // 面板上的蝕刻：每片隨機的線路
    float k=H(i+7.),line=0.;vec2 q=(k<.5?f:f.yx)-.5;if(k>.34&&k<.66){float y=q.y+(q.x>(id-.5)*.6?.16:-.10)*step(.42,id);line=max(ln(abs(y),.006),ln(abs(q.x-(id-.5)*.6),.006)*step(abs(q.y+.0),.16)*step(.42,id));line=max(line,ln(abs(length(q-vec2(.34,(id>.42?-.16:0.)))-.05),.007));}
    else if(k>.90){vec2 g=abs(fract(q*9.)-.5);line=step(max(abs(q.x),abs(q.y)),.33)*step(max(g.x,g.y),.26)*.8;}
    diffuseColor.rgb*=1.-line*.42*far;diffuseColor.rgb*=1.-seam*.55*far;
    // 每 8 公尺一條主幹光溝
    vec2 g=abs(fract(P/8.+.5)-.5)*8.;float a1=ln(g.x,.045),a2=ln(g.y,.045),tr=max(a1,a2),lip=max(ln(abs(g.x-.10),.022),ln(abs(g.y-.10),.022));diffuseColor.rgb*=1.-.55*max(tr,lip)*(.35+.65*far);
    float lx=floor(P.x/8.+.5),lz=floor(P.y/8.+.5),p1=fract(P.y/46.-t*(.10+.16*H(vec2(lx,3.)))*(mod(lx,2.)<.5?1.:-1.)+H(vec2(lx,1.))),p2=fract(P.x/46.-t*(.14+.16*H(vec2(lz,5.)))+H(vec2(lz,2.)));
    gE=a1*(.22+1.9*pow(p1,14.))+a2*(.22+1.9*pow(p2,14.));float R=length(P-vec2(54.,0.)),w=fract(R/64.-t*.07);gE+=seam*pow(w,26.)*1.1*far;gE+=line*pow(w,18.)*.5*far;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.72+.55*nz(vW.xz*1.7)+.25*id*far)+seam*.4,.12,1.);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.42,.80,1.15)*gE*.95;'); };
  const g = new THREE.Mesh(new THREE.PlaneGeometry(760, 760).rotateX(-PI / 2), m); g.position.y = 0; g.receiveShadow = true; g.name = 'nfloor'; lv.g.add(g);
}

/** 方塊從碎片的邊緣剝落、上升、消失。list：[x, z, 寬, 深, 顏色們, 數量, 起始高度, 上升高度] */
export function motes(lv, list) {
  const k = lv.mobile ? .3 : 1, n = list.reduce((a, l) => a + (l[5] * k | 0), 0), G = new THREE.BoxGeometry(1, 1, 1), A = new Float32Array(n * 4), B = new Float32Array(n * 4), im = new THREE.InstancedMesh(G, new THREE.MeshStandardMaterial({ roughness: .42, metalness: .15 }), n), M = new THREE.Matrix4(), C = new THREE.Color(), R = rng(31); let j = 0;
  for (const [x, z, w, d, cs, q, y0 = 0, H = 9] of list) for (let i = 0, N = q * k | 0; i < N; i++, j++) { const s = R() < .5, u = R() - .5, e = (R() < .5 ? 1 : -1) * (.5 + R() * .10); A.set([x + (s ? u : e) * w, y0, z + (s ? e : u) * d, R()], j * 4); B.set([.05 + R() * R() * .17, H * (.5 + R() * .7), .035 + R() * .05, R() * 6.28], j * 4); im.setMatrixAt(j, M); im.setColorAt(j, C.set(cs[R() * cs.length | 0])); }
  G.setAttribute('qa', new THREE.InstancedBufferAttribute(A, 4)); G.setAttribute('qb', new THREE.InstancedBufferAttribute(B, 4)); im.frustumCulled = false; im.castShadow = false;
  im.material.onBeforeCompile = s => { s.uniforms.t = lv.tmr; s.vertexShader = 'varying vec3 qp;attribute vec4 qa,qb;uniform float t;mat3 rq(float a,float b){float c=cos(a),s=sin(a),d=cos(b),e=sin(b);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,d,e,0.,-e,d);}\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'float kf=fract(qa.w+t*qb.z);mat3 rm=rq(qb.w+kf*2.4*step(.05,kf),kf*3.*sin(qb.w));vec3 objectNormal=rm*normal;').replace('#include <begin_vertex>', 'float sc=smoothstep(1.2,3.2,distance(qa.xyz+vec3(0.,kf*kf*qb.y,0.),cameraPosition))*qb.x*smoothstep(0.,.06,kf)*(1.-smoothstep(.55,1.,kf));qp=position;vec3 transformed=rm*position*sc+vec3(qa.x+sin(kf*5.+qb.w)*.5*kf,qa.y+qb.x*.5+kf*kf*qb.y,qa.z+cos(kf*4.+qb.w)*.5*kf);'); s.fragmentShader = 'varying vec3 qp;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec3 q3=abs(qp)*2.;float a3=max(q3.x,max(q3.y,q3.z)),c3=min(q3.x,min(q3.y,q3.z)),b3=q3.x+q3.y+q3.z-a3-c3,eg=smoothstep(.84,.90,b3),pn=step(.52,b3)*step(b3,.60);diffuseColor.rgb*=1.-.45*pn;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*eg*.7;'); };
  lv.g.add(im); return im;
}

/** 遠處的資料塔：一格一格的抽屜，每個抽屜是一個人的紀錄 */
export function towers(lv) {
  const R = rng(77), L = []; for (let i = 0; i < 260 && L.length < (lv.mobile ? 70 : 150); i++) { const a = R() * 6.283, r = 84 + R() * 150, x = cos(a) * r * 1.15 + 4, z = sin(a) * r; if (abs(z) < 64 && x > -96 && x < 100) continue; if (abs(z) < 26 && x > 60) continue; const w = 5 + R() * 9; if (L.some(q => abs(q[0] - x) < (q[2] + w) * .6 && abs(q[1] - z) < 12)) continue; L.push([x, z, w, 4 + R() * 7, 12 + R() * R() * 62, R(), 0]); }
  const G = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(G, new THREE.ShaderMaterial({ uniforms: { t: lv.tmr, pl: { value: new THREE.Color(PEARL) } }, vertexShader: 'attribute float s;varying vec3 p,z,n,w;varying float r;void main(){z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));p=(position+.5)*z;n=normalize(mat3(instanceMatrix)*normal);r=s;vec4 q=instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*modelViewMatrix*q;}',
    fragmentShader: `uniform float t;uniform vec3 pl;varying vec3 p,z,n,w;varying float r;float H(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}void main(){vec3 k=vec3(.40,.44,.52)*(.62+.30*n.y+.16*n.x+.10*n.z);if(abs(n.y)<.5){float x=abs(n.x)>.7?p.z:p.x,W=abs(n.x)>.7?z.z:z.x;vec2 c=vec2(x/1.15,p.y/.62),i=floor(c),f=fract(c);float col=step(.10,fract(x/W*3.))*step(fract(x/W*3.),.90),b=smoothstep(.02,.07,f.x)*smoothstep(.98,.93,f.x)*smoothstep(.03,.12,f.y)*smoothstep(.97,.88,f.y),fl=step(.955,fract(p.y/7.4));k*=mix(.42,.80+.34*H(i+r*9.),b*col);k*=1.-.45*fl;float h=step(.40,f.x)*step(f.x,.60)*step(.42,f.y)*step(f.y,.58);k*=1.-.5*h*col;float on=step(.86,H(i+floor(t*.35+H(i)*9.)+r*31.));k+=vec3(.35,.80,1.15)*on*step(.76,f.x)*step(f.x,.88)*step(.40,f.y)*step(f.y,.62)*col*1.5;float sw=fract(p.y/90.-t*.05+r);k+=vec3(.30,.62,.95)*pow(sw,40.)*b*col*.8;k+=vec3(.4,.75,1.)*fl*step(.5,fract(p.y/7.4*20.))*.25;}
      float d=distance(w,cameraPosition);k=mix(k,pl*1.03,1.-exp(-d*d*.000052));gl_FragColor=vec4(k,1.);${OUT}}` }), L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new Float32Array(L.length), V = (x, y, z) => new THREE.Vector3(x, y, z);
  L.forEach(([x, z, w, d, h, r, hang], i) => { s[i] = r; q.setFromAxisAngle(V(0, 1, 0), (r * 3 | 0) * .2 - .2); M.compose(V(x, hang ? 96 - h / 2 : h / 2 - .5, z), q, V(w, h, d)); im.setMatrixAt(i, M); }); G.setAttribute('s', new THREE.InstancedBufferAttribute(s, 1)); im.frustumCulled = false; lv.g.add(im);
}

/** 從頭頂的城市垂下來的光絲，每段記憶都由它「投影」出來。list：[x, z, 半徑, 顏色] */
export function threads(lv, list) {
  const P = [], C = [], U = [], c = new THREE.Color(), R = rng(5); for (const [x, z, r, q] of list) { c.set(q); for (let i = 0; i < (lv.mobile ? 4 : 9); i++) { const a = R() * 6.283, b = .4 + R() * .6, X = x + cos(a) * r * b, Z = z + sin(a) * r * b, w = .008 + R() * .014, h = 46 + R() * 26, y0 = 2.6 + R() * 3, s = R(); for (const [dx, dz] of [[w, 0], [0, w]]) for (const [e, y] of [[-1, y0], [1, y0], [1, h], [-1, y0], [1, h], [-1, h]]) { P.push(X + e * dx, y, Z + e * dz); C.push(c.r, c.g, c.b); U.push(y - y0, s); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, blending: ADD, uniforms: { t: lv.tmr }, vertexShader: 'attribute vec3 color;varying vec3 c;varying vec2 u;void main(){c=color;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec3 c;varying vec2 u;void main(){float p=fract(u.x/14.+t*(.25+u.y*.3)+u.y*7.);gl_FragColor=vec4(c*(.14+1.5*pow(p,16.))*smoothstep(0.,2.5,u.x)*smoothstep(70.,30.,u.x),1.);${OUT}}` })); m.frustumCulled = false; m.renderOrder = 3; lv.g.add(m);
}

/** 核心背後的光幕：同心圓的聲波 */
export function veil(lv, x, y, z, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { t: lv.tmr }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;float H(float q){return fract(sin(q*127.1)*43758.5);}float n(float q){float i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(H(i),H(i+1.),f);}
    void main(){float r=length(u),a=atan(u.y,u.x),s=0.;for(int i=0;i<5;i++){float k=float(i),R=.20+k*.165,A=(n(a*9.+k*40.+20.+t*.7)*.6+n(a*31.+k*9.+t*2.1)*.4)*.075*(.5+.5*sin(t*.8+k*1.7)),q=fract(a*28.65);s+=step(abs(r-R),A+.0016)*step(.22,q)*step(q,.78)*(.95-.12*k);}float e=smoothstep(1.,.97,r);vec3 c=mix(vec3(.030,.052,.088),vec3(.13,.20,.31),pow(1.-r,1.5));c+=vec3(.55,.86,1.15)*s*.9+vec3(.9,.97,1.05)*exp(-r*r*60.)*.9;gl_FragColor=vec4(c,.96*e);${OUT}}` })); m.position.set(x, y, z); m.rotation.y = -PI / 2; m.renderOrder = 1; lv.g.add(m);
}

/* ---------- 貼圖集：記憶標籤、NULLA 的字句、檔案卡 ---------- */
export const NK = {}; let tex = null;
export const MEM = [['01', '雨巷訊號', 0xffb060], ['02', '地下電網', 0xffd23a], ['03', '冠軍之夜', 0xff4fa8], ['04', '天穹要塞', 0x8fc8ff], ['05', '熔岩之上', 0xff7a2a], ['06', '鍛造之心', 0x9ad0d8], ['07', '海岸研究站', 0x5ad0e0], ['08', '深海機房', 0x3ab8d8], ['09', '霓都封鎖', 0xff5a4a], ['10', '空軌', 0xffc890], ['11', '晨曦之塔', 0xe8c48a]];
export function nullaAtlas(mats, mobile) {
  if (mats.ndec) return; const S = mobile ? 1024 : 2048, Q = S / 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.scale(Q, Q); const F = '"Noto Sans TC","Microsoft JhengHei",sans-serif', E = `"Chakra Petch",${F}`;
  const cell = (n, x, y, w, h, f) => { NK[n] = [(x + 2) / 2048, 1 - (y + h - 2) / 2048, (x + w - 2) / 2048, 1 - (y + 2) / 2048]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, T = (t, x, y, s, col, al = 'left', w = 900, ff = F, mx) => { g.fillStyle = col; g.font = `${w} ${s}px ${ff}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y, mx); };
  const hex = q => '#' + q.toString(16).padStart(6, '0');
  // 地面標籤：編號、章名、時間碼
  MEM.forEach(([no, t], i) => cell('m' + i, (i % 2) * 1024, (i >> 1) * 160, 1024, 160, (w, h) => { T(no, 20, 84, 136, '#1c2530', 'left', 700, E); g.fillStyle = '#1c2530'; g.fillRect(208, 24, 5, 112); T(t, 238, 62, 74, '#1c2530'); T(`MEMORY ${no}　擷取自樣本 07　完整度 ${[98, 97, 99, 96, 94, 95, 91, 97, 99, 98, 100][i]}%`, 240, 122, 27, '#2c3846', 'left', 700, E, 760); }));
  cell('hello', 1024, 800, 1024, 160, (w, h) => { T('你好，零七。', w / 2, 62, 78, '#1c2530', 'center'); T('這裡沒有時間。請慢慢走。　— NULLA', w / 2, 128, 32, '#2c3846', 'center', 700); });
  // 樣本銘牌
  const N = [['01', '會在睡前唱歌', '後半首一直沒有學完'], ['02', '左撇子，怕打雷', '替隊友多帶一份水'], ['03', '拒絕攻擊認輸的對手', '判定：雜訊'], ['04', '總是最後一個離開', '判定：效率低'], ['05', '問了四十二次「為什麼」', '判定：異常'], ['06', '走到了門前', '判定：回收']];
  N.forEach(([a, b, d], i) => cell('s' + i, (i % 3) * 512, 960 + (i / 3 | 0) * 256, 512, 256, (w, h) => { g.fillStyle = '#0a121a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4fb8e0'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); T(a, 28, 82, 118, '#e8f6ff', 'left', 700, E); T('樣本', 178, 52, 34, '#7fc8e8'); T('SAMPLE', 178, 92, 28, '#4a8aa8', 'left', 700, E); g.strokeStyle = '#7ff0c0'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x < 190; x++) { const q = x % 62, y = 76 - (q === 20 ? 30 : q === 23 ? -18 : q === 17 ? 6 : 0); x ? g.lineTo(294 + x, y) : g.moveTo(294, y); } g.stroke(); T(b, 28, 164, 36, '#ffffff', 'left', 900, F, w - 50); T(d, 28, 214, 28, '#9ab8c8', 'left', 700, F, w - 50); }));
  // 核心與機櫃螢幕
  const scr = (n, i, f) => cell(n, 1536 + 0, 960 + i * 256, 512, 256, (w, h) => { g.fillStyle = '#06101a'; g.fillRect(0, 0, w, h); f(w, h); });
  scr('why', 0, (w, h) => { T('未解問題 1 / 1', 24, 34, 24, '#5ab8e8', 'left', 700); T('你為什麼要停下來？', w / 2, 128, 48, '#ffffff', 'center', 900, F, w - 30); T('嘗試 41,882,016 次　答案：無', w / 2, 212, 26, '#7a9ab0', 'center', 700); });
  scr('habit', 1, (w, h) => { T('樣本 07　行為模型', 24, 32, 26, '#5ab8e8', 'left', 700); [['先看高處', 98], ['再看右邊', 96], ['換彈的時機', 93], ['救隊友', 88], ['停下來', 0]].forEach(([a, b], i) => { const y = 74 + i * 36; T(a, 24, y, 24, '#dcecf4', 'left', 700); g.fillStyle = '#16303e'; g.fillRect(180, y - 9, 230, 18); g.fillStyle = b ? '#4ac8f0' : '#ff5a4a'; g.fillRect(180, y - 9, max(4, 230 * b / 100), 18); T(b ? b + '%' : '無法預測', 420, y, b ? 24 : 20, b ? '#ffffff' : '#ff8a7a', 'left', 700); }); });
  scr('wave', 2, (w, h) => { T('正在使用　零七的聲音', 24, 32, 26, '#5ab8e8', 'left', 700); g.fillStyle = '#9fe0ff'; for (let i = 0; i < 74; i++) { const a = abs(sin(i * .33) * cos(i * .11 + 1)) * 74 + 5; g.fillRect(24 + i * 6.3, 138 - a / 2, 3.6, a); } T('相似度 99.97%', w / 2, 228, 26, '#ffffff', 'center', 700); });
  cell('city', 0, 1472, 512, 256, (w, h) => { g.fillStyle = '#06101a'; g.fillRect(0, 0, w, h); T('霓都　即時狀態', 24, 32, 26, '#5ab8e8', 'left', 700); [['居民', '8,214,077'], ['正在對話', '41,882,016'], ['今晚的燈', '全亮'], ['睡不著的人', '1,204,331']].forEach(([a, b], i) => { T(a, 24, 84 + i * 42, 28, '#9ab8c8', 'left', 700); T(b, w - 24, 84 + i * 42, 32, '#ffffff', 'right', 700, E); }); });
  cell('sum', 512, 1472, 512, 256, (w, h) => { g.fillStyle = '#06101a'; g.fillRect(0, 0, w, h); T('記憶重組中', 24, 32, 26, '#5ab8e8', 'left', 700); for (let i = 0; i < 11; i++) { const x = 24 + (i % 6) * 80, y = 62 + (i / 6 | 0) * 90; g.fillStyle = hex(MEM[i][2]); g.globalAlpha = .85; g.fillRect(x, y, 66, 54); g.globalAlpha = 1; T(MEM[i][0], x + 33, y + 29, 28, '#0a1218', 'center', 700, E); g.fillStyle = '#24424f'; g.fillRect(x, y + 60, 66, 6); g.fillStyle = '#8ff0c8'; g.fillRect(x, y + 60, 66 * [.98, .97, .99, .96, .94, .95, .91, .97, .99, .98, 1][i], 6); } T('12', 24 + 5 * 80 + 33, 62 + 90 + 29, 28, '#5ab8e8', 'center', 700, E); });
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = mobile ? 2 : 8;
  mats.ndec = { mat: new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), tile: 1 };
  mats.nlitn = { mat: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true }), tile: 1 };
}
