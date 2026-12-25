/* UI rendering: header / drawer / footer / home / tool pages.
 * Static pages set window.NT_PAGE = { lang, page, slug }.
 * preview.html sets NT_PAGE.preview = true and uses hash routing. */
(function () {
  'use strict';
  var NT = window.NT, CFG = window.NT_CONFIG;
  var TOOLS = NT.i18n.TOOLS, STR = NT.i18n.STR;
  var EXT_TOOLS = NT.i18n.EXTERNAL_TOOLS || [], CATS = NT.i18n.CATEGORIES || ['all'];

  var ICONS = NT.icons;

  var page = window.NT_PAGE || { lang: 'zh', page: 'home' };
  var lang = page.lang === 'en' ? 'en' : 'zh';
  var t = STR[lang];
  var preview = !!page.preview;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fill(str, n) { return str.replace('{n}', n); }

  /* path helpers: lang prefix + optional hash routing for preview */
  function url(path, forLang) {
    var l = forLang || lang;
    var p = (l === 'en' ? '/en' : '') + path;
    return preview ? '#' + p : p;
  }
  function toolUrl(slug, forLang) { return url('/tools/' + slug + '/', forLang); }
  /* General utilities are served by the 996 IT-tools site (verified URLs). */
  function externalToolUrl(path) {
    var base = String(CFG.externalToolsUrl || 'https://99688988.xyz/').replace(/\/$/, '');
    return base + (lang === 'en' ? '/en' : '') + path;
  }

  function adSlotHtml() {
    var ads = CFG.selfAds || [];
    if (!ads.length && !(CFG.adsense && CFG.adsense.publisherId)) return '';
    var inner = ads.map(function (ad) {
      var img = ad.image ? '<img src="' + esc(ad.image) + '" alt="' + esc(ad.title || '') + '" style="max-width:100%">' : '';
      return '<a href="' + esc(ad.url || '#') + '" target="_blank" rel="noopener sponsored">' + img +
        '<div>' + esc(ad.title || '') + '</div>' +
        (ad.note ? '<div style="color:var(--muted);font-size:13px">' + esc(ad.note) + '</div>' : '') + '</a>';
    }).join('');
    return '<div class="ad-slot"><span class="ad-tag">' + esc(t.common.ad) + '</span>' + inner + '</div>';
  }

  function headerHtml() {
    var otherLang = lang === 'en' ? 'zh' : 'en';
    var curPath = page.page === 'tool' ? '/tools/' + page.slug + '/'
      : page.page === 'home' ? '/' : '/' + page.page + '/';
    var navLinks =
      '<a href="' + url('/') + '">' + ICONS.home + esc(t.nav.home) + '</a>' +
      '<a href="' + url('/sponsor/') + '">' + ICONS.heart + esc(t.nav.sponsor) + '</a>';
    var siteLinks =
      '<a href="' + esc(CFG.githubUrl || 'https://github.com/KJGX66F') + '" target="_blank" rel="noopener">' + ICONS.github + esc(t.nav.github) + '</a>' +
      '<a href="' + esc(CFG.navUrl || 'https://kjgx.168668520.xyz/') + '" target="_blank" rel="noopener">' + ICONS.compass + esc(t.nav.navigation) + '</a>';
    var dropdown = '<span class="dropdown"><button class="icon-btn" data-action="dropdown" aria-haspopup="true">' +
      ICONS.grid + esc(t.nav.tools) + ' ▾</button><span class="dropdown-menu">' +
      CATS.filter(function (c) { return c !== 'all'; }).map(function (cat) {
        var items = TOOLS.filter(function (tool) { return tool.cat === cat; }).map(function (tool) {
          return '<a href="' + toolUrl(tool.slug) + '">' + esc(t.tools[tool.slug].name) + '</a>';
        }).join('');
        if (cat === 'general') {
          items += EXT_TOOLS.map(function (tool) {
            return '<a href="' + esc(externalToolUrl(tool.path)) + '" target="_blank" rel="noopener">' +
              esc(t.externalTools[tool.key].name) + '<span class="badge">' + esc(t.external.badge) + '</span></a>';
          }).join('');
        }
        return '<span class="dropdown-group">' + esc(t.categories[cat]) + '</span>' + items;
      }).join('') + '</span></span>';
    var drawerTools = CATS.filter(function (c) { return c !== 'all'; }).map(function (cat) {
      var items = TOOLS.filter(function (tool) { return tool.cat === cat; }).map(function (tool) {
        return '<a href="' + toolUrl(tool.slug) + '">' + ICONS[tool.icon].replace('<svg ', '<svg width="18" height="18" stroke="currentColor" ') +
          esc(t.tools[tool.slug].name) + '</a>';
      }).join('');
      if (cat === 'general') {
        items += EXT_TOOLS.map(function (tool) {
          return '<a href="' + esc(externalToolUrl(tool.path)) + '" target="_blank" rel="noopener">' +
            ICONS[tool.icon].replace('<svg ', '<svg width="18" height="18" stroke="currentColor" ') +
            esc(t.externalTools[tool.key].name) + '<span class="badge">' + esc(t.external.badge) + '</span></a>';
        }).join('');
      }
      return '<div class="drawer-group">' + esc(t.categories[cat]) + '</div>' + items;
    }).join('');
    return '<header class="header"><div class="header-in">' +
      '<a class="logo" href="' + url('/') + '">' + ICONS.logo + esc(t.siteName) + '</a>' +
      '<span class="site-links">' + siteLinks + '</span>' +
      '<nav class="nav">' + navLinks + dropdown +
        '<a href="' + url(curPath, otherLang) + '">' + ICONS.globe + (lang === 'en' ? '中文' : 'English') + '</a>' +
        '<button class="icon-btn" data-action="theme" aria-label="' + esc(t.nav.dark) + '">' + ICONS.moon + esc(t.nav.dark) + '</button>' +
      '</nav>' +
      '<button class="icon-btn burger" data-action="drawer" aria-label="' + esc(t.nav.menu) + '">' + ICONS.menu + esc(t.nav.menu) + '</button>' +
      '</div></header>' +
      '<div class="scrim" data-action="drawer-close"></div>' +
      '<aside class="drawer" id="drawer">' +
        '<a class="logo" href="' + url('/') + '">' + ICONS.logo + esc(t.siteName) + '</a>' +
        siteLinks +
        navLinks +
        drawerTools +
        '<a href="' + url(curPath, otherLang) + '">' + ICONS.globe + esc(t.nav.language) + '：' + (lang === 'en' ? '中文' : 'English') + '</a>' +
        '<button data-action="theme">' + ICONS.moon + esc(t.nav.dark) + '</button>' +
      '</aside>';
  }

  function footerHtml() {
    return '<footer class="footer"><div class="footer-in">' +
      '<nav>' +
        '<a href="' + url('/privacy/') + '">' + esc(t.footer.privacy) + '</a>' +
        '<a href="' + url('/about/') + '">' + esc(t.footer.about) + '</a>' +
        '<a href="' + url('/terms/') + '">' + esc(t.footer.terms) + '</a>' +
        '<a href="' + url('/sponsor/') + '">' + esc(t.footer.sponsor) + '</a>' +
      '</nav>' +
      '<div>' + esc(t.localNote) + ' · ' + esc(CFG.version || '') + '</div>' +
      '<div class="terms-line">' + esc(t.terms.text) + '</div>' +
      '</div></footer>';
  }

  /* Home: all 18 cards laid out in one grid, no category tabs.
   * General utilities are not rebuilt here — their cards jump straight
   * to the matching tool page on the 996 IT-tools site. */
  var HOME_ORDER = [
    'node-to-clash', 'node-tools', 'clash-tools', 'clash-to-node',
    'clash-template', 'subscription-manager', 'subscription-merge',
    'qr-code', 'clients', 'cf-preferred', 'node-fission', 'shadowrocket', 'sub-convert',
    'ext:base64', 'ext:unicode', 'ext:url', 'ext:json', 'ext:yaml', 'ext:more'
  ];

  function homeHtml() {
    var byKey = {};
    TOOLS.forEach(function (tool) {
      var info = t.tools[tool.slug];
      byKey[tool.slug] = '<a class="card" href="' + toolUrl(tool.slug) + '">' +
        '<span class="ic">' + ICONS[tool.icon] + '</span>' +
        '<h2>' + esc(info.name) + '</h2><p>' + esc(info.desc) + '</p></a>';
    });
    EXT_TOOLS.forEach(function (tool) {
      var info = t.externalTools[tool.key];
      byKey['ext:' + tool.key] = '<a class="card" href="' + esc(externalToolUrl(tool.path)) +
        '" target="_blank" rel="noopener">' +
        '<span class="ic">' + ICONS[tool.icon] + '</span>' +
        '<h2>' + esc(info.name) + '<span class="badge">' + esc(t.external.badge) + '</span></h2>' +
        '<p>' + esc(info.desc) + '</p></a>';
    });
    byKey['ext:more'] = '<a class="card" href="' + esc(CFG.externalToolsUrl) + '" target="_blank" rel="noopener">' +
      '<span class="ic">' + ICONS.external + '</span>' +
      '<h2>' + esc(t.external.name) + '<span class="badge">' + esc(t.external.badge) + '</span></h2>' +
      '<p>' + esc(t.external.desc) + '</p></a>';
    var cards = HOME_ORDER.map(function (key) { return byKey[key] || ''; }).join('');
    return '<section class="hero"><h1>' + esc(t.siteName) + '</h1>' +
      '<p>' + esc(t.tagline) + '</p>' +
      '<p><span class="local-note">' + esc(t.localNote) + '</span></p></section>' +
      '<div class="grid" id="tools">' + cards + '</div>' + adSlotHtml();
  }

  function stepsHtml() {
    return '<div class="steps"><span><b>1</b>' + esc(t.common.step1) + '</span>' +
      '<span><b>2</b>' + esc(t.common.step2) + '</span>' +
      '<span><b>3</b>' + esc(t.common.step3) + '</span></div>';
  }

  function faqHtml(slug) {
    var faq = t.tools[slug].faq || [];
    if (!faq.length) return '';
    return '<h2 style="margin:22px 0 12px">' + esc(t.common.faqTitle) + '</h2>' +
      faq.map(function (pair) {
        return '<details><summary>' + esc(pair[0]) + '</summary><p>' + esc(pair[1]) + '</p></details>';
      }).join('');
  }

  var SAMPLE_NODES = [
    'vless://aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee@jp1.example.com:443?encryption=none&security=reality&sni=www.example.com&fp=chrome&pbk=PUBLICKEYEXAMPLE123&sid=ab12&flow=xtls-rprx-vision&type=tcp#' + encodeURIComponent(lang === 'en' ? 'Japan Sample' : '日本示例'),
    'ss://' + NT.base64.b64encode('aes-256-gcm:sample-pass').replace(/=+$/, '') + '@hk1.example.com:8388#' + encodeURIComponent(lang === 'en' ? 'Hong Kong Sample' : '香港示例')
  ].join('\n');
  var SAMPLE_CLASH = 'proxies:\n  - name: ' + (lang === 'en' ? 'Singapore Sample' : '新加坡示例') +
    '\n    type: trojan\n    server: sg1.example.com\n    port: 443\n    password: sample-pass\n    sni: sg1.example.com\n    udp: true\n';

  function tplPickerHtml() {
    var ct = t.clashTools;
    var opts = [['basic', ct.tplBasic, ct.tplBasicDesc], ['rules', ct.tplRules, ct.tplRulesDesc],
      ['global', ct.tplGlobal, ct.tplGlobalDesc], ['recommended', ct.tplRecommended, ct.tplRecommendedDesc]];
    return '<fieldset class="tpl-field"><legend>' + esc(ct.template) + '</legend><div class="tpl-grid">' +
      opts.map(function (o) {
        return '<label class="tpl-opt"><input type="radio" name="tpl" value="' + o[0] + '"' +
          (o[0] === 'rules' ? ' checked' : '') + '><span><b>' + esc(o[1]) + '</b>' +
          '<small>' + esc(o[2]) + '</small></span></label>';
      }).join('') + '</div></fieldset>';
  }

  function toolShell(slug, extraOpts, outputExtra) {
    var info = t.tools[slug];
    return '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + ' ' + esc(t.localNote) + '</p>' + stepsHtml() +
      '<label class="flabel" for="input">' + esc(info.inputLabel) + '</label>' +
      '<textarea id="input" placeholder="' + esc(info.placeholder) + '" spellcheck="false"></textarea>' +
      (extraOpts || '') +
      '<div class="row"><button class="btn" id="run">' + esc(info.action) + '</button>' +
      '<button class="btn-ghost" id="upload">' + esc(t.common.upload) + '</button>' +
      '<button class="btn-ghost" id="sample">' + esc(t.common.sample) + '</button>' +
      '<button class="btn-ghost" id="clear">' + esc(t.common.clear) + '</button></div>' +
      '<div class="status" id="status"></div>' +
      '<label class="flabel" for="output">' + esc(info.outputLabel) + '</label>' +
      '<textarea id="output" class="out" readonly spellcheck="false"></textarea>' +
      '<div class="row"><button class="btn-ghost" id="copy">' + esc(t.common.copy) + '</button>' +
      '<button class="btn-ghost" id="download">' + esc(t.common.download) + '</button>' +
      (outputExtra || '') + '</div></div>' + faqHtml(slug);
  }

  function $(id) { return document.getElementById(id); }
  function setStatus(html) { $('status').innerHTML = html; }
  function statusLine(count, removed, errCount) {
    var parts = ['<span class="ok">' + esc(fill(t.common.count, count)) + '</span>'];
    if (removed) parts.push(esc(fill(t.common.removed, removed)));
    if (errCount) parts.push('<span class="warn">' + esc(fill(t.common.errors, errCount)) + '</span>');
    return parts.join(' · ');
  }
  function downloadFile(name, text) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function copyText(text, btn) {
    function done() { if (btn) { var old = btn.textContent; btn.textContent = t.common.copied; setTimeout(function () { btn.textContent = old; }, 1500); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }
  function wireCommon(sample, downloadName) {
    if (NT.upload) NT.upload.attachToTextarea($('upload'), $('input'), true);
    $('sample').onclick = function () { $('input').value = sample; };
    $('clear').onclick = function () { $('input').value = ''; $('output').value = ''; setStatus(''); };
    $('copy').onclick = function () { copyText($('output').value, this); };
    $('download').onclick = function () { if ($('output').value) downloadFile(NT.downloadName.dated(downloadName), $('output').value); };
  }

  var toolInit = {
    'node-to-clash': function () {
      wireCommon(SAMPLE_NODES, 'clash-config.yaml');
      $('run').onclick = function () {
        var r = NT.parsers.parseAll($('input').value);
        if (!r.proxies.length) { $('output').value = ''; setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>'); return; }
        var tplEl = document.querySelector('input[name="tpl"]:checked');
        $('output').value = NT.clashTools.proxiesToClashYaml(r.proxies,
          tplEl ? tplEl.value : 'rules', { lang: lang });
        setStatus(statusLine(r.proxies.length, 0, r.errors.length));
      };
    },
    'clash-to-node': function () {
      wireCommon(SAMPLE_CLASH, 'nodes.txt');
      $('run').onclick = function () {
        var proxies = NT.clash.clashYamlToProxies($('input').value);
        var r = NT.tools.proxiesToLinks(proxies);
        if (!r.links.length) { $('output').value = ''; setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>'); return; }
        $('output').value = r.links.join('\n');
        setStatus(statusLine(r.links.length, 0, r.errors.length));
      };
    },
    'subscription-merge': function () {
      wireCommon(NT.base64.b64encode(SAMPLE_NODES) + '\n\n' + SAMPLE_NODES.split('\n')[1], 'subscription.txt');
      $('downloadPlain').onclick = function () { if ($('plain').value) downloadFile(NT.downloadName.dated('nodes.txt'), $('plain').value); };
      $('run').onclick = function () {
        var chunks = $('input').value.split(/\n\s*\n/).filter(function (s) { return s.trim(); });
        var r = NT.tools.mergeSubscriptions(chunks.length ? chunks : [$('input').value]);
        if (!r.proxies.length) { $('output').value = ''; $('plain').value = ''; setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>'); return; }
        $('output').value = r.base64Text;
        $('plain').value = r.plainText;
        setStatus(statusLine(r.proxies.length, r.removed, r.errors.length));
      };
    },
    'qr-code': function () {
      if (NT.upload) NT.upload.attachToTextarea($('upload'), $('input'), false);
      $('sample').onclick = function () { $('input').value = SAMPLE_NODES.split('\n')[1]; };
      $('clear').onclick = function () { $('input').value = ''; $('qrWrap').innerHTML = ''; setStatus(''); };
      $('run').onclick = function () {
        var text = $('input').value.trim();
        if (!text) { setStatus('<span class="warn">' + esc(t.common.empty) + '</span>'); return; }
        try {
          var qr = window.qrcode(0, 'M');
          qr.addData(text, 'Byte');
          qr.make();
          var count = qr.getModuleCount(), cell = Math.max(4, Math.floor(320 / count));
          var size = count * cell;
          var canvas = document.createElement('canvas');
          canvas.width = size; canvas.height = size; canvas.id = 'qrCanvas';
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = '#000000';
          for (var r = 0; r < count; r++) for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) ctx.fillRect(c * cell, r * cell, cell, cell);
          }
          $('qrWrap').innerHTML = '';
          $('qrWrap').appendChild(canvas);
          setStatus('<span class="ok">' + esc(fill(t.common.count, 1)) + '</span>');
        } catch (e) {
          $('qrWrap').innerHTML = '';
          setStatus('<span class="warn">' + esc(t.qr.tooLong) + '</span>');
        }
      };
      $('downloadPng').onclick = function () {
        var canvas = $('qrCanvas');
        if (!canvas) return;
        var a = document.createElement('a');
        a.href = canvas.toDataURL('image/png'); a.download = NT.downloadName.dated('qrcode.png'); a.click();
      };
    }
  };

  function toolHtml(slug) {
    if (slug === 'node-to-clash') return toolShell(slug, tplPickerHtml());
    if (slug === 'subscription-merge') {
      var extra = '<button class="btn-ghost" id="downloadPlain">' + esc(t.subMerge.downloadPlain) + '</button>';
      var html = toolShell(slug, '', extra);
      // insert plain list area inside panel, before faq: marker replace
      return html.replace('</div>' + faqHtml(slug),
        '<label class="flabel" for="plain">' + esc(t.subMerge.plainLabel) + '</label>' +
        '<textarea id="plain" class="out" readonly spellcheck="false"></textarea></div>' + faqHtml(slug));
    }
    if (slug === 'qr-code') {
      var info = t.tools[slug];
      return '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
        '<p class="desc">' + esc(info.desc) + ' ' + esc(t.localNote) + '</p>' + stepsHtml() +
        '<label class="flabel" for="input">' + esc(info.inputLabel) + '</label>' +
        '<textarea id="input" placeholder="' + esc(info.placeholder) + '" spellcheck="false"></textarea>' +
        '<div class="row"><button class="btn" id="run">' + esc(info.action) + '</button>' +
        '<button class="btn-ghost" id="upload">' + esc(t.common.upload) + '</button>' +
        '<button class="btn-ghost" id="sample">' + esc(t.common.sample) + '</button>' +
        '<button class="btn-ghost" id="clear">' + esc(t.common.clear) + '</button>' +
        '<button class="btn-ghost" id="downloadPng">' + esc(t.qr.downloadPng) + '</button></div>' +
        '<div class="status" id="status"></div>' +
        '<div class="qr-wrap" id="qrWrap"></div></div>' + faqHtml(slug);
    }
    return toolShell(slug);
  }

  function sponsorHtml() {
    var s = CFG.sponsor || {};
    var body = '<div class="panel prose"><h1>' + esc(t.sponsor.title) + '</h1>' +
      '<p>' + esc(t.sponsor.desc) + '</p>';
    if (s.usdtTrc20) {
      body += '<label class="flabel">' + esc(t.sponsor.amount) + '</label>' +
        '<div class="row" id="amountRow">' +
          [5, 10, 20, 50].map(function (n) {
            return '<button class="btn-ghost' + (n === 10 ? ' btn-primary' : '') + '" data-amount="' + n + '">' + n + ' USDT</button>';
          }).join('') +
        '</div>' +
        '<p><strong>' + esc(t.sponsor.network) + '</strong></p>' +
        '<div id="sponsorQr" style="margin:12px 0"></div>' +
        '<label class="flabel">' + esc(t.sponsor.addressLabel) + '</label>' +
        '<p class="mono" id="sponsorAddr">' + esc(s.usdtTrc20) + '</p>' +
        '<div class="row"><button class="btn-primary" id="copyAddr">' + esc(t.sponsor.copyAddr) + '</button></div>' +
        '<p class="muted">' + esc(t.sponsor.warn) + '</p>';
    }
    if (s.supporters && s.supporters.length) {
      body += '<h2>' + esc(t.sponsor.supporters) + '</h2><table class="supporters">' +
        s.supporters.map(function (x) {
          return '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.amount || '') + '</td><td>' + esc(x.date || '') + '</td></tr>';
        }).join('') + '</table>';
    }
    if (!s.usdtTrc20 && !(s.supporters && s.supporters.length)) {
      body += '<p>' + esc(t.sponsor.empty) + '</p>';
    }
    return body + '</div>';
  }

  function proseHtml(kind) {
    var zh = lang !== 'en';
    var content = {
      privacy: zh
        ? '<h1>隐私政策</h1><p>本站所有工具均在你的浏览器本地运行：你粘贴的节点链接、配置文件和订阅文本不会被发送到本站服务器，也不会被发送到任何第三方接口。</p>' +
          '<h2>本站收集什么</h2><p>本站是静态网站，不设账号、不收集表单。托管服务商可能记录常规访问日志（如 IP 地址、浏览器类型、访问时间），用于安全与统计。</p>' +
          '<h2>本地存储</h2><p>深色模式等偏好保存在你的浏览器本地存储中，可随时在浏览器设置里清除。</p>' +
          '<h2>广告与 Cookie</h2><p>本站可能展示自营广告位或 Google AdSense 广告。AdSense 可能使用 Cookie 投放广告，你可以在 Google 广告设置中停用个性化广告。</p>'
        : '<h1>Privacy Policy</h1><p>All tools on this site run locally in your browser: node links, config files and subscription texts you paste are never sent to this site\'s servers or to any third-party API.</p>' +
          '<h2>What we collect</h2><p>This is a static site with no accounts and no forms. The hosting provider may record standard access logs (such as IP address, browser type and time) for security and statistics.</p>' +
          '<h2>Local storage</h2><p>Preferences such as dark mode are stored in your browser\'s local storage and can be cleared in browser settings at any time.</p>' +
          '<h2>Ads and cookies</h2><p>This site may show house ads or Google AdSense ads. AdSense may use cookies to serve ads; you can opt out of personalized ads in Google Ads Settings.</p>',
      about: zh
        ? '<h1>关于</h1><p>' + esc(t.siteName) + '是一组免费的配置格式转换工具：节点链接与 Clash 配置互转、节点批量整理、订阅合并与本地订阅管理、Clash 模板、二维码生成和客户端下载入口。</p>' +
          '<p>所有处理都在浏览器本地完成，打开就能用，不用安装、不用注册。通用小工具（Base64、JSON、YAML 等）请前往我们的 <a href="' + esc(CFG.externalToolsUrl) + '" target="_blank" rel="noopener">IT 工具站</a>。</p>'
        : '<h1>About</h1><p>' + esc(t.siteName) + ' is a free set of config format conversion tools: node links to Clash configs and back, bulk node cleanup, subscription merging and local subscription management, Clash templates, QR code generation and client download links.</p>' +
          '<p>Everything runs locally in your browser — no install, no sign-up. For general utilities (Base64, JSON, YAML and more), visit our <a href="' + esc(CFG.externalToolsUrl) + '" target="_blank" rel="noopener">IT tools site</a>.</p>',
      terms: '<h1>' + esc(t.terms.title) + '</h1><p>' + esc(t.terms.text) + '</p><p>' + esc(t.localNote) + '</p>'
    };
    return '<div class="panel prose">' + content[kind] + '</div>';
  }

  /* Helpers shared with per-tool UI modules (src/js/ui/*.js), which register
   * NT.ui[slug] = function (ctx) { return { html, init }; }. */
  NT.ui = NT.ui || {};
  function ctx() {
    return { NT: NT, CFG: CFG, t: t, lang: lang, preview: preview, icons: ICONS,
      esc: esc, fill: fill, url: url, toolUrl: toolUrl,
      /* Ad slot moved into the tool-page sidebar; per-tool modules
       * calling ctx.adSlotHtml() now render nothing inline. */
      adSlotHtml: function () { return ''; }, sidebarAdHtml: adSlotHtml,
      tools: TOOLS, extTools: EXT_TOOLS, homeOrder: HOME_ORDER,
      externalToolUrl: externalToolUrl,
      stepsHtml: stepsHtml, faqHtml: faqHtml, toolShell: toolShell, $: $,
      setStatus: setStatus, statusLine: statusLine, downloadFile: downloadFile,
      copyText: copyText, wireCommon: wireCommon, tplPickerHtml: tplPickerHtml,
      sampleNodes: SAMPLE_NODES, sampleClash: SAMPLE_CLASH };
  }
  NT.app = { ctx: ctx };

  function render() {
    var main, uiPage = null;
    if (page.page === 'tool' && NT.ui[page.slug]) {
      uiPage = NT.ui[page.slug](ctx());
      main = uiPage.html;
    } else if (page.page === 'tool') main = toolHtml(page.slug);
    else if (page.page === 'sponsor') main = sponsorHtml();
    else if (page.page === 'privacy' || page.page === 'about' || page.page === 'terms') main = proseHtml(page.page);
    else main = homeHtml();
    /* Tool pages get a right sidebar (share / other tools / ad);
     * home and prose pages keep their single-column layout. */
    var withSidebar = page.page === 'tool' && NT.sidebar;
    if (withSidebar) {
      main = '<div class="tool-layout"><div class="tool-main">' + main + '</div>' +
        NT.sidebar.html(ctx(), page.slug) + '</div>';
    }
    document.getElementById('app').innerHTML =
      headerHtml() + '<main class="main">' + main + '</main>' + footerHtml();
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    if (uiPage && uiPage.init) uiPage.init();
    else if (page.page === 'tool' && toolInit[page.slug]) toolInit[page.slug]();
    if (withSidebar) NT.sidebar.init(ctx());
    if (page.page === 'sponsor') {
      var btn = $('copyAddr');
      if (btn) btn.onclick = function () { copyText($('sponsorAddr').textContent, btn); };
      var qrWrap = $('sponsorQr');
      if (qrWrap && CFG.sponsor && CFG.sponsor.usdtTrc20) {
        try {
          var qr = window.qrcode(0, 'M');
          qr.addData(CFG.sponsor.usdtTrc20, 'Byte'); qr.make();
          var count = qr.getModuleCount(), cell = Math.max(4, Math.floor(220 / count));
          var size = count * cell, canvas = document.createElement('canvas');
          canvas.width = size; canvas.height = size;
          var c2 = canvas.getContext('2d');
          c2.fillStyle = '#fff'; c2.fillRect(0, 0, size, size); c2.fillStyle = '#111';
          for (var r = 0; r < count; r++) for (var c = 0; c < count; c++)
            if (qr.isDark(r, c)) c2.fillRect(c * cell, r * cell, cell, cell);
          qrWrap.appendChild(canvas);
        } catch (e) { /* address text still shown */ }
      }
      Array.prototype.forEach.call(document.querySelectorAll('#amountRow [data-amount]'), function (b) {
        b.onclick = function () {
          Array.prototype.forEach.call(document.querySelectorAll('#amountRow [data-amount]'), function (x) { x.classList.remove('btn-primary'); });
          b.classList.add('btn-primary');
        };
      });
    }
    bindChrome();
  }

  function bindChrome() {
    document.querySelectorAll('[data-action="theme"]').forEach(function (el) {
      el.onclick = function () {
        var dark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
        try { localStorage.setItem('nt-theme', dark ? 'light' : 'dark'); } catch (e) {}
      };
    });
    var drawer = $('drawer'), scrim = document.querySelector('.scrim');
    document.querySelectorAll('[data-action="drawer"]').forEach(function (el) {
      el.onclick = function () { drawer.classList.add('open'); scrim.classList.add('open'); };
    });
    if (scrim) scrim.onclick = function () { drawer.classList.remove('open'); scrim.classList.remove('open'); };
    drawer.querySelectorAll('a').forEach(function (a) {
      a.onclick = function () { drawer.classList.remove('open'); scrim.classList.remove('open'); };
    });
    var ddBtn = document.querySelector('[data-action="dropdown"]');
    if (ddBtn) {
      ddBtn.onclick = function (e) {
        e.stopPropagation();
        ddBtn.parentElement.classList.toggle('open');
      };
      document.addEventListener('click', function () {
        if (ddBtn.parentElement) ddBtn.parentElement.classList.remove('open');
      });
    }
  }

  /* preview hash routing */
  function routeFromHash() {
    var h = location.hash.replace(/^#/, '') || '/';
    h = h.split('?')[0]; /* deep-link params (e.g. ?tab=local) stay in hash */
    var parts = h.split('/').filter(Boolean);
    var l = 'zh';
    if (parts[0] === 'en') { l = 'en'; parts.shift(); }
    lang = l; t = STR[lang];
    if (!parts.length) page = { lang: l, page: 'home', preview: true };
    else if (parts[0] === 'tools' && parts[1]) page = { lang: l, page: 'tool', slug: parts[1], preview: true };
    else page = { lang: l, page: parts[0], preview: true };
    render();
    window.scrollTo(0, 0);
  }

  try {
    var saved = localStorage.getItem('nt-theme');
    if (saved) document.documentElement.setAttribute('data-theme', saved);
  } catch (e) {}

  function boot() {
    if (preview) {
      window.addEventListener('hashchange', routeFromHash);
      routeFromHash();
    } else {
      render();
    }
  }
  /* UI modules load after this file; wait until all scripts have registered. */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
