// 首方文章阅读量计数器（Cloudflare Pages Functions + D1）
// 路由：functions/api/views.js  →  命中 /api/views
//
// 用法：
//   GET  /api/views?path=/archives/disney/   → 读取当前阅读量（不+1）
//   POST /api/views?path=/archives/disney/   → 阅读量+1 并返回最新值
//
// 依赖：Cloudflare Pages 后台需绑定一个 D1 数据库，变量名必须为 VIEWS_DB（库 inurl-top-views）。
//       表结构：views(path TEXT PRIMARY KEY, count INTEGER NOT NULL)
//       未绑定时接口返回 500 并提示，前端会自动回退显示历史 views，不会崩。
//
// 为什么从 KV 迁到 D1：免费版 Workers KV 每天只有 1000 次写入，文章浏览量按篇计数
//       一天可达 500~600 次，极易超限（429）。D1 免费额度是每天 1000 万行写入，
//       当前量级连零头都算不上，彻底解决超限，且阅读量行为与迁移前完全一致。

// >>> VIEWS_SEED_START
const SEED = {
  'baypremium': 6798,
  'binance': 7192,
  'buydisney': 5748,
  'buynetflix': 8600,
  'clashforopenwrt': 77219,
  'datizi': 31991,
  'disney': 11217,
  'embyhaibao': 18747,
  'lanfanvpn': 8681,
  'looknetflix': 10012,
  'microsoft365': 1292,
  'mojie': 58262,
  'nasxunlei': 30016,
  'netflixjiaocheng': 6355,
  'okx': 9247,
  'pjxublei': 4544,
  'premium': 7378,
  'rentuibanganzhuang': 4576,
  'shipinvip': 17017,
  'sjmusic': 4556,
  'sjmusicxz': 5588,
  'spotifyjiatinghuiyuan': 3852,
  'wodeshijieandroid': 1296,
  'wodeshijiewindows': 17,
  'xiazaiapp': 9515,
  'xiazaixuexiziliao': 27269,
  'yunchatgpt': 4116,
  'zhongguuojichangvpn': 60749,
  'zhucechatgpt': 4845,
  'zhucegoogle': 5018,
  'zhucespotify': 11643,
};
// <<< VIEWS_SEED_END

function normalizePath(p) {
  p = (p || '/').trim().toLowerCase();
  if (!p.startsWith('/')) p = '/' + p;
  if (!p.endsWith('/')) p = p + '/';
  return p;
}

function slugOf(path) {
  return path.replace(/^\/archives\//, '').replace(/\/+$/, '');
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const key = normalizePath(url.searchParams.get('path') || '/');
  const method = request.method.toUpperCase();
  const db = env.VIEWS_DB;

  if (!db) {
    return json({ error: 'D1 未绑定：请在 Cloudflare Pages 后台为本项目绑定 D1 数据库 inurl-top-views，变量名 VIEWS_DB' }, 500);
  }

  let row = await db.prepare('SELECT count FROM views WHERE path = ?').bind(key).first();
  let count = row ? Number(row.count) : (SEED[slugOf(key)] || 0);

  if (method === 'POST') {
    // 沿用前台 24 小时去重；存储改用 D1，写入额度充足，不再需要服务端额外去重
    count += 1;
    await db.prepare('INSERT OR REPLACE INTO views (path, count) VALUES (?, ?)').bind(key, count).run();
  }

  return json({ path: key, views: count });
}
