/* UI for the local subscription manager.
 * Data lives in localStorage only; conversions reuse existing tool logic. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};
  var KEY = 'nt-subscriptions';

  function load() {
    try {
      var list = JSON.parse(localStorage.getItem(KEY)) || [];
      return list.map(NT.subManager.normalize).filter(Boolean);
    } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  NT.ui['subscription-manager'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc, sm = t.subManager;
    var info = t.tools['subscription-manager'];
    var html = '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + '</p>' +
      '<p><span class="local-note">' + esc(sm.localOnly) + '</span></p>' + ctx.stepsHtml() +
      '<label class="flabel" for="subName">' + esc(sm.nameLabel) + '</label>' +
      '<input type="text" id="subName" placeholder="' + esc(sm.namePh) + '" style="width:100%">' +
      '<label class="flabel" for="input">' + esc(info.inputLabel) + '</label>' +
      '<textarea id="input" placeholder="' + esc(info.placeholder) + '" spellcheck="false"></textarea>' +
      '<div class="row"><button class="btn" id="run">' + esc(sm.save) + '</button>' +
      '<button class="btn-ghost" id="upload">' + esc(t.common.upload) + '</button>' +
      '<button class="btn-ghost" id="sample">' + esc(t.common.sample) + '</button>' +
      '<button class="btn-ghost" id="clear">' + esc(t.common.clear) + '</button></div>' +
      '<div class="status" id="status"></div>' +
      '<label class="flabel">' + esc(sm.savedList) + '</label><div id="subList" class="saved-list"></div>' +
      '<label class="flabel" for="output">' + esc(info.outputLabel) + '</label>' +
      '<textarea id="output" class="out" readonly spellcheck="false"></textarea>' +
      '<div class="qr-wrap" id="qrWrap"></div>' +
      '<div class="row"><button class="btn-ghost" id="copy">' + esc(t.common.copy) + '</button>' +
      '<button class="btn-ghost" id="download">' + esc(t.common.download) + '</button></div>' +
      '<fieldset><legend>' + esc(sm.exportBackup) + ' / ' + esc(sm.importBackup) + '</legend>' +
      '<div class="row"><button class="btn-ghost" id="exportBtn">' + esc(sm.exportBackup) + '</button></div>' +
      '<label class="flabel" for="importText">' + esc(sm.importBackup) + '</label>' +
      '<textarea id="importText" placeholder="' + esc(sm.importPh) + '" spellcheck="false" style="min-height:90px"></textarea>' +
      '<div class="row"><button class="btn-ghost" id="importUpload">' + esc(t.common.upload) + '</button>' +
      '<button class="btn-ghost" id="importBtn">' + esc(sm.importBackup) + '</button></div></fieldset>' +
      '</div>' + ctx.adSlotHtml() + ctx.faqHtml('subscription-manager');
    return {
      html: html,
      init: function () {
        var $ = ctx.$, editingId = '';
        function renderList() {
          var list = load();
          $('subList').innerHTML = list.length ? list.map(function (x) {
            var when = x.updatedAt ? new Date(x.updatedAt).toLocaleDateString() : '';
            return '<div class="saved-item"><span class="saved-name">' + esc(x.name) +
              (when ? ' <small class="muted">' + esc(sm.updated) + ' ' + esc(when) + '</small>' : '') + '</span>' +
              '<button class="btn-ghost btn-small" data-act="clash" data-id="' + esc(x.id) + '">' + esc(sm.toClash) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="nodes" data-id="' + esc(x.id) + '">' + esc(sm.toNodes) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="qr" data-id="' + esc(x.id) + '">' + esc(sm.toQr) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="edit" data-id="' + esc(x.id) + '">' + esc(sm.edit) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="del" data-id="' + esc(x.id) + '">' + esc(sm.del) + '</button></div>';
          }).join('') : '<p class="muted">' + esc(sm.empty) + '</p>';
          $('subList').querySelectorAll('[data-act]').forEach(function (b) {
            b.onclick = function () { act(b.getAttribute('data-act'), b.getAttribute('data-id')); };
          });
        }
        function act(kind, id) {
          var item = load().filter(function (x) { return x.id === id; })[0];
          if (!item) return;
          if (kind === 'del') { save(NT.subManager.remove(load(), id)); renderList(); return; }
          if (kind === 'edit') {
            editingId = id; $('subName').value = item.name; $('input').value = item.content;
            window.scrollTo(0, 0); return;
          }
          $('qrWrap').innerHTML = '';
          if (kind === 'qr') {
            try {
              var qr = window.qrcode(0, 'M');
              qr.addData(item.content.trim(), 'Byte'); qr.make();
              var count = qr.getModuleCount(), cell = Math.max(4, Math.floor(320 / count));
              var canvas = document.createElement('canvas');
              canvas.width = count * cell; canvas.height = count * cell;
              var c2 = canvas.getContext('2d');
              c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, canvas.width, canvas.height);
              c2.fillStyle = '#000000';
              for (var r = 0; r < count; r++) for (var c = 0; c < count; c++) {
                if (qr.isDark(r, c)) c2.fillRect(c * cell, r * cell, cell, cell);
              }
              $('qrWrap').appendChild(canvas);
              $('output').value = '';
              ctx.setStatus('<span class="ok">' + esc(item.name) + '</span>');
            } catch (e) {
              ctx.setStatus('<span class="warn">' + esc(t.qr.tooLong) + '</span>');
            }
            return;
          }
          var r = NT.parsers.parseAll(item.content);
          if (!r.proxies.length) {
            $('output').value = '';
            ctx.setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>');
            return;
          }
          if (kind === 'clash') {
            $('output').value = NT.clash.proxiesToClashYaml(r.proxies);
          } else {
            $('output').value = NT.tools.proxiesToLinks(r.proxies).links.join('\n');
          }
          ctx.setStatus(ctx.statusLine(r.proxies.length, 0, r.errors.length));
        }
        renderList();
        if (NT.upload) {
          NT.upload.attachToTextarea($('upload'), $('input'), true);
          NT.upload.attachToTextarea($('importUpload'), $('importText'), false);
        }
        $('run').onclick = function () {
          var name = $('subName').value.trim();
          var content = $('input').value;
          if (!name || !content.trim()) {
            ctx.setStatus('<span class="warn">' + esc(t.common.empty) + '</span>');
            return;
          }
          var res = NT.subManager.upsert(load(),
            { id: editingId, name: name, content: content }, Date.now(), Math.random());
          if (!res.item) {
            ctx.setStatus('<span class="warn">' + esc(t.common.empty) + '</span>');
            return;
          }
          save(res.list); editingId = ''; renderList();
          ctx.setStatus('<span class="ok">' + esc(sm.savedMsg) + '</span>');
        };
        $('sample').onclick = function () {
          $('subName').value = ctx.lang === 'en' ? 'Sample subscription' : '示例订阅';
          $('input').value = ctx.sampleNodes;
        };
        $('clear').onclick = function () {
          editingId = ''; $('subName').value = ''; $('input').value = '';
          $('output').value = ''; $('qrWrap').innerHTML = ''; ctx.setStatus('');
        };
        $('copy').onclick = function () { ctx.copyText($('output').value, this); };
        $('download').onclick = function () {
          if ($('output').value) ctx.downloadFile(NT.downloadName.dated('subscription-result.txt'), $('output').value);
        };
        $('exportBtn').onclick = function () {
          ctx.downloadFile(NT.downloadName.dated('subscriptions-backup.json'), NT.subManager.exportBackup(load()));
        };
        $('importBtn').onclick = function () {
          try {
            var items = NT.subManager.importBackup($('importText').value);
            var list = load();
            items.forEach(function (x) {
              list = NT.subManager.upsert(list, { name: x.name, content: x.content },
                Date.now(), Math.random()).list;
            });
            save(list); renderList();
            ctx.setStatus('<span class="ok">' + esc(sm.importedMsg) + '</span>');
          } catch (e) {
            ctx.setStatus('<span class="warn">' + esc(sm.importFail) + '</span>');
          }
        };
      }
    };
  };
})();
