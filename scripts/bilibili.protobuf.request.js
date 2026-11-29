// SPDX-License-Identifier: GPL-3.0-only
// Egern native request adapter. Ad filters run on the original response in
// bilibili.protobuf.response.js; SponsorBlock runs in bilibili.sponsor.response.js.
// Never recreate an RPC response: that can lose the upstream gRPC trailers.
export default async function(ctx) {
  const url = ctx.request?.url ?? '';
  if (!/\/bilibili\.(?:app\.viewunite\.v1\.View\/View|main\.community\.reply\.v1\.Reply\/MainList)$/.test(url)) return;
  if (String(ctx.env?.optimizeRequest ?? 'true').toLowerCase() !== 'true') return;
  let original;
  try {
    original = new Uint8Array(await ctx.request.arrayBuffer());
    if (original.length < 5 || original[0] !== 1 ||
        new DataView(original.buffer, original.byteOffset, original.byteLength).getUint32(1) !== original.length - 5) return {body: original};
    const encoding = ctx.request.headers?.get?.('grpc-encoding') ?? ctx.request.headers?.['grpc-encoding'];
    if (encoding && encoding !== 'gzip') return {body: original};
    const payload = await ctx.compress.gunzip(original.subarray(5));
    if (!payload) return {body: original};
    const output = new Uint8Array(payload.length + 5);
    new DataView(output.buffer).setUint32(1, payload.length);
    output.set(payload, 5);
    return {body: output};
  } catch {
    return original ? {body: original} : undefined;
  }
}
