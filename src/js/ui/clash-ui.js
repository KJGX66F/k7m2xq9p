/* UI for Clash tools + custom Clash template pages. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['clash-tools'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc, ct = t.clashTools;
    var regions = '<option value="">' + esc(t.nodeTools.allRegions) + '</option>' +
      NT.tools.REGIONS.map(function (r) {
        return '<option value="' + r.code + '">' + esc(ctx.lang === 'en' ? r.en : r.zh) + '</option>';
      }).join('');
    var opts =
      '<fieldset><legend>' + esc(ct.template) + '</legend><div class="opts">' +
      '<label><input type="radio" name="tpl" value="basic" checked> ' + esc(ct.tplBasic) + '</label>' +
      '<label><input type="radio" name="tpl" value="rules"> ' + esc(ct.tplRules) + '</label>' +
      '<label><input type="radio" name="tpl" value="global"> ' + esc(ct.tplGlobal) + '</label></div></fieldset>' +
      '<fieldset><legend>' + esc(ct.rename) + ' / ' + esc(t.nodeTools.region) + '</legend>' +
      '<div class="opts"><label><input type="checkbox" id="ctRename"> ' + esc(ct.rename) + '</label>' +
      '<input type="text" id="ctPrefix" placeholder="' + esc(t.nodeTools.renamePrefix) + '" value="Node" style="width:130px">' +
      '<label><input type="checkbox" id="ctKeepRegion" checked> ' + esc(t.nodeTools.keepRegion) + '</label>' +
      '<select id="ctRegion">' + regions + '</select></div>' +
      '<div class="opts"><input type="text" id="ctKeyword" placeholder="' + esc(ct.keyword) + '">' +
      '<input type="text" id="ctExclude" placeholder="' + esc(ct.excludeKeyword) + '"></div></fieldset>' +
      '<fieldset><legend>' + esc(ct.settings) + '</legend>' +
      '<div class="opts"><label><input type="checkbox" id="ctAllowLan"> ' + esc(ct.allowLan) + '</label>' +
      '<label><input type="checkbox" id="ctTun"> ' + esc(ct.tun) + '</label></div>' +
      '<div class="opts"><label>' + esc(ct.mixedPort) +
      ' <input type="text" id="ctMixedPort" value="7890" style="width:90px"></label>' +
      '<input type="text" id="ctExt" placeholder="' + esc(ct.extController) + '" style="min-width:260px"></div></fieldset>';
    return {
      html: ctx.toolShell('clash-tools', opts),
      init: function () {
        ctx.wireCommon(ctx.sampleClash, 'clash-config.yaml');
        ctx.$('run').onclick = function () {
          var r = NT.clashTools.reworkClash(ctx.$('input').value, {
            template: document.querySelector('input[name="tpl"]:checked').value,
            rename: ctx.$('ctRename').checked,
            prefix: ctx.$('ctPrefix').value.trim() || 'Node',
            keepRegion: ctx.$('ctKeepRegion').checked,
            region: ctx.$('ctRegion').value,
            keyword: ctx.$('ctKeyword').value.trim(),
            excludeKeyword: ctx.$('ctExclude').value.trim(),
            allowLan: ctx.$('ctAllowLan').checked,
            tun: ctx.$('ctTun').checked,
            mixedPort: parseInt(ctx.$('ctMixedPort').value, 10) || 7890,
            externalController: ctx.$('ctExt').value.trim()
          });
          if (!r.kept) {
            ctx.$('output').value = '';
            ctx.setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>');
            return;
          }
          ctx.$('output').value = r.yaml;
          ctx.setStatus('<span class="ok">' + esc(ctx.fill(ct.kept, r.kept)) + '</span> · ' +
            esc(ctx.fill(t.common.count, r.total)));
        };
      }
    };
  };

  var TPL_KEY = 'nt-clash-templates';
  function loadTemplates() {
    try { return JSON.parse(localStorage.getItem(TPL_KEY)) || []; } catch (e) { return []; }
  }
  function saveTemplates(list) {
    try { localStorage.setItem(TPL_KEY, JSON.stringify(list)); } catch (e) {}
  }

  NT.ui['clash-template'] = function (ctx) {
    var t = ctx.t, esc = ctx.esc, ct = t.clashTemplate;
    var info = t.tools['clash-template'];
    var html = '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + ' ' + esc(t.localNote) + '</p>' + ctx.stepsHtml() +
      '<label class="flabel" for="tplText">' + esc(ct.templateLabel) + '</label>' +
      '<textarea id="tplText" spellcheck="false"></textarea>' +
      '<div class="row"><input type="text" id="tplName" placeholder="' + esc(ct.namePh) + '">' +
      '<button class="btn-ghost" id="tplUpload">' + esc(t.common.upload) + '</button>' +
      '<button class="btn-ghost" id="tplSave">' + esc(ct.save) + '</button>' +
      '<button class="btn-ghost" id="tplReset">' + esc(ct.reset) + '</button></div>' +
      '<label class="flabel">' + esc(ct.saved) + '</label><div id="tplList" class="saved-list"></div>' +
      '<label class="flabel" for="input">' + esc(info.inputLabel) + '</label>' +
      '<textarea id="input" placeholder="' + esc(info.placeholder) + '" spellcheck="false"></textarea>' +
      '<div class="row"><button class="btn" id="run">' + esc(info.action) + '</button>' +
      '<button class="btn-ghost" id="upload">' + esc(t.common.upload) + '</button>' +
      '<button class="btn-ghost" id="sample">' + esc(t.common.sample) + '</button>' +
      '<button class="btn-ghost" id="clear">' + esc(t.common.clear) + '</button></div>' +
      '<div class="status" id="status"></div>' +
      '<label class="flabel" for="output">' + esc(info.outputLabel) + '</label>' +
      '<textarea id="output" class="out" readonly spellcheck="false"></textarea>' +
      '<div class="row"><button class="btn-ghost" id="copy">' + esc(t.common.copy) + '</button>' +
      '<button class="btn-ghost" id="download">' + esc(t.common.download) + '</button></div></div>' +
      ctx.adSlotHtml() + ctx.faqHtml('clash-template');
    return {
      html: html,
      init: function () {
        var $ = ctx.$;
        if (NT.upload) NT.upload.attachToTextarea($('tplUpload'), $('tplText'), false);
        $('tplText').value = NT.clashTemplate.DEFAULT_TEMPLATE;
        function renderList() {
          var list = loadTemplates();
          $('tplList').innerHTML = list.length ? list.map(function (x, i) {
            return '<div class="saved-item"><span>' + esc(x.name) + '</span>' +
              '<button class="btn-ghost btn-small" data-load="' + i + '">' + esc(ct.load) + '</button>' +
              '<button class="btn-ghost btn-small" data-del="' + i + '">' + esc(ct.del) + '</button></div>';
          }).join('') : '<p class="muted">' + esc(ct.noSaved) + '</p>';
          $('tplList').querySelectorAll('[data-load]').forEach(function (b) {
            b.onclick = function () {
              var item = loadTemplates()[Number(b.getAttribute('data-load'))];
              if (item) { $('tplText').value = item.text; $('tplName').value = item.name; }
            };
          });
          $('tplList').querySelectorAll('[data-del]').forEach(function (b) {
            b.onclick = function () {
              var list2 = loadTemplates();
              list2.splice(Number(b.getAttribute('data-del')), 1);
              saveTemplates(list2); renderList();
            };
          });
        }
        renderList();
        $('tplSave').onclick = function () {
          var name = $('tplName').value.trim();
          if (!name) { ctx.setStatus('<span class="warn">' + esc(ct.namePh) + '</span>'); return; }
          var list = loadTemplates().filter(function (x) { return x.name !== name; });
          list.unshift({ name: name, text: $('tplText').value });
          saveTemplates(list); renderList();
          ctx.setStatus('<span class="ok">' + esc(ct.savedMsg) + '</span>');
        };
        $('tplReset').onclick = function () { $('tplText').value = NT.clashTemplate.DEFAULT_TEMPLATE; };
        ctx.wireCommon(ctx.sampleNodes, 'clash-config.yaml');
        $('run').onclick = function () {
          var r = NT.parsers.parseAll($('input').value);
          if (!r.proxies.length) {
            $('output').value = '';
            ctx.setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>');
            return;
          }
          $('output').value = NT.clashTemplate.renderTemplate($('tplText').value, r.proxies);
          ctx.setStatus(ctx.statusLine(r.proxies.length, 0, r.errors.length));
        };
      }
    };
  };
})();
