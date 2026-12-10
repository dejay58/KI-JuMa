const {test}=require('node:test');const assert=require('node:assert/strict');const {createSSE}=require('../src/sse.cjs');
test('frames split across network chunks',()=>{const out=[];const p=createSSE(s=>out.push(s));p.push('da');p.push('ta: {"a":1}\n');p.push('\ndata: [DO');p.push('NE]\n\n');assert.deepEqual(out,['{"a":1}','[DONE]'])});
test('CRLF, comments, multiple data lines',()=>{const out=[];const p=createSSE(s=>out.push(s));p.push(': keepalive\r\n\r\ndata: a\r\ndata: b\r\n\r\n');assert.deepEqual(out,['a\nb'])});
test('flush last frame',()=>{const out=[];const p=createSSE(s=>out.push(s));p.push('data: last');p.finish();assert.deepEqual(out,['last'])});
