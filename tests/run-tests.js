/* Node tests: node tests/run-tests.js
 * Sample nodes use fictional example.com servers. */
'use strict';
const assert = require('assert');
const B = require('../src/js/parsers/base64.js');
const P = require('../src/js/parsers/node-parsers.js');
const C = require('../src/js/parsers/clash-yaml.js');
const T = require('../src/js/tools/node-tools.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok -', name); }
  catch (e) { failed++; console.log('FAIL -', name, '\n   ', e.message); }
}

const vmessObj = { v: '2', ps: '香港 VMess 01', add: 'hk1.example.com', port: '443',
  id: '11111111-2222-3333-4444-555555555555', aid: '0', scy: 'auto', net: 'ws',
  type: 'none', host: 'cdn.example.com', path: '/ws-path', tls: 'tls', sni: 'hk1.example.com' };
const links = {
  vmess: 'vmess://' + B.b64encode(JSON.stringify(vmessObj)),
  vlessReality: 'vless://aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee@jp1.example.com:443' +
    '?encryption=none&security=reality&sni=www.example.com&fp=chrome&pbk=PUBLICKEYEXAMPLE123&sid=ab12&flow=xtls-rprx-vision&type=tcp#' +
    encodeURIComponent('日本 Reality 01'),
  vlessWs: 'vless://aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee@sg1.example.com:8443' +
    '?encryption=none&security=tls&sni=sg1.example.com&type=ws&host=cdn.example.com&path=' +
    encodeURIComponent('/vless-ws') + '#' + encodeURIComponent('新加坡 WS'),
  trojan: 'trojan://' + encodeURIComponent('p@ss word') + '@us1.example.com:443?sni=us1.example.com&type=grpc&serviceName=grpc-svc#' +
    encodeURIComponent('美国 Trojan'),
  ssSip002: 'ss://' + B.b64encode('aes-256-gcm:secret-pass').replace(/=+$/, '') +
    '@kr1.example.com:8388#' + encodeURIComponent('韩国 SS'),
  ssLegacy: 'ss://' + B.b64encode('chacha20-ietf-poly1305:legacy-pass@tw1.example.com:8389') +
    '#' + encodeURIComponent('台湾 SS 旧格式')
};

test('parse vmess ws+tls', () => {
  const p = P.parseLink(links.vmess);
  assert.strictEqual(p.type, 'vmess');
  assert.strictEqual(p.server, 'hk1.example.com');
  assert.strictEqual(p.port, 443);
  assert.strictEqual(p.network, 'ws');
  assert.strictEqual(p['ws-opts'].path, '/ws-path');
  assert.strictEqual(p['ws-opts'].headers.Host, 'cdn.example.com');
  assert.strictEqual(p.tls, true);
});

test('parse vless reality', () => {
  const p = P.parseLink(links.vlessReality);
  assert.strictEqual(p['reality-opts']['public-key'], 'PUBLICKEYEXAMPLE123');
  assert.strictEqual(p['reality-opts']['short-id'], 'ab12');
  assert.strictEqual(p.flow, 'xtls-rprx-vision');
  assert.strictEqual(p.servername, 'www.example.com');
});

test('parse trojan grpc + encoded password', () => {
  const p = P.parseLink(links.trojan);
  assert.strictEqual(p.password, 'p@ss word');
  assert.strictEqual(p.network, 'grpc');
  assert.strictEqual(p['grpc-opts']['grpc-service-name'], 'grpc-svc');
});

test('parse ss SIP002 and legacy', () => {
  const a = P.parseLink(links.ssSip002);
  assert.strictEqual(a.cipher, 'aes-256-gcm');
  assert.strictEqual(a.password, 'secret-pass');
  const b = P.parseLink(links.ssLegacy);
  assert.strictEqual(b.cipher, 'chacha20-ietf-poly1305');
  assert.strictEqual(b.server, 'tw1.example.com');
  assert.strictEqual(b.port, 8389);
});

test('base64 subscription blob auto-detected', () => {
  const blob = B.b64encode([links.vmess, links.ssSip002].join('\n'));
  const r = P.parseAll(blob);
  assert.strictEqual(r.proxies.length, 2);
  assert.strictEqual(r.errors.length, 0);
});

test('nodes -> Clash YAML -> nodes roundtrip (all protocols)', () => {
  const all = Object.values(links);
  const { proxies, errors } = P.parseAll(all.join('\n'));
  assert.strictEqual(errors.length, 0, errors.join(';'));
  assert.strictEqual(proxies.length, 6);
  const yaml = C.proxiesToClashYaml(proxies);
  assert.ok(yaml.includes('proxy-groups:'), 'has proxy-groups');
  assert.ok(yaml.includes('MATCH,PROXY'), 'has rules');
  const back = C.clashYamlToProxies(yaml);
  assert.strictEqual(back.length, 6);
  const byName = {};
  back.forEach(p => { byName[p.name] = p; });
  proxies.forEach(orig => {
    const rt = byName[orig.name];
    assert.ok(rt, 'missing ' + orig.name);
    assert.strictEqual(rt.type, orig.type, orig.name + ' type');
    assert.strictEqual(rt.server, orig.server, orig.name + ' server');
    assert.strictEqual(rt.port, orig.port, orig.name + ' port');
    // serialize back to a link and re-parse: credential must survive
    const link2 = P.toLink(rt);
    const p2 = P.parseLink(link2);
    assert.strictEqual(p2.server, orig.server);
    assert.strictEqual(p2.port, orig.port);
    assert.strictEqual(p2.uuid || p2.password, orig.uuid || orig.password, orig.name + ' credential');
  });
  const reality = byName['日本 Reality 01'];
  assert.strictEqual(reality['reality-opts']['public-key'], 'PUBLICKEYEXAMPLE123');
  assert.strictEqual(reality.flow, 'xtls-rprx-vision');
  const vm = byName['香港 VMess 01'];
  assert.strictEqual(vm['ws-opts'].headers.Host, 'cdn.example.com');
});

