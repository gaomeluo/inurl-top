// 首方文章阅读量计数器（Cloudflare Pages Functions + KV）
// 路由：functions/api/views.js  →  命中 /api/views
//
// 用法：
//   GET  /api/views?path=/archives/disney/   → 读取当前阅读量（不+1）
//   POST /api/views?path=/archives/disney/   → 阅读量+1 并返回最新值
//
// 依赖：Cloudflare Pages 后台需绑定一个 KV 命名空间，变量名必须为 VIEWS_KV。
//       未绑定时接口返回 500 并提示，前端会自动回退显示历史 views，不会崩。
//
// 计数键：以「规范化后的页面路径」为 key（如 /archives/disney/）。
// 首访种子：若该路径在 KV 中尚无值，则使用下方 SEED（迁移自老 Typecho 的历史 views）
//           作为初始基数，保证迁移后数字不归零。

// >>> VIEWS_SEED_START
const SEED = {
  '15sslzhengshu': 1811,
  '1panel': 940,
  '2019shuang11pingtuan': 3178,
  '2019shuang11pintuan2': 3843,
  '2019shuang11xingneng': 5991,
  '2019techokaifazhe': 4323,
  '2019zhifubaoshenghuofei': 4168,
  'aiapt': 782,
  'aigongju': 4065,
  'aihuanlian': 1037,
  'aizhengjianzhao': 718,
  'alfzjhsy': 11830,
  'alishengqian': 4703,
  'alivstengxun': 6339,
  'aliyundeepseek': 492,
  'aliyunqingliang-openclaw': 232,
  'anzhuangbt': 2441,
  'anzhuangtypecho': 841,
  'anzhuangwordpress': 9754,
  'apitoken': 744,
  'baidusvip': 18265,
  'bandwagonggoumai': 11860,
  'bandwagongyouhuima': 6563,
  'btanzhuanghttps': 1987,
  'bushudeepseek': 707,
  'bushudeepseek-mac': 1091,
  'centos7odoo12': 61438,
  'centos8opencv': 7304,
  'certbotssl': 750,
  'ceshifuwuqixingneng': 3711,
  'cgkecheng': 763,
  'chulibingfa': 11382,
  'ciliyupro': 650,
  'cockpit': 959,
  'codex-10skills': 475,
  'codex-shipin': 583,
  'dajiangit': 5035,
  'dajianjiqiren': 4510,
  'deepseekwps': 707,
  'dianshihezi': 1340,
  'dianyingheji': 607,
  'difydeepseek': 679,
  'djalijq': 10016,
  'djtxjq': 6570,
  'exmail': 672,
  'fuwuqiandqingliang': 1913,
  'fuwuqiyouhui': 1994,
  'fuwuxiangmuqianyialiyun': 2249,
  'fuwuxiangmuqianyitengxun': 1397,
  'fwqcy': 30963,
  'github-ssl': 655,
  'github-web': 653,
  'guowaifuwuqi': 6370,
  'idm': 1258,
  'idmbaidu': 1294,
  'imdbtop250': 1217,
  'inurl-nav': 261,
  'ioskandianying': 5877,
  'jianzhan': 825,
  'jingdian170g': 1420,
  'kuwopojie': 825,
  'linuxdaquan': 7279,
  'linuxscfjdx': 10638,
  'lixianxiazai': 7950,
  'lvliannav': 1102,
  'mac-openclaw': 285,
  'macfolx': 15830,
  'mianfeishipinapp': 1164,
  'mianfeiziti': 5457,
  'music': 715,
  'nginxpeizhiweb': 7204,
  'nodejshttps': 842,
  'openclaw': 296,
  'openclaw-6agent': 316,
  'openclaw-agent': 227,
  'openclaw-anzhuang': 227,
  'openclaw-feishu': 317,
  'openclaw-ganhuo': 411,
  'openclaw-hermesagent': 437,
  'openclaw-tangying': 430,
  'openclaw-wiki': 446,
  'openclaw-work': 270,
  'ps2024': 1775,
  'qq-openclaw': 321,
  'qw-openclaw': 352,
  'shorturl': 12556,
  'shuang11yunzhujipingce': 7191,
  'shujuhuifu': 651,
  'sjkcjsy': 27582,
  'sjkdxfl': 8312,
  'sjkfb': 8741,
  'skill-openclaw': 559,
  'ssl-inurl': 315,
  'start': 21440,
  'taijiaoyinyue': 936,
  'tengxunact': 5440,
  'tengxunqingliang-openclaw': 276,
  'tools-cloudflare': 601,
  'topserver': 4696,
  'touweideepseek': 574,
  'tpcache': 762,
  'transduck': 629,
  'tx-openclaw-weixin': 284,
  'txfzjhsy': 8479,
  'typechotitle': 30095,
  'ubuntunagios': 6698,
  'ubuntunginx': 12747,
  'ubuntusftp': 5842,
  'vuexingnengyouhua': 6768,
  'vultrhuodong': 8481,
  'vultrzhuce': 13321,
  'wan-openclaw': 307,
  'wangpansousuo': 959,
  'weixin-openclaw': 374,
  'weixinhuifu': 5512,
  'winscfjdx': 7535,
  'wpalicdn': 882,
  'wpalioss': 834,
  'wpcachify': 820,
  'wpfuwuqiyouhua': 744,
  'wpmemcached': 855,
  'wpwfc': 833,
  'wpyouhua': 933,
  'wxfangchehui': 1013,
  'wxsphxz': 746,
  'xianggangfuwuqi': 6551,
  'xiaohongshucaiji': 655,
  'xiazaimovie': 45672,
  'xmbsdfwq': 17799,
  'xuqianssl': 916,
  'yangmao': 4908,
  'youxiangxielouchaxun': 7275,
  'zhenshihaoyou': 671,
  'zyperwin': 235,
};
// <<< VIEWS_SEED_END

function normalizePath(p) {
  p = (p || '/').trim().toLowerCase();
  if (!p.startsWith('/')) p = '/' + p;
  if (!p.endsWith('/')) p = p + '/';
  return p;
}

// 从路径抽取 slug（/archives/disney/ → disney），用于在 SEED 中查历史基数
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
  const kv = env.VIEWS_KV;

  if (!kv) {
    return json({ error: 'KV 未绑定：请在 Cloudflare Pages 后台为本项目添加 KV 命名空间绑定，变量名 VIEWS_KV' }, 500);
  }

  let count = parseInt(await kv.get(key) || '', 10);
  if (isNaN(count)) {
    // 首次访问：用迁移的历史 views 作为基数（不立即写回，等第一次真实访问+1后再持久化）
    count = SEED[slugOf(key)] || 0;
  }

  if (method === 'POST') {
    count += 1;
    await kv.put(key, String(count));
  }

  return json({ path: key, views: count });
}
