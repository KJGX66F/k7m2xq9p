/* Clash YAML emission and a small indentation-based YAML parser
 * covering the subset used in Clash configs (maps, lists, scalars,
 * inline lists/maps). Written for this project; no external requests. */
(function (root) {
  'use strict';

  /* ---------- emission ---------- */
  function needsQuote(s) {
    return s === '' || /[:#\[\]{}&*!|>'"%@`,]/.test(s) || /^\s|\s$/.test(s) ||
      /^(true|false|null|yes|no|on|off|~)$/i.test(s) || /^-?\d+(\.\d+)?$/.test(s) ||
      /^[-?:]/.test(s);
  }
  function scalar(v) {
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    var s = String(v);
    return needsQuote(s) ? JSON.stringify(s) : s;
  }
  function emitValue(v, indent) {
    var pad = new Array(indent + 3).join(' '); // indent + 2
    if (Array.isArray(v)) {
      if (!v.length) return ' []';
      return '\n' + v.map(function (item) {
        if (item && typeof item === 'object') {
          var body = emitMap(item, indent + 4);
          return pad + '- ' + body.replace(/^\s+/, '');
        }
        return pad + '- ' + scalar(item);
      }).join('\n');
    }
    if (v && typeof v === 'object') {
      if (!Object.keys(v).length) return ' {}';
      return '\n' + emitMap(v, indent + 2);
    }
    return ' ' + scalar(v);
  }
  function emitMap(obj, indent) {
    var pad = new Array(indent + 1).join(' ');
    return Object.keys(obj).filter(function (k) { return obj[k] !== undefined; })
      .map(function (k) { return pad + k + ':' + emitValue(obj[k], indent); }).join('\n');
  }

  var FIELD_ORDER = ['name', 'type', 'server', 'port', 'uuid', 'alterId', 'cipher',
    'password', 'udp', 'tls', 'skip-cert-verify', 'servername', 'sni', 'network',
    'flow', 'client-fingerprint', 'alpn', 'ws-opts', 'grpc-opts', 'h2-opts',
    'reality-opts', 'encryption', 'plugin'];
  function orderProxy(p) {
    var out = {};
    FIELD_ORDER.forEach(function (k) { if (p[k] !== undefined) out[k] = p[k]; });
    Object.keys(p).forEach(function (k) { if (!(k in out)) out[k] = p[k]; });
    return out;
  }

  function proxiesToClashYaml(proxies) {
    var names = proxies.map(function (p) { return p.name; });
    var doc = {
      'mixed-port': 7890,
      'allow-lan': false,
      mode: 'rule',
      'log-level': 'info',
      proxies: proxies.map(orderProxy),
      'proxy-groups': [{
        name: 'PROXY', type: 'select',
        proxies: names.concat(['DIRECT'])
      }],
      rules: ['GEOIP,CN,DIRECT', 'MATCH,PROXY']
    };
    return emitMap(doc, 0) + '\n';
  }

  /* ---------- parsing ---------- */
  function stripComment(line) {
    var inS = false, inD = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === "'" && !inD) inS = !inS;
      else if (c === '"' && !inS) inD = !inD;
      else if (c === '#' && !inS && !inD && (i === 0 || /\s/.test(line[i - 1]))) {
        return line.slice(0, i);
      }
    }
    return line;
  }

  function parseScalar(s) {
    s = s.trim();
    if (s === '' || s === '~' || s === 'null') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (/^-?\d+\.\d+$/.test(s)) return parseFloat(s);
    if (s[0] === '"' && s[s.length - 1] === '"') {
      try { return JSON.parse(s); } catch (e) { return s.slice(1, -1); }
    }
    if (s[0] === "'" && s[s.length - 1] === "'") return s.slice(1, -1).replace(/''/g, "'");
    if (s[0] === '[' && s[s.length - 1] === ']') {
      var inner = s.slice(1, -1).trim();
      if (!inner) return [];
      return splitInline(inner).map(parseScalar);
    }
    if (s[0] === '{' && s[s.length - 1] === '}') {
      var obj = {}, inner2 = s.slice(1, -1).trim();
      if (inner2) splitInline(inner2).forEach(function (pair) {
        var i = pair.indexOf(':');
        obj[pair.slice(0, i).trim()] = parseScalar(pair.slice(i + 1));
      });
      return obj;
    }
    return s;
  }

  function splitInline(s) {
    var parts = [], depth = 0, inS = false, inD = false, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "'" && !inD) inS = !inS;
      else if (c === '"' && !inS) inD = !inD;
      else if (!inS && !inD && (c === '[' || c === '{')) depth++;
      else if (!inS && !inD && (c === ']' || c === '}')) depth--;
      if (c === ',' && depth === 0 && !inS && !inD) { parts.push(cur); cur = ''; }
      else cur += c;
    }
    if (cur.trim()) parts.push(cur);
    return parts;
  }

  function tokenize(text) {
    var lines = [];
    String(text).split(/\r?\n/).forEach(function (raw) {
      var line = stripComment(raw.replace(/\t/g, '  '));
      if (!line.trim() || line.trim() === '---') return;
      var indent = line.length - line.replace(/^\s+/, '').length;
      lines.push({ indent: indent, content: line.trim() });
    });
    return lines;
  }

  function parseBlock(lines, start, indent) {
    // returns [value, nextIndex]
    if (start >= lines.length) return [null, start];
    var first = lines[start];
    if (first.content.indexOf('- ') === 0 || first.content === '-') {
      var arr = [], i = start;
      while (i < lines.length && lines[i].indent === indent &&
             (lines[i].content.indexOf('- ') === 0 || lines[i].content === '-')) {
        var rest = lines[i].content === '-' ? '' : lines[i].content.slice(2);
        if (!rest) {
          var sub = parseBlock(lines, i + 1, lines[i + 1] ? lines[i + 1].indent : indent + 2);
          arr.push(sub[0]); i = sub[1];
        } else if (/^[^:\s][^:]*:(\s|$)/.test(rest) && rest[0] !== '{' && rest[0] !== '[') {
          // inline first key of a map item: rewrite as virtual line
          var virtual = [{ indent: indent + 2, content: rest }];
          var j = i + 1;
          while (j < lines.length && lines[j].indent > indent) { virtual.push(lines[j]); j++; }
          arr.push(parseBlock(virtual, 0, indent + 2)[0]);
          i = j;
        } else {
          arr.push(parseScalar(rest)); i++;
        }
      }
      return [arr, i];
    }
    var obj = {}, k = start;
    while (k < lines.length && lines[k].indent === indent) {
      var m = lines[k].content.match(/^([^:]+):(\s+(.*))?$/);
      if (!m) { k++; continue; }
      var key = String(parseScalar(m[1].trim()));
      var val = m[3];
      if (val !== undefined && val !== '') { obj[key] = parseScalar(val); k++; }
      else if (k + 1 < lines.length && lines[k + 1].indent > indent) {
        var sub2 = parseBlock(lines, k + 1, lines[k + 1].indent);
        obj[key] = sub2[0]; k = sub2[1];
      } else if (k + 1 < lines.length && lines[k + 1].indent === indent &&
                 lines[k + 1].content.indexOf('- ') === 0) {
        var sub3 = parseBlock(lines, k + 1, indent);
        obj[key] = sub3[0]; k = sub3[1];
      } else { obj[key] = null; k++; }
    }
    return [obj, k];
  }

  function parseYaml(text) {
    var lines = tokenize(text);
    if (!lines.length) return {};
    return parseBlock(lines, 0, lines[0].indent)[0];
  }

  function clashYamlToProxies(text) {
    var doc = parseYaml(text);
    var list = (doc && doc.proxies) || [];
    return list.filter(function (p) { return p && typeof p === 'object' && p.type && p.server; })
      .map(function (p) {
        p.port = parseInt(p.port, 10) || 0;
        if (p.alterId !== undefined) p.alterId = parseInt(p.alterId, 10) || 0;
        return p;
      });
  }

  var api = { proxiesToClashYaml: proxiesToClashYaml, clashYamlToProxies: clashYamlToProxies,
    parseYaml: parseYaml, emitMap: emitMap, emitValue: emitValue, parseScalar: parseScalar,
    orderProxy: orderProxy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.clash = api;
})(typeof window !== 'undefined' ? window : globalThis);
