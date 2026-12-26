import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../scripts/adaptive-dark.response.js', import.meta.url));
const {default: run} = await import('data:text/javascript;base64,' + source.toString('base64'));
const html = '<html><HEAD><meta charset="utf-8"></HEAD><body>Hello<img></body></html>';
const request = {method:'GET', url:'https://example.com/'};
const response = {status:200, headers:new Headers({'Content-Type':'text/html; charset=UTF-8'})};
const check = async (page, req={}, res={}) => (await run({
  env:{darkHost1:'example.com'}, request:{...request,...req},
  response:{...response, text:async()=>page,...res}
}))?.body ?? page;
const dark = await check(html);
assert.match(dark, /prefers-color-scheme: dark/);
assert.equal(await check(dark), dark);
assert.equal(await check(html,{url:'https://exampleXcom/'}),html);
assert.equal(await check(html,{method:'POST'}),html);
assert.equal(await check(html,{headers:{'Sec-Fetch-Dest':'empty'}}),html);
for (const type of ['application/json','text/html; charset=gbk','image/png'])
  assert.equal(await check(html,{}, {headers:{'Content-Type':type}}),html);
for (const page of ['<div>Hello</div>',html.replace('utf-8','gbk'),
  html.replace('</HEAD>', '<style>@media(prefers-color-scheme:dark){}</style></HEAD>')])
  assert.equal(await check(page),page);
console.log('Adaptive dark response tests passed');
