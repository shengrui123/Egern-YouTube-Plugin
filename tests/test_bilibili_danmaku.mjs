import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import request from '../scripts/bilibili.protobuf.request.js';
import clean from '../scripts/bilibili.protobuf.response.js';
import sponsor from '../scripts/bilibili.sponsor.response.js';
const join=(...parts)=>new Uint8Array(parts.flatMap(p=>[...p]));
const vi=n=>{let v=BigInt(n),r=[];do{let b=Number(v&127n);v>>=7n;r.push(b|(v?128:0));}while(v);return new Uint8Array(r);};
const num=(n,v)=>join(vi(n*8),vi(v));
const field=(n,b)=>join(vi(n*8+2),vi(b.length),b);
const text=(n,s)=>field(n,new TextEncoder().encode(s));
const frame=(b,gzip=false)=>{const d=gzip?gzipSync(b):b,r=new Uint8Array(d.length+5);new DataView(r.buffer).setUint32(1,d.length);r[0]=Number(gzip);r.set(d,5);return r;};
const buf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const unknown=field(99,new Uint8Array([1,2,3]));
const forbidden=()=>{throw Error('must not replay, synthesize or abort Bilibili traffic');};
let checked=0;
const ctx=(path,payload,env={},gzip=false)=>({
 request:{url:'https://grpc.biliapi.net/'+path,method:'POST',headers:{},arrayBuffer:forbidden},
 response:{status:200,headers:{},arrayBuffer:async()=>buf(frame(payload,gzip))},
 env,http:{get:forbidden,post:forbidden},respond:forbidden,abort:forbidden,
 compress:{gunzip:async b=>new Uint8Array(gunzipSync(b))},
});
const progress='bilibili.app.viewunite.v1.View/ViewProgress';
const dm=field(4,new Uint8Array([8,1,16,1]));
for(const enabled of ['false','true']) for(const gzip of [false,true]) {
 const c=ctx(progress,join(dm,unknown),{sponsorBlock:enabled},gzip);
 const result=await clean(c);
 assert.deepEqual(result?.body??frame(join(dm,unknown),gzip), frame(join(dm,unknown)));checked++;
}
const reply='bilibili.main.community.reply.v1.Reply/MainList';
const top=s=>field(14,field(12,text(1,s)));
const normal=top('普通评论');const ad=top('https://b23.tv/cm123');
for(const enabled of ['false','true'])for(const gzip of [false,true]){
 const body=join(field(11,new Uint8Array([8,1])),normal,ad,unknown);
 const r=await clean(ctx(reply,body,{purifyComment:enabled},gzip));
 assert.deepEqual(r.body,frame(enabled==='true'?join(normal,unknown):join(normal,ad,unknown)));checked++;
}
// Legacy request script must remain inert even with all feature switches enabled.
assert.equal(await request({env:{sponsorBlock:'true',optimizeRequest:'true'},http:{post:forbidden},respond:forbidden}),undefined);checked++;
const segment='bilibili.community.service.dm.v1.DM/DmSegMobile';
const original=join(field(1,text(7,'原弹幕')),unknown);
const req=frame(join(num(1,123456),num(2,654321),num(3,1),num(4,1)));
const cache=new Map();let fetches=0;
const make=(gzip=false)=>{
 const c=ctx(segment,original,{sponsorBlock:'true'},gzip);
 c.request.arrayBuffer=async()=>buf(req);
 c.storage={get:k=>cache.get(k)??null,set:(k,v)=>cache.set(k,v)};
 c.http.get=async(url,options)=>{
  fetches++;assert.match(url,/^https:\/\/bsbsb\.top\/api\/skipSegments\?/);assert.match(url,/cid=654321/);
  assert.equal(options.timeout,1000);
  return {status:200,headers:{},text:async()=>JSON.stringify([{actionType:'skip',segment:[10,25]}])};
 };
 return c;
};
for(const gzip of [false,true]){
 const r=await sponsor(make(gzip));
 const p=r.body.subarray(5);
 assert.deepEqual(p.subarray(0,original.length),original,'existing DM and unknown fields intact');
 assert.ok(new TextDecoder().decode(p).includes('airborne:25000'),'must inject actual skip action');checked++;
}
assert.equal(fetches,1,'cached lookup must avoid repeated third-party requests');checked++;
for(const mode of ['error','empty','malformed','missing-request','multi-frame']){
 cache.clear();const c=make();
 if(mode==='error')c.http.get=async()=>{throw Error('timeout');};
 if(mode==='empty')c.http.get=async()=>({status:200,text:async()=>'[]'});
 if(mode==='malformed')c.http.get=async()=>({status:200,text:async()=>'<html>error</html>'});
 if(mode==='missing-request')c.request.arrayBuffer=forbidden;
 if(mode==='multi-frame')c.response.arrayBuffer=async()=>buf(join(frame(original),frame(original)));
 const r=await sponsor(c);
 assert.deepEqual(r.body,mode==='multi-frame'?join(frame(original),frame(original)):frame(original));checked++;
}
const off=make();off.env.sponsorBlock='false';off.request.arrayBuffer=forbidden;off.response.arrayBuffer=forbidden;
assert.equal(await sponsor(off),undefined);checked++;
assert.deepEqual((await clean(ctx('bilibili.community.service.dm.v1.DM/DmView',original))).body,frame(original));checked++;
// Request optimization must retain the original connection, never synthesize a response.
for (const optimizeRequest of ['true','false']) for(const gzip of [false,true]) {
 const c=ctx('bilibili.main.community.reply.v1.Reply/MainList',unknown,{optimizeRequest});
 const input=frame(unknown,gzip);c.request.arrayBuffer=async()=>buf(input);
 const r=await request(c);
 assert.deepEqual(r?.body??input,optimizeRequest==='true'?frame(unknown):input);checked++;
}
console.log(`Bilibili: ${checked} comment, danmaku and SponsorBlock regression cases passed`);
