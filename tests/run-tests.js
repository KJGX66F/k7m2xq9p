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
  ['domains', 'regions', 'isp', 'all', 'proxyIp'].forEach(k => {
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
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
