// 模型出貨：blender/out/*.glb → models/*.glb（幾何用 Draco 壓縮，貼圖維持 WebP），並從舊人形抽出共用動作 anims.glb
// 先裝工具（只在這台電腦，不進遊戲）：npm install --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 draco3dgltf@1
// 用法：node tools/pack-models.mjs [名稱...]
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco, resample, prune, dedup } from '@gltf-transform/functions';
import d3 from 'draco3dgltf';
const root = process.env.NG2 || join(dirname(fileURLToPath(import.meta.url)), '..'), src = join(root, 'blender/out'), out = join(root, 'models');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.encoder': await d3.createEncoderModule(), 'draco3d.decoder': await d3.createDecoderModule() });
const want = process.argv.slice(2), kb = f => (statSync(f).size / 1024).toFixed(0);
for (const f of readdirSync(src).filter(f => f.endsWith('.glb') && (!want.length || want.includes(f.replace(/(_low)?\.glb$/, ''))))) {
  const doc = await io.read(join(src, f)); await doc.transform(dedup(), draco({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13, quantizeGeneric: 12 })); await io.write(join(out, f), doc); console.log(f.padEnd(22), kb(join(src, f)), '→', kb(join(out, f)), 'KB');
}
if (want.includes('anims')) {
  const KEEP = ['Pistol_Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Loop', 'Death01', 'Hit_Chest', 'Idle_Loop'], doc = await io.read(join(root, 'blender/anim_source.glb')), R = doc.getRoot();
  for (const a of R.listAnimations()) if (!KEEP.includes(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(c => c.dispose()); a.dispose(); }
  for (const n of R.listNodes()) { if (n.getMesh()) { n.setMesh(null); n.setSkin(null); } } R.listMeshes().forEach(m => m.dispose()); R.listSkins().forEach(m => m.dispose()); R.listMaterials().forEach(m => m.dispose());
  await doc.transform(resample(), prune({ keepLeaves: true })); for (const e of R.listExtensionsUsed()) e.dispose(); await io.write(join(out, 'anims.glb'), doc); console.log('anims.glb', kb(join(out, 'anims.glb')), 'KB', R.listAnimations().map(a => a.getName()).join(' '));
}
