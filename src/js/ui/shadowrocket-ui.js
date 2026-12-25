/* UI for Shadowrocket config: recommended rule configs with one-tap
 * import (pure rules, bring your own nodes in the app) on top, and a
 * generator that bakes the user's nodes into a .conf below.
 * One compact screen; generation is fully local. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['shadowrocket'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc;
    var info = t.tools['shadowrocket'], sr = t.shadowrocket;
    var SR = NT.shadowrocket;
    var resultText = '';

    function configCard(cfg) {
      var c = sr.configs[cfg.key];
      var tags = c.tags.map(function (tag) {
        return '<span class="sr-tag">' + esc(tag) + '</span>';
      }).join('');
      return '<div class="sr-card">' +
        '<div class="sr-card-head"><b>' + esc(c.name) + '</b>' + tags + '</div>' +
        '<p class="sr-desc">' + esc(c.desc) + '</p>' +
        '<p class="sr-fit">' + esc(c.fit) + '</p>' +
        '<div class="row nf-row">' +
          '<a class="btn btn-small sr-import" href="' +
            esc(SR.importUrl(cfg.url)) + '">' + esc(sr.importBtn) + '</a>' +
          '<button class="btn-ghost btn-small sr-copy" data-url="' +
            esc(cfg.url) + '">' + esc(sr.copyLink) + '</button>' +
          '<a class="btn-ghost btn-small cf-link" target="_blank" ' +
            'rel="noopener" href="' + esc(cfg.repo) + '">' +
            esc(sr.viewRepo) + '</a>' +
        '</div></div>';
    }

    var html = '<div class="panel nf-tool sr-tool"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' +

      '<h2 class="sr-head">' + esc(sr.recommendedHead) + '</h2>' +
      '<p class="muted nf-note">' + esc(sr.recommendedNote) + '</p>' +
      '<div class="sr-grid">' +
        SR.RECOMMENDED.map(configCard).join('') +
      '</div>' +
      '<p class="muted nf-note">' + esc(sr.importHint) + '</p>' +

      '<h2 class="sr-head">' + esc(sr.generateHead) + '</h2>' +
      '<p class="muted nf-note">' + esc(sr.generateNote) + '</p>' +
      '<label class="flabel" for="srNodes">' + esc(sr.nodesLabel) + '</label>' +
      '<textarea id="srNodes" class="nf-input sr-input" spellcheck="false" ' +
        'placeholder="' + esc(sr.nodesPh) + '"></textarea>' +
      '<div class="row nf-row">' +
        '<button class="btn-ghost btn-small" id="srUpload">' +
          esc(t.common.upload) + '</button>' +
        '<button class="btn" id="srGenerate">' + esc(sr.generateBtn) + '</button>' +
        '<span class="status nf-parsed" id="srStatus"></span>' +
      '</div>' +

      '<div id="srResultWrap" hidden>' +
        '<div class="nf-result-head" id="srResultHead"></div>' +
        '<pre class="cf-pre nf-result sr-result" id="srResult"></pre>' +
        '<div class="row nf-row">' +
          '<button class="btn-ghost btn-small" id="srCopy">' +
            esc(sr.copyConf) + '</button>' +
          '<button class="btn-ghost btn-small" id="srDownload">' +
            esc(t.common.download) + ' .conf</button>' +
        '</div>' +
      '</div>' +
      '<p class="terms-line">' + esc(t.terms.text) + '</p></div>' +
      ctx.adSlotHtml() + ctx.faqHtml('shadowrocket');

    function el(id) { return document.getElementById(id); }

    function generate() {
      var raw = el('srNodes').value.trim();
      var status = el('srStatus');
      if (!raw) {
        status.innerHTML = '<span class="warn">' + esc(sr.needNodes) + '</span>';
        return;
      }
      var built = SR.generateFromText(raw);
      if (!built.count) {
        status.innerHTML = '<span class="warn">' + esc(sr.parseFail) + '</span>';
        el('srResultWrap').hidden = true;
        return;
      }
      resultText = built.conf;
      el('srResultHead').innerHTML =
        '<span class="nf-count-badge">' +
        esc(ctx.fill(sr.nodeCount, built.count)) + '</span>' +
        (built.errors.length
          ? ' <span class="nf-dropped">' +
            esc(ctx.fill(sr.skipped, built.errors.length)) + '</span>'
          : '');
      var pre = el('srResult');
      pre.textContent = resultText;
      pre.scrollTop = 0;
      el('srResultWrap').hidden = false;
      status.innerHTML = '<span class="ok">' +
        esc(ctx.fill(sr.generated, built.count)) + '</span>';
    }

    function init() {
      NT.upload.attachToTextarea(el('srUpload'), el('srNodes'), false);
      el('srGenerate').onclick = generate;
      el('srCopy').onclick = function () {
        if (resultText) ctx.copyText(resultText, this);
      };
      el('srDownload').onclick = function () {
        if (resultText) ctx.downloadFile(NT.downloadName.dated('shadowrocket.conf'), resultText);
      };
      Array.prototype.forEach.call(
        document.querySelectorAll('.sr-copy'), function (btn) {
          btn.onclick = function () {
            ctx.copyText(btn.getAttribute('data-url'), btn);
          };
        });
    }

    return { html: html, init: init };
  };
})();
