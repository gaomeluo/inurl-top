// 旧编辑器入口兼容：统一跳转到新页 XinPress 后台
export function onRequest({ request }) {
  const u = new URL(request.url);
  u.pathname = '/admin/';
  u.search = '';
  return Response.redirect(u.toString(), 302);
}
