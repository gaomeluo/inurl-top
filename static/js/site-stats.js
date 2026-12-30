/* 首页：博客运营天数 + 访客序号（不蒜子风格，数据来自 /api/site-stats） */
(function () {
  var el = document.getElementById('xpSiteStats');
  if (!el) return;
  var daysEl = document.getElementById('xpRunDays');
  var uvEl = document.getElementById('xpVisitorNo');
  var since = el.getAttribute('data-since') || '';
  var base = Math.max(0, Number(el.getAttribute('data-base')) || 0);

  var t = Date.parse(since + 'T00:00:00+08:00');
  if (!isNaN(t) && daysEl) {
    daysEl.textContent = Math.max(1, Math.floor((Date.now() - t) / 86400000) + 1);
  }

  var vid = '';
  try {
    vid = localStorage.getItem('xp_vid') || '';
    if (!/^[a-zA-Z0-9_-]{8,40}$/.test(vid)) {
      vid = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('xp_vid', vid);
    }
  } catch (e) { vid = ''; }

  var shown = base;
  function show(n) {
    n = Number(n) || 0;
    if (n > shown) shown = n;
    if (uvEl) uvEl.textContent = shown;
  }
  show(base);

  fetch('/api/site-stats?base=' + base, { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (d) { show(d.visitors); })
    .catch(function () {})
    .then(function () {
      return fetch('/api/site-stats?base=' + base + '&vid=' + encodeURIComponent(vid),
        { method: 'POST', credentials: 'same-origin' });
    })
    .then(function (r) { return r.json(); })
    .then(function (d) { show(d.visitors); })
    .catch(function () {});
})();
