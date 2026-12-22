/* Rename dialog with live preview. Original UI; option set follows the
 * user's reference screenshot (keyword / keep original / separator /
 * find & replace / numbering / region from name / region first / flag).
 * No "region by IP": that would send node IPs to an outside service. */
(function () {
  'use strict';
  var NT = window.NT;

  /* open(ctx, names, onConfirm) — names: original names of checked nodes.
   * onConfirm(newNames) fires only when the user confirms. */
  function open(ctx, names, onConfirm) {
    var t = ctx.t, r = t.rename, esc = ctx.esc;
    close();

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'renameOverlay';
    overlay.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(r.title) + '">' +
        '<div class="modal-head"><span>' + esc(r.title) + '</span>' +
          '<span class="modal-preview" id="rnPreview"></span></div>' +
        '<div class="modal-body">' +
          '<p class="muted" style="margin:0 0 10px">' +
            esc(ctx.fill(r.scope, names.length)) + '</p>' +
          '<label class="flabel" for="rnKeyword">' + esc(r.keyword) + '</label>' +
          '<div class="opts" style="margin-top:0">' +
            '<input type="text" id="rnKeyword" placeholder="' + esc(r.keywordPh) +
              '" style="flex:1;min-width:180px">' +
            '<label><input type="checkbox" id="rnKeep"> ' + esc(r.keepOriginal) + '</label>' +
          '</div>' +
          '<label class="flabel" for="rnSep">' + esc(r.separator) + '</label>' +
          '<input type="text" id="rnSep" value="_" maxlength="4" style="width:90px">' +
          '<label class="flabel">' + esc(r.findReplace) + '</label>' +
          '<div class="opts" style="margin-top:0">' +
            '<input type="text" id="rnFind" placeholder="' + esc(r.find) + '" style="flex:1;min-width:130px">' +
            '<input type="text" id="rnReplace" placeholder="' + esc(r.replace) + '" style="flex:1;min-width:130px">' +
          '</div>' +
          '<div class="opts" style="margin-top:16px">' +
            '<label><input type="checkbox" id="rnSubscript" checked> ' + esc(r.subscript) + '</label>' +
            '<label><input type="checkbox" id="rnRegion"> ' + esc(r.regionByName) + '</label>' +
            '<label><input type="checkbox" id="rnRegionFirst" disabled> ' + esc(r.regionFirst) + '</label>' +
            '<label><input type="checkbox" id="rnFlag"> ' + esc(r.flag) + '</label>' +
          '</div>' +
        '</div>' +
        '<div class="modal-foot">' +
          '<button class="btn" id="rnConfirm">' + esc(r.confirm) + '</button>' +
          '<button class="btn-ghost" id="rnCancel">' + esc(r.cancel) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    function $(id) { return document.getElementById(id); }
    function opts() {
      return {
        keyword: $('rnKeyword').value,
        keepOriginal: $('rnKeep').checked,
        separator: $('rnSep').value,
        find: $('rnFind').value,
        replace: $('rnReplace').value,
        subscript: $('rnSubscript').checked,
        regionByName: $('rnRegion').checked,
        regionFirst: $('rnRegionFirst').checked,
        flag: $('rnFlag').checked,
        lang: ctx.lang
      };
    }
    function refresh() {
      $('rnRegionFirst').disabled = !$('rnRegion').checked;
      var first = names.length ? NT.rename.renameOne(names[0], 0, opts()) : '';
      $('rnPreview').textContent = r.preview + (ctx.lang === 'en' ? ': ' : '：') + first;
    }
    ['rnKeyword', 'rnKeep', 'rnSep', 'rnFind', 'rnReplace',
     'rnSubscript', 'rnRegion', 'rnRegionFirst', 'rnFlag'].forEach(function (id) {
      $(id).addEventListener('input', refresh);
      $(id).addEventListener('change', refresh);
    });
    refresh();
    $('rnKeyword').focus();

    $('rnCancel').onclick = close;
    overlay.addEventListener('mousedown', function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', escClose);
    $('rnConfirm').onclick = function () {
      var result = NT.rename.renameNames(names, opts());
      close();
      onConfirm(result);
    };
  }

  function escClose(e) { if (e.key === 'Escape') close(); }
  function close() {
    var el = document.getElementById('renameOverlay');
    if (el) el.remove();
    document.removeEventListener('keydown', escClose);
  }

  NT.renameDialog = { open: open, close: close };
})();