test('parse hand-written Clash YAML with inline list and quoted strings', () => {
  const yaml = [
    'proxies:',
    '  - name: "HK: test #1"',
    '    type: vless',
    '    server: hk2.example.com',
    '    port: 443',
    '    uuid: aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    '    tls: true',
    '    alpn: [h2, http/1.1]',
    '    network: ws',
    '    ws-opts:',
    '      path: /abc',
    '      headers:',
    '        Host: cdn.example.com',
    '  - {name: SS-inline, type: ss, server: ss.example.com, port: 8388, cipher: aes-128-gcm, password: pw123}',
    'proxy-groups:',
    '  - name: PROXY',
    '    type: select',
    '    proxies: [DIRECT]'
  ].join('\n');
  const proxies = C.clashYamlToProxies(yaml);
  assert.strictEqual(proxies.length, 2);
  assert.strictEqual(proxies[0].name, 'HK: test #1');
  assert.deepStrictEqual(proxies[0].alpn, ['h2', 'http/1.1']);
  assert.strictEqual(proxies[1].cipher, 'aes-128-gcm');
});

test('dedup exact and server mode', () => {
  const { proxies } = P.parseAll([links.ssSip002, links.ssSip002,
    links.ssSip002.replace(encodeURIComponent('韩国 SS'), encodeURIComponent('韩国 SS 改名'))].join('\n'));
  assert.strictEqual(proxies.length, 3);
  assert.strictEqual(T.dedupProxies(proxies, 'exact').proxies.length, 2);
  const srv = T.dedupProxies(proxies, 'server');
  assert.strictEqual(srv.proxies.length, 1);
  assert.strictEqual(srv.removed, 2);
});

test('rename with prefix, numbering and region', () => {
  const { proxies } = P.parseAll([links.vmess, links.trojan].join('\n'));
  const renamed = T.renameProxies(proxies, 'MyNode', true);
  assert.strictEqual(renamed[0].name, 'MyNode-HK-01');
  assert.strictEqual(renamed[1].name, 'MyNode-US-02');
});

test('region + protocol filter and sort', () => {
  const { proxies } = P.parseAll(Object.values(links).join('\n'));
  assert.strictEqual(T.filterProxies(proxies, { region: 'JP' }).length, 1);
  assert.strictEqual(T.filterProxies(proxies, { protocols: ['ss'] }).length, 2);
  const sorted = T.sortProxies(proxies);
  assert.strictEqual(sorted.length, 6);
});

test('subscription merge dedups and outputs base64', () => {
  const sub1 = B.b64encode([links.vmess, links.ssSip002].join('\n'));
  const sub2 = B.b64encode([links.ssSip002, links.trojan].join('\n'));
  const merged = T.mergeSubscriptions([sub1, sub2, links.vlessWs]);
  assert.strictEqual(merged.proxies.length, 4);
  assert.strictEqual(merged.removed, 1);
  const decoded = B.b64decode(merged.base64Text);
  assert.strictEqual(decoded.split('\n').length, 4);
  assert.ok(decoded.includes('vmess://'));
});

test('invalid lines reported, valid ones kept', () => {
  const r = P.parseAll(links.ssSip002 + '\nnot-a-node-line\nvmess://%%%bad');
  assert.strictEqual(r.proxies.length, 1);
  assert.ok(r.errors.length >= 1);
});

/* ---- frontend-complete additions ---- */
const CT = require('../src/js/tools/clash-tools.js');
const CTPL = require('../src/js/tools/clash-template.js');
const SM = require('../src/js/tools/sub-manager.js');
const CLIENTS = require('../src/js/data/clients.js').CLIENTS;

const sampleClash = C.proxiesToClashYaml(P.parseAll(
  [links.vmess, links.vlessReality, links.ssSip002].join('\n')).proxies);

test('clash tools: region filter + rename + rules template + settings', () => {
  const r = CT.reworkClash(sampleClash, { template: 'rules', region: 'JP',
    rename: true, prefix: 'My', keepRegion: true, allowLan: true,
    mixedPort: 7897, externalController: '127.0.0.1:9090', tun: true });
  assert.strictEqual(r.total, 3);
  assert.strictEqual(r.kept, 1);
  assert.ok(r.yaml.includes('name: My-JP-01'));
  assert.ok(r.yaml.includes('allow-lan: true'));
  assert.ok(r.yaml.includes('mixed-port: 7897'));
  assert.ok(r.yaml.includes('external-controller:'));
  assert.ok(r.yaml.includes('tun:'));
  assert.ok(r.yaml.includes('name: AUTO'));
  const back = C.clashYamlToProxies(r.yaml);
  assert.strictEqual(back.length, 1);
  assert.strictEqual(back[0].type, 'vless');
});

test('clash tools: keyword keep/exclude + global template', () => {
  const r = CT.reworkClash(sampleClash, { template: 'global', excludeKeyword: '韩国' });
  assert.strictEqual(r.kept, 2);
  assert.ok(r.yaml.includes('mode: global'));
  assert.ok(r.yaml.includes('MATCH,GLOBAL'));
  const r2 = CT.reworkClash(sampleClash, { template: 'basic', keyword: '香港' });
  assert.strictEqual(r2.kept, 1);
});

