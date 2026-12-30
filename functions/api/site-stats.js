// 首页运营天数 / 访客序号接口（与 VIEWS_KV 共用，两站统一）
// GET  /api/site-stats?base=162830                    → 读取累计访客数
// POST /api/site-stats?base=162830&vid=<visitor_id>   → 新访客登记 +1（按 vid 90 天去重）
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export async function onRequest(context) {
  const { request, env } = context;
  const kv = env.VIEWS_KV;
  if (!kv) return json({ error: 'KV 未绑定：请在 Cloudflare Pages 后台绑定 VIEWS_KV' }, 500);

  const url = new URL(request.url);
  const base = Math.max(0, parseInt(url.searchParams.get('base') || '0', 10) || 0);
  const key = 'site:visitors';
  const stored = parseInt(await kv.get(key) || '', 10);
  let visitors = Math.max(isNaN(stored) ? 0 : stored, base);

  if (request.method.toUpperCase() === 'POST') {
    const vid = (url.searchParams.get('vid') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!vid || !await kv.get('site:visitor:' + vid)) {
      visitors += 1;
      await kv.put(key, String(visitors));
      if (vid) await kv.put('site:visitor:' + vid, '1', { expirationTtl: 60 * 60 * 24 * 90 });
    }
  }
  return json({ visitors });
}
