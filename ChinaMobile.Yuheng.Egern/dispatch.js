  // Reuse the upstream codec with the legacy profiles from the interoperability tests.
  if (pen === '1' || pen === '2') {
    MATERIAL.key = utf8encode(pen === '1' ? 'UVic06tpXgMNiApm' : 'GS7VelkJl5IT1uwQ');
    MATERIAL.iv = utf8encode('9791027341711819');
  }
  const envelope = pen === '1' ? JSON.parse(body) : null;
  const raw = pen === '1' ? envelope.body : body;
  const data = JSON.parse(pen ? utf8decode(cbc(b64decode(raw),true)) : raw);
  if (data?.retCode !== '000000') return null;
  const before = JSON.stringify(data);
  const r = data.rspBody;
  if (ROUTES[route]) {
    transform(data, ROUTES[route]);
    if (route === 'DN/init/startInit' && isObject(r) && has(r,'sdkAdWaitTime')) r.sdkAdWaitTime = -1;
  } else if (isObject(r)) {
    switch (route) {
      case 'DN/newTopPullSecond/getNewTopPullList': emptyExisting(r,'areaList'); break;
      case 'DN/emotionMarket/getEmotionMarketNew': emptyExisting(r,'pageList'); break;
      case 'DN/friendShake/getShakeList': emptyExisting(r,'friendShakeDbs'); break;
      case 'DH/navigation/getNavigationNewInfo':
        for (const group of r.classificationList || []) emptyExisting(group,'bannerList');
        break;
      case 'DH/homeArea/getTopAreaList':
        for (const a of r.areaList || []) {
          if (!Array.isArray(a?.moduleList)) continue;
          a.moduleList = ['20230710006','20230710018','20230710032','20230710102'].includes(String(a.areaId))
            ? [] : a.moduleList.filter(m => String(m?.moduleId) !== '1');
        }
    }
  }
  const after = JSON.stringify(data);
  if (after === before) return null;
  if (!pen) return after;
  const result = b64encode(cbc(utf8encode(after),false));
  return envelope ? JSON.stringify({...envelope,body:result}) : result;
}
