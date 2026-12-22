/* UI for the client download directory (official links only). */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['clients'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc;
    var info = t.tools['clients'];
    var sections = NT.clients.CLIENTS.map(function (group) {
      var cards = group.items.map(function (item) {
        return '<a class="card client-card" href="' + esc(item.url) + '" target="_blank" rel="noopener">' +
          '<span class="ic">' + ctx.icons.download + '</span>' +
          '<h2>' + esc(item.name) + '<span class="badge">' + esc(t.clients.official) + '</span></h2>' +
          '<p>' + esc(item.note[ctx.lang] || item.note.zh) + '</p></a>';
      }).join('');
      return '<details class="platform-section" id="platform-' + group.platform + '">' +
        '<summary class="platform-title">' + esc(t.clients.platforms[group.platform]) +
        ' <span class="muted">(' + group.items.length + ')</span></summary>' +
        '<div class="grid client-grid">' + cards + '</div></details>';
    }).join('');
    var tabs = '<div class="tabs">' + NT.clients.CLIENTS.map(function (group) {
      return '<a class="tab" href="#platform-' + group.platform + '">' +
        esc(t.clients.platforms[group.platform]) + '</a>';
    }).join('') + '</div>';
    return {
      html: '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
        '<p class="desc">' + esc(info.desc) + '</p>' +
        '<p><span class="local-note">' + esc(t.clients.note) + '</span></p>' +
        tabs + sections + '</div>' + ctx.adSlotHtml() + ctx.faqHtml('clients'),
      init: function () {
        /* In preview hash-routing, plain #platform- anchors would change the
         * route; intercept and scroll instead. */
        document.querySelectorAll('.tabs a.tab').forEach(function (a) {
          a.onclick = function (e) {
            e.preventDefault();
            var target = document.querySelector(a.getAttribute('href'));
            if (target) { target.open = true; target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
          };
        });
      }
    };
  };
})();
