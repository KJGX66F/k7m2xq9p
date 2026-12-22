/* Custom Clash template rendering.
 * Placeholders (own line, indentation preserved):
 *   {{proxies}}      proxy entries as YAML list items
 *   {{proxy-names}}  proxy names as YAML list items
 * Inline anywhere:
 *   {{proxy-names-inline}}  names comma-separated, e.g. inside [ ]
 *   {{count}}               number of proxies
 * Templates are stored by the UI in localStorage; nothing is uploaded. */
(function (root) {
  'use strict';
  var C = (typeof module !== 'undefined' && module.exports)
    ? require('../parsers/clash-yaml.js') : root.NT.clash;

  var DEFAULT_TEMPLATE = [
    'mixed-port: 7890',
    'allow-lan: false',
    'mode: rule',
    'log-level: info',
    'proxies:',
    '  {{proxies}}',
    'proxy-groups:',
    '  - name: PROXY',
    '    type: select',
    '    proxies:',
    '      {{proxy-names}}',
    '      - DIRECT',
    'rules:',
    '  - GEOIP,CN,DIRECT',
    '  - MATCH,PROXY',
    ''
  ].join('\n');

  function proxiesBlock(proxies, indent) {
    var pad = new Array(indent + 1).join(' ');
    return proxies.map(function (p) {
      var body = C.emitMap(C.orderProxy(p), indent + 2);
      return pad + '- ' + body.replace(/^\s+/, '');
    }).join('\n');
  }

  function namesBlock(proxies, indent) {
    var pad = new Array(indent + 1).join(' ');
    return proxies.map(function (p) {
      return pad + '- ' + yamlName(p.name);
    }).join('\n');
  }

  function yamlName(name) {
    var s = String(name);
    return /[:#\[\]{}&*!|>'"%@`,]/.test(s) || /^\s|\s$/.test(s) || s === ''
      ? JSON.stringify(s) : s;
  }

  function renderTemplate(template, proxies) {
    var namesInline = proxies.map(function (p) { return yamlName(p.name); }).join(', ');
    var out = String(template).split(/\r?\n/).map(function (line) {
      var m = line.match(/^(\s*)\{\{(proxies|proxy-names)\}\}\s*$/);
      if (m) {
        return m[2] === 'proxies'
          ? proxiesBlock(proxies, m[1].length)
          : namesBlock(proxies, m[1].length);
      }
      return line
        .replace(/\{\{proxy-names-inline\}\}/g, namesInline)
        .replace(/\{\{count\}\}/g, String(proxies.length));
    }).join('\n');
    return out.replace(/\n{3,}/g, '\n\n');
  }

  var api = { DEFAULT_TEMPLATE: DEFAULT_TEMPLATE, renderTemplate: renderTemplate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.clashTemplate = api;
})(typeof window !== 'undefined' ? window : globalThis);
