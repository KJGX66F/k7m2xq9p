/* Build dist/ static site + single-file preview.html.
 * Usage: node scripts/build.js
 * Before deploying, set baseUrl (and optionally sponsor / ads) in config/site.config.js. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const CFG = require(path.join(ROOT, 'config/site.config.js'));
const { TOOLS, STR } = require(path.join(ROOT, 'src/i18n/strings.js'));

const JS_FILES = [
  'config/site.config.js',
  'src/js/parsers/base64.js',
  'src/js/parsers/node-parsers.js',
  'src/js/parsers/clash-yaml.js',
  'src/js/data/regions.js',
  'src/js/tools/node-tools.js',
  'src/js/tools/rename.js',
  'src/js/tools/node-import.js',
  'src/js/tools/clash-tools.js',
  'src/js/tools/clash-template.js',
  'src/js/tools/sub-manager.js',
  'src/js/tools/node-fission.js',
  'src/js/tools/shadowrocket.js',
  'src/js/tools/sub-convert.js',
  'src/js/tools/fetch-text.js',
  'src/js/tools/download-name.js',
  'src/js/data/clients.js',
  'src/js/data/cf-sources.js',
  'src/i18n/strings.js',
  'src/js/vendor/qrcode.js',
  'src/js/vendor/qrcode_UTF8.js',
  'src/js/ui/icons.js',
  'src/js/ui/upload.js',
  'src/js/ui/sidebar.js',
  'src/js/app.js',
  'src/js/ui/rename-dialog.js',
  'src/js/ui/node-table-ui.js',
  'src/js/ui/clash-ui.js',
  'src/js/ui/sub-manager-ui.js',
  'src/js/ui/clients-ui.js',
  'src/js/ui/cf-preferred-ui.js',
  'src/js/ui/node-fission-ui.js',
  'src/js/ui/shadowrocket-ui.js',
  'src/js/ui/sub-convert-ui.js'
];
const CSS_FILE = 'src/css/main.css';

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function write(rel, content) {
  const full = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const PAGES = [{ page: 'home', path: '/' }]
  .concat(TOOLS.map(t => ({ page: 'tool', slug: t.slug, path: '/tools/' + t.slug + '/' })))
  .concat(['sponsor', 'privacy', 'about', 'terms'].map(p => ({ page: p, path: '/' + p + '/' })));

function pageMeta(lang, def) {
  const t = STR[lang];
  if (def.page === 'home') return { title: t.siteName + ' - ' + t.tagline, desc: t.tagline + '。' + t.localNote };
  if (def.page === 'tool') {
    const info = t.tools[def.slug];
    return { title: info.name + ' - ' + t.siteName, desc: info.desc + '。' + t.localNote };
  }
  const titles = { sponsor: t.sponsor.title, privacy: t.privacy.title, about: t.about.title, terms: t.terms.title };
  return { title: titles[def.page] + ' - ' + t.siteName, desc: t.siteName + ' ' + titles[def.page] };
}

function langPath(lang, p) { return (lang === 'en' ? '/en' : '') + p; }

function adsenseHead() {
  const id = CFG.adsense && CFG.adsense.publisherId;
  if (!id) return '';
  return '<meta name="google-adsense-account" content="' + esc(id) + '">\n' +
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
    esc(id) + '" crossorigin="anonymous"></script>\n';
}

function htmlPage(lang, def) {
  const meta = pageMeta(lang, def);
  const canonical = CFG.baseUrl + langPath(lang, def.path);
  const zhUrl = CFG.baseUrl + def.path;
  const enUrl = CFG.baseUrl + '/en' + def.path;
  const ntPage = { lang, page: def.page };
  if (def.slug) ntPage.slug = def.slug;
  return '<!DOCTYPE html>\n<html lang="' + (lang === 'en' ? 'en' : 'zh-CN') + '">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(meta.title) + '</title>\n' +
    '<meta name="description" content="' + esc(meta.desc) + '">\n' +
    '<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<link rel="alternate" hreflang="zh-CN" href="' + esc(zhUrl) + '">\n' +
    '<link rel="alternate" hreflang="en" href="' + esc(enUrl) + '">\n' +
    '<link rel="alternate" hreflang="x-default" href="' + esc(zhUrl) + '">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:site_name" content="' + esc(STR[lang].siteName) + '">\n' +
    '<meta property="og:title" content="' + esc(meta.title) + '">\n' +
    '<meta property="og:description" content="' + esc(meta.desc) + '">\n' +
    '<meta property="og:url" content="' + esc(canonical) + '">\n' +
    '<link rel="icon" type="image/png" href="/assets/logo-192.png">\n' +
    '<link rel="apple-touch-icon" href="/assets/logo-192.png">\n' +
    '<meta property="og:image" content="' + esc(CFG.baseUrl) + '/assets/logo.png">\n' +
    '<link rel="stylesheet" href="/assets/main.css">\n' + adsenseHead() +
    '</head>\n<body>\n<div id="app"></div>\n' +
    '<noscript><p style="padding:20px">' + esc(meta.desc) + '</p></noscript>\n' +
    '<script>window.NT_PAGE=' + JSON.stringify(ntPage) + ';</script>\n' +
    JS_FILES.map(f => '<script src="/assets/' + path.basename(f) + '"></script>').join('\n') +
    '\n</body>\n</html>\n';
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  JS_FILES.forEach(f => write('assets/' + path.basename(f), read(f)));
  write('assets/main.css', read(CSS_FILE));
  ['logo.png', 'logo-192.png'].forEach(f => fs.copyFileSync(path.join(ROOT, 'src/assets', f), path.join(DIST, 'assets', f)));

  const urls = [];
  ['zh', 'en'].forEach(lang => {
    PAGES.forEach(def => {
      const p = langPath(lang, def.path);
      write(p.replace(/^\//, '') + 'index.html', htmlPage(lang, def));
      urls.push({ loc: CFG.baseUrl + p, zh: CFG.baseUrl + def.path, en: CFG.baseUrl + '/en' + def.path });
    });
  });

  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.map(u => '  <url><loc>' + esc(u.loc) + '</loc>' +
      '<xhtml:link rel="alternate" hreflang="zh-CN" href="' + esc(u.zh) + '"/>' +
      '<xhtml:link rel="alternate" hreflang="en" href="' + esc(u.en) + '"/></url>').join('\n') +
    '\n</urlset>\n';
  write('sitemap.xml', sitemap);
  write('version.txt', (CFG.version || '') + '\n');

  write('robots.txt',
    'User-agent: *\nAllow: /\n\n' +
    'User-agent: Mediapartners-Google\nAllow: /\n\n' +
    'Sitemap: ' + CFG.baseUrl + '/sitemap.xml\n');

  const pubId = CFG.adsense && CFG.adsense.publisherId;
  write('ads.txt', pubId
    ? 'google.com, ' + pubId.replace(/^ca-/, '') + ', DIRECT, f08c47fec0942fa0\n'
    : '# ads.txt template — after AdSense approval, set adsense.publisherId in\n' +
      '# config/site.config.js and rebuild; the real record will be generated here.\n' +
      '# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n');

  // single-file preview with hash routing
  const preview = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(STR.zh.siteName) + '</title>\n<style>\n' + read(CSS_FILE) + '\n</style>\n</head>\n<body>\n' +
    '<div id="app"></div>\n<script>window.NT_PAGE={lang:"zh",page:"home",preview:true};</script>\n' +
    JS_FILES.map(f => '<script>\n' + read(f).replace(/<\/script>/g, '<\\/script>')
      .replace(/\/assets\/logo-192\.png/g, 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'src/assets/logo-192.png')).toString('base64')) + '\n</script>').join('\n') +
    '\n</body>\n</html>\n';
  fs.writeFileSync(path.join(ROOT, 'preview.html'), preview);

  console.log('built dist/ (' + urls.length + ' pages) + preview.html (' +
    Math.round(preview.length / 1024) + ' KB)');
}

build();
