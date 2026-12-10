const {test}=require('node:test');const assert=require('node:assert/strict');const {fitHistory}=require('../src/budget.cjs');
const u=s=>({role:'user',content:s}),a=s=>({role:'assistant',content:s});const count=async h=>h.reduce((n,m)=>n+m.content.length,0);
test('keeps all fitting turns',async()=>{const h=[u('one'),a('two'),u('three')];assert.deepEqual(await fitHistory(h,count,11),{history:h,trimmed:false})});
test('drops a full old round, never leaves orphan assistant',async()=>{const h=[u('old'),a('reply'),u('new')];assert.deepEqual(await fitHistory(h,count,5),{history:[u('new')],trimmed:true});assert.equal(h.length,3)});
test('handles failed reply followed by another user',async()=>{assert.deepEqual((await fitHistory([u('long old'),u('new')],count,3)).history,[u('new')])});
test('never truncates oversized newest user silently',async()=>{await assert.rejects(fitHistory([u('long')],count,2),/zu lang/)});
test('stop during preparation',async()=>{await assert.rejects(fitHistory([u('x')],count,5,()=>true),/abgebrochen/)});
