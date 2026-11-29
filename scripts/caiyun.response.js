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
  // Also protect installations that still have the old, broader YAML cached.
  if (url.hostname !== 'starplucker.cyapi.cn') return;
  const endpoint = url.pathname.match(/^\/v\d+\/(operation\/(?:homefeatures|feeds|banners|features)|notification\/message_center|config\/cypage|campaigns)$/)?.[1];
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
