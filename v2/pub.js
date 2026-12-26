/* irfan.engineer: the small pages. Lights and accent colour, remembered the same way as the home page. */
(function () {
  'use strict';
  var D = document, root = D.documentElement;
  function all(sel) { return Array.prototype.slice.call(D.querySelectorAll(sel)); }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sync() {
    var dark = root.getAttribute('data-theme') === 'dark', m = D.querySelector('meta[name="theme-color"]');
    all('[data-lights]').forEach(function (b) { b.setAttribute('aria-label', dark ? 'Lights on' : 'Lights off'); });
    if (m) m.setAttribute('content', dark ? '#141311' : '#ffffff');
    var pen = root.getAttribute('data-pen') || 'orange';
    all('[data-pen]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pen') === pen ? 'true' : 'false'); });
  }
  all('[data-lights]').forEach(function (b) {
    b.addEventListener('click', function () { var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', t); save('ie.theme', t); sync(); });
  });
  all('[data-pen]').forEach(function (b) {
    b.addEventListener('click', function () { var p = b.getAttribute('data-pen'); if (p === 'orange') root.removeAttribute('data-pen'); else root.setAttribute('data-pen', p); save('ie.pen', p === 'orange' ? null : p); sync(); });
  });
  sync();
})();
