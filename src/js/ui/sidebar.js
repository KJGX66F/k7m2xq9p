/* Tool-page sidebar: share link, other-tools tag cloud, ad slot.
 * Desktop: sticky right column. Mobile: stacks below the tool.
 * Original implementation; layout idea only. */
(function (root) {
  'use strict';

  /* Canonical public URL of a tool page (what users share). */
  function shareUrl(baseUrl, lang, slug) {
    return String(baseUrl || '').replace(/\/$/, '') +
      (lang === 'en' ? '/en' : '') + '/tools/' + slug + '/';
  }

  /* Tag list in home-page order: in-site tools, then 996 external
   * tools, then the 996 "more tools" entry. Current tool is flagged
   * active instead of being dropped, so the cloud stays stable. */
  function buildTags(opts) {
    var t = opts.t, tags = [];
    var toolBySlug = {}, extByKey = {};
    (opts.tools || []).forEach(function (tool) { toolBySlug[tool.slug] = tool; });
    (opts.extTools || []).forEach(function (tool) { extByKey[tool.key] = tool; });
    (opts.order || []).forEach(function (key) {
      if (key.indexOf('ext:') === 0) {
        var k = key.slice(4);
        if (k === 'more') {
          tags.push({ key: key, name: t.external.name, href: opts.externalHomeUrl,
            external: true, active: false });
        } else if (extByKey[k]) {
          tags.push({ key: key, name: t.externalTools[k].name,
            href: opts.externalToolUrl(extByKey[k].path),
            external: true, active: false });
        }
      } else if (toolBySlug[key]) {
        tags.push({ key: key, name: t.tools[key].name, href: opts.toolUrl(key),
          external: false, active: key === opts.currentSlug });
      }
    });
    return tags;
  }

  function html(ctx, slug) {
    var t = ctx.t, esc = ctx.esc, sb = t.sidebar;
    var link = shareUrl(ctx.CFG.baseUrl, ctx.lang, slug);
    var tags = buildTags({
      t: t, tools: ctx.tools, extTools: ctx.extTools, order: ctx.homeOrder,
      toolUrl: ctx.toolUrl, externalToolUrl: ctx.externalToolUrl,
      externalHomeUrl: ctx.CFG.externalToolsUrl, currentSlug: slug
    }).map(function (tag) {
      var cls = 'side-tag' + (tag.active ? ' active' : '');
      var attrs = tag.external ? ' target="_blank" rel="noopener"' : '';
      var badge = tag.external
        ? '<span class="side-tag-badge">' + esc(t.external.badge) + '</span>' : '';
      var current = tag.active ? ' aria-current="page"' : '';
      return '<a class="' + cls + '" href="' + esc(tag.href) + '"' + attrs + current + '>' +
        esc(tag.name) + badge + '</a>';
    }).join('');
    /* Ad slot: reuses the house-ad config; empty config renders
     * nothing, so no blank box is left behind. */
    var ad = ctx.sidebarAdHtml ? ctx.sidebarAdHtml() : '';
    return '<aside class="tool-sidebar">' +
      '<section class="side-box"><h2>' + esc(sb.share) + '</h2>' +
        '<div class="side-share">' +
          '<input type="text" id="shareLink" readonly value="' + esc(link) +
            '" aria-label="' + esc(sb.share) + '">' +
          '<button class="btn-ghost" id="shareCopy" type="button">' +
            esc(t.common.copy) + '</button>' +
        '</div></section>' +
      '<section class="side-box"><h2>' + esc(sb.otherTools) + '</h2>' +
        '<nav class="side-tags">' + tags + '</nav></section>' +
      ad +
      '</aside>';
  }

  function init(ctx) {
    var input = document.getElementById('shareLink');
    var btn = document.getElementById('shareCopy');
    if (!input || !btn) return;
    input.addEventListener('click', function () { input.select(); });
    btn.addEventListener('click', function () { ctx.copyText(input.value, btn); });
  }

  var api = { shareUrl: shareUrl, buildTags: buildTags, html: html, init: init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.sidebar = api;
})(typeof window !== 'undefined' ? window : globalThis);
