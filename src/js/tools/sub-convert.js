/* Subscription converter link builder (subconverter-compatible).
 * Pure string assembly in the browser: the generated link points at a
 * conversion backend chosen by the user, which will see the subscription
 * URL when a client fetches it. Backends verified reachable 2026-12-25;
 * dead public backends are deliberately not listed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.NT = root.NT || {}; root.NT.subConvert = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var BACKENDS = [
    { key: 'feiyang', url: 'https://api.v1.mk' },
    { key: 'feiyangBackup', url: 'https://sub.v1.mk' },
    { key: 'cm', url: 'https://subapi.cmliussss.net' },
    { key: 'fxxk', url: 'https://sub.fxxk.dedyn.io', warn: true }
  ];

  var TARGETS = ['clash', 'singbox', 'v2ray', 'shadowrocket', 'surge',
    'quanx', 'loon', 'mixed'];

  /* Remote configs grouped like common subconverter frontends, but only
   * publicly verifiable URLs: ACL4SSR official raw links, each checked
   * HTTP 200 on 2026-12-25. Backend-bundled variants (auto-test, TV,
   * AdGuard DNS, modified editions) have no public URL and are not faked. */
  var ACL = 'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/';
  var CONFIG_GROUPS = [
    { key: 'general', configs: [
      { key: 'default', url: '' }
    ] },
    { key: 'acl', configs: [
      { key: 'aclFull', url: ACL + 'ACL4SSR_Online_Full.ini' },
      { key: 'aclFullNoAuto', url: ACL + 'ACL4SSR_Online_Full_NoAuto.ini' },
      { key: 'aclOnline', url: ACL + 'ACL4SSR_Online.ini' },
      { key: 'aclMini', url: ACL + 'ACL4SSR_Online_Mini.ini' },
      { key: 'aclMiniAi', url: ACL + 'ACL4SSR_Online_Mini_Ai.ini' },
      { key: 'aclMiniMultiCountry', url: ACL + 'ACL4SSR_Online_Mini_MultiCountry.ini' },
      { key: 'aclFullAdblockPlus', url: ACL + 'ACL4SSR_Online_Full_AdblockPlus.ini' },
      { key: 'aclNoReject', url: ACL + 'ACL4SSR_Online_NoReject.ini' }
    ] }
  ];
  var CONFIGS = CONFIG_GROUPS.reduce(function (all, g) {
    return all.concat(g.configs);
  }, []);

  /* One subscription per line; blanks dropped, joined with | as
   * subconverter expects, then the whole thing URL-encoded once. */
  function mergeUrls(text) {
    return String(text || '').split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean).join('|');
  }

  function normalizeBackend(raw) {
    var b = String(raw || '').trim().replace(/\/+$/, '');
    if (!b) return '';
    if (!/^https?:\/\//i.test(b)) b = 'https://' + b;
    return b;
  }

  /* opts: { backend, target, urlsText, config, emoji, sort, udp, scv,
   *         include, exclude, rename, filename } -> link or '' */
  function buildLink(opts) {
    var backend = normalizeBackend(opts.backend);
    var merged = mergeUrls(opts.urlsText);
    if (!backend || !merged) return '';
    var target = TARGETS.indexOf(opts.target) !== -1 ? opts.target : 'clash';
    var params = ['target=' + target, 'url=' + encodeURIComponent(merged)];
    if (opts.config) params.push('config=' + encodeURIComponent(opts.config));
    if (opts.emoji) params.push('emoji=true');
    if (opts.sort) params.push('sort=true');
    if (opts.udp) params.push('udp=true');
    if (opts.scv) params.push('scv=true');
    ['include', 'exclude', 'rename', 'filename'].forEach(function (k) {
      var v = String(opts[k] || '').trim();
      if (v) params.push(k + '=' + encodeURIComponent(v));
    });
    return backend + '/sub?' + params.join('&');
  }

  return { BACKENDS: BACKENDS, TARGETS: TARGETS, CONFIGS: CONFIGS,
    CONFIG_GROUPS: CONFIG_GROUPS,
    mergeUrls: mergeUrls, normalizeBackend: normalizeBackend,
    buildLink: buildLink };
});
