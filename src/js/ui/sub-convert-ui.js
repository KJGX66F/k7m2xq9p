/* UI for Subscription Converter: assembles a subconverter-style link
 * locally. The chosen backend will see the subscription URL when a
 * client fetches the link, so the privacy warning sits up top. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};
  var LS_KEY = 'subConvertCustomBackend';

  NT.ui['sub-convert'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc;
    var info = t.tools['sub-convert'], sc = t.subConvert;
    var SC = NT.subConvert;
    var resultText = '';

    function options(list, labels, selected) {
      return list.map(function (item) {
        var value = typeof item === 'string' ? item : item.key;
        return '<option value="' + esc(value) + '"' +
          (value === selected ? ' selected' : '') + '>' +
          esc(labels[value] || value) + '</option>';
      }).join('');
    }

    function configOptions() {
      var groups = SC.CONFIG_GROUPS.map(function (g) {
        return '<optgroup label="' + esc(sc.configGroups[g.key] || g.key) + '">' +
          options(g.configs, sc.configs, 'default') + '</optgroup>';
      }).join('');
      return groups + '<optgroup label="' + esc(sc.configGroups.custom) + '">' +
        '<option value="custom">' + esc(sc.configCustom) + '</option></optgroup>';
    }

    var html = '<div class="panel nf-tool"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' +
      '<p class="warn-box">' + esc(sc.privacy) + '</p>' +

      '<label class="flabel" for="scUrls">' + esc(sc.urlsLabel) + '</label>' +
      '<textarea id="scUrls" class="nf-input" spellcheck="false" ' +
        'placeholder="' + esc(sc.urlsPh) + '"></textarea>' +

      '<label class="flabel" for="scTarget">' + esc(sc.targetLabel) + '</label>' +
      '<select id="scTarget" class="cf-select">' +
        options(SC.TARGETS, sc.targets, 'clash') + '</select>' +

      '<label class="flabel" for="scBackend">' + esc(sc.backendLabel) + '</label>' +
      '<select id="scBackend" class="cf-select">' +
        options(SC.BACKENDS, sc.backends, 'feiyang') +
        '<option value="custom">' + esc(sc.backendCustom) + '</option></select>' +
      '<p id="scBackendNote" class="backend-note"></p>' +
      '<div id="scCustomWrap" hidden>' +
        '<input type="text" id="scCustom" spellcheck="false" ' +
          'placeholder="https://your-backend.example.com">' +
        '<p class="muted nf-note">' + esc(sc.customNote) + '</p></div>' +

      '<label class="flabel" for="scConfig">' + esc(sc.configLabel) + '</label>' +
      '<select id="scConfig" class="cf-select">' + configOptions() + '</select>' +
      '<p id="scConfigNote" class="backend-note"></p>' +
      '<div id="scConfigCustomWrap" hidden>' +
        '<input type="text" id="scConfigCustom" spellcheck="false" ' +
          'placeholder="https://example.com/config.ini"></div>' +

      '<details class="sc-adv"><summary>' + esc(sc.advanced) + '</summary>' +
        '<div class="row nf-row">' +
          ['emoji', 'sort', 'udp', 'scv'].map(function (k) {
            return '<label class="sc-check"><input type="checkbox" id="sc_' + k +
              '"> ' + esc(sc[k]) + '</label>';
          }).join('') +
        '</div>' +
        ['include', 'exclude', 'rename', 'filename'].map(function (k) {
          return '<label class="flabel" for="sc_' + k + '">' + esc(sc[k]) +
            '</label><input type="text" id="sc_' + k + '" spellcheck="false" ' +
            'placeholder="' + esc(sc[k + 'Ph'] || '') + '">';
        }).join('') +
      '</details>' +

      '<div class="row nf-row">' +
        '<button class="btn" id="scGenerate">' + esc(sc.generateBtn) + '</button>' +
        '<span class="status" id="scStatus"></span></div>' +

      '<div id="scResultWrap" hidden>' +
        '<label class="flabel" for="scResult">' + esc(sc.resultLabel) + '</label>' +
        '<textarea id="scResult" class="out" readonly spellcheck="false"></textarea>' +
        '<div class="row nf-row">' +
          '<button class="btn-ghost btn-small" id="scCopy">' +
            esc(t.common.copy) + '</button>' +
          '<button class="btn-ghost btn-small" id="scQr">' +
            esc(sc.makeQr) + '</button></div>' +
        '<div id="scQrWrap"></div>' +
        '<p class="muted nf-note">' + esc(sc.shortNote) + '</p></div>' +

      '<p class="terms-line">' + esc(t.terms.text) + '</p></div>' +
      ctx.faqHtml('sub-convert');

    function el(id) { return document.getElementById(id); }

    function backendUrl() {
      var v = el('scBackend').value;
      if (v === 'custom') return el('scCustom').value;
      var found = SC.BACKENDS.filter(function (b) { return b.key === v; })[0];
      return found ? found.url : '';
    }
    function configUrl() {
      var v = el('scConfig').value;
      if (v === 'custom') return el('scConfigCustom').value.trim();
      var found = SC.CONFIGS.filter(function (c) { return c.key === v; })[0];
      return found ? found.url : '';
    }

    function generate() {
      var status = el('scStatus');
      if (!SC.mergeUrls(el('scUrls').value)) {
        status.innerHTML = '<span class="warn">' + esc(sc.needUrl) + '</span>';
        return;
      }
      if (el('scBackend').value === 'custom') {
        try { localStorage.setItem(LS_KEY, el('scCustom').value.trim()); } catch (e) {}
      }
      resultText = SC.buildLink({
        backend: backendUrl(), target: el('scTarget').value,
        urlsText: el('scUrls').value, config: configUrl(),
        emoji: el('sc_emoji').checked, sort: el('sc_sort').checked,
        udp: el('sc_udp').checked, scv: el('sc_scv').checked,
        include: el('sc_include').value, exclude: el('sc_exclude').value,
        rename: el('sc_rename').value, filename: el('sc_filename').value
      });
      if (!resultText) {
        status.innerHTML = '<span class="warn">' + esc(sc.needBackend) + '</span>';
        return;
      }
      el('scResult').value = resultText;
      el('scQrWrap').innerHTML = '';
      el('scResultWrap').hidden = false;
      status.innerHTML = '<span class="ok">' + esc(sc.generated) + '</span>';
    }

    function makeQr() {
      var wrap = el('scQrWrap');
      if (!resultText) return;
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(resultText, 'Byte'); qr.make();
        var count = qr.getModuleCount();
        var cell = Math.max(3, Math.floor(240 / count));
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = count * cell;
        var c2d = canvas.getContext('2d');
        c2d.fillStyle = '#ffffff'; c2d.fillRect(0, 0, canvas.width, canvas.height);
        c2d.fillStyle = '#000000';
        for (var r = 0; r < count; r++)
          for (var c = 0; c < count; c++)
            if (qr.isDark(r, c)) c2d.fillRect(c * cell, r * cell, cell, cell);
        wrap.innerHTML = ''; wrap.appendChild(canvas);
      } catch (e) {
        wrap.innerHTML = '<span class="warn">' + esc(sc.qrTooLong) + '</span>';
      }
    }

    function init() {
      try {
        var saved = localStorage.getItem(LS_KEY);
        if (saved) el('scCustom').value = saved;
      } catch (e) {}
      function syncBackendNote() {
        var v = el('scBackend').value;
        var note = el('scBackendNote');
        note.textContent = (sc.backendNotes && sc.backendNotes[v]) || '';
        var found = SC.BACKENDS.filter(function (b) { return b.key === v; })[0];
        note.className = 'backend-note' + (found && found.warn ? ' warn-box backend-note-warn' : '');
        el('scCustomWrap').hidden = v !== 'custom';
      }
      el('scBackend').onchange = syncBackendNote;
      syncBackendNote();
      function syncConfigNote() {
        var v = el('scConfig').value;
        el('scConfigNote').textContent =
          (sc.configNotes && sc.configNotes[v]) || '';
        el('scConfigCustomWrap').hidden = v !== 'custom';
      }
      el('scConfig').onchange = syncConfigNote;
      syncConfigNote();
      el('scGenerate').onclick = generate;
      el('scCopy').onclick = function () {
        if (resultText) ctx.copyText(resultText, this);
      };
      el('scQr').onclick = makeQr;
    }

    return { html: html, init: init };
  };
})();
