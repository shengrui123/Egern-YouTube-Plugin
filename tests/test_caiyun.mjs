// Run with: node tests/test_caiyun.mjs
import assert from 'node:assert/strict';
import clean from '../scripts/caiyun.response.js';
let checked = 0;
const run = async (url, body, status = 200) => {
  let reads = 0;
  const result = await clean({
    request: {url},
    response: {status, text: async () => { reads++; return body; }},
  });
  checked++;
  return {result, reads};
};
const base = 'https://starplucker.cyapi.cn/v1/';
for (const url of [
  'https://api.caiyunapp.com/v2/activity?type_id=A03',
  'https://wrapper.cyapi.cn/v2/activity/other',
  'https://biz.cyapi.cn/v2/user',
  'https://biz.cyapi.cn/api/v2/user_detail',
  'https://biz.caiyunapp.com/p/v1/vip_info',
  'https://api.caiyunapp.com/v2/key/121,31/weather.json',
  base + 'weather',
  base + 'operation/banners/other',
  'invalid-url',
]) {
  assert.deepEqual(await run(url, '{}'), {result: undefined, reads: 0}, url);
}
for (const status of [204, 304, 401, 403, 429, 500]) {
  assert.deepEqual(await run(base + 'operation/banners', 'upstream error', status), {result: undefined, reads: 0});
}
for (const body of ['null', '[]', '42', '"text"', '<html>error</html>', '{"data":null,"status":"error"}', '{"unknown":[1]}']) {
  assert.deepEqual((await run(base + 'operation/banners', body)).result, {body});
}
for (const [endpoint, key] of [
  ['operation/homefeatures', 'data'], ['operation/banners', 'data'],
  ['campaigns', 'campaigns'], ['notification/message_center', 'messages'],
  ['config/cypage', 'popups'], ['config/cypage', 'actions'],
]) {
  const original = {status: 'ok', [key]: [{id: 1}], metadata: {version: 2}};
  assert.deepEqual((await run(base + endpoint + '?version=2', JSON.stringify(original))).result,
    {body: {...original, [key]: []}});
}
for (const [endpoint, entries, expected] of [
  ['operation/feeds', [{category_times_text:'12人查看'}, {category_times_text:'广告'}, {new_field:1}, null], [{category_times_text:'12人查看'}, {new_field:1}, null]],
  ['operation/features', [{url:'cy://weather'}, {url:'https://ads.example/'}, {new_field:1}], [{url:'cy://weather'}, {new_field:1}]],
]) {
  assert.deepEqual((await run(base + endpoint, JSON.stringify({data: entries, metadata: 1}))).result,
    {body: {data: expected, metadata: 1}});
}
assert.equal(await clean({request: {url: base + 'campaigns'}, response: {status:200, text:async () => {throw Error('stream');}}}), undefined);
const activity = 'https://wrapper.cyapi.cn/v1/activity';
for (const query of ['?type_id=A03', '?x=1&type_id=A03&y=2']) {
  const body = {status:'ok', interval:60, activities:[{type:'tabbar', name:'aichat', feature:true}, {name:'unknown'}, null]};
  assert.deepEqual((await run(activity + query, JSON.stringify(body))).result,
    {body:{...body, activities:[{type:'tabbar', name:'aichat', feature:false}, {name:'unknown'}, null]}});
}
const promo = {status:'ok', activities:[{items:[{id:1}], name:'banner'}], metadata:1};
assert.deepEqual((await run(activity + '?type_id=A01', JSON.stringify(promo))).result,
  {body:{...promo, activities:[{items:[],name:'banner'}]}});
for (const status of [204,304,401,403,429,500]) {
  assert.deepEqual(await run(activity + '?type_id=A03', 'error', status), {result:undefined,reads:0});
}
for (const body of ['{}', 'null', '<html>', '{"activities":null}', '{"activities":[{"feature":false}]}']) {
  assert.deepEqual((await run(activity + '?type_id=A03', body)).result, {body});
}
console.log(`CaiYun: ${checked + 1} regression cases passed`);
