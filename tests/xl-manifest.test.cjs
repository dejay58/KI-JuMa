const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const text=fs.readFileSync(path.join(root,'src/xlManifest.ts'),'utf8');
const manifest=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf(' as const;')));
test('XL download is pinned, safe and has consistent totals',()=>{
 assert.match(manifest.revision,/^[a-f0-9]{40}$/);
 assert.equal(manifest.files.length,27);
 assert.equal(new Set(manifest.files.map(f=>f.path)).size,27);
 assert.equal(manifest.files.reduce((sum,f)=>sum+f.bytes,0),manifest.bytes);
 for(const f of manifest.files){assert(!f.path.startsWith('/'));assert(!f.path.includes('\\'));assert(!f.path.split('/').includes('..'));assert.match(f.sha256,/^[a-f0-9]{64}$/);assert(f.bytes>0)}
 for(const required of ['TextEncoder.mlmodelc/weights/weight.bin','TextEncoder2.mlmodelc/weights/weight.bin','UnetChunk1.mlmodelc/weights/weight.bin','UnetChunk2.mlmodelc/weights/weight.bin','VAEDecoder.mlmodelc/weights/weight.bin','vocab.json','merges.txt'])assert(manifest.files.some(f=>f.path===required));
});
test('Native XL verifier matches every JS download file',()=>{
 const swift=fs.readFileSync(path.join(root,'native/MaJuImages.swift'),'utf8');
 const tuples=[...swift.matchAll(/\("([^"]+)", (\d+), "([a-f0-9]{64})"\)/g)].map(m=>({path:m[1],bytes:Number(m[2]),sha256:m[3]}));
 assert.deepEqual(tuples,manifest.files);
 assert(swift.includes('model-realisticvision-5-1'));
 assert(swift.includes('model-realvisxl-5'));
});