test('clash recommended template: groups/providers/rules consistent', () => {
  const proxies = P.parseAll([links.vmess, links.vlessReality, links.ssSip002].join('\n')).proxies;
  const yaml = CT.proxiesToClashYaml(proxies, 'recommended');
  const doc = C.parseYaml(yaml);
  const groupNames = doc['proxy-groups'].map(g => g.name);
  ['节点选择', '自动测速', '故障转移', 'AI服务', 'YouTube', 'Netflix',
   'Telegram', '广告拦截', '国内直连', '漏网之鱼'].forEach(n =>
    assert.ok(groupNames.includes(n), 'missing group ' + n));
  const providers = Object.keys(doc['rule-providers']);
  assert.deepStrictEqual(providers.sort(),
    ['cncidr', 'direct', 'gfw', 'lancidr', 'private', 'proxy', 'reject', 'telegramcidr']);
  providers.forEach(k => {
    const rp = doc['rule-providers'][k];
    assert.strictEqual(rp.type, 'http');
    assert.ok(rp.url.startsWith(
      'https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/'), rp.url);
    assert.ok(rp.url.endsWith('/' + k + '.txt'), rp.url);
  });
  assert.strictEqual(doc['rule-providers'].telegramcidr.behavior, 'ipcidr');
  assert.strictEqual(doc['rule-providers'].reject.behavior, 'domain');
  // every RULE-SET references a declared provider; every rule target is a group/DIRECT/REJECT
  doc.rules.forEach(rule => {
    const parts = String(rule).split(',');
    if (parts[0] === 'RULE-SET') assert.ok(providers.includes(parts[1]), rule);
    const target = parts[0] === 'MATCH' ? parts[1] : parts[2];
    assert.ok(groupNames.includes(target) || target === 'DIRECT' || target === 'REJECT',
      'bad target ' + rule);
  });
  assert.ok(doc.rules[doc.rules.length - 1].startsWith('MATCH,'));
  assert.strictEqual(C.clashYamlToProxies(yaml).length, 3);
  // other templates + default (rules) still generate; en group names
  ['basic', 'rules', 'global'].forEach(tpl =>
    assert.ok(CT.proxiesToClashYaml(proxies, tpl).includes('proxy-groups:')));
  assert.ok(CT.proxiesToClashYaml(proxies).includes('name: AUTO'));
  const en = CT.proxiesToClashYaml(proxies, 'recommended', { lang: 'en' });
  assert.ok(en.includes('name: Proxy') && en.includes('MATCH,Final'));
  // reworkClash accepts recommended too
  const r = CT.reworkClash(sampleClash, { template: 'recommended' });
  assert.ok(r.yaml.includes('rule-providers:'));
  // picker strings exist in both languages
  const { STR } = require('../src/i18n/strings.js');
  ['zh', 'en'].forEach(lang => {
    const ct = STR[lang].clashTools;
    ['tplBasic', 'tplRules', 'tplGlobal', 'tplRecommended',
     'tplBasicDesc', 'tplRulesDesc', 'tplGlobalDesc', 'tplRecommendedDesc']
      .forEach(k => assert.ok(ct[k] && ct[k].length > 1, lang + ' ' + k));
  });
});

test('clash template: placeholders replaced, result parses back', () => {
  const proxies = P.parseAll([links.vmess, links.ssSip002].join('\n')).proxies;
  const out = CTPL.renderTemplate(CTPL.DEFAULT_TEMPLATE, proxies);
  assert.ok(!out.includes('{{'));
  const back = C.clashYamlToProxies(out);
  assert.strictEqual(back.length, 2);
  assert.ok(out.includes('- DIRECT'));
  const inline = CTPL.renderTemplate(
    'proxies: [{{proxy-names-inline}}]\n# total {{count}}\n', proxies);
  assert.ok(inline.includes('# total 2'));
  assert.ok(inline.includes(proxies[0].name));
});

test('sub manager: upsert/edit/remove + backup roundtrip', () => {
  let list = [];
  let res = SM.upsert(list, { name: '订阅一', content: links.ssSip002 }, 1000, 0.5);
  list = res.list;
  assert.strictEqual(list.length, 1);
  const id = res.item.id;
  res = SM.upsert(list, { id, name: '订阅一改', content: links.trojan }, 2000, 0.5);
  list = res.list;
  assert.strictEqual(list.length, 1);
  assert.strictEqual(list[0].name, '订阅一改');
  assert.strictEqual(list[0].updatedAt, 2000);
  const backup = SM.exportBackup(list);
  const imported = SM.importBackup(backup);
  assert.strictEqual(imported.length, 1);
  assert.strictEqual(imported[0].content, links.trojan);
  assert.throws(() => SM.importBackup('not json'));
  assert.throws(() => SM.importBackup('{"items":[]}'));
  assert.strictEqual(SM.remove(list, id).length, 0);
  assert.strictEqual(SM.upsert([], { name: '', content: '' }, 1, 0.1).item, null);
});

