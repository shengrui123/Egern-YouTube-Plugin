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

export default async function(ctx) {
  const {request, response} = ctx;
  if (!request || response?.status !== 200) return;
  const url = request.url.split('?')[0].replace(/[/]$/, '');
  const pen = response.headers.get('x-pen') || '';
  const json = /^https:\/\/(ad\.mcloud\.139\.com|fintech\.12580life\.com)\//.test(url);
  if (!json && (pen === '1' || pen === '2')) {
    if (/\/(init\/startInit|newTopPullSecond\/getNewTopPullList|emotionMarket\/getEmotionMarketNew|friendShake\/getShakeList|homeArea\/getTopAreaList|navigation\/getNavigationNewInfo)$/.test(url))
      return yuheng(ctx);
    return;
  }
  if (!json && (request.method !== 'POST' || (pen && pen !== '14'))) return;
  let body;
  try { body = await response.text(); } catch { return; }
  try {
    const result = json ? cleanJson(url, body) : moyu({url, method:request.method},
      {headers:{'x-pen':pen}, statusCode:response.status, body});
    if (!result || result === body) return {body};
    response.headers.delete('Content-Length');
    return {body:result, headers:response.headers};
  } catch { return {body}; }
}
