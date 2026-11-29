// Run: node tests/test_bilibili_danmaku.mjs
import assert from 'node:assert/strict';
import request from '../scripts/bilibili.protobuf.request.js';
import response from '../scripts/bilibili.protobuf.response.js';
let checked = 0;
// Old YAML may remain cached: both script URLs must pass through without
// reading a body, issuing an HTTP request, or synthesizing an RPC response.
const paths = [
  'bilibili.community.service.dm.v1.DM/DmSegMobile',
  'bilibili.community.service.dm.v1.DM/DmView',
  'bilibili.app.viewunite.v1.View/ViewProgress',
  'bilibili.app.viewunite.v1.View/View',
  'bilibili.main.community.reply.v1.Reply/MainList',
];
const forbidden = new Proxy({}, {get(_target, key) {
  throw Error(`Pass-through must not access ${String(key)}`);
}});
for (const script of [request, response]) {
  for (const host of ['grpc.biliapi.net', 'app.bilibili.com']) {
    for (const path of paths) {
      for (const sponsorBlock of ['true', 'false']) {
        const ctx = {
          request:{url:`https://${host}/${path}`, arrayBuffer:() => {throw Error('read request');}},
          response:forbidden, http:forbidden, compress:forbidden, storage:forbidden,
          env:{sponsorBlock,optimizeRequest:'true'},
          respond:() => {throw Error('synthetic response');},
          abort:() => {throw Error('aborted request');},
        };
        assert.equal(await script(ctx), undefined);
        checked++;
      }
    }
  }
}
console.log(`Bilibili: ${checked} gRPC pass-through cases passed`);
