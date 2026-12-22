/* UI for the CF preferred IP / domain directory.
 * Tabbed one-screen layout: only one group is visible at a time and lists
 * render inside a height-capped scroll box, so the page never grows long.
 * The "all sources" tab discovers every .txt in the free-nodes/bestcf
 * repository live via the GitHub trees API, so new upstream sources appear
 * automatically; the built-in catalog in cf-sources.js is the fallback.
 * Nothing is requested until the visitor opens a tab / clicks Load. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['cf-preferred'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc, lang = ctx.lang;
    var info = t.tools['cf-preferred'], cf = t.cfPreferred;
    var data = NT.cfSources;
    var TABS = ['domains', 'regions', 'isp', 'all', 'proxyIp'];
    var state = {}; // tab key -> { sources, current, text }
    var discovered = false;

    function groupSources(key) {
      var found = [];
      data.GROUPS.forEach(function (g) { if (g.key === key) found = g.sources; });
      return found;
    }
    function fallbackSources() {
      var all = [];
      data.GROUPS.forEach(function (g) { all = all.concat(g.sources); });
      return all;
    }
    function nameOf(s) { return s.name[lang] || s.name.zh; }

    function optionsHtml(sources) {
      return sources.map(function (s, i) {
        return '<option value="' + i + '">' + esc(nameOf(s)) + '</option>';
      }).join('');
    }

    function listPanelHtml(key) {
      return '<section class="cf-panel" data-panel="' + key + '" hidden>' +
        '<div class="cf-controls">' +
          '<select class="cf-select" data-select="' + key + '" aria-label="' +
            esc(cf.selectSource) + '"></select>' +
          '<button class="btn btn-small" data-load="' + key + '">' +
            esc(cf.load) + '</button>' +
          '<a class="btn-ghost btn-small cf-link" data-original="' + key +
            '" href="#" target="_blank" rel="noopener">' + esc(cf.sourceLink) + '</a>' +
        '</div>' +
        '<div class="status cf-status" data-status="' + key + '"></div>' +
        '<pre class="cf-pre" data-pre="' + key + '" hidden></pre>' +
        '<div class="row cf-result-actions" data-actions="' + key + '" hidden>' +
          '<button class="btn-ghost btn-small" data-copy="' + key + '">' +
            esc(cf.copyAll) + '</button>' +
          '<button class="btn-ghost btn-small" data-download="' + key + '">' +
            esc(ctx.t.common.download) + '</button>' +
        '</div></section>';
    }

    function ispPanelHtml() {
      var links = data.ISP_LINKS.map(function (l) {
        return '<a class="btn-ghost cf-link" href="' + esc(l.url) +
          '" target="_blank" rel="noopener">' + esc(nameOf(l)) + ' ↗</a>';
      }).join('');
      return '<section class="cf-panel" data-panel="isp" hidden>' +
        '<p class="muted">' + esc(cf.ispNote) + '</p>' +
        '<div class="row" style="margin-top:10px">' + links + '</div></section>';
    }

    function proxyPanelHtml() {
      var sections = data.PROXY_IP.map(function (section) {
        var rows = section.items.map(function (item) {
          return '<div class="cf-proxy-row"><span>' + esc(nameOf(item)) +
            (item.code ? ' ' + esc(item.code) : '') + '</span>' +
            '<code class="mono">' + esc(item.domain) + '</code>' +
            '<button class="btn-ghost btn-small" data-proxy-copy="' +
            esc(item.domain) + '">' + esc(ctx.t.common.copy) + '</button></div>';
        }).join('');
        return '<h3 class="cf-subhead">' + esc(cf.proxyRegions[section.key]) +
          '</h3>' + rows;
      }).join('');
      return '<section class="cf-panel" data-panel="proxyIp" hidden>' +
        '<div class="cf-scroll">' + sections + '</div></section>';
    }

    var tabsHtml = '<div class="cf-tabs" role="tablist">' + TABS.map(function (key, i) {
      return '<button class="cf-tab' + (i === 0 ? ' active' : '') +
        '" role="tab" aria-selected="' + (i === 0) + '" data-tab="' + key + '">' +
        esc(cf.tabs[key]) + '</button>';
    }).join('') + '</div>';

    var html = '<div class="panel cf-tool"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' + tabsHtml +
      listPanelHtml('domains') + listPanelHtml('regions') + ispPanelHtml() +
      listPanelHtml('all') + proxyPanelHtml() +
      '<p class="muted cf-source-note">' + esc(cf.sourceNote) + '</p>' +
      '<p class="terms-line">' + esc(t.terms.text) + '</p></div>' +
      ctx.adSlotHtml() + ctx.faqHtml('cf-preferred');

    function el(sel) { return document.querySelector(sel); }
    function linesOf(text) {
      return text.split(/\r?\n/).map(function (l) { return l.trim(); })
        .filter(function (l) { return l; });
    }

    function setSources(key, sources, optgroups) {
      state[key] = { sources: sources, current: sources[0] || null, text: '' };
      var select = el('[data-select="' + key + '"]');
      if (optgroups) {
        select.innerHTML = optgroups.map(function (g) {
          return '<optgroup label="' + esc(g.label) + '">' +
            g.items.map(function (item) {
              return '<option value="' + item.index + '">' +
                esc(item.label) + '</option>';
            }).join('') + '</optgroup>';
        }).join('');
      } else {
        select.innerHTML = optionsHtml(sources);
      }
      select.value = '0';
      syncPanel(key);
    }

    function syncPanel(key) {
      var st = state[key];
      var link = el('[data-original="' + key + '"]');
      if (link && st.current) link.href = st.current.url;
      el('[data-pre="' + key + '"]').hidden = true;
      el('[data-actions="' + key + '"]').hidden = true;
      el('[data-status="' + key + '"]').textContent = '';
      el('[data-load="' + key + '"]').textContent = cf.load;
      st.text = '';
    }

    function fetchText(url) {
      return fetch(url).then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.text();
      });
    }

    function loadCurrent(key, btn) {
      var st = state[key], s = st.current;
      if (!s) return;
      var status = el('[data-status="' + key + '"]');
      btn.disabled = true;
      status.textContent = cf.loading;
      var request = fetchText(s.url);
      if (s.fallbackUrl) {
        request = request.catch(function () { return fetchText(s.fallbackUrl); });
      }
      request.then(function (text) {
        st.text = text;
        btn.disabled = false;
        btn.textContent = cf.reload;
        var lines = linesOf(text);
        status.innerHTML = '<span class="ok">' +
          esc(ctx.fill(cf.loaded, lines.length)) + '</span>';
        var pre = el('[data-pre="' + key + '"]');
        pre.textContent = lines.join('\n');
        pre.hidden = false;
        pre.scrollTop = 0;
        el('[data-actions="' + key + '"]').hidden = false;
      }).catch(function (err) {
        btn.disabled = false;
        status.innerHTML = '<span class="warn">' + esc(cf.loadFail) +
          ' (' + esc(err && err.message ? err.message : err) + ')</span> ' +
          '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' +
          esc(cf.openOriginal) + '</a>';
      });
    }

    /* Discover every .txt in free-nodes/bestcf, grouped by top directory. */
    function discoverAll() {
      if (discovered) return;
      discovered = true;
      var status = el('[data-status="all"]');
      status.textContent = cf.discovering;
      fetchText(data.REPO.treeUrl).then(function (text) {
        var tree = (JSON.parse(text).tree || []).filter(function (node) {
          return node.type === 'blob' && /\.txt$/i.test(node.path);
        });
        if (!tree.length) throw new Error('empty tree');
        tree.sort(function (a, b) { return a.path < b.path ? -1 : 1; });
        var sources = tree.map(function (node) {
          var file = node.path.split('/').pop();
          return {
            id: 'repo-' + node.path,
            name: { zh: node.path, en: node.path },
            url: data.REPO.pagesBase + node.path,
            fallbackUrl: data.REPO.rawBase + node.path,
            file: file
          };
        });
        var groups = [], byDir = {};
        sources.forEach(function (s, i) {
          var dir = s.name.zh.indexOf('/') > -1
            ? s.name.zh.split('/')[0] : cf.repoRoot;
          if (!byDir[dir]) {
            byDir[dir] = { label: dir, items: [] };
            groups.push(byDir[dir]);
          }
          byDir[dir].items.push({
            index: i, label: s.name.zh.slice(dir.length + 1) || s.name.zh
          });
        });
        setSources('all', sources, groups);
        el('[data-status="all"]').innerHTML = '<span class="ok">' +
          esc(ctx.fill(cf.discovered, sources.length)) + '</span>';
      }).catch(function () {
        setSources('all', fallbackSources());
        el('[data-status="all"]').innerHTML = '<span class="warn">' +
          esc(cf.discoverFail) + '</span>';
      });
    }

    function activateTab(key) {
      document.querySelectorAll('.cf-tab').forEach(function (tab) {
        var on = tab.getAttribute('data-tab') === key;
        tab.classList.toggle('active', on);
        tab.setAttribute('aria-selected', on);
      });
      document.querySelectorAll('.cf-panel').forEach(function (panel) {
        panel.hidden = panel.getAttribute('data-panel') !== key;
      });
      if (key === 'all') discoverAll();
    }

    function init() {
      setSources('domains', groupSources('domains'));
      setSources('regions', groupSources('regions'));
      setSources('all', fallbackSources());
      document.querySelectorAll('.cf-tab').forEach(function (tab) {
        tab.onclick = function () { activateTab(tab.getAttribute('data-tab')); };
      });
      ['domains', 'regions', 'all'].forEach(function (key) {
        el('[data-select="' + key + '"]').onchange = function () {
          state[key].current = state[key].sources[Number(this.value)] || null;
          syncPanel(key);
        };
        el('[data-load="' + key + '"]').onclick = function () {
          loadCurrent(key, this);
        };
        el('[data-copy="' + key + '"]').onclick = function () {
          if (state[key].text) {
            ctx.copyText(linesOf(state[key].text).join('\n'), this);
          }
        };
        el('[data-download="' + key + '"]').onclick = function () {
          var st = state[key];
          if (st.current && st.text) ctx.downloadFile(st.current.file, st.text);
        };
      });
      document.querySelectorAll('[data-proxy-copy]').forEach(function (btn) {
        btn.onclick = function () {
          ctx.copyText(btn.getAttribute('data-proxy-copy'), btn);
        };
      });
      activateTab('domains');
    }

    return { html: html, init: init };
  };
})();
