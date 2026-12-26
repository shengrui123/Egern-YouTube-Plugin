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
export default async function(ctx) {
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
target.write_text(wrapper + source + '\n}\n', encoding='utf-8')
