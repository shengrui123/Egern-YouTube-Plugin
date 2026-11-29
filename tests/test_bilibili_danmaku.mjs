// Run: node tests/test_bilibili_danmaku.mjs
import assert from 'node:assert/strict';
import {gzipSync, gunzipSync} from 'node:zlib';
import clean from '../scripts/bilibili.protobuf.response.js';
const frame = (payload, compressed = false) => {
  const data = compressed ? gzipSync(payload) : payload;
  const output = new Uint8Array(data.length + 5);
  new DataView(output.buffer).setUint32(1, data.length);
  output[0] = Number(compressed);
  output.set(data, 5);
  return output;
};
// ViewProgressReply field 4 is an opaque DM message. Include an unknown field
// to verify that newer server fields survive decode/encode as well.
const dm = [0x22, 4, 0x08, 1, 0x10, 1];
const unknown = [0x9a, 6, 3, 1, 2, 3];
let checked = 0;
for (const host of ['grpc.biliapi.net', 'app.bilibili.com']) {
  for (const sponsorBlock of ['false', 'true']) {
    for (const compressed of [false, true]) {
      const payload = new Uint8Array([...dm, ...unknown]);
      const input = frame(payload, compressed);
      const result = await clean({
        request: {url:`https://${host}/bilibili.app.viewunite.v1.View/ViewProgress`, method:'POST', headers:{}},
        response: {status:200, headers:{}, arrayBuffer:async () => input.buffer},
        env:{sponsorBlock}, compress:{gunzip:async data => new Uint8Array(gunzipSync(data))},
      });
      assert.ok(result?.body instanceof Uint8Array, 'must return a binary response');
      assert.deepEqual(result.body, frame(payload), 'must retain DM and unknown fields');
      checked++;
    }
  }
}
// The separate legacy video-guide promotion must still be removed.
const input = frame(new Uint8Array([0x0a, 2, 8, 1, ...unknown]));
const result = await clean({
  request:{url:'https://grpc.biliapi.net/bilibili.app.view.v1.View/ViewProgress',method:'POST',headers:{}},
  response:{status:200,headers:{},arrayBuffer:async () => input.buffer},
  env:{sponsorBlock:'false'},
});
assert.deepEqual(result.body, frame(new Uint8Array(unknown)));
console.log(`Bilibili: ${checked + 1} binary regression cases passed`);
