/* Cloudflare preferred IP / domain source lists (third-party public projects).
 * Fetched live in the visitor's browser; this site hosts no copy of the data.
 * Every URL was reachability-checked on 2026-12-22 (HTTP 200).
 * Senflare IPlist-Pro returned 404 that day and was dropped.
 * bestcf.pages.dev and raw.githubusercontent.com send CORS headers, so the
 * browser can fetch them directly; 090227.pages.dev does not, so the ISP
 * lists are plain outbound links only. */
(function (root) {
  'use strict';
  var BESTCF = 'https://bestcf.pages.dev/';
  var RAW = 'https://raw.githubusercontent.com/';

  function src(id, zh, en, url) {
    return { id: id, name: { zh: zh, en: en }, url: url, file: id + '.txt' };
  }

  var GROUPS = [
    { key: 'domains', sources: [
      src('cf-domain-all', '全部优选域名', 'All preferred domains', BESTCF + 'domain/all.txt'),
      src('cf-domain-top20', '优选域名 Top20', 'Preferred domains Top 20', BESTCF + 'vps789/top20.txt')
    ] },
    { key: 'regions', sources: [
      src('cf-sg', '新加坡 SG', 'Singapore (SG)', BESTCF + 'gslege/SG.txt'),
      src('cf-de', '德国 DE', 'Germany (DE)', BESTCF + 'gslege/DE.txt'),
      src('cf-us', '美国 US', 'United States (US)', BESTCF + 'gslege/US.txt'),
      src('cf-nl', '荷兰 NL', 'Netherlands (NL)', BESTCF + 'gslege/NL.txt'),
      src('cf-jp', '日本 JP', 'Japan (JP)', BESTCF + 'gslege/JP.txt')
    ] },
    { key: 'others', sources: [
      src('cf-cmliu', 'cmliu 优选列表', 'cmliu list', BESTCF + 'cmliu/all.txt'),
      src('cf-cmliu2', 'cmliu2 优选列表（大）', 'cmliu2 list (large)', BESTCF + 'cmliu2/all.txt'),
      src('cf-ircf', 'ircf IPv4 列表', 'ircf IPv4 list', BESTCF + 'ircf/ipv4.txt'),
      src('cf-kristi', 'kristi 优选列表', 'kristi list', BESTCF + 'kristi/all.txt'),
      src('cf-lajiao', 'lajiao 优选列表', 'lajiao list', BESTCF + 'lajiao/all.txt'),
      src('cf-lzj', 'lzj 优选列表', 'lzj list', BESTCF + 'lzj/all.txt'),
      src('cf-moistr', 'moistr 优选列表', 'moistr list', BESTCF + 'moistr/all.txt'),
      src('cf-cmliu-api', 'cmliu addressesapi', 'cmliu addressesapi',
        RAW + 'cmliu/WorkerVless2sub/refs/heads/main/addressesapi.txt'),
      src('cf-einsitang', 'einsitang fastips', 'einsitang fastips',
        RAW + 'einsitang/my-fast-cf-ip/refs/heads/master/fastips.txt'),
      src('cf-gshtwy', 'gshtwy wetest 列表', 'gshtwy wetest list',
        RAW + 'gshtwy/CF-DNS-Clone/refs/heads/main/wetest-cloudflare-v4.txt'),
      src('cf-hubbylei', 'hubbylei bestcf', 'hubbylei bestcf',
        RAW + 'hubbylei/bestcf/refs/heads/main/bestcf.txt'),
      src('cf-joname1', 'joname1 IPv4 列表', 'joname1 IPv4 list',
        RAW + 'joname1/BestCFip/refs/heads/main/ipv4.txt'),
      src('cf-ymyuuu', 'ymyuuu bestcfv4', 'ymyuuu bestcfv4',
        RAW + 'ymyuuu/IPDB/refs/heads/main/BestCF/bestcfv4.txt'),
      src('cf-yuanxiawan', 'yuanxiawan cfip', 'yuanxiawan cfip',
        RAW + 'yuanxiawan/cfipv4db/refs/heads/main/cfip.txt')
    ] }
  ];

  /* Per-ISP lists (090227): no CORS headers, so link out instead of fetching. */
  var ISP_LINKS = [
    { id: 'isp-all', name: { zh: '三网优选', en: 'All ISPs' },
      url: 'https://090227.pages.dev/bestcf?isp=all&ips=20' },
    { id: 'isp-ct', name: { zh: '电信优选', en: 'China Telecom' },
      url: 'https://090227.pages.dev/bestcf?isp=ct&ips=50' },
    { id: 'isp-cu', name: { zh: '联通优选', en: 'China Unicom' },
      url: 'https://090227.pages.dev/bestcf?isp=cu&ips=50' },
    { id: 'isp-cmcc', name: { zh: '移动优选', en: 'China Mobile' },
      url: 'https://090227.pages.dev/bestcf?isp=cmcc&ips=50' }
  ];

  function proxyIp(code, zh, en) {
    return { code: code, name: { zh: zh, en: en },
      domain: code ? 'ProxyIP.' + code + '.CMLiussss.net' : 'ProxyIP.CMLiussss.net' };
  }
  var PROXY_IP = [
    { key: 'global', items: [proxyIp('', '全球', 'Global')] },
    { key: 'asia', items: [
      proxyIp('HK', '香港', 'Hong Kong'), proxyIp('SG', '新加坡', 'Singapore'),
      proxyIp('JP', '日本', 'Japan'), proxyIp('KR', '韩国', 'South Korea'),
      proxyIp('IN', '印度', 'India')
    ] },
    { key: 'europe', items: [
      proxyIp('GB', '英国', 'United Kingdom'), proxyIp('FR', '法国', 'France'),
      proxyIp('DE', '德国', 'Germany'), proxyIp('NL', '荷兰', 'Netherlands'),
      proxyIp('SE', '瑞典', 'Sweden'), proxyIp('FI', '芬兰', 'Finland'),
      proxyIp('PL', '波兰', 'Poland'), proxyIp('RU', '俄罗斯', 'Russia'),
      proxyIp('CH', '瑞士', 'Switzerland'), proxyIp('LV', '拉脱维亚', 'Latvia')
    ] },
    { key: 'northAmerica', items: [
      proxyIp('US', '美国', 'United States'), proxyIp('CA', '加拿大', 'Canada')
    ] }
  ];

  /* Whole-repository discovery (free-nodes/bestcf): the UI lists every
   * .txt via the GitHub trees API, then fetches from the Pages mirror
   * (CORS *), falling back to raw.githubusercontent.com per file. */
  var REPO = {
    treeUrl: 'https://api.github.com/repos/free-nodes/bestcf/git/trees/main?recursive=1',
    pagesBase: BESTCF,
    rawBase: RAW + 'free-nodes/bestcf/main/'
  };

  /* Local speed-test software (XIU2/CloudflareSpeedTest, open source).
   * Download buttons use GitHub's releases/latest/download/ redirect so
   * they always fetch the newest official build — no version pinned in
   * the page. Asset names verified against v2.3.5 on 2026-12-22. */
  var CFST = 'https://github.com/XIU2/CloudflareSpeedTest';
  function dl(id, zh, en, asset) {
    return { id: id, name: { zh: zh, en: en }, asset: asset,
      url: CFST + '/releases/latest/download/' + asset };
  }
  var LOCAL_SPEED_TEST = {
    repoUrl: CFST,
    releasesUrl: CFST + '/releases',
    downloads: [
      dl('cfst-win-amd64', 'Windows 64位', 'Windows 64-bit', 'cfst_windows_amd64.zip'),
      dl('cfst-win-arm64', 'Windows ARM64', 'Windows ARM64', 'cfst_windows_arm64.zip'),
      dl('cfst-mac-intel', 'macOS Intel', 'macOS Intel', 'cfst_darwin_amd64.zip'),
      dl('cfst-mac-arm64', 'macOS Apple芯片', 'macOS Apple Silicon', 'cfst_darwin_arm64.zip'),
      dl('cfst-linux-amd64', 'Linux 64位', 'Linux 64-bit', 'cfst_linux_amd64.tar.gz'),
      dl('cfst-linux-arm64', 'Linux ARM64', 'Linux ARM64', 'cfst_linux_arm64.tar.gz')
    ]
  };

  var api = { GROUPS: GROUPS, ISP_LINKS: ISP_LINKS, PROXY_IP: PROXY_IP,
    REPO: REPO, LOCAL_SPEED_TEST: LOCAL_SPEED_TEST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.cfSources = api;
})(typeof window !== 'undefined' ? window : globalThis);
