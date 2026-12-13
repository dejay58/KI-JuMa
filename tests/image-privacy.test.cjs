const test=require('node:test');const assert=require('node:assert/strict');
const {inspect,purge,imageFolders}=require('../src/imagePrivacy.cjs');
const library='/sandbox/Library';const [images,cloud]=imageFolders(library);
function file(path,size=12){return {path,size,isFile:()=>true,isDirectory:()=>false}}
function dir(path){return {path,size:0,isFile:()=>false,isDirectory:()=>true}}
function fake(tree){const deleted=[];return {deleted,exists:async p=>p in tree,readDir:async p=>{if(tree[p] instanceof Error)throw tree[p];return tree[p]||[]},unlink:async p=>{deleted.push(p);for(const key of Object.keys(tree))if(key===p||key.startsWith(p+'/'))delete tree[key]}}}
test('missing generated-image directories produce a timestamped zero report',async()=>{const result=await inspect(fake({}),library);assert.equal(result.files,0);assert.equal(result.bytes,0);assert(result.checkedAt>0);assert.deepEqual(result.folders,[images,cloud])});
test('counts nested images and cloud files without scanning model/chat directories',async()=>{const fs=fake({[images]:[file(images+'/a.png'),dir(images+'/nested')],[images+'/nested']:[file(images+'/nested/b.png',8)],[cloud]:[file(cloud+'/c.png',4)]});const result=await inspect(fs,library);assert.equal(result.files,3);assert.equal(result.bytes,24)});
test('purge deletes only exact image directories then verifies zero',async()=>{const fs=fake({[images]:[file(images+'/a.png')],[cloud]:[],['/sandbox/Library/MaJu/models']:[]});assert.equal((await purge(fs,library)).files,0);assert.deepEqual(fs.deleted,[images,cloud]);assert(await fs.exists('/sandbox/Library/MaJu/models'))});
test('read errors never become a successful zero report',async()=>{await assert.rejects(()=>inspect(fake({[images]:new Error('denied')}),library),/denied/)});
test('failed deletion verification cannot report success',async()=>{const fs=fake({[images]:[file(images+'/a.png')]});fs.unlink=async()=>{};await assert.rejects(()=>purge(fs,library),/weiterhin/)});
test('unexpected paths are rejected',async()=>{await assert.rejects(()=>inspect(fake({[images]:[file('/sandbox/outside.png')]}),library),/Unerwarteter/)});
