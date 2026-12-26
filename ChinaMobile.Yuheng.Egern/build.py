from pathlib import Path
from hashlib import sha256
root=Path(__file__).resolve().parent
source=(root/'upstream/NoAds.js').read_bytes()
if sha256(source).hexdigest() != '26d560b8c5fa038bc0f8f0ac751b1739e72b3c9d228a1bee064c420bfb5c76dd':
    raise SystemExit('Unexpected NoAds.js snapshot. Review upstream changes before building.')
source=source.decode('utf-8')
target = root.parent / 'scripts' / 'chinamobile.v6.js'
target.parent.mkdir(exist_ok=True)
dd = (root / 'upstream/chinamobile.ads.js').read_bytes()
if sha256(dd).hexdigest() != '3dc67ec588d2785c115f1253079c45c760af89dc95fd67c2ecfc4ac52ed48a33':
    raise SystemExit('Unexpected ddgksf2013 snapshot')
dd = dd.decode('utf-8')
# Keep upstream transforms and response codec intact. Egern serves placeholders locally.
core = dd[dd.index('  const MATERIAL'):dd.index("  if (typeof module!=='undefined'")]
adapter = (root / 'combined.js').read_text()
core = core[:core.index('  function header(')]
notice = source[:source.index('特别说明:')] + '*/\n'
target.write_text(notice + adapter + '''
function processData(route, body, pen) {
  const BLANK_BASE = 'https://dev.coc.10086.cn/__egern_chinamobile_blank__/';
''' + core + (root / 'dispatch.js').read_text(), encoding='utf-8')
