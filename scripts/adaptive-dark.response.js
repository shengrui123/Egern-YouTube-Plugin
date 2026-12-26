// Keep switching local to WebKit. No page scripts, timers or remote assets.
const style = `<style id="egern-adaptive-dark">
@media screen and (prefers-color-scheme: dark) {
  html { background-color: #121212 !important; color-scheme: only light !important; }
  body {
    background-color: white !important;
    min-height: 100vh;
    filter: invert(1) hue-rotate(180deg) brightness(.93) !important;
  }
  :is(img,video,canvas,iframe,object,embed,input[type="image"],svg image) {
    filter: hue-rotate(-180deg) invert(1) !important;
  }
}
</style>`;

function header(headers, key) {
  if (typeof headers?.get === 'function') return headers.get(key) || '';
  return String(Object.entries(headers || {}).find(([k]) => k.toLowerCase() === key)?.[1] || '');
}

export default async function(ctx) {
  const {request, response, env} = ctx;
  if (response?.status !== 200 || request?.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch { return; }
  // URL regex is a prefilter only. Dots in module arguments can match other characters.
  if (url.protocol !== 'https:' || url.port || ![1,2,3].some(i =>
    env?.['darkHost' + i]?.toLowerCase() === url.hostname)) return;
  const dest = header(request.headers, 'sec-fetch-dest');
  if (dest && !/^(document|iframe|frame)$/i.test(dest)) return;
  const type = header(response.headers, 'content-type');
  if (!/^text\/html(?:\s*;|$)/i.test(type) ||
      /attachment/i.test(header(response.headers, 'content-disposition'))) return;
  const charset = /charset\s*=\s*["']?([^;\s"']+)/i.exec(type)?.[1];
  if (charset && !/^utf-?8$/i.test(charset)) return;

  let body;
  try { body = await response.text(); } catch { return; }
  if (!body || body.includes('egern-adaptive-dark') || body.includes('\uFFFD') ||
      /<meta\b[^>]*charset\s*=\s*["']?(?!["'\s])(?!(?:utf-?8)\b)/i.test(body) ||
      /<meta\b[^>]*name\s*=\s*["']?color-scheme\b[^>]*\bdark\b/i.test(body) ||
      /prefers-color-scheme\s*:\s*dark/i.test(body)) return {body};

  // Insert after charset declarations. Leave the site's CSP intact.
  const head = /<head\b[^>]*>/i.exec(body);
  if (!head) return {body};
  const offset = head.index + head[0].length;
  const end = /<\/head\s*>/i.exec(body.slice(offset));
  if (!end) return {body};
  const pos = offset + end.index;
  return {body: body.slice(0, pos) + style + body.slice(pos)};
}
