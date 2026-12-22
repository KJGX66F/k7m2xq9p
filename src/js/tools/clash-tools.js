/* Clash config rework: built-in templates, bulk rename, keyword/region
 * filtering, common settings injection. Runs locally in the browser. */
(function (root) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/clash-yaml.js') : root.NT.clash;
  var T = (typeof module !== 'undefined' && module.exports)
    ? require('./node-tools.js') : root.NT.tools;

  var TEMPLATES = ['basic', 'rules', 'global', 'recommended'];

  /* Recommended split template: ACL4SSR-style groups + Loyalsoldier
   * clash-rules remote rule-providers (URLs verified 2026-12-22). */
  var RULE_BASE = 'https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/';
  var RULE_SETS = [
    ['reject', 'domain'], ['private', 'domain'], ['proxy', 'domain'],
    ['direct', 'domain'], ['gfw', 'domain'],
    ['telegramcidr', 'ipcidr'], ['cncidr', 'ipcidr'], ['lancidr', 'ipcidr']
  ];
  function ruleProviders() {
    var out = {};
    RULE_SETS.forEach(function (r) {
      out[r[0]] = { type: 'http', behavior: r[1], url: RULE_BASE + r[0] + '.txt',
        path: './ruleset/' + r[0] + '.yaml', interval: 86400 };
    });
    return out;
  }
  function recommendedDoc(doc, names, lang) {
    var en = lang === 'en';
    var G = en
      ? { pick: 'Proxy', auto: 'Auto', fallback: 'Fallback', ai: 'AI', yt: 'YouTube',
          nf: 'Netflix', tg: 'Telegram', ads: 'Ads', cn: 'China Direct', rest: 'Final' }
      : { pick: '节点选择', auto: '自动测速', fallback: '故障转移', ai: 'AI服务',
          yt: 'YouTube', nf: 'Netflix', tg: 'Telegram', ads: '广告拦截',
          cn: '国内直连', rest: '漏网之鱼' };
    var test = { url: 'http://www.gstatic.com/generate_204', interval: 300 };
    function sel(name, list) { return { name: name, type: 'select', proxies: list }; }
    doc['proxy-groups'] = [
      sel(G.pick, [G.auto, G.fallback].concat(names, ['DIRECT'])),
      { name: G.auto, type: 'url-test', proxies: names, url: test.url, interval: test.interval },
      { name: G.fallback, type: 'fallback', proxies: names, url: test.url, interval: test.interval },
      sel(G.ai, [G.pick].concat(names)),
      sel(G.yt, [G.pick].concat(names)),
      sel(G.nf, [G.pick].concat(names)),
      sel(G.tg, [G.pick].concat(names)),
      sel(G.ads, ['REJECT', 'DIRECT']),
      sel(G.cn, ['DIRECT', G.pick]),
      sel(G.rest, [G.pick, 'DIRECT'])
    ];
    doc['rule-providers'] = ruleProviders();
    doc.rules = [
      'DOMAIN-SUFFIX,openai.com,' + G.ai,
      'DOMAIN-SUFFIX,chatgpt.com,' + G.ai,
      'DOMAIN-SUFFIX,claude.ai,' + G.ai,
      'DOMAIN-SUFFIX,anthropic.com,' + G.ai,
      'DOMAIN-SUFFIX,gemini.google.com,' + G.ai,
      'DOMAIN-SUFFIX,youtube.com,' + G.yt,
      'DOMAIN-SUFFIX,googlevideo.com,' + G.yt,
      'DOMAIN-SUFFIX,ytimg.com,' + G.yt,
      'DOMAIN-SUFFIX,netflix.com,' + G.nf,
      'DOMAIN-SUFFIX,nflxvideo.net,' + G.nf,
      'DOMAIN-SUFFIX,telegram.org,' + G.tg,
      'DOMAIN-SUFFIX,t.me,' + G.tg,
      'RULE-SET,telegramcidr,' + G.tg + ',no-resolve',
      'RULE-SET,private,' + G.cn,
      'RULE-SET,reject,' + G.ads,
      'RULE-SET,direct,' + G.cn,
      'RULE-SET,lancidr,' + G.cn + ',no-resolve',
      'RULE-SET,cncidr,' + G.cn + ',no-resolve',
      'RULE-SET,proxy,' + G.pick,
      'RULE-SET,gfw,' + G.pick,
      'GEOIP,CN,' + G.cn,
      'MATCH,' + G.rest
    ];
    return doc;
  }

  function buildDoc(proxies, template, settings) {
    settings = settings || {};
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
    if (template === 'recommended') return recommendedDoc(doc, names, settings.lang);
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

  function proxiesToClashYaml(proxies, template, settings) {
    var tpl = TEMPLATES.indexOf(template) !== -1 ? template : 'rules';
    return proxies.length ? C.emitMap(buildDoc(proxies, tpl, settings || {}), 0) + '\n' : '';
  }

  var api = { TEMPLATES: TEMPLATES, reworkClash: reworkClash,
    proxiesToClashYaml: proxiesToClashYaml, RULE_SETS: RULE_SETS, RULE_BASE: RULE_BASE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.clashTools = api;
})(typeof window !== 'undefined' ? window : globalThis);
