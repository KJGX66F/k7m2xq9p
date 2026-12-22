/* Node list operations: dedup, rename, filter, sort, subscription merge.
 * Everything runs locally in the browser. */
(function (root) {
  'use strict';
  var B = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/base64.js') : root.NT.base64;
  var P = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/node-parsers.js') : root.NT.parsers;

  var R = (typeof module !== 'undefined' && module.exports)
    ? require('../data/regions.js') : root.NT.regions;
  var REGIONS = R.REGIONS;

  function regionOf(name) {
    var r = R.detect(name);
    return r ? r.code : '';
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
