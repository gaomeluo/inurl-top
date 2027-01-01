// 首页运营天数 / 访客序号接口（与 VIEWS_KV 共用，两站统一）
// GET  /api/site-stats?base=162830                    → 读取累计访客数
// POST /api/site-stats?base=162830&vid=<visitor_id>   → 新访客登记 +1（服务端按 IP+UTC 日期去重）
// 服务端去重加固（2027-01-01）：
// 旧版每个新 vid 会写 2 个 KV 键（site:visitors + site:visitor:<vid>），
// 爬虫每次干净 storage 生成新 vid 会直接打爆免费版 1000 次/日写配额。
// 现改为按 IP + UTC 日期用 Cache API 去重（不计入 KV 写入配额），
// 仅当日首次请求写 1 次 site:visitors，不再逐 vid 写 KV 键。
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

function utcDay() {
  return new Date().toISOString().slice(0, 10);
}
function secondsUntilUtcMidnight() {
  const now = Date.now();
  const next = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1);
  return Math.max(60, Math.ceil((next - now) / 1000));
}
async function hashTag(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequest(context) {
  const { request, env, waitUntil } = context;
  const kv = env.VIEWS_KV;
  if (!kv) return json({ error: 'KV 未绑定：请在 Cloudflare Pages 后台绑定 VIEWS_KV' }, 500);

  const url = new URL(request.url);
  const base = Math.max(0, parseInt(url.searchParams.get('base') || '0', 10) || 0);
  const key = 'site:visitors';
  const stored = parseInt(await kv.get(key) || '', 10);
  let visitors = Math.max(isNaN(stored) ? 0 : stored, base);

  if (request.method.toUpperCase() === 'POST') {
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
    const tag = await hashTag('site-visitors|' + utcDay() + '|' + ip);
    const dedupUrl = 'https://views-dedup.internal/' + tag;
    const cache = caches.default;
    const hit = await cache.match(dedupUrl);
    if (!hit) {
      visitors += 1;
      await kv.put(key, String(visitors));
      const ttl = secondsUntilUtcMidnight();
      waitUntil(cache.put(dedupUrl, new Response('1', {
        headers: { 'cache-control': 'public, max-age=' + ttl }
      })));
    }
  }
  return json({ visitors });
}
