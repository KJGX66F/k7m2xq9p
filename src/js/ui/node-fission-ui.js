/* UI for node fission: one original vless/trojan link + a list of
 * Cloudflare preferred IPs/domains -> one new link per address.
 * Compact one-screen layout: two short inputs, options row, result in
 * a height-capped scroll box. Everything runs locally; the only
 * network request is the optional "load Top20" button. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['node-fission'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc;
    var info = t.tools['node-fission'], nf = t.nodeFission;
    var F = NT.nodeFission;
    var resultText = '';

    var html = '<div class="panel nf-tool"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' +
      '<p class="muted nf-note">' + esc(nf.localNote) + '</p>' +

      '<label class="flabel" for="nfOriginal">' + esc(nf.step1) + '</label>' +
      '<textarea id="nfOriginal" class="nf-input nf-input-short" spellcheck="false" ' +
        'placeholder="' + esc(nf.originalPh) + '"></textarea>' +
      '<div class="row nf-row">' +
        '<button class="btn-ghost btn-small" id="nfUploadOriginal">' +
          esc(t.common.upload) + '</button>' +
        '<span class="status nf-parsed" id="nfParsed"></span>' +
      '</div>' +

      '<label class="flabel" for="nfAddresses">' + esc(nf.step2) + '</label>' +
      '<textarea id="nfAddresses" class="nf-input" spellcheck="false" ' +
        'placeholder="' + esc(nf.addressesPh) + '"></textarea>' +
      '<div class="row nf-row">' +
        '<button class="btn-ghost btn-small" id="nfLoadTop20">' +
          esc(nf.loadTop20) + '</button>' +
        '<button class="btn-ghost btn-small" id="nfDownloadTop20">' +
          esc(nf.downloadTop20) + '</button>' +
        '<a class="btn-ghost btn-small cf-link" target="_blank" ' +
          'rel="noopener" href="' +
          esc(ctx.toolUrl('cf-preferred')) + '">' + esc(nf.pickFromCf) + '</a>' +
        '<a class="btn-ghost btn-small cf-link" target="_blank" ' +
          'rel="noopener" href="' +
          esc(ctx.toolUrl('cf-preferred') + '?tab=local') + '">' +
          esc(nf.localSpeedTool) + '</a>' +
        '<button class="btn-ghost btn-small" id="nfUploadAddresses">' +
          esc(t.common.upload) + '</button>' +
        '<span class="status nf-parsed" id="nfAddrStatus"></span>' +
      '</div>' +

      '<div class="row nf-options">' +
        '<label class="nf-prefix-label">' + esc(nf.prefix) +
          ' <input type="text" id="nfPrefix" placeholder="' +
          esc(nf.prefixPh) + '"></label>' +
        '<label class="nf-check"><input type="checkbox" id="nfNumbering" checked> ' +
          esc(nf.numbering) + '</label>' +
        '<button class="btn" id="nfGenerate">' + esc(nf.generate) + '</button>' +
      '</div>' +
      '<div class="status" id="nfStatus"></div>' +

      '<div id="nfResultWrap" hidden>' +
        '<div class="nf-result-head" id="nfResultHead"></div>' +
        '<pre class="cf-pre nf-result" id="nfResult"></pre>' +
        '<div class="row nf-row">' +
          '<button class="btn-ghost btn-small" id="nfCopy">' +
            esc(nf.copyAll) + '</button>' +
          '<button class="btn-ghost btn-small" id="nfDownload">' +
            esc(t.common.download) + ' txt</button>' +
          '<button class="btn-ghost btn-small" id="nfQr">' +
            esc(nf.makeQr) + '</button>' +
        '</div>' +
        '<div class="qr-wrap" id="nfQrWrap"></div>' +
      '</div>' +
      '<p class="terms-line">' + esc(t.terms.text) + '</p></div>' +
      ctx.adSlotHtml() + ctx.faqHtml('node-fission');

    function el(id) { return document.getElementById(id); }
    function setStatus(htmlText) { el('nfStatus').innerHTML = htmlText; }
    function warn(msg) {
      setStatus('<span class="warn">' + esc(msg) + '</span>');
    }

    function describeOriginal(p) {
      var parts = [p.scheme.toUpperCase(),
        (p.scheme === 'vless' ? 'UUID' : nf.password) + ': ' + p.credential,
        nf.originalServer + ': ' + p.server + ':' + p.port];
      if (p.sni) parts.push('SNI: ' + p.sni);
      if (p.host) parts.push('Host: ' + p.host);
      if (p.path) parts.push('Path: ' + p.path);
      if (p.security) parts.push(nf.security + ': ' + p.security);
      if (p.type) parts.push(nf.transport + ': ' + p.type);
      return parts.join(' · ');
    }

    function refreshParsed() {
      var raw = el('nfOriginal').value.trim();
      var box = el('nfParsed');
      if (!raw) { box.innerHTML = ''; return null; }
      var p = F.parseOriginal(raw);
      if (!p) {
        box.innerHTML = '<span class="warn">' + esc(nf.parseFail) + '</span>';
        return null;
      }
      box.innerHTML = '<span class="ok">' + esc(nf.parsedOk) + '</span> ' +
        esc(describeOriginal(p));
      if (!el('nfPrefix').value && p.name) el('nfPrefix').placeholder = p.name;
      return p;
    }

    function refreshAddrStatus() {
      var raw = el('nfAddresses').value.trim();
      var box = el('nfAddrStatus');
      if (!raw) { box.innerHTML = ''; return; }
      var parsed = F.parseAddresses(raw);
      var badge = '<span class="nf-count-badge' +
        (parsed.addresses.length ? '' : ' nf-count-badge-warn') + '">' +
        esc(ctx.fill(nf.addrCount, parsed.addresses.length)) + '</span>';
      if (parsed.dropped) {
        badge += ' <span class="nf-dropped">' +
          esc(ctx.fill(nf.addrDropped, parsed.dropped)) + '</span>';
      }
      box.innerHTML = badge;
    }

    /* Fetch the Top20 list via three mirrors (Pages -> GitHub raw ->
     * jsdelivr); any one wins. Shared by load-into-box and download. */
    function fetchTop20(btn, onText) {
      if (btn.disabled) return;
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = nf.loading;
      el('nfAddrStatus').textContent = nf.loading;
      NT.fetchText.fetchBestcf(F.TOP20_PATH).then(function (text) {
        btn.disabled = false;
        btn.textContent = label;
        onText(text);
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = label;
        el('nfAddrStatus').innerHTML = '<span class="warn">' +
          esc(nf.loadFail) + '</span> ' +
          '<a href="' + esc(F.TOP20_URL) +
          '" target="_blank" rel="noopener">' + esc(nf.openOriginal) + '</a>';
      });
    }

    function loadTop20(btn) {
      fetchTop20(btn, function (text) {
        var parsed = F.parseAddresses(text);
        el('nfAddresses').value = parsed.addresses.join('\n');
        refreshAddrStatus();
      });
    }

    function downloadTop20(btn) {
      fetchTop20(btn, function (text) {
        var d = new Date();
        var stamp = d.getFullYear() +
          String(d.getMonth() + 1).padStart(2, '0') +
          String(d.getDate()).padStart(2, '0');
        ctx.downloadFile('优选域名Top20-' + stamp + '.txt', text);
        refreshAddrStatus();
      });
    }

    function generate() {
      var p = refreshParsed();
      if (!el('nfOriginal').value.trim()) return warn(nf.needOriginal);
      if (!p) return warn(nf.parseFail);
      var parsed = F.parseAddresses(el('nfAddresses').value);
      if (!parsed.addresses.length) return warn(nf.needAddresses);
      var links = F.generate(p, parsed.addresses, {
        prefix: el('nfPrefix').value,
        numbering: el('nfNumbering').checked
      });
      resultText = links.join('\n');
      el('nfResultHead').textContent =
        ctx.fill(nf.resultTitle, links.length);
      var pre = el('nfResult');
      pre.textContent = resultText;
      pre.scrollTop = 0;
      el('nfQrWrap').innerHTML = '';
      el('nfResultWrap').hidden = false;
      setStatus('<span class="ok">' +
        esc(ctx.fill(nf.generated, links.length)) + '</span>');
    }

    function makeQr() {
      var wrap = el('nfQrWrap');
      if (!resultText) return;
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(resultText, 'Byte');
        qr.make();
        var count = qr.getModuleCount();
        var cell = Math.max(3, Math.floor(240 / count));
        var size = count * cell;
        var canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        var c2d = canvas.getContext('2d');
        c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, size, size);
        c2d.fillStyle = '#000000';
        for (var r = 0; r < count; r++) {
          for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) c2d.fillRect(c * cell, r * cell, cell, cell);
          }
        }
        wrap.innerHTML = '';
        wrap.appendChild(canvas);
      } catch (e) {
        wrap.innerHTML = '<span class="warn">' + esc(nf.qrTooLong) + '</span>';
      }
    }

    function init() {
      el('nfOriginal').addEventListener('input', refreshParsed);
      el('nfAddresses').addEventListener('input', refreshAddrStatus);
      NT.upload.attachToTextarea(el('nfUploadOriginal'), el('nfOriginal'), false);
      NT.upload.attachToTextarea(el('nfUploadAddresses'), el('nfAddresses'), true);
      el('nfLoadTop20').onclick = function () { loadTop20(this); };
      el('nfDownloadTop20').onclick = function () { downloadTop20(this); };
      el('nfGenerate').onclick = generate;
      el('nfCopy').onclick = function () {
        if (resultText) ctx.copyText(resultText, this);
      };
      el('nfDownload').onclick = function () {
        if (resultText) ctx.downloadFile(NT.downloadName.dated('fission-nodes.txt'), resultText);
      };
      el('nfQr').onclick = makeQr;
    }

    return { html: html, init: init };
  };
})();
