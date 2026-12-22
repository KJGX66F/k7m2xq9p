/* UI strings (zh / en) and tool catalog. */
(function (root) {
  'use strict';
  var TOOLS = [
    { slug: 'node-to-clash', icon: 'convert', cat: 'node' },
    { slug: 'clash-to-node', icon: 'reverse', cat: 'node' },
    { slug: 'node-tools', icon: 'wrench', cat: 'node' },
    { slug: 'subscription-merge', icon: 'merge', cat: 'node' },
    { slug: 'subscription-manager', icon: 'folder', cat: 'node' },
    { slug: 'qr-code', icon: 'qr', cat: 'node' },
    { slug: 'clash-tools', icon: 'sliders', cat: 'clash' },
    { slug: 'clash-template', icon: 'template', cat: 'clash' },
    { slug: 'clients', icon: 'download', cat: 'clients' }
  ];

  /* General utilities live on the owner's 996 IT-tools site; cards link
   * straight to the matching tool page (URLs verified 2026-12-22, zh + en). */
  var EXTERNAL_TOOLS = [
    { key: 'base64', icon: 'base64', cat: 'general', path: '/base64-string-converter' },
    { key: 'unicode', icon: 'unicode', cat: 'general', path: '/text-to-unicode' },
    { key: 'url', icon: 'link', cat: 'general', path: '/url-encoder' },
    { key: 'json', icon: 'braces', cat: 'general', path: '/json-prettify' },
    { key: 'yaml', icon: 'list', cat: 'general', path: '/yaml-prettify' }
  ];
  var CATEGORIES = ['all', 'node', 'clash', 'general', 'clients'];

  var STR = {
    zh: {
      siteName: '配置小助手',
      tagline: '配置格式转换工具，打开就能用',
      localNote: '全部工具在你的浏览器本地运行，粘贴的内容不会上传到任何服务器。',
      nav: { home: '首页', tools: '工具', sponsor: '赞赏', language: '语言', dark: '深色模式', menu: '菜单', github: 'GitHub', navigation: '导航站' },
      tools: {
        'node-to-clash': { name: '节点转 Clash', desc: '粘贴 vmess / vless / trojan / ss 节点链接，一键生成 Clash 配置文件',
          inputLabel: '粘贴节点链接（每行一条，也可直接粘贴 base64 订阅文本）',
          placeholder: 'vmess://...\nvless://...\nss://...',
          action: '生成 Clash 配置', outputLabel: 'Clash 配置（YAML）',
          faq: [['支持哪些协议？', 'vmess、vless（含 Reality）、trojan、shadowsocks，含 ws / grpc 传输与 TLS、SNI 等常见参数。'],
                ['粘贴的内容会被上传吗？', '不会。转换完全在你的浏览器本地完成，页面不会把内容发送到任何服务器。'],
                ['生成的配置怎么用？', '复制或下载 .yaml 文件后，在 Clash / Mihomo 客户端里导入为本地配置即可。']] },
        'clash-to-node': { name: 'Clash 转节点', desc: '粘贴 Clash 配置文件，反向提取出节点分享链接',
          inputLabel: '粘贴 Clash 配置（YAML）',
          placeholder: 'proxies:\n  - name: ...\n    type: vmess\n    ...',
          action: '提取节点链接', outputLabel: '节点链接（每行一条）',
          faq: [['能提取哪些节点？', '配置 proxies 段里的 vmess、vless、trojan、shadowsocks 节点，尽量完整保留传输与 TLS 参数。'],
                ['粘贴的内容会被上传吗？', '不会。解析完全在你的浏览器本地完成。']] },
        'node-tools': { name: '节点工具', desc: '导入节点成表格：勾选、重命名（带实时预览）、去重、筛选、下载',
          inputLabel: '粘贴节点链接（每行一条，也可粘贴 base64 订阅文本）',
          placeholder: 'vmess://...\nvless://...\nss://...',
          action: '处理节点', outputLabel: '处理结果（节点链接）',
          faq: [['去重有哪两种方式？', '「完全相同」只去掉一模一样的链接；「同服务器」会把协议、服务器、端口、凭据都相同的节点视为重复，即使名字不同。'],
                ['地区筛选靠什么判断？', '根据节点名称里的地区关键词（如香港、日本、US）识别，名称里没有地区信息的节点会被筛掉。']] },
        'subscription-merge': { name: '订阅合并', desc: '把多份订阅文本合并去重，生成一份新的订阅',
          inputLabel: '粘贴订阅文本（可粘贴多份 base64 订阅或节点链接，空行分隔）',
          placeholder: '粘贴第一份订阅...\n\n粘贴第二份订阅...',
          action: '合并订阅', outputLabel: '合并后的订阅（base64）',
          faq: [['节点会上传吗？', '不会。全部在你的浏览器本地处理，不托管任何数据；处理完复制或下载文件导入客户端即可。'],
                ['重复节点怎么处理？', '协议、服务器、端口、凭据相同的节点只保留一条。']] },
        'qr-code': { name: '二维码工具', desc: '把节点链接或订阅文本生成二维码，手机扫码导入',
          inputLabel: '粘贴节点链接或任意文本',
          placeholder: 'vmess://...',
          action: '生成二维码', outputLabel: '二维码',
          faq: [['二维码在哪里生成？', '在你的浏览器本地生成，不调用任何外部二维码接口，内容不会外泄。'],
                ['内容太长生成不了怎么办？', '二维码容量有限，超长订阅文本请改用文件导入；单条节点链接一般没问题。']] },
        'clash-tools': { name: 'Clash 工具', desc: '换模板、批量改名、按地区或关键词过滤、添加常用设置',
          inputLabel: '粘贴 Clash 配置（YAML）', placeholder: 'proxies:\n  - name: ...\n    type: vmess\n    ...',
          action: '生成新配置', outputLabel: '处理后的 Clash 配置（YAML）',
          faq: [['三种模板有什么区别？', '基础版只有代理组和国内直连规则；规则分流版多一个自动测速组和局域网直连规则；全局版所有流量走代理。'],
                ['原来的规则会保留吗？', '不会。本工具按所选模板重新生成配置，只保留过滤后的节点；原配置的自定义规则请先备份。'],
                ['粘贴的内容会被上传吗？', '不会。处理完全在你的浏览器本地完成。']] },
        'clash-template': { name: '自定义 Clash 模板', desc: '用自己的模板生成 Clash 配置，模板保存在本机浏览器',
          inputLabel: '粘贴节点链接或订阅文本', placeholder: 'vmess://...\nvless://...\nss://...',
          action: '按模板生成', outputLabel: '生成的 Clash 配置（YAML）',
          faq: [['占位符怎么用？', '单独一行写 {{proxies}} 会替换成节点列表；{{proxy-names}} 替换成节点名称列表；{{proxy-names-inline}} 可写在 [ ] 里逗号分隔；{{count}} 是节点数量。'],
                ['模板存在哪里？', '保存在你本机浏览器的 localStorage 里，不上传；换浏览器或清缓存会丢失，重要模板请另行备份。']] },
        'subscription-manager': { name: '订阅文件管理', desc: '在本机浏览器保存多份订阅，一键转 Clash、转节点、生成二维码',
          inputLabel: '订阅内容（节点链接或 base64 订阅文本）', placeholder: 'vmess://...\n或粘贴整份 base64 订阅',
          action: '保存订阅', outputLabel: '转换结果',
          faq: [['订阅存在哪里？安全吗？', '只保存在你本机浏览器的 localStorage 里，不上传任何服务器，也不会生成在线订阅链接。换设备或换浏览器不会互通，请用导出备份迁移。'],
                ['能生成在线订阅链接或短链接吗？', '不能。本站不托管数据；需要订阅文件时，用转换结果下载成文件导入客户端。']] },
        'clients': { name: '客户端下载', desc: '主流客户端官方下载入口，按平台分组',
          inputLabel: '', placeholder: '', action: '', outputLabel: '',
          faq: [['链接是官方的吗？', '全部指向项目官方仓库的 Releases 页、官方商店页或官网，不放第三方下载站和网盘。下载后请自行核对来源与文件签名。'],
                ['为什么不写版本号？', '版本号更新很快，写死容易过期；点进官方发布页下载最新版即可。']] }
      },
      externalTools: {
        base64: { name: 'Base64 工具', desc: 'Base64 编码 / 解码，支持中文，点击在 996 工具站打开' },
        unicode: { name: 'Unicode 工具', desc: '文本与 Unicode 转义互转，点击在 996 工具站打开' },
        url: { name: 'URL 工具', desc: 'URL 编码 / 解码，点击在 996 工具站打开' },
        json: { name: 'JSON 工具', desc: 'JSON 格式化、校验与压缩，点击在 996 工具站打开' },
        yaml: { name: 'Yaml 工具', desc: 'YAML 格式化与校验，点击在 996 工具站打开' }
      },
      categories: { all: '全部', node: '节点与订阅', clash: 'Clash', general: '通用工具', clients: '客户端下载' },
      external: { name: '更多工具', desc: '86 个在线小工具，点击在 996 工具站使用', badge: '996工具站' },
      common: {
        copy: '复制', copied: '已复制', download: '下载', clear: '清空', sample: '填入示例', upload: '上传文件',
        result: '结果', count: '共 {n} 条', removed: '去掉重复 {n} 条', errors: '{n} 行无法识别，已跳过',
        empty: '请先粘贴内容', noResult: '没有可处理的内容，请检查粘贴的格式',
        ad: '广告', step1: '粘贴内容', step2: '点按钮转换', step3: '复制或下载',
        faqTitle: '常见问题', backHome: '返回首页'
      },
      nodeTools: {
        dedup: '去重方式', dedupExact: '完全相同', dedupServer: '同服务器', dedupNone: '不去重',
        rename: '统一改名', renamePrefix: '名称前缀', keepRegion: '保留地区标记',
        region: '地区筛选', allRegions: '全部地区', protocol: '协议筛选', sort: '按名称排序'
      },
      nodeTable: {
        importLabel: '导入节点（粘贴节点链接 / base64 订阅 / Clash 配置，或上传、拖拽文件）',
        importPh: 'vmess://...\nvless://...\n或整份 base64 订阅 / Clash YAML',
        importBtn: '导入到表格', uploadFile: '上传文件', dropHint: '也可以把文件拖到输入框里',
        imported: '已导入 {n} 条', total: '共 {n} 条', selected: '已选 {n} 条',
        searchPh: '搜索名称 / 地址 / 类型', colName: '名称', colServer: '地址',
        colPort: '端口', colType: '类型', colAction: '操作',
        view: '查看', copy: '复制', del: '删除', editName: '点击改名',
        selectAll: '全选', copySelected: '复制选中', renameBtn: '重命名', downloadAll: '下载全部',
        dedupBtn: '去除重复', genSub: '生成订阅', clearAll: '清空',
        needSelect: '先勾选节点再操作', emptyTable: '还没有节点，先在上面导入。',
        noMatch: '没有符合筛选条件的节点。', perPage: '每页', perAll: '全部', pageInfo: '{a}-{b} / 共 {n} 条',
        prev: '上一页', next: '下一页', sortBy: '排序', sortOrig: '导入顺序',
        sortName: '按名称', sortType: '按类型', sortServer: '按地址',
        dedupDone: '已去除重复 {n} 条', cleared: '已清空', copiedN: '已复制 {n} 条',
        subTitle: '生成订阅', subBase64: 'base64 订阅', subClash: 'Clash 配置',
        subScopeChecked: '使用勾选的 {n} 条', subScopeAll: '未勾选，使用全部 {n} 条',
        close: '关闭', viewTitle: '节点链接', confirmClear: '确定清空表格里的全部节点吗？'
      },
      rename: {
        title: '重命名节点', preview: '预览', keyword: '输入关键字',
        keywordPh: '例如：我的节点', keepOriginal: '保留原名称', separator: '分隔符',
        find: '查找', replace: '替换', findReplace: '查找 & 替换',
        subscript: '启用下标', regionByName: '根据节点名判断区域',
        regionFirst: '区域在前', flag: '国旗', confirm: '确定', cancel: '关闭',
        scope: '将改名勾选的 {n} 条'
      },
      subMerge: { plainLabel: '明文节点列表', downloadSub: '下载订阅文件', downloadPlain: '下载明文列表' },
      qr: { downloadPng: '下载 PNG', tooLong: '内容太长，超出二维码容量，请缩短或改用文件导入' },
      clashTools: {
        template: '配置模板', tplBasic: '基础版', tplRules: '规则分流版', tplGlobal: '全局版',
        rename: '节点批量重命名', keyword: '只保留名称含', excludeKeyword: '排除名称含',
        region: '地区筛选', settings: '常用设置', allowLan: '允许局域网连接（allow-lan）',
        mixedPort: '混合端口（mixed-port）', extController: '外部控制器（external-controller，可留空）',
        tun: '生成 TUN 段（tun）', kept: '保留 {n} 个节点'
      },
      clashTemplate: {
        templateLabel: '模板内容（占位符：{{proxies}} 节点列表、{{proxy-names}} 名称列表、{{proxy-names-inline}} 逗号分隔、{{count}} 数量）',
        saved: '已保存模板', namePh: '模板名称', save: '保存模板', load: '载入', del: '删除',
        reset: '恢复默认模板', savedMsg: '模板已保存到本机浏览器', noSaved: '还没有保存的模板'
      },
      subManager: {
        nameLabel: '订阅名称', namePh: '例如：我的订阅 1', save: '保存订阅', savedList: '已保存的订阅',
        edit: '编辑', del: '删除', toClash: '转 Clash', toNodes: '转节点', toQr: '二维码',
        exportBackup: '导出备份', importBackup: '导入备份', importPh: '粘贴备份 JSON 后点导入',
        empty: '还没有保存的订阅，先在上面粘贴一份保存。',
        localOnly: '订阅只保存在本机浏览器，不上传、不生成在线链接；换设备不互通，请用导出备份迁移。',
        savedMsg: '已保存到本机浏览器', importedMsg: '备份导入完成', importFail: '备份格式不正确，未导入',
        updated: '更新于'
      },
      clients: {
        note: '以下均为官方仓库发布页、官方商店页或官网链接。下载后请自行核对来源；本站不托管任何安装包。',
        platforms: { windows: 'Windows', android: 'Android', macos: 'macOS', ios: 'iOS', linux: 'Linux' },
        official: '官方链接'
      },
      sponsor: { title: '赞赏支持', desc: '工具免费使用。如果帮到了你，欢迎请作者喝杯咖啡。',
        addressLabel: 'USDT（TRC20）地址', supporters: '支持者名单',
        empty: '赞赏信息准备中，感谢你的心意。', amount: '支持金额（也可以任意金额）', network: 'USDT · TRC20 波场链', warn: '转账网络请选 TRC20，最小 1 USDT。选错链资产可能找不回，转账前请核对地址。', copyAddr: '复制地址支持' },
      privacy: { title: '隐私政策' },
      about: { title: '关于' },
      terms: { title: '使用条款',
        text: '本工具仅供学习交流使用，下载后请在 24 小时内删除，不得用于任何违法用途，使用后果由使用者自行承担。' },
      footer: { privacy: '隐私政策', about: '关于', terms: '使用条款', sponsor: '赞赏' }
    },
    en: {
      siteName: 'Config Helper',
      tagline: 'Config format converter — just open and use',
      localNote: 'Every tool runs locally in your browser. Nothing you paste is uploaded anywhere.',
      nav: { home: 'Home', tools: 'Tools', sponsor: 'Support', language: 'Language', dark: 'Dark mode', menu: 'Menu', github: 'GitHub', navigation: 'Navigation' },
      tools: {
        'node-to-clash': { name: 'Nodes to Clash', desc: 'Paste vmess / vless / trojan / ss links and generate a Clash config',
          inputLabel: 'Paste node links (one per line, or a base64 subscription)',
          placeholder: 'vmess://...\nvless://...\nss://...',
          action: 'Generate Clash config', outputLabel: 'Clash config (YAML)',
          faq: [['Which protocols are supported?', 'vmess, vless (including Reality), trojan and shadowsocks, with ws / grpc transports, TLS and SNI parameters.'],
                ['Is my input uploaded?', 'No. Conversion happens entirely in your browser; nothing is sent to any server.'],
                ['How do I use the result?', 'Copy it or download the .yaml file, then import it as a local profile in your Clash / Mihomo client.']] },
        'clash-to-node': { name: 'Clash to Nodes', desc: 'Paste a Clash config and extract node share links',
          inputLabel: 'Paste Clash config (YAML)',
          placeholder: 'proxies:\n  - name: ...\n    type: vmess\n    ...',
          action: 'Extract node links', outputLabel: 'Node links (one per line)',
          faq: [['Which nodes can be extracted?', 'vmess, vless, trojan and shadowsocks entries from the proxies section, keeping transport and TLS parameters where possible.'],
                ['Is my input uploaded?', 'No. Parsing happens entirely in your browser.']] },
        'node-tools': { name: 'Node Tools', desc: 'Import nodes into a table: select, rename with live preview, dedup, filter, generate subscriptions',
          inputLabel: 'Paste node links (one per line, or a base64 subscription)',
          placeholder: 'vmess://...\nvless://...\nss://...',
          action: 'Process nodes', outputLabel: 'Result (node links)',
          faq: [['What are the two dedup modes?', '"Identical" removes exact duplicate links. "Same server" treats nodes with the same protocol, server, port and credential as duplicates even if names differ.'],
                ['How is region detected?', 'From region keywords in node names (e.g. Hong Kong, Japan, US). Nodes without region hints are filtered out.']] },
        'subscription-merge': { name: 'Merge Subscriptions', desc: 'Combine several subscription texts into one, deduplicated',
          inputLabel: 'Paste subscription texts (multiple base64 blobs or node links, blank line between)',
          placeholder: 'Paste the first subscription...\n\nPaste the second one...',
          action: 'Merge subscriptions', outputLabel: 'Merged subscription (base64)',
          faq: [['Does this create a hosted subscription URL?', 'No. It only produces subscription text and files locally; nothing is hosted. Save the result as a file or copy it into your client.'],
                ['How are duplicates handled?', 'Nodes with the same protocol, server, port and credential are kept only once.']] },
        'qr-code': { name: 'QR Code', desc: 'Turn a node link or subscription text into a QR code for your phone',
          inputLabel: 'Paste a node link or any text',
          placeholder: 'vmess://...',
          action: 'Generate QR code', outputLabel: 'QR code',
          faq: [['Where is the QR code generated?', 'Locally in your browser. No external QR API is called, so your content never leaves the device.'],
                ['What if the content is too long?', 'QR codes have limited capacity. Very long subscriptions should be imported as files; single node links usually fit.']] },
        'clash-tools': { name: 'Clash Tools', desc: 'Switch templates, rename in bulk, filter by region or keyword, add common settings',
          inputLabel: 'Paste Clash config (YAML)', placeholder: 'proxies:\n  - name: ...\n    type: vmess\n    ...',
          action: 'Generate config', outputLabel: 'Processed Clash config (YAML)',
          faq: [['What is the difference between templates?', 'Basic has one proxy group and CN-direct rules; Rules adds an auto url-test group and LAN-direct rules; Global sends all traffic through the proxy.'],
                ['Are my original rules kept?', 'No. The config is regenerated from the chosen template with only the filtered proxies; back up custom rules first.'],
                ['Is my input uploaded?', 'No. Processing happens entirely in your browser.']] },
        'clash-template': { name: 'Custom Clash Template', desc: 'Generate Clash configs from your own template, saved in this browser',
          inputLabel: 'Paste node links or a subscription', placeholder: 'vmess://...\nvless://...\nss://...',
          action: 'Generate from template', outputLabel: 'Generated Clash config (YAML)',
          faq: [['How do placeholders work?', 'A line with only {{proxies}} becomes the proxy list; {{proxy-names}} becomes the name list; {{proxy-names-inline}} is comma-separated for use inside [ ]; {{count}} is the proxy count.'],
                ['Where are templates stored?', 'In this browser\'s localStorage, never uploaded. Switching browsers or clearing cache removes them; keep your own backup.']] },
        'subscription-manager': { name: 'Subscription Manager', desc: 'Keep several subscriptions in this browser; convert to Clash, nodes or QR in one click',
          inputLabel: 'Subscription content (node links or base64 text)', placeholder: 'vmess://...\nor paste a whole base64 subscription',
          action: 'Save subscription', outputLabel: 'Conversion result',
          faq: [['Where are subscriptions stored?', 'Only in this browser\'s localStorage. Nothing is uploaded and no hosted subscription URL is created. Devices do not sync; use export/import to migrate.'],
                ['Can it create a hosted URL or short link?', 'No. This site hosts no data; download the conversion result as a file and import it into your client.']] },
        'clients': { name: 'Client Downloads', desc: 'Official download pages for popular clients, grouped by platform',
          inputLabel: '', placeholder: '', action: '', outputLabel: '',
          faq: [['Are these official links?', 'All links point to official repository release pages, official store pages or official websites — no third-party download sites. Verify the source after downloading.'],
                ['Why no version numbers?', 'Versions change often and would go stale; open the official release page for the latest build.']] }
      },
      externalTools: {
        base64: { name: 'Base64 Tool', desc: 'Base64 encode / decode with UTF-8 support, opens on the 996 tools site' },
        unicode: { name: 'Unicode Tool', desc: 'Text to Unicode escapes and back, opens on the 996 tools site' },
        url: { name: 'URL Tool', desc: 'URL encode / decode, opens on the 996 tools site' },
        json: { name: 'JSON Tool', desc: 'JSON formatting, validation and minifying, opens on the 996 tools site' },
        yaml: { name: 'YAML Tool', desc: 'YAML formatting and validation, opens on the 996 tools site' }
      },
      categories: { all: 'All', node: 'Nodes & Subscriptions', clash: 'Clash', general: 'General Tools', clients: 'Client Downloads' },
      external: { name: 'More Tools', desc: '86 online utilities, opens on the 996 tools site', badge: '996 Tools' },
      common: {
        copy: 'Copy', copied: 'Copied', download: 'Download', clear: 'Clear', sample: 'Load sample', upload: 'Upload file',
        result: 'Result', count: '{n} item(s)', removed: '{n} duplicate(s) removed', errors: '{n} line(s) not recognized, skipped',
        empty: 'Please paste something first', noResult: 'Nothing to process — please check the format',
        ad: 'Ad', step1: 'Paste', step2: 'Convert', step3: 'Copy or download',
        faqTitle: 'FAQ', backHome: 'Back to home'
      },
      nodeTools: {
        dedup: 'Dedup mode', dedupExact: 'Identical', dedupServer: 'Same server', dedupNone: 'Off',
        rename: 'Rename all', renamePrefix: 'Name prefix', keepRegion: 'Keep region tag',
        region: 'Region', allRegions: 'All regions', protocol: 'Protocol', sort: 'Sort by name'
      },
      nodeTable: {
        importLabel: 'Import nodes (paste links / base64 subscription / Clash config, or upload / drop a file)',
        importPh: 'vmess://...\nvless://...\nor a whole base64 subscription / Clash YAML',
        importBtn: 'Import to table', uploadFile: 'Upload file', dropHint: 'You can also drop a file into the box',
        imported: 'Imported {n} item(s)', total: '{n} total', selected: '{n} selected',
        searchPh: 'Search name / server / type', colName: 'Name', colServer: 'Server',
        colPort: 'Port', colType: 'Type', colAction: 'Actions',
        view: 'View', copy: 'Copy', del: 'Delete', editName: 'Click to rename',
        selectAll: 'Select all', copySelected: 'Copy selected', renameBtn: 'Rename', downloadAll: 'Download all',
        dedupBtn: 'Remove duplicates', genSub: 'Generate subscription', clearAll: 'Clear',
        needSelect: 'Select some nodes first', emptyTable: 'No nodes yet — import some above.',
        noMatch: 'No nodes match the current filters.', perPage: 'Per page', perAll: 'All', pageInfo: '{a}-{b} of {n}',
        prev: 'Prev', next: 'Next', sortBy: 'Sort', sortOrig: 'Import order',
        sortName: 'By name', sortType: 'By type', sortServer: 'By server',
        dedupDone: 'Removed {n} duplicate(s)', cleared: 'Cleared', copiedN: 'Copied {n} item(s)',
        subTitle: 'Generate subscription', subBase64: 'base64 subscription', subClash: 'Clash config',
        subScopeChecked: 'Using the {n} selected', subScopeAll: 'Nothing selected — using all {n}',
        close: 'Close', viewTitle: 'Node link', confirmClear: 'Clear all nodes in the table?'
      },
      rename: {
        title: 'Rename nodes', preview: 'Preview', keyword: 'Keyword',
        keywordPh: 'e.g. My Node', keepOriginal: 'Keep original name', separator: 'Separator',
        find: 'Find', replace: 'Replace', findReplace: 'Find & replace',
        subscript: 'Numbering', regionByName: 'Region from node name',
        regionFirst: 'Region first', flag: 'Flag', confirm: 'OK', cancel: 'Close',
        scope: 'Renaming the {n} selected'
      },
      subMerge: { plainLabel: 'Plain node list', downloadSub: 'Download subscription file', downloadPlain: 'Download plain list' },
      qr: { downloadPng: 'Download PNG', tooLong: 'Content is too long for a QR code. Shorten it or import as a file instead.' },
      clashTools: {
        template: 'Template', tplBasic: 'Basic', tplRules: 'Rules', tplGlobal: 'Global',
        rename: 'Rename all proxies', keyword: 'Keep names containing', excludeKeyword: 'Exclude names containing',
        region: 'Region', settings: 'Common settings', allowLan: 'Allow LAN connections (allow-lan)',
        mixedPort: 'Mixed port (mixed-port)', extController: 'External controller (optional)',
        tun: 'Add TUN section (tun)', kept: '{n} proxies kept'
      },
      clashTemplate: {
        templateLabel: 'Template (placeholders: {{proxies}} proxy list, {{proxy-names}} name list, {{proxy-names-inline}} comma-separated, {{count}} count)',
        saved: 'Saved templates', namePh: 'Template name', save: 'Save template', load: 'Load', del: 'Delete',
        reset: 'Restore default template', savedMsg: 'Template saved in this browser', noSaved: 'No saved templates yet'
      },
      subManager: {
        nameLabel: 'Subscription name', namePh: 'e.g. My subscription 1', save: 'Save subscription', savedList: 'Saved subscriptions',
        edit: 'Edit', del: 'Delete', toClash: 'To Clash', toNodes: 'To nodes', toQr: 'QR code',
        exportBackup: 'Export backup', importBackup: 'Import backup', importPh: 'Paste backup JSON, then import',
        empty: 'No saved subscriptions yet — paste one above and save it.',
        localOnly: 'Subscriptions stay in this browser only: never uploaded, no hosted URL. Devices do not sync; migrate with export/import.',
        savedMsg: 'Saved in this browser', importedMsg: 'Backup imported', importFail: 'Invalid backup format; nothing imported',
        updated: 'Updated'
      },
      clients: {
        note: 'All links below are official repository release pages, official store pages or official websites. Verify the source after downloading; this site hosts no installers.',
        platforms: { windows: 'Windows', android: 'Android', macos: 'macOS', ios: 'iOS', linux: 'Linux' },
        official: 'Official link'
      },
      sponsor: { title: 'Support', desc: 'These tools are free. If they helped you, a coffee is welcome.',
        addressLabel: 'USDT (TRC20) address', supporters: 'Supporters',
        empty: 'Support details are being prepared. Thank you for the thought.', amount: 'Amount (any amount is welcome)', network: 'USDT · TRC20 network', warn: 'Please choose the TRC20 network, minimum 1 USDT. Sending on the wrong network may lose the funds — double-check the address first.', copyAddr: 'Copy address' },
      privacy: { title: 'Privacy Policy' },
      about: { title: 'About' },
      terms: { title: 'Terms of Use',
        text: 'These tools are provided for learning and exchange purposes only. Please delete downloaded files within 24 hours. Do not use them for any unlawful purpose; you bear all consequences of use.' },
      footer: { privacy: 'Privacy', about: 'About', terms: 'Terms', sponsor: 'Support' }
    }
  };

  var api = { TOOLS: TOOLS, EXTERNAL_TOOLS: EXTERNAL_TOOLS, CATEGORIES: CATEGORIES, STR: STR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.i18n = api;
})(typeof window !== 'undefined' ? window : globalThis);