test('clients data: 5 platforms, official https links only', () => {
  assert.deepStrictEqual(CLIENTS.map(g => g.platform),
    ['windows', 'android', 'macos', 'ios', 'linux']);
  CLIENTS.forEach(g => {
    assert.ok(g.items.length >= 4, g.platform);
    g.items.forEach(item => {
      assert.ok(/^https:\/\/(github\.com|apps\.apple\.com|nssurge\.com)\//.test(item.url), item.url);
      assert.ok(!/\d+\.\d+\.\d+/.test(item.name), 'no version in name: ' + item.name);
    });
  });
});

/* ---- node table: rename dialog logic + import parsing ---- */
const RN = require('../src/js/tools/rename.js');
const NI = require('../src/js/tools/node-import.js');
const RG = require('../src/js/data/regions.js');

test('rename: keyword + subscript', () => {
  const out = RN.renameNames(['香港 01', '日本 02', '美国 03'],
    { keyword: '我的节点', separator: '_', subscript: true });
  assert.deepStrictEqual(out, ['我的节点_1', '我的节点_2', '我的节点_3']);
});

test('rename: keep original + custom separator', () => {
  const out = RN.renameNames(['香港专线'], { keyword: 'Node', keepOriginal: true, separator: '-' });
  assert.strictEqual(out[0], 'Node-香港专线');
  const noKeyword = RN.renameNames(['香港专线'], { separator: '_', subscript: true });
  assert.strictEqual(noKeyword[0], '香港专线_1');
});

test('rename: find & replace on original name', () => {
  const out = RN.renameNames(['自用机场_香港_1', '自用机场_日本_2'],
    { find: '自用机场', replace: 'YouTube头条' });
  assert.deepStrictEqual(out, ['YouTube头条_香港_1', 'YouTube头条_日本_2']);
  const kept = RN.renameNames(['旧名字香港'],
    { keyword: '新', keepOriginal: true, separator: '_', find: '旧名字', replace: '' });
  assert.strictEqual(kept[0], '新_香港');
});

test('rename: region from name + flag', () => {
  assert.strictEqual(RG.detect('香港 IPLC 01').code, 'HK');
  assert.strictEqual(RG.detect('Tokyo JP-02').code, 'JP');
  assert.strictEqual(RG.detect('US West 01').code, 'US');
  assert.strictEqual(RG.detect('印度尼西亚雅加达').code, 'ID');
  assert.strictEqual(RG.detect('随便什么名字'), null);
  const out = RN.renameNames(['香港 IPLC 01', '新加坡 02'],
    { keyword: '节点', separator: '_', subscript: true, regionByName: true, flag: true });
  assert.deepStrictEqual(out, ['🇭🇰 节点_香港_1', '🇸🇬 节点_新加坡_2']);
  const en = RN.renameNames(['Hong Kong 01'],
    { keyword: 'Node', separator: '-', regionByName: true, lang: 'en' });
  assert.strictEqual(en[0], 'Node-Hong Kong');
});

test('rename: region first', () => {
  const out = RN.renameNames(['日本东京 01'],
    { keyword: '我的', separator: '_', subscript: true, regionByName: true, regionFirst: true });
  assert.strictEqual(out[0], '日本_我的_1');
});

test('import: base64 subscription and Clash YAML auto-detected', () => {
  const blob = B.b64encode([links.vmess, links.ssSip002, links.trojan].join('\n'));
  const fromB64 = NI.parseImport(blob);
  assert.strictEqual(fromB64.kind, 'base64');
  assert.strictEqual(fromB64.proxies.length, 3);
  const yaml = C.proxiesToClashYaml(P.parseAll([links.vmess, links.vlessReality].join('\n')).proxies);
  const fromYaml = NI.parseImport(yaml);
  assert.strictEqual(fromYaml.kind, 'yaml');
  assert.strictEqual(fromYaml.proxies.length, 2);
  assert.strictEqual(fromYaml.proxies[0].server, 'hk1.example.com');
  const fromLinks = NI.parseImport(links.ssSip002 + '\n' + links.trojan);
  assert.strictEqual(fromLinks.kind, 'links');
  assert.strictEqual(fromLinks.proxies.length, 2);
  assert.strictEqual(NI.parseImport('').proxies.length, 0);
  assert.strictEqual(NI.parseImport('garbage text').proxies.length, 0);
});


test('cf-preferred: source catalog complete and well-formed', () => {
  const CF = require('../src/js/data/cf-sources.js');
  const { TOOLS, STR } = require('../src/i18n/strings.js');
  assert.ok(TOOLS.some(t => t.slug === 'cf-preferred'));
  assert.strictEqual(STR.zh.tools['cf-preferred'].name, 'CF优选汇总');
  assert.strictEqual(STR.en.tools['cf-preferred'].name, 'CF Preferred IPs');
  assert.ok(STR.zh.tools['cf-preferred'].faq.length >= 2);
  assert.ok(STR.en.tools['cf-preferred'].faq.length >= 2);
  const ids = new Set();
  let fetchable = 0;
  CF.GROUPS.forEach(g => {
    assert.ok(STR.zh.cfPreferred.groups[g.key], 'zh group ' + g.key);
    assert.ok(STR.en.cfPreferred.groups[g.key], 'en group ' + g.key);
    g.sources.forEach(src => {
      assert.ok(!ids.has(src.id), 'dup id ' + src.id); ids.add(src.id);
      assert.ok(/^https:\/\/(bestcf\.pages\.dev|raw\.githubusercontent\.com)\//.test(src.url), src.url);
      assert.ok(src.name.zh && src.name.en && src.file.endsWith('.txt'));
      fetchable++;
    });
  });
  assert.strictEqual(fetchable, 21);
  // Whole-repo discovery endpoints + tab labels (tabbed one-screen UI).
  assert.strictEqual(CF.REPO.treeUrl,
    'https://api.github.com/repos/free-nodes/bestcf/git/trees/main?recursive=1');
  assert.strictEqual(CF.REPO.pagesBase, 'https://bestcf.pages.dev/');
  assert.strictEqual(CF.REPO.rawBase,
    'https://raw.githubusercontent.com/free-nodes/bestcf/main/');
  ['domains', 'regions', 'isp', 'all', 'proxyIp', 'localSpeed'].forEach(k => {
    assert.ok(STR.zh.cfPreferred.tabs[k], 'zh tab ' + k);
    assert.ok(STR.en.cfPreferred.tabs[k], 'en tab ' + k);
  });
  assert.ok(STR.zh.cfPreferred.discovered.includes('{n}'));
  assert.ok(STR.en.cfPreferred.discovered.includes('{n}'));
  assert.strictEqual(CF.ISP_LINKS.length, 4);
  CF.ISP_LINKS.forEach(l => assert.ok(l.url.startsWith('https://090227.pages.dev/bestcf?isp=')));
  const proxy = CF.PROXY_IP.flatMap(s => s.items);
  assert.strictEqual(proxy.length, 18);
  assert.strictEqual(proxy[0].domain, 'ProxyIP.CMLiussss.net');
  assert.ok(proxy.some(i => i.domain === 'ProxyIP.HK.CMLiussss.net'));
  assert.ok(proxy.some(i => i.domain === 'ProxyIP.CA.CMLiussss.net'));
  // Local speed-test downloads: official latest-build direct links only.
  const lst = CF.LOCAL_SPEED_TEST;
  assert.strictEqual(lst.repoUrl, 'https://github.com/XIU2/CloudflareSpeedTest');
  assert.strictEqual(lst.releasesUrl, lst.repoUrl + '/releases');
  assert.strictEqual(lst.downloads.length, 6);
  const assets = lst.downloads.map(d => d.asset);
  assert.deepStrictEqual(assets, [
    'cfst_windows_amd64.zip', 'cfst_windows_arm64.zip',
    'cfst_darwin_amd64.zip', 'cfst_darwin_arm64.zip',
    'cfst_linux_amd64.tar.gz', 'cfst_linux_arm64.tar.gz'
  ]);
  lst.downloads.forEach(d => {
    assert.strictEqual(d.url,
      lst.repoUrl + '/releases/latest/download/' + d.asset);
    assert.ok(d.name.zh && d.name.en);
    assert.ok(!/v\d+\.\d+/.test(d.url), 'no pinned version ' + d.url);
  });
  ['zh', 'en'].forEach(lang => {
    const ls = STR[lang].cfPreferred.localSpeed;
    assert.ok(ls.intro.includes('CloudflareSpeedTest'));
    assert.strictEqual(ls.steps.length, 3);
    assert.ok(ls.goFission && ls.allVersions && ls.officialRepo && ls.latest);
  });
  assert.ok(STR.zh.tools['cf-preferred'].faq.length >= 4);
  assert.ok(STR.en.tools['cf-preferred'].faq.length >= 4);
});


test('node-fission: parse vless original', () => {
  const F = require('../src/js/tools/node-fission.js');
  const p = F.parseOriginal(links.vlessWs);
  assert.strictEqual(p.scheme, 'vless');
  assert.strictEqual(p.credential, 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
  assert.strictEqual(p.server, 'sg1.example.com');
  assert.strictEqual(p.port, 8443);
  assert.strictEqual(p.sni, 'sg1.example.com');
  assert.strictEqual(p.host, 'cdn.example.com');
  assert.strictEqual(p.path, '/vless-ws');
  assert.strictEqual(p.security, 'tls');
  assert.strictEqual(p.type, 'ws');
  assert.strictEqual(p.name, '新加坡 WS');
  assert.strictEqual(F.parseOriginal('not a link'), null);
  assert.strictEqual(F.parseOriginal(links.ssSip002), null);
});

test('node-fission: parse trojan original', () => {
  const F = require('../src/js/tools/node-fission.js');
  const p = F.parseOriginal(links.trojan);
  assert.strictEqual(p.scheme, 'trojan');
  assert.strictEqual(p.credential, 'p@ss word');
  assert.strictEqual(p.server, 'us1.example.com');
  assert.strictEqual(p.port, 443);
  assert.strictEqual(p.sni, 'us1.example.com');
  assert.strictEqual(p.path, 'grpc-svc');
  assert.strictEqual(p.name, '美国 Trojan');
});

test('node-fission: generate keeps every parameter, swaps address', () => {
  const F = require('../src/js/tools/node-fission.js');
  const p = F.parseOriginal(links.vlessWs);
  const out = F.generate(p, ['162.159.198.1', 'cf.example.com'],
    { prefix: '优选', numbering: true });
  assert.strictEqual(out.length, 2);
  assert.ok(out[0].startsWith(
    'vless://aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee@162.159.198.1:8443' +
    '?encryption=none&security=tls&sni=sg1.example.com&type=ws' +
    '&host=cdn.example.com&path=%2Fvless-ws#'));
  assert.strictEqual(decodeURIComponent(out[0].split('#')[1]), '优选-1');
  assert.strictEqual(decodeURIComponent(out[1].split('#')[1]), '优选-2');
  assert.ok(out[1].includes('@cf.example.com:8443?'));
  // numbering off -> address in the name; empty prefix -> original name
  const out2 = F.generate(p, ['1.2.3.4'], { prefix: '', numbering: false });
  assert.strictEqual(decodeURIComponent(out2[0].split('#')[1]),
    '新加坡 WS-1.2.3.4');
  // trojan password stays encoded, ipv6 gets brackets
  const tp = F.parseOriginal(links.trojan);
  const tout = F.generate(tp, ['2606:4700::6810:1'], { numbering: true });
  assert.ok(tout[0].startsWith('trojan://p%40ss%20word@[2606:4700::6810:1]:443?'));
  assert.ok(tout[0].includes('serviceName=grpc-svc'));
});

test('node-fission: address list cleaning, junk filter, dedup', () => {
  const F = require('../src/js/tools/node-fission.js');
  const r = F.parseAddresses([
    '162.159.198.1:443#VPS789优选域名 TOP20 | BestCF.pages.dev',
    'cfsaas.example.xyz:443#优选 | cfsaas.example.xyz',
    '1.1.1.1,2.2.2.2; 3.3.3.3\t4.4.4.4',
    '12345', '纯数字乱码', '999.999.999.999', 'not a domain!!',
    '162.159.198.1', 'CFSAAS.example.xyz', ''
  ].join('\n'));
  assert.deepStrictEqual(r.addresses,
    ['162.159.198.1', 'cfsaas.example.xyz', '1.1.1.1', '2.2.2.2',
     '3.3.3.3', '4.4.4.4']);
  assert.ok(r.dropped >= 5);
  assert.strictEqual(F.parseAddresses('').addresses.length, 0);
});

test('node-fission: catalog + bilingual strings', () => {
  const F = require('../src/js/tools/node-fission.js');
  const { TOOLS, STR } = require('../src/i18n/strings.js');
  assert.ok(TOOLS.some(t => t.slug === 'node-fission'));
  assert.strictEqual(STR.zh.tools['node-fission'].name, '节点裂变');
  assert.strictEqual(STR.en.tools['node-fission'].name, 'Node Fission');
  assert.ok(STR.zh.tools['node-fission'].faq.length >= 2);
  assert.ok(STR.en.tools['node-fission'].faq.length >= 2);
  assert.ok(STR.zh.nodeFission.generate && STR.en.nodeFission.generate);
  assert.strictEqual(F.TOP20_URL,
    'https://bestcf.pages.dev/vps789/top20.txt');
});

test('shadowrocket: proxy lines per protocol (official template format)', () => {
  const SR = require('../src/js/tools/shadowrocket.js');
  const ss = SR.proxyLine(P.parseLink(links.ssSip002));
  assert.ok(ss.startsWith('韩国 SS = ss,kr1.example.com,8388,password=secret-pass,method=aes-256-gcm'), ss);
  const vm = SR.proxyLine(P.parseLink(links.vmess));
  assert.ok(vm.includes('= vmess,hk1.example.com,443,password=11111111-2222-3333-4444-555555555555'), vm);
  assert.ok(vm.includes('alterId=0') && vm.includes('method=auto'), vm);
  assert.ok(vm.includes('tls=true') && vm.includes('obfs=websocket'), vm);
  assert.ok(vm.includes('obfs-host=cdn.example.com') && vm.includes('obfs-uri=/ws-path'), vm);
  assert.ok(vm.includes('peer=hk1.example.com'), vm);
  const vl = SR.proxyLine(P.parseLink(links.vlessWs));
  assert.ok(vl.includes('= vless,sg1.example.com,8443,password=aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'), vl);
  assert.ok(vl.includes('tls=true') && vl.includes('obfs=websocket'), vl);
  assert.ok(vl.includes('obfs-uri=/vless-ws') && vl.includes('peer=sg1.example.com'), vl);
  const tj = SR.proxyLine(P.parseLink(links.trojan));
  assert.ok(tj.includes('= trojan,us1.example.com,443,password=p@ss word'), tj);
  assert.ok(tj.includes('peer=us1.example.com'), tj);
});

test('shadowrocket: generated conf structure + rule sets', () => {
  const SR = require('../src/js/tools/shadowrocket.js');
  const built = SR.generateFromText(
    [links.vlessWs, links.ssSip002, 'garbage line'].join('\n'));
  assert.strictEqual(built.count, 2);
  assert.strictEqual(built.errors.length, 1);
  ['[General]', '[Proxy]', '[Proxy Group]', '[Rule]',
   'PROXY = select,自动选择,', '自动选择 = url-test,',
   'RULE-SET,https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Shadowrocket/Advertising/Advertising.list,REJECT',
   'RULE-SET,https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rule/Shadowrocket/China/China.list,DIRECT',
   'GEOIP,CN,DIRECT', 'FINAL,PROXY'].forEach(part =>
    assert.ok(built.conf.includes(part), part));
  assert.strictEqual(SR.generateFromText('').count, 0);
});

test('shadowrocket: recommended configs + import scheme + bilingual', () => {
  const SR = require('../src/js/tools/shadowrocket.js');
  const { TOOLS, STR } = require('../src/i18n/strings.js');
  assert.strictEqual(SR.RECOMMENDED.length, 3);
  SR.RECOMMENDED.forEach(cfg => {
    assert.ok(cfg.url.startsWith(
      'https://johnshall.github.io/Shadowrocket-ADBlock-Rules-Forever/'), cfg.url);
    assert.ok(cfg.url.endsWith('.conf'));
    assert.strictEqual(SR.importUrl(cfg.url),
      'shadowrocket://config/add/' + encodeURIComponent(cfg.url));
    ['zh', 'en'].forEach(lang => {
      const c = STR[lang].shadowrocket.configs[cfg.key];
      assert.ok(c && c.name && c.desc && c.fit && c.tags.length >= 2,
        lang + ' ' + cfg.key);
    });
  });
  assert.ok(TOOLS.some(t => t.slug === 'shadowrocket'));
  assert.strictEqual(STR.zh.tools['shadowrocket'].name, '小火箭配置');
  assert.strictEqual(STR.en.tools['shadowrocket'].name, 'Shadowrocket Config');
  assert.ok(STR.zh.tools['shadowrocket'].faq.length >= 2);
  assert.ok(STR.en.tools['shadowrocket'].faq.length >= 2);
  assert.ok(STR.zh.shadowrocket.generateNote.includes('区别'));
  assert.ok(STR.en.shadowrocket.generateNote.includes('Unlike'));
});

test('local speed entry: fission button + cf deep link', () => {
  const fs = require('fs');
  const path = require('path');
  const { STR } = require('../src/i18n/strings.js');
  assert.strictEqual(STR.zh.nodeFission.localSpeedTool, '本地测速软件下载');
  assert.ok(STR.en.nodeFission.localSpeedTool);
  const fissionUi = fs.readFileSync(
    path.join(__dirname, '../src/js/ui/node-fission-ui.js'), 'utf8');
  assert.ok(fissionUi.includes("ctx.toolUrl('cf-preferred') + '?tab=local'"));
  assert.ok(fissionUi.includes('nf.localSpeedTool'));
  /* Both CF links open a new tab so pasted content is not lost. */
  const blankLinks = fissionUi.match(
    /cf-link" target="_blank" '\s*\+\s*'rel="noopener" href="/g) || [];
  assert.strictEqual(blankLinks.length, 2);
  assert.ok(fissionUi.includes("esc(nf.pickFromCf)"));
  /* Step-2 address box is tall enough to see a pasted list. */
  const css = fs.readFileSync(
    path.join(__dirname, '../src/css/main.css'), 'utf8');
  assert.ok(css.includes('.nf-input{min-height:0;height:170px}'));
  assert.ok(css.includes('.nf-input{height:140px}'));
  /* Count badge + result title show quantities prominently, bilingual. */
  assert.strictEqual(STR.zh.nodeFission.addrCount, '已识别 {n} 个地址');
  assert.ok(STR.en.nodeFission.addrCount.includes('{n}'));
  assert.strictEqual(STR.zh.nodeFission.resultTitle, '生成结果（{n} 条）');
  assert.ok(STR.en.nodeFission.resultTitle.includes('{n}'));
  assert.ok(fissionUi.includes('nf-count-badge'));
  assert.ok(fissionUi.includes('nfResultHead'));
  assert.ok(css.includes('.nf-count-badge{'));
  const cfUi = fs.readFileSync(
    path.join(__dirname, '../src/js/ui/cf-preferred-ui.js'), 'utf8');
  assert.ok(cfUi.includes("local: 'localSpeed'"));
  assert.ok(cfUi.includes('activateTab(startTab)'));
  assert.ok(cfUi.includes('window.location.hash'));
  const app = fs.readFileSync(
    path.join(__dirname, '../src/js/app.js'), 'utf8');
  assert.ok(app.includes("h.split('?')[0]"));
});

/* Async tests: multi-mirror fetch fallback (mock fetch). */
test('sidebar: share url zh/en canonical', () => {
  const SB = require('../src/js/ui/sidebar.js');
  assert.strictEqual(SB.shareUrl('https://clash.99688988.xyz', 'zh', 'node-fission'),
    'https://clash.99688988.xyz/tools/node-fission/');
  assert.strictEqual(SB.shareUrl('https://clash.99688988.xyz/', 'en', 'node-fission'),
    'https://clash.99688988.xyz/en/tools/node-fission/');
});

test('sidebar: tag cloud complete, current active, 996 external', () => {
  const SB = require('../src/js/ui/sidebar.js');
  const { TOOLS, EXTERNAL_TOOLS, STR } = require('../src/i18n/strings.js');
  const order = TOOLS.map(t => t.slug)
    .concat(EXTERNAL_TOOLS.map(t => 'ext:' + t.key)).concat(['ext:more']);
  const tags = SB.buildTags({
    t: STR.zh, tools: TOOLS, extTools: EXTERNAL_TOOLS, order,
    toolUrl: s => '/tools/' + s + '/',
    externalToolUrl: p => 'https://99688988.xyz' + p,
    externalHomeUrl: 'https://99688988.xyz/', currentSlug: 'cf-preferred'
  });
  assert.strictEqual(tags.length, TOOLS.length + EXTERNAL_TOOLS.length + 1);
  const active = tags.filter(t => t.active);
  assert.strictEqual(active.length, 1);
  assert.strictEqual(active[0].key, 'cf-preferred');
  assert.strictEqual(active[0].href, '/tools/cf-preferred/');
  const ext = tags.filter(t => t.external);
  assert.strictEqual(ext.length, EXTERNAL_TOOLS.length + 1);
  assert.ok(ext.every(t => t.href.indexOf('https://99688988.xyz') === 0));
  assert.ok(tags.every(t => t.name && t.href));
});

test('sidebar: html share box, active tag, ad hidden when empty', () => {
  const SB = require('../src/js/ui/sidebar.js');
  const { TOOLS, EXTERNAL_TOOLS, STR } = require('../src/i18n/strings.js');
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const order = TOOLS.map(t => t.slug)
    .concat(EXTERNAL_TOOLS.map(t => 'ext:' + t.key)).concat(['ext:more']);
  const ctx = {
    t: STR.en, lang: 'en', esc, tools: TOOLS, extTools: EXTERNAL_TOOLS,
    homeOrder: order, toolUrl: s => '/en/tools/' + s + '/',
    externalToolUrl: p => 'https://99688988.xyz/en' + p,
    CFG: { baseUrl: 'https://clash.99688988.xyz', externalToolsUrl: 'https://99688988.xyz/' },
    sidebarAdHtml: () => ''
  };
  const html = SB.html(ctx, 'shadowrocket');
  assert.ok(html.includes('value="https://clash.99688988.xyz/en/tools/shadowrocket/"'));
  assert.ok(html.includes('id="shareCopy"'));
  assert.ok(html.includes('Share this page') && html.includes('Other Tools'));
  assert.ok(/side-tag active" href="\/en\/tools\/shadowrocket\/" aria-current="page"/.test(html));
  assert.ok(html.includes('target="_blank" rel="noopener"'));
  assert.ok(!html.includes('ad-slot'), 'empty ad config leaves no box');
  ctx.sidebarAdHtml = () => '<div class="ad-slot">AD</div>';
  assert.ok(SB.html(ctx, 'shadowrocket').includes('ad-slot'));
  assert.ok(STR.zh.sidebar.share && STR.zh.sidebar.otherTools);
});

async function asyncTests() {
  const FT = require('../src/js/tools/fetch-text.js');
  const okResp = text => ({ ok: true, status: 200, text: async () => text });

  await testAsync('fetch-text: bestcf mirror order pages>raw>jsdelivr', async () => {
    assert.deepStrictEqual(FT.bestcfUrls('vps789/top20.txt'), [
      'https://bestcf.pages.dev/vps789/top20.txt',
      'https://raw.githubusercontent.com/free-nodes/bestcf/main/vps789/top20.txt',
      'https://cdn.jsdelivr.net/gh/free-nodes/bestcf@main/vps789/top20.txt'
    ]);
    assert.deepStrictEqual(
      FT.mirrorUrls('https://bestcf.pages.dev/domain/all.txt'),
      FT.bestcfUrls('domain/all.txt'));
  });

  await testAsync('fetch-text: third-party raw gets jsdelivr mirror', async () => {
    assert.deepStrictEqual(
      FT.mirrorUrls('https://raw.githubusercontent.com/cmliu/WorkerVless2sub/refs/heads/main/addressesapi.txt'),
      ['https://raw.githubusercontent.com/cmliu/WorkerVless2sub/refs/heads/main/addressesapi.txt',
       'https://cdn.jsdelivr.net/gh/cmliu/WorkerVless2sub@main/addressesapi.txt']);
    assert.deepStrictEqual(FT.mirrorUrls('https://example.com/x.txt'),
      ['https://example.com/x.txt']);
  });

  await testAsync('fetch-text: first mirror fails, second succeeds', async () => {
    const tried = [];
    const text = await FT.fetchBestcf('vps789/top20.txt', async url => {
      tried.push(url);
      if (url.includes('bestcf.pages.dev')) throw new TypeError('Failed to fetch');
      return okResp('cf1.example.com\ncf2.example.com');
    });
    assert.strictEqual(text, 'cf1.example.com\ncf2.example.com');
    assert.strictEqual(tried.length, 2);
    assert.ok(tried[1].includes('raw.githubusercontent.com'));
  });

  await testAsync('fetch-text: non-OK counts as failure, falls through', async () => {
    const text = await FT.fetchWithMirrors(
      'https://raw.githubusercontent.com/a/b/refs/heads/main/x.txt',
      async url => url.includes('jsdelivr')
        ? okResp('from-jsdelivr')
        : { ok: false, status: 404, text: async () => 'nope' });
    assert.strictEqual(text, 'from-jsdelivr');
  });

  await testAsync('fetch-text: all mirrors fail rejects with urls', async () => {
    let err = null;
    try {
      await FT.fetchBestcf('vps789/top20.txt', async () => {
        throw new TypeError('Failed to fetch');
      });
    } catch (e) { err = e; }
    assert.ok(err && err.urls && err.urls.length === 3);
  });
}
async function testAsync(name, fn) {
  try { await fn(); passed++; console.log('ok -', name); }
  catch (e) { failed++; console.log('FAIL -', name, '\n   ', e.message); }
}


const DN = require('../src/js/tools/download-name.js');
const fixedDate = new Date(2026, 11, 25);

test('download name: renamed batch common prefix + date', () => {
  const names = ['YouTube it头条1225_1', 'YouTube it头条1225_2',
    'YouTube it头条1225_3', 'YouTube it头条1225_比利时_4'];
  assert.strictEqual(DN.nodesFileName(names, '.txt', fixedDate),
    'YouTube-it头条1225-20261225.txt');
});

test('download name: region suffixes fall away, indexes stripped', () => {
  assert.strictEqual(DN.commonPrefix(['科技共享_香港_1', '科技共享_日本_2']), '科技共享');
  assert.strictEqual(DN.stripIndex('节点 (3)'), '节点');
  assert.strictEqual(DN.stripIndex('头条1225'), '头条1225');
});

test('download name: illegal chars cleaned, fallback and truncation', () => {
  assert.strictEqual(DN.cleanPart('a/b:c*d?e"f<g>h|i j'), 'a-b-c-d-e-f-g-h-i-j');
  assert.strictEqual(DN.nodesFileName(['香港', '日本'], '.txt', fixedDate),
    'nodes-20261225.txt');
  assert.strictEqual(DN.nodesFileName([], '.txt', fixedDate), 'nodes-20261225.txt');
  assert.ok(Array.from(DN.commonPrefix(['x'.repeat(60) + '_1'])).length <= 40);
});

test('download name: dated() inserts date once', () => {
  assert.strictEqual(DN.dated('clash-config.yaml', fixedDate), 'clash-config-20261225.yaml');
  assert.strictEqual(DN.dated('优选域名Top20-20261225.txt', fixedDate), '优选域名Top20-20261225.txt');
  assert.strictEqual(DN.dateStamp(fixedDate), '20261225');
});

const SC = require('../src/js/tools/sub-convert.js');
test('sub-convert: link assembly and encoding', () => {
  const link = SC.buildLink({ backend: 'https://api.v1.mk', target: 'clash',
    urlsText: 'https://example.com/sub?token=a b' });
  assert.strictEqual(link, 'https://api.v1.mk/sub?target=clash&url=' +
    encodeURIComponent('https://example.com/sub?token=a b'));
});
test('sub-convert: multi-link merge and custom backend', () => {
  assert.strictEqual(SC.mergeUrls(' https://a.example/sub \n\nhttps://b.example/sub '),
    'https://a.example/sub|https://b.example/sub');
  assert.strictEqual(SC.normalizeBackend('sub.example.com/'), 'https://sub.example.com');
  const link = SC.buildLink({ backend: 'sub.example.com', target: 'singbox',
    urlsText: 'https://a.example/sub\nhttps://b.example/sub', emoji: true,
    config: SC.CONFIGS[1].url, exclude: '官网' });
  assert.ok(link.startsWith('https://sub.example.com/sub?target=singbox&url='));
  assert.ok(link.includes(encodeURIComponent('https://a.example/sub|https://b.example/sub')));
  assert.ok(link.includes('config=' + encodeURIComponent(SC.CONFIGS[1].url)));
  assert.ok(link.includes('emoji=true'));
  assert.ok(link.includes('exclude=' + encodeURIComponent('官网')));
  assert.strictEqual(SC.buildLink({ backend: '', urlsText: 'x' }), '');
  assert.strictEqual(SC.buildLink({ backend: 'https://api.v1.mk', urlsText: ' ' }), '');
});
test('sub-convert: catalog and bilingual strings', () => {
  const i18n = require('../src/i18n/strings.js');
  assert.ok(i18n.TOOLS.some(t => t.slug === 'sub-convert'));
  ['zh', 'en'].forEach(l => {
    assert.ok(i18n.STR[l].tools['sub-convert'].name);
    assert.ok(i18n.STR[l].subConvert.privacy);
    assert.ok(i18n.STR[l].subConvert.backends.feiyang);
    SC.BACKENDS.forEach(b => {
      assert.ok(i18n.STR[l].subConvert.backends[b.key], l + ' label ' + b.key);
      assert.ok(i18n.STR[l].subConvert.backendNotes[b.key], l + ' note ' + b.key);
    });
    assert.ok(i18n.STR[l].subConvert.backendNotes.custom);
  });
  assert.strictEqual(SC.BACKENDS.length, 4);
  assert.deepStrictEqual(SC.BACKENDS.map(b => b.url),
    ['https://api.v1.mk', 'https://sub.v1.mk',
     'https://subapi.cmliussss.net', 'https://sub.fxxk.dedyn.io']);
  assert.ok(SC.BACKENDS[3].warn);
  assert.ok(i18n.STR.zh.subConvert.backendNotes.fxxk.includes('示例节点'));
  assert.ok(i18n.STR.en.subConvert.backendNotes.fxxk.includes('sample node'));
});

test('sub-convert: remote config groups and bilingual notes', () => {
  const i18n = require('../src/i18n/strings.js');
  assert.deepStrictEqual(SC.CONFIG_GROUPS.map(g => g.key), ['general', 'acl']);
  assert.strictEqual(SC.CONFIGS.length, 9);
  assert.strictEqual(SC.CONFIGS[0].url, '');
  SC.CONFIGS.slice(1).forEach(c => {
    assert.ok(c.url.startsWith(
      'https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/master/Clash/config/ACL4SSR_Online'), c.key);
    assert.ok(c.url.endsWith('.ini'), c.key);
  });
  assert.ok(SC.CONFIGS.some(c => c.url.endsWith('ACL4SSR_Online_Mini_Ai.ini')));
  assert.ok(SC.CONFIGS.some(c => c.url.endsWith('ACL4SSR_Online_NoReject.ini')));
  ['zh', 'en'].forEach(l => {
    const sc = i18n.STR[l].subConvert;
    SC.CONFIG_GROUPS.forEach(g => assert.ok(sc.configGroups[g.key], l + ' group ' + g.key));
    assert.ok(sc.configGroups.custom);
    SC.CONFIGS.forEach(c => {
      assert.ok(sc.configs[c.key], l + ' config label ' + c.key);
      assert.ok(sc.configNotes[c.key], l + ' config note ' + c.key);
    });
    assert.ok(sc.configNotes.custom);
    assert.ok(sc.urlsPh);
  });
  assert.ok(i18n.STR.zh.subConvert.urlsPh.includes('单节点'));
  assert.ok(i18n.STR.zh.subConvert.configNotes.default.includes('不同后端'));
});

asyncTests().then(() => {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
});
