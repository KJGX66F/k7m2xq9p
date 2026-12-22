/* Import parsing for the node table: one entry point that accepts
 * node links, a base64 subscription blob, or a Clash YAML config
 * and always returns { proxies, errors, kind }. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? require('../parsers/node-parsers.js') : root.NT.parsers;
  var C = isNode ? require('../parsers/clash-yaml.js') : root.NT.clash;

  function looksLikeClashYaml(text) {
    return /(^|\n)\s*proxies\s*:/.test(String(text || ''));
  }

  function parseImport(text) {
    var s = String(text || '');
    if (!s.trim()) return { proxies: [], errors: [], kind: 'empty' };
    if (looksLikeClashYaml(s)) {
      var fromYaml = [];
      try { fromYaml = C.clashYamlToProxies(s); } catch (e) { fromYaml = []; }
      if (fromYaml.length) return { proxies: fromYaml, errors: [], kind: 'yaml' };
    }
    var r = P.parseAll(s);
    var kind = /(vmess|vless|trojan|ss):\/\//i.test(s) ? 'links' : 'base64';
    return { proxies: r.proxies, errors: r.errors, kind: kind };
  }

  var api = { parseImport: parseImport, looksLikeClashYaml: looksLikeClashYaml };
  if (isNode) module.exports = api;
  root.NT = root.NT || {}; root.NT.nodeImport = api;
})(typeof window !== 'undefined' ? window : globalThis);
