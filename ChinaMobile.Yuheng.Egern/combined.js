// Egern adapter for ddgksf2013 ChinaMobileAds.conf V1.0.2 and Yuheng NoAds.js.
// https://ddgksf2013.top/scripts/chinamobile.ads.js
// https://github.com/Yuheng0101/X/blob/main/Scripts/ChinaMobile/NoAds.js
function cleanJson(url, body) {
  const data = JSON.parse(body);
  if (url.endsWith('/getAdInfos') && Array.isArray(data?.body)) {
    data.body = data.body.filter(item => item?.adPosId !== 66283);
  } else if (url.endsWith('/floor/banner') && Array.isArray(data?.list)) {
    data.list = [];
  } else if (url.endsWith('/cornerContentQuery') && Array.isArray(data?.list)) {
    data.list = data.list.filter(item => typeof item?.angularContent !== 'string' || !item.angularContent);
  } else return null;
  return JSON.stringify(data);
}

const key = 'cmcc.v6.diagnostics';
const probe = 'https://client.app.coc.10086.cn/__egern_cmcc_v6__';
function record(ctx, state, pen) {
  try {
    const stats = ctx.storage.getJSON(key) || {};
    stats[state] = (stats[state] || 0) + 1;
    stats.last = new Date().toISOString();
    stats.format = ['1','2','14'].includes(pen) ? pen : pen ? '其他' : '无';
    ctx.storage.setJSON(key, stats);
  } catch {}
  console.log('[CMCC v6] ' + state);
}
function report(ctx) {
  let s = {};
  try { s = ctx.storage.getJSON(key) || {}; } catch {}
  const body = ['中国移动 v6 · 本地检测','HTTPS 解密和脚本已运行',
    '已改写 ' + (s.changed || 0), '未改变 ' + (s.same || 0),
    '不支持的格式 ' + (s.unknown || 0), '处理失败 ' + (s.failed || 0),
    '非 200 响应 ' + (s.status || 0), '最近格式 x-pen ' + (s.format || '暂无'),
    '最近命中 UTC ' + (s.last || '暂无'),
    '请打开中国移动，切换首页和我的，再刷新本页比较计数。'].join('\n');
  return ctx.respond({status:200,headers:{'Content-Type':'text/plain; charset=utf-8',
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body});
}
export default async function(ctx) {
  const {request, response} = ctx;
  if (!request) return;
  const url = request.url.split('?')[0].replace(/[/]$/, '').replace(':443/', '/');
  if (url === probe) return report(ctx);
  if (!response) return;
  const pen = String(response.headers?.get('x-pen') || '').trim();
  if (response.status !== 200) {record(ctx,'status',pen);return;}
  const json = /^https?:\/\/(ad\.mcloud\.139\.com|fintech\.12580life\.com)\//.test(url);
  if (!json && !['','1','2','14'].includes(pen)) {record(ctx,'unknown',pen);return;}
  let body;
  try {
    body = await response.text();
    const result = body && (json ? cleanJson(url, body) :
      processData(url.split('/biz-orange/')[1], body, pen));
    if (!result || result === body) {record(ctx,'same',pen);return {body};}
    response.headers.delete('Content-Length');
    record(ctx,'changed',pen);
    return {body:result,headers:response.headers};
  } catch {
    record(ctx,'failed',pen);
    if (typeof body === 'string') return {body};
  }
}
