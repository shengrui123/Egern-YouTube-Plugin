from pathlib import Path
from hashlib import sha256
root=Path(__file__).resolve().parent
source=(root/'upstream/NoAds.js').read_bytes()
if sha256(source).hexdigest() != '26d560b8c5fa038bc0f8f0ac751b1739e72b3c9d228a1bee064c420bfb5c76dd':
    raise SystemExit('Unexpected NoAds.js snapshot. Review upstream changes before building.')
source=source.decode('utf-8')
wrapper='''// Egern adaptation of Yuheng0101/X ChinaMobile/NoAds.js.
// Fixed upstream SHA-256: 26d560b8c5fa038bc0f8f0ac751b1739e72b3c9d228a1bee064c420bfb5c76dd
// Original notice and bundled encryption implementation are preserved below.
async function yuheng(ctx) {
  if (!ctx.request || !ctx.response || ctx.response.status !== 200) return;
  const pen = ctx.response.headers.get('x-pen');
  if (pen !== '1' && pen !== '2') return;
  let body;
  try { body = await ctx.response.text(); } catch { return; }
  if (!body) return { body };
  const stopped = {};
  let result;
  const done = (value) => { result = value; throw stopped; };
  try {
    runUpstream({ url: ctx.request.url.split("?")[0].replace(/[/]$/, "") }, {
      body,
      headers: { 'x-pen': pen }
    }, done);
  } catch (error) {
    if (error !== stopped) {
      console.log('[ChinaMobile Yuheng] Processing failed; original response preserved.');
      return { body };
    }
  }
  if (!result || typeof result.body !== 'string' || !result.body) return { body };
  if (result.body === body) return { body };
  // Keep protocol headers including x-pen; remove a potentially stale length.
  ctx.response.headers.delete('Content-Length');
  return { body: result.body, headers: ctx.response.headers };
}
function runUpstream($request, $response, $done) {
'''
target = root.parent / 'scripts' / 'chinamobile.yuheng.response.js'
target.parent.mkdir(exist_ok=True)
dd = (root / 'upstream/chinamobile.ads.js').read_bytes()
if sha256(dd).hexdigest() != '3dc67ec588d2785c115f1253079c45c760af89dc95fd67c2ecfc4ac52ed48a33':
    raise SystemExit('Unexpected ddgksf2013 snapshot')
dd = dd.decode('utf-8')
# Keep upstream transforms and response codec intact. Egern serves placeholders locally.
core = dd[dd.index('  const MATERIAL'):dd.index("  if (typeof module!=='undefined'")]
adapter = (root / 'combined.js').read_text()
moyu = '''function moyu(req, res) {
  const BLANK_BASE = 'https://dev.coc.10086.cn/__egern_chinamobile_blank__/';
''' + core + '''  return rewrite(req, res);
}
'''
target.write_text(adapter + moyu + wrapper + source + '\n}\n', encoding='utf-8')
