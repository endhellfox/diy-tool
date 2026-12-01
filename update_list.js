import fs from 'fs';
import path from 'path';

const partsDir = './assets/parts';
const previewPath = './preview.js';

// 读取 parts 文件夹下的所有文件
const files = fs.readdirSync(partsDir).filter(f => f.endsWith('.glb'));

// 简单的分类逻辑
const manifest = { hair: [], shoes: [], body: [] };

files.forEach(file => {
  const lower = file.toLowerCase();
  const name = file.replace('.glb', '');
  
  if (lower.includes('hair') || lower.includes('halo')) {
    manifest.hair.push({ name: name, file: file });
  } else if (lower.includes('shoe')) {
    manifest.shoes.push({ name: name, file: file });
  } else {
    manifest.body.push({ name: name, file: file });
  }
});

// 读取你的 preview.js
let content = fs.readFileSync(previewPath, 'utf-8');

// 用正则替换掉原来的 assetsManifest 区域
const regex = /const assetsManifest = \{[\s\S]*?\};/;
const newCode = `const assetsManifest = ${JSON.stringify(manifest, null, 2)};`;

content = content.replace(regex, newCode);

// 写回文件
fs.writeFileSync(previewPath, content, 'utf-8');

console.log(`✅ 扫描完成！发现 ${files.length} 个零件。preview.js 已自动更新！`);