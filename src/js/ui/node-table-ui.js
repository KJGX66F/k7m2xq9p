/* Node tools page: import nodes into a table and manage them there.
 * Original UI. Import accepts links / base64 subscription / Clash YAML,
 * via paste, file upload or drag-and-drop; everything stays local. */
(function () {
  'use strict';
  var NT = window.NT;
  NT.ui = NT.ui || {};

  NT.ui['node-tools'] = function (ctx) {
    var t = ctx.t, nt = t.nodeTable, esc = ctx.esc, $ = ctx.$;
    var info = t.tools['node-tools'];

    var regionOpts = '<option value="">' + esc(t.nodeTools.allRegions) + '</option>' +
      NT.regions.REGIONS.map(function (r) {
        return '<option value="' + r.code + '">' + r.flag + ' ' +
          esc(ctx.lang === 'en' ? r.en : r.zh) + '</option>';
      }).join('');

    var html = '<div class="panel"><h1>' + esc(info.name) + '</h1>' +
      '<p class="desc">' + esc(info.desc) + ' ' + esc(t.localNote) + '</p>' + ctx.stepsHtml() +
      '<label class="flabel" for="ntImport">' + esc(nt.importLabel) + '</label>' +
      '<textarea id="ntImport" placeholder="' + esc(nt.importPh) + '" spellcheck="false" style="min-height:110px"></textarea>' +
      '<div class="row">' +
        '<button class="btn" id="ntImportBtn">' + esc(nt.importBtn) + '</button>' +
        '<button class="btn-ghost" id="ntUpload">' + esc(nt.uploadFile) + '</button>' +
        '<button class="btn-ghost" id="ntSample">' + esc(t.common.sample) + '</button>' +
        '<span class="muted" style="font-size:13px">' + esc(nt.dropHint) + '</span>' +
      '</div>' +
      '<div class="status" id="status"></div>' +

      '<div class="nt-toolbar" id="ntToolbar">' +
        '<button class="btn-ghost btn-small" id="ntSelectAll">' + esc(nt.selectAll) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntCopySel" disabled>' + esc(nt.copySelected) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntRename" disabled>' + esc(nt.renameBtn) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntDownloadAll">' + esc(nt.downloadAll) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntDedup">' + esc(nt.dedupBtn) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntClear">' + esc(nt.clearAll) + '</button>' +
        '<span class="muted" id="ntSelInfo" style="font-size:13.5px"></span>' +
      '</div>' +

      '<div class="nt-filters">' +
        '<input type="text" id="ntSearch" placeholder="' + esc(nt.searchPh) + '" style="flex:1;min-width:170px">' +
        '<select id="ntRegion">' + regionOpts + '</select>' +
        '<span class="opts" style="margin-top:0">' +
          ['vmess', 'vless', 'trojan', 'ss'].map(function (p) {
            return '<label><input type="checkbox" name="ntProto" value="' + p + '"> ' + p + '</label>';
          }).join('') +
        '</span>' +
        '<label class="muted" style="font-size:13.5px">' + esc(t.nodeTools.dedup) +
          ' <select id="ntDedupMode">' +
            '<option value="server" selected>' + esc(t.nodeTools.dedupServer) + '</option>' +
            '<option value="exact">' + esc(t.nodeTools.dedupExact) + '</option>' +
          '</select></label>' +
        '<label class="muted" style="font-size:13.5px">' + esc(nt.sortBy) +
          ' <select id="ntSort">' +
            '<option value="orig">' + esc(nt.sortOrig) + '</option>' +
            '<option value="name">' + esc(nt.sortName) + '</option>' +
            '<option value="type">' + esc(nt.sortType) + '</option>' +
            '<option value="server">' + esc(nt.sortServer) + '</option>' +
          '</select></label>' +
      '</div>' +

      '<div class="nt-table-wrap"><table class="nt-table">' +
        '<thead><tr>' +
          '<th class="nt-check"><input type="checkbox" id="ntCheckAll" aria-label="select all"></th>' +
          '<th>' + esc(nt.colName) + '</th><th>' + esc(nt.colServer) + '</th>' +
          '<th>' + esc(nt.colPort) + '</th><th>' + esc(nt.colType) + '</th>' +
          '<th>' + esc(nt.colAction) + '</th>' +
        '</tr></thead><tbody id="ntBody"></tbody>' +
      '</table></div>' +

      '<div class="nt-pager">' +
        '<label class="muted" style="font-size:13.5px">' + esc(nt.perPage) +
          ' <select id="ntPerPage"><option>10</option><option>20</option><option>50</option><option value="all">' + esc(nt.perAll) + '</option></select></label>' +
        '<span class="muted" id="ntPageInfo" style="font-size:13.5px"></span>' +
        '<button class="btn-ghost btn-small" id="ntPrev">' + esc(nt.prev) + '</button>' +
        '<button class="btn-ghost btn-small" id="ntNext">' + esc(nt.next) + '</button>' +
      '</div>' +
      '</div>' + ctx.adSlotHtml() + ctx.faqHtml('node-tools');

    function init() {
      var items = [];   // { id, proxy, checked }
      var seq = 0, page = 1;

      function filtered() {
        var q = $('ntSearch').value.trim().toLowerCase();
        var region = $('ntRegion').value;
        var protos = Array.prototype.map.call(
          document.querySelectorAll('input[name="ntProto"]:checked'),
          function (el) { return el.value; });
        var list = items.filter(function (it) {
          var p = it.proxy;
          if (protos.length && protos.indexOf(p.type) === -1) return false;
          if (region) {
            var r = NT.regions.detect(p.name);
            if (!r || r.code !== region) return false;
          }
          if (q) {
            var hay = (p.name + ' ' + p.server + ' ' + p.type).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });
        var sort = $('ntSort').value;
        if (sort !== 'orig') {
          var key = sort === 'name' ? 'name' : sort === 'type' ? 'type' : 'server';
          list = list.slice().sort(function (a, b) {
            return String(a.proxy[key]).localeCompare(String(b.proxy[key]),
              undefined, { numeric: true });
          });
        }
        return list;
      }

      function checkedItems() { return items.filter(function (it) { return it.checked; }); }

      function render() {
        var list = filtered();
        var per = $('ntPerPage').value === 'all' ? Math.max(list.length, 1) : (parseInt($('ntPerPage').value, 10) || 10);
        var pages = Math.max(1, Math.ceil(list.length / per));
        if (page > pages) page = pages;
        var start = (page - 1) * per;
        var rows = list.slice(start, start + per);

        $('ntBody').innerHTML = rows.length ? rows.map(function (it) {
          var p = it.proxy;
          return '<tr data-id="' + it.id + '">' +
            '<td class="nt-check"><input type="checkbox" class="nt-row-check"' +
              (it.checked ? ' checked' : '') + '></td>' +
            '<td class="nt-name" title="' + esc(nt.editName) + '">' + esc(p.name) + '</td>' +
            '<td class="nt-server">' + esc(p.server) + '</td>' +
            '<td>' + esc(p.port) + '</td>' +
            '<td><span class="badge" style="margin-left:0">' + esc(p.type) + '</span></td>' +
            '<td class="nt-actions">' +
              '<button class="btn-ghost btn-small" data-act="view">' + esc(nt.view) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="copy">' + esc(nt.copy) + '</button>' +
              '<button class="btn-ghost btn-small" data-act="del">' + esc(nt.del) + '</button>' +
            '</td></tr>';
        }).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:22px">' +
          esc(items.length ? nt.noMatch : nt.emptyTable) + '</td></tr>';

        var infoText = list.length
          ? nt.pageInfo.replace('{a}', start + 1)
              .replace('{b}', Math.min(start + per, list.length))
              .replace('{n}', list.length)
          : ctx.fill(nt.total, 0);
        $('ntPageInfo').textContent = infoText;
        $('ntPrev').disabled = page <= 1;
        $('ntNext').disabled = page >= pages;

        var checked = checkedItems().length;
        $('ntCopySel').disabled = !checked;
        $('ntRename').disabled = !checked;
        $('ntCopySel').title = checked ? '' : nt.needSelect;
        $('ntRename').title = checked ? '' : nt.needSelect;
        $('ntSelInfo').textContent = ctx.fill(nt.total, items.length) +
          (checked ? ' · ' + ctx.fill(nt.selected, checked) : ' · ' + nt.needSelect);

        var all = $('ntCheckAll');
        var checkedInView = list.filter(function (it) { return it.checked; }).length;
        all.checked = list.length > 0 && checkedInView === list.length;
        all.indeterminate = checkedInView > 0 && checkedInView < list.length;

        bindRows();
      }

      function byId(id) {
        return items.filter(function (it) { return it.id === Number(id); })[0];
      }

      function bindRows() {
        Array.prototype.forEach.call($('ntBody').querySelectorAll('tr[data-id]'), function (tr) {
          var it = byId(tr.getAttribute('data-id'));
          if (!it) return;
          tr.querySelector('.nt-row-check').onchange = function () {
            it.checked = this.checked; render();
          };
          tr.querySelector('.nt-name').onclick = function () { editName(it, this); };
          Array.prototype.forEach.call(tr.querySelectorAll('[data-act]'), function (btn) {
            btn.onclick = function () { rowAction(btn.getAttribute('data-act'), it, btn); };
          });
        });
      }

      function editName(it, cell) {
        if (cell.querySelector('input')) return;
        var input = document.createElement('input');
        input.type = 'text'; input.value = it.proxy.name; input.className = 'nt-name-input';
        cell.textContent = ''; cell.appendChild(input);
        input.focus(); input.select();
        var done = false;
        function commit(save) {
          if (done) return; done = true;
          if (save && input.value.trim()) it.proxy.name = input.value.trim();
          render();
        }
        input.onkeydown = function (e) {
          if (e.key === 'Enter') commit(true);
          else if (e.key === 'Escape') commit(false);
        };
        input.onblur = function () { commit(true); };
        input.onclick = function (e) { e.stopPropagation(); };
      }

      function linkOf(it) {
        try { return NT.parsers.toLink(it.proxy); } catch (e) { return ''; }
      }

      function rowAction(act, it, btn) {
        if (act === 'del') {
          items = items.filter(function (x) { return x !== it; });
          render(); return;
        }
        var link = linkOf(it);
        if (act === 'copy') { ctx.copyText(link, btn); return; }
        if (act === 'view') showTextModal(nt.viewTitle + ' · ' + it.proxy.name, link, NT.downloadName.nodesFileName([it.proxy.name]));
      }

      function showTextModal(title, text, downloadName, extraHtml, onExtra) {
        closeModal();
        var overlay = document.createElement('div');
        overlay.className = 'modal-overlay'; overlay.id = 'ntModal';
        overlay.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
          '<div class="modal-head"><span>' + esc(title) + '</span></div>' +
          '<div class="modal-body">' + (extraHtml || '') +
            '<textarea id="ntModalText" class="out" readonly spellcheck="false" style="min-height:180px"></textarea>' +
          '</div>' +
          '<div class="modal-foot">' +
            '<button class="btn" id="ntModalCopy">' + esc(t.common.copy) + '</button>' +
            '<button class="btn-ghost" id="ntModalDownload">' + esc(t.common.download) + '</button>' +
            '<button class="btn-ghost" id="ntModalClose">' + esc(nt.close) + '</button>' +
          '</div></div>';
        document.body.appendChild(overlay);
        $('ntModalText').value = text;
        $('ntModalCopy').onclick = function () { ctx.copyText($('ntModalText').value, this); };
        $('ntModalDownload').onclick = function () {
          ctx.downloadFile(downloadName, $('ntModalText').value);
        };
        $('ntModalClose').onclick = closeModal;
        overlay.addEventListener('mousedown', function (e) {
          if (e.target === overlay) closeModal();
        });
        if (onExtra) onExtra();
      }
      function closeModal() {
        var el = $('ntModal'); if (el) el.remove();
      }

      function importText(text) {
        var r = NT.nodeImport.parseImport(text);
        if (!r.proxies.length) {
          ctx.setStatus('<span class="warn">' + esc(t.common.noResult) + '</span>');
          return;
        }
        r.proxies.forEach(function (p) {
          items.push({ id: ++seq, proxy: p, checked: false });
        });
        page = 1; render();
        var msg = '<span class="ok">' + esc(ctx.fill(nt.imported, r.proxies.length)) + '</span>';
        if (r.errors.length) {
          msg += ' · <span class="warn">' + esc(ctx.fill(t.common.errors, r.errors.length)) + '</span>';
        }
        ctx.setStatus(msg);
      }

      $('ntImportBtn').onclick = function () {
        importText($('ntImport').value);
        $('ntImport').value = '';
      };
      $('ntSample').onclick = function () {
        $('ntImport').value = ctx.sampleNodes + '\n' + ctx.sampleNodes.split('\n')[1];
      };
      NT.upload.attachButton($('ntUpload'), function (text) { importText(text); });
      NT.upload.attachDrop($('ntImport'), function (text) { importText(text); });

      ['ntSearch', 'ntRegion', 'ntSort'].forEach(function (id) {
        $(id).addEventListener('input', function () { page = 1; render(); });
        $(id).addEventListener('change', function () { page = 1; render(); });
      });
      Array.prototype.forEach.call(document.querySelectorAll('input[name="ntProto"]'), function (el) {
        el.addEventListener('change', function () { page = 1; render(); });
      });
      $('ntPerPage').onchange = function () { page = 1; render(); };
      $('ntPrev').onclick = function () { if (page > 1) { page--; render(); } };
      $('ntNext').onclick = function () { page++; render(); };
      $('ntSelectAll').onclick = function () {
        var list = filtered();
        var on = !list.every(function (it) { return it.checked; });
        list.forEach(function (it) { it.checked = on; });
        render();
      };
      $('ntCheckAll').onchange = function () {
        var on = this.checked;
        filtered().forEach(function (it) { it.checked = on; });
        render();
      };

      $('ntCopySel').onclick = function () {
        var sel = checkedItems();
        if (!sel.length) { ctx.setStatus('<span class="warn">' + esc(nt.needSelect) + '</span>'); return; }
        var links = sel.map(linkOf).filter(Boolean);
        ctx.copyText(links.join('\n'), this);
        ctx.setStatus('<span class="ok">' + esc(ctx.fill(nt.copiedN, links.length)) + '</span>');
      };
      $('ntRename').onclick = function () {
        var sel = checkedItems();
        if (!sel.length) { ctx.setStatus('<span class="warn">' + esc(nt.needSelect) + '</span>'); return; }
        NT.renameDialog.open(ctx, sel.map(function (it) { return it.proxy.name; }),
          function (newNames) {
            sel.forEach(function (it, i) { it.proxy.name = newNames[i]; });
            render();
          });
      };
      $('ntDownloadAll').onclick = function () {
        if (!items.length) { ctx.setStatus('<span class="warn">' + esc(nt.emptyTable) + '</span>'); return; }
        var links = items.map(linkOf).filter(Boolean);
        ctx.downloadFile(NT.downloadName.nodesFileName(items.map(function (it) { return it.proxy.name; })), links.join('\n'));
      };
      $('ntDedup').onclick = function () {
        var mode = $('ntDedupMode').value;
        var before = items.length;
        var kept = NT.tools.dedupProxies(items.map(function (it) { return it.proxy; }), mode).proxies;
        var keptSet = new Set(kept);
        items = items.filter(function (it) { return keptSet.has(it.proxy); });
        page = 1; render();
        ctx.setStatus('<span class="ok">' +
          esc(ctx.fill(nt.dedupDone, before - items.length)) + '</span>');
      };
      $('ntClear').onclick = function () {
        if (!items.length) return;
        if (!window.confirm(nt.confirmClear)) return;
        items = []; page = 1; render();
        ctx.setStatus('<span class="ok">' + esc(nt.cleared) + '</span>');
      };

      render();
    }

    return { html: html, init: init };
  };
})();
