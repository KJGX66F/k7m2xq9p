/* Client download directory: official release pages / official store pages only.
 * No version numbers (they go stale), no third-party download sites.
 * Every URL was reachability-checked on 2026-12-22 (all HTTP 200 after redirects;
 * FlClash repo now lives under concord-net). */
(function (root) {
  'use strict';
  var GH = {
    v2rayn: 'https://github.com/2dust/v2rayN/releases',
    v2rayng: 'https://github.com/2dust/v2rayNG/releases',
    verge: 'https://github.com/clash-verge-rev/clash-verge-rev/releases',
    flclash: 'https://github.com/concord-net/FlClash/releases',
    hiddify: 'https://github.com/hiddify/hiddify-app/releases',
    nekobox: 'https://github.com/MatsuriDayo/NekoBoxForAndroid/releases',
    nekoray: 'https://github.com/MatsuriDayo/nekoray/releases',
    singbox: 'https://github.com/SagerNet/sing-box/releases'
  };
  var CLIENTS = [
    { platform: 'windows', items: [
      { name: 'v2rayN', url: GH.v2rayn, note: { zh: 'Windows 常用客户端，支持 vmess / vless / trojan / ss', en: 'Popular Windows client for vmess / vless / trojan / ss' } },
      { name: 'Clash Verge Rev', url: GH.verge, note: { zh: 'Clash / Mihomo 图形客户端，导入 YAML 配置使用', en: 'Clash / Mihomo GUI client; import a YAML profile' } },
      { name: 'FlClash', url: GH.flclash, note: { zh: '跨平台 Clash 客户端，界面简洁', en: 'Cross-platform Clash client with a clean UI' } },
      { name: 'Hiddify', url: GH.hiddify, note: { zh: '跨平台客户端，支持订阅导入', en: 'Cross-platform client with subscription import' } },
      { name: 'NekoRay', url: GH.nekoray, note: { zh: '支持多种协议的桌面客户端', en: 'Desktop client supporting many protocols' } },
      { name: 'sing-box', url: GH.singbox, note: { zh: '官方核心程序，适合进阶用户', en: 'Official core binary for advanced users' } }
    ] },
    { platform: 'android', items: [
      { name: 'v2rayNG', url: GH.v2rayng, note: { zh: '安卓常用客户端，扫码或粘贴链接导入', en: 'Popular Android client; import by QR code or link' } },
      { name: 'FlClash', url: GH.flclash, note: { zh: '安卓 Clash 客户端，支持订阅与 YAML', en: 'Android Clash client; subscriptions and YAML' } },
      { name: 'Hiddify', url: GH.hiddify, note: { zh: '跨平台客户端，支持订阅导入', en: 'Cross-platform client with subscription import' } },
      { name: 'NekoBox', url: GH.nekobox, note: { zh: '支持多种协议的安卓客户端', en: 'Android client supporting many protocols' } },
      { name: 'sing-box', url: GH.singbox, note: { zh: '官方核心程序，适合进阶用户', en: 'Official core binary for advanced users' } }
    ] },
    { platform: 'macos', items: [
      { name: 'Clash Verge Rev', url: GH.verge, note: { zh: 'Clash / Mihomo 图形客户端，导入 YAML 配置使用', en: 'Clash / Mihomo GUI client; import a YAML profile' } },
      { name: 'FlClash', url: GH.flclash, note: { zh: '跨平台 Clash 客户端，界面简洁', en: 'Cross-platform Clash client with a clean UI' } },
      { name: 'Hiddify', url: GH.hiddify, note: { zh: '跨平台客户端，支持订阅导入', en: 'Cross-platform client with subscription import' } },
      { name: 'sing-box', url: GH.singbox, note: { zh: '官方核心程序，适合进阶用户', en: 'Official core binary for advanced users' } },
      { name: 'Surge', url: 'https://nssurge.com/', note: { zh: '付费客户端，官网下载', en: 'Paid client; download from the official site' } }
    ] },
    { platform: 'ios', items: [
      { name: 'Shadowrocket', url: 'https://apps.apple.com/app/shadowrocket/id932747118', note: { zh: 'App Store 付费应用，扫码导入节点', en: 'Paid App Store app; import nodes by QR code' } },
      { name: 'Stash', url: 'https://apps.apple.com/app/stash/id1596063349', note: { zh: 'App Store 付费应用，兼容 Clash 配置', en: 'Paid App Store app; works with Clash configs' } },
      { name: 'Quantumult X', url: 'https://apps.apple.com/app/quantumult-x/id1443988620', note: { zh: 'App Store 付费应用', en: 'Paid App Store app' } },
      { name: 'Surge', url: 'https://apps.apple.com/app/surge-5/id1442620678', note: { zh: 'App Store 付费应用', en: 'Paid App Store app' } }
    ] },
    { platform: 'linux', items: [
      { name: 'Clash Verge Rev', url: GH.verge, note: { zh: 'Clash / Mihomo 图形客户端，导入 YAML 配置使用', en: 'Clash / Mihomo GUI client; import a YAML profile' } },
      { name: 'FlClash', url: GH.flclash, note: { zh: '跨平台 Clash 客户端，界面简洁', en: 'Cross-platform Clash client with a clean UI' } },
      { name: 'Hiddify', url: GH.hiddify, note: { zh: '跨平台客户端，支持订阅导入', en: 'Cross-platform client with subscription import' } },
      { name: 'NekoRay', url: GH.nekoray, note: { zh: '支持多种协议的桌面客户端', en: 'Desktop client supporting many protocols' } },
      { name: 'sing-box', url: GH.singbox, note: { zh: '官方核心程序，适合进阶用户', en: 'Official core binary for advanced users' } }
    ] }
  ];
  var api = { CLIENTS: CLIENTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.clients = api;
})(typeof window !== 'undefined' ? window : globalThis);
