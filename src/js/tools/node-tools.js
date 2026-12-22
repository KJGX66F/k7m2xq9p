/* Node list operations: dedup, rename, filter, sort, subscription merge.
 * Everything runs locally in the browser. */
(function (root) {
  'use strict';
  var B = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/base64.js') : root.NT.base64;
  var P = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/node-parsers.js') : root.NT.parsers;

  var REGIONS = [
    { code: 'HK', zh: '香港', en: 'Hong Kong', keys: ['香港', 'hong kong', 'hongkong', 'hk'] },
    { code: 'TW', zh: '台湾', en: 'Taiwan', keys: ['台湾', '台灣', 'taiwan', 'tw', '台北'] },
    { code: 'JP', zh: '日本', en: 'Japan', keys: ['日本', 'japan', 'jp', '东京', '東京', 'osaka', '大阪'] },
    { code: 'SG', zh: '新加坡', en: 'Singapore', keys: ['新加坡', 'singapore', 'sg', '狮城'] },
    { code: 'US', zh: '美国', en: 'United States', keys: ['美国', 'united states', 'usa', 'us', '洛杉矶', 'los angeles', '硅谷', '西雅图'] },
    { code: 'KR', zh: '韩国', en: 'Korea', keys: ['韩国', '韓國', 'korea', 'kr', '首尔'] },
    { code: 'GB', zh: '英国', en: 'United Kingdom', keys: ['英国', 'united kingdom', 'uk', 'london', '伦敦'] },
    { code: 'DE', zh: '德国', en: 'Germany', keys: ['德国', 'germany', 'de', '法兰克福'] },
    { code: 'FR', zh: '法国', en: 'France', keys: ['法国', 'france', 'fr', '巴黎'] },
    { code: 'NL', zh: '荷兰', en: 'Netherlands', keys: ['荷兰', 'netherlands', 'nl', '阿姆斯特丹'] },
    { code: 'AU', zh: '澳大利亚', en: 'Australia', keys: ['澳大利亚', '澳洲', 'australia', 'au', '悉尼'] },
    { code: 'CA', zh: '加拿大', en: 'Canada', keys: ['加拿大', 'canada', 'ca', '多伦多'] },
    { code: 'IN', zh: '印度', en: 'India', keys: ['印度', 'india', 'in', '孟买'] }
  ];

  function regionOf(name) {
    var n = String(name || '').toLowerCase();
    for (var i = 0; i < REGIONS.length; i++) {
      var keys = REGIONS[i].keys;
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (k.length <= 2) {
          if (new RegExp('(^|[^a-z])' + k + '([^a-z]|$)').test(n)) return REGIONS[i].code;
        } else if (n.indexOf(k) !== -1) return REGIONS[i].code;
      }
    }
    return '';
  }

  function serverKey(p) {
    return [p.type, String(p.server).toLowerCase(), p.port,
            p.uuid || p.password || ''].join('|');
  }

  /* mode: 'exact' = identical link text; 'server' = same type+server+port+credential */
  function dedupProxies(proxies, mode) {
    var seen = {}, out = [], removed = 0;
    proxies.forEach(function (p) {
      var key;
      if (mode === 'server') key = serverKey(p);
      else { try { key = P.toLink(p); } catch (e) { key = serverKey(p) + '|' + p.name; } }
      if (seen[key]) { removed++; return; }
      seen[key] = true; out.push(p);
    });
    return { proxies: out, removed: removed };
  }

  function renameProxies(proxies, prefix, keepRegion) {
    return proxies.map(function (p, i) {
      var copy = Object.assign({}, p);
      var region = keepRegion ? regionOf(p.name) : '';
      var num = String(i + 1);
      if (num.length < 2) num = '0' + num;
      copy.name = (prefix || 'Node') + (region ? '-' + region : '') + '-' + num;
      return copy;
    });
  }

  function filterProxies(proxies, opts) {
    opts = opts || {};
    return proxies.filter(function (p) {
      if (opts.protocols && opts.protocols.length && opts.protocols.indexOf(p.type) === -1) return false;
      if (opts.region && regionOf(p.name) !== opts.region) return false;
      if (opts.keyword && String(p.name).toLowerCase().indexOf(opts.keyword.toLowerCase()) === -1) return false;
      return true;
    });
  }

  function sortProxies(proxies) {
    return proxies.slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), undefined, { numeric: true });
    });
  }

  function proxiesToLinks(proxies) {
    var links = [], errors = [];
    proxies.forEach(function (p) {
      try { links.push(P.toLink(p)); }
      catch (e) { errors.push((p.name || p.type) + ' (' + e.message + ')'); }
    });
    return { links: links, errors: errors };
  }

  /* Merge several pasted subscriptions (base64 blobs and/or plain link lines). */
  function mergeSubscriptions(texts) {
    var all = [], errors = [];
    (Array.isArray(texts) ? texts : [texts]).forEach(function (t) {
      var r = P.parseAll(t);
      all = all.concat(r.proxies);
      errors = errors.concat(r.errors);
    });
    var dd = dedupProxies(all, 'server');
    var links = proxiesToLinks(dd.proxies);
    return {
      proxies: dd.proxies,
      removed: dd.removed,
      errors: errors.concat(links.errors),
      plainText: links.links.join('\n'),
      base64Text: B.b64encode(links.links.join('\n'))
    };
  }

  var api = { REGIONS: REGIONS, regionOf: regionOf, dedupProxies: dedupProxies,
    renameProxies: renameProxies, filterProxies: filterProxies, sortProxies: sortProxies,
    proxiesToLinks: proxiesToLinks, mergeSubscriptions: mergeSubscriptions };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.tools = api;
})(typeof window !== 'undefined' ? window : globalThis);
