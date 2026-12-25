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
    var TABS = ['domains', 'regions', 'isp', 'all', 'proxyIp', 'localSpeed'];
    var state = {}; // tab key -> { sources, current, text }
    var discovered = false;

    /* Deep link: ?tab=local opens the local speed-test tab directly
     * (also works in preview hash routing: #/tools/cf-preferred/?tab=local).
     * No/unknown param keeps the default first tab. */
    function initialTab() {
      var aliases = { local: 'localSpeed', localSpeed: 'localSpeed',
        domains: 'domains', regions: 'regions', isp: 'isp',
        all: 'all', proxyIp: 'proxyIp', proxy: 'proxyIp' };
      var sources = [window.location.search || ''];
      var hash = window.location.hash || '';
      var q = hash.indexOf('?');
      if (q > -1) sources.push(hash.slice(q));
      for (var i = 0; i < sources.length; i++) {
        var m = /[?&]tab=([A-Za-z]+)/.exec(sources[i]);
        if (m && aliases[m[1]]) return aliases[m[1]];
      }
      return 'domains';
    }
    var startTab = initialTab();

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

    function localSpeedPanelHtml() {
      var ls = cf.localSpeed, tool = data.LOCAL_SPEED_TEST;
      var downloads = tool.downloads.map(function (d) {
        return '<a class="btn-ghost cf-link cf-dl" href="' + esc(d.url) +
          '" rel="noopener">⬇ ' + esc(nameOf(d)) + '</a>';
      }).join('');
      var steps = ls.steps.map(function (s, i) {
        return '<li>' + esc(s) + '</li>';
      }).join('');
      return '<section class="cf-panel" data-panel="localSpeed" hidden>' +
        '<p class="muted">' + esc(ls.intro) + '</p>' +
        '<p class="cf-dl-label">' + esc(ls.latest) + '</p>' +
        '<div class="cf-dl-grid">' + downloads + '</div>' +
        '<ol class="cf-steps">' + steps + '</ol>' +
        '<div class="row cf-result-actions">' +
          '<a class="btn btn-small cf-link" href="' +
            esc(ctx.toolUrl('node-fission')) + '">' + esc(ls.goFission) + '</a>' +
          '<a class="btn-ghost btn-small cf-link" href="' +
            esc(tool.releasesUrl) + '" target="_blank" rel="noopener">' +
            esc(ls.allVersions) + ' ↗</a>' +
          '<a class="btn-ghost btn-small cf-link" href="' +
            esc(tool.repoUrl) + '" target="_blank" rel="noopener">' +
            esc(ls.officialRepo) + ' ↗</a>' +
        '</div></section>';
    }

    var tabsHtml = '<div class="cf-tabs" role="tablist">' + TABS.map(function (key) {
      var on = key === startTab;
      return '<button class="cf-tab' + (on ? ' active' : '') +
        '" role="tab" aria-selected="' + on + '" data-tab="' + key + '">' +
        esc(cf.tabs[key]) + '</button>';
    }).join('') + '</div>';

    var html = '<div class="panel cf-tool"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' + tabsHtml +
      listPanelHtml('domains') + listPanelHtml('regions') + ispPanelHtml() +
      listPanelHtml('all') + proxyPanelHtml() + localSpeedPanelHtml() +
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

    function loadCurrent(key, btn) {
      var st = state[key], s = st.current;
      if (!s || btn.disabled) return;
      var status = el('[data-status="' + key + '"]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = cf.loading;
      status.textContent = cf.loading;
      // bestcf sources try Pages -> GitHub raw -> jsdelivr; third-party
      // GitHub raw sources try raw -> jsdelivr. Any mirror wins.
      NT.fetchText.fetchWithMirrors(s.url).then(function (text) {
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
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = label;
        status.innerHTML = '<span class="warn">' + esc(cf.loadFail) +
          '</span> ' +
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
      NT.fetchText.fetchFirst([data.REPO.treeUrl]).then(function (text) {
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
          if (st.current && st.text) ctx.downloadFile(NT.downloadName.dated(st.current.file), st.text);
        };
      });
      document.querySelectorAll('[data-proxy-copy]').forEach(function (btn) {
        btn.onclick = function () {
          ctx.copyText(btn.getAttribute('data-proxy-copy'), btn);
        };
      });
      activateTab(startTab);
    }

    return { html: html, init: init };
  };
})();
