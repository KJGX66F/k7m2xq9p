/* Clash config rework: built-in templates, bulk rename, keyword/region
 * filtering, common settings injection. Runs locally in the browser. */
(function (root) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/clash-yaml.js') : root.NT.clash;
  var T = (typeof module !== 'undefined' && module.exports)
    ? require('./node-tools.js') : root.NT.tools;

  var TEMPLATES = ['basic', 'rules', 'global'];

  function buildDoc(proxies, template, settings) {
    var names = proxies.map(function (p) { return p.name; });
    var doc = {};
    doc['mixed-port'] = settings.mixedPort || 7890;
    doc['allow-lan'] = !!settings.allowLan;
    doc.mode = template === 'global' ? 'global' : 'rule';
    doc['log-level'] = 'info';
    if (settings.externalController) doc['external-controller'] = settings.externalController;
    if (settings.tun) {
      doc.tun = { enable: true, stack: 'mixed', 'auto-route': true, 'auto-detect-interface': true };
    }
    doc.proxies = proxies.map(C.orderProxy);
    if (template === 'global') {
      doc['proxy-groups'] = [{ name: 'GLOBAL', type: 'select', proxies: names.concat(['DIRECT']) }];
      doc.rules = ['MATCH,GLOBAL'];
    } else if (template === 'rules') {
      doc['proxy-groups'] = [
        { name: 'PROXY', type: 'select', proxies: names.concat(['DIRECT']) },
        { name: 'AUTO', type: 'url-test', proxies: names,
          url: 'http://www.gstatic.com/generate_204', interval: 300 }
      ];
      doc.rules = [
        'DOMAIN-SUFFIX,local,DIRECT',
        'IP-CIDR,127.0.0.0/8,DIRECT,no-resolve',
        'IP-CIDR,192.168.0.0/16,DIRECT,no-resolve',
        'IP-CIDR,10.0.0.0/8,DIRECT,no-resolve',
        'IP-CIDR,172.16.0.0/12,DIRECT,no-resolve',
        'GEOIP,CN,DIRECT',
        'MATCH,PROXY'
      ];
    } else {
      doc['proxy-groups'] = [{ name: 'PROXY', type: 'select', proxies: names.concat(['DIRECT']) }];
      doc.rules = ['GEOIP,CN,DIRECT', 'MATCH,PROXY'];
    }
    return doc;
  }

  /* opts: { template, rename, prefix, keepRegion, keyword, excludeKeyword,
   *         region, allowLan, mixedPort, externalController, tun } */
  function reworkClash(text, opts) {
    opts = opts || {};
    var proxies = C.clashYamlToProxies(text);
    var total = proxies.length;
    if (opts.keyword || opts.excludeKeyword || opts.region) {
      proxies = proxies.filter(function (p) {
        var name = String(p.name || '').toLowerCase();
        if (opts.keyword && name.indexOf(opts.keyword.toLowerCase()) === -1) return false;
        if (opts.excludeKeyword && name.indexOf(opts.excludeKeyword.toLowerCase()) !== -1) return false;
        if (opts.region && T.regionOf(p.name) !== opts.region) return false;
        return true;
      });
    }
    if (opts.rename) proxies = T.renameProxies(proxies, opts.prefix || 'Node', !!opts.keepRegion);
    var template = TEMPLATES.indexOf(opts.template) !== -1 ? opts.template : 'basic';
    var yaml = proxies.length ? C.emitMap(buildDoc(proxies, template, opts), 0) + '\n' : '';
    return { yaml: yaml, proxies: proxies, total: total, kept: proxies.length };
  }

  var api = { TEMPLATES: TEMPLATES, reworkClash: reworkClash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.clashTools = api;
})(typeof window !== 'undefined' ? window : globalThis);
