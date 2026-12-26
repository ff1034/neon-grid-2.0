import L from '../src/levels/ch01.js'; import {World} from '../src/sim/world.js'; import {dist2} from '../src/sim/geo.js';
let t=performance.now(); const w=new World({level:L,mode:'story',diff:'normal',op:'seven'}); console.log('boxes',L.boxes.length,'nav nodes',w.nav.nodes.length,'build ms',Math.round(performance.now()-t));
const main=w.nav.nearest({x:-71,y:0,z:0}).comp; const cnt={};w.nav.nodes.forEach(n=>cnt[n.comp]=(cnt[n.comp]||0)+1); console.log('main comp',cnt[main]);
const chk=(n,p)=>{const q=w.nav.nearest({x:p[0],y:p[1],z:p[2]});const bad=w.T.blocked(p[0],p[1]+.02,p[2]);if(!q||q.comp!==main||bad||Math.abs(q.y-p[1])>.7)console.log('BAD',n,p.slice(0,3),q&&[q.x,q.y,q.z,q.comp===main],'blocked',bad);};
L.mission.forEach((s,i)=>{if(s.cp)chk('cp'+i,s.cp);if(s.at)chk('at'+i,s.at);(s.spawn||[]).concat(...(s.waves||[]).map(v=>v.spawn)).forEach(e=>chk('foe'+i+e[0],e.slice(1)));});L.spawns.forEach((s,i)=>chk('spawn'+i,s));L.items.forEach((s,i)=>chk('item'+i,[s.x,s.y,s.z]));
t=performance.now();const p=w.nav.path({x:-71,y:0,z:0},{x:66,y:.25,z:0});console.log('path',p.length,'ms',(performance.now()-t).toFixed(1));
