function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export default async function(ctx) {
  if (ctx.response?.status !== 200) return;

  let url;
  try {
    url = new URL(ctx.request?.url ?? '');
  } catch {
    return;
  }
  // Keep the weather API and account responses untouched.
  const isActivity = url.hostname === 'wrapper.cyapi.cn' && /^\/v\d+\/activity$/.test(url.pathname);
  if (!isActivity && url.hostname !== 'starplucker.cyapi.cn') return;
  const endpoint = isActivity ? 'activity' : url.pathname.match(/^\/v\d+\/(operation\/(?:homefeatures|feeds|banners|features)|notification\/message_center|config\/cypage|campaigns)$/)?.[1];
  if (!endpoint) return;

  let originalBody;
  try {
    originalBody = await ctx.response.text();
  } catch {
    return;
  }
  let data;
  try {
    data = JSON.parse(originalBody);
  } catch {
    return {body: originalBody};
  }
  if (!isObject(data)) return {body: originalBody};

  // Preserve status fields and any unknown response structure. Never fabricate
  // a successful response for a failed request or replace the whole payload.
  let changed = false;
  const clearArray = (key) => {
    if (Array.isArray(data[key]) && data[key].length > 0) {
      data[key] = [];
      changed = true;
    }
  };
  switch (endpoint) {
    case 'activity':
      if (!Array.isArray(data.activities)) break;
      if (url.searchParams.get('type_id') === 'A03') {
        // Source: zirawell/R-Store caiyunapp.sgmodule (2026-01-22).
        // Preserve all fields and explicitly disable existing tab switches.
        for (const item of data.activities) {
          if (isObject(item) && typeof item.feature === 'boolean' && item.feature) {
            item.feature = false;
            changed = true;
          }
        }
      } else {
        // Clear promotional items without fabricating a successful response.
        for (const item of data.activities) {
          if (isObject(item) && Array.isArray(item.items) && item.items.length) {
            item.items = [];
            changed = true;
          }
        }
      }
      break;
    case 'operation/homefeatures':
    case 'operation/banners':
      clearArray('data');
      break;
    case 'campaigns':
      clearArray('campaigns');
      break;
    case 'notification/message_center':
      clearArray('messages');
      break;
    case 'config/cypage':
      clearArray('popups');
      clearArray('actions');
      break;
    case 'operation/feeds':
    case 'operation/features': {
      if (!Array.isArray(data.data)) break;
      const filtered = data.data.filter((item) => {
        // Retain unfamiliar entries when the server changes its schema.
        if (!isObject(item)) return true;
        if (endpoint === 'operation/feeds') {
          return typeof item.category_times_text !== 'string' || item.category_times_text.includes('人查看');
        }
        return typeof item.url !== 'string' || item.url.startsWith('cy://');
      });
      if (filtered.length !== data.data.length) {
        data.data = filtered;
        changed = true;
      }
      break;
    }
  }
  return {body: changed ? data : originalBody};
}
