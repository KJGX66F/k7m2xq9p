/* Parse vmess / vless / trojan / ss share links into a common proxy object,
 * and serialize proxy objects back into share links.
 * Proxy object shape follows Clash field names so YAML emission is direct. */
(function (root) {
  'use strict';
  var B = (typeof module !== 'undefined' && module.exports)
    ? require('./base64.js') : root.NT.base64;

  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

  function splitHostPort(authority) {
    // returns {host, port} ; authority may be [ipv6]:port or host:port
    var m = authority.match(/^\[(.+)\]:(\d+)$/);
    if (m) return { host: m[1], port: parseInt(m[2], 10) };
    var idx = authority.lastIndexOf(':');
    if (idx === -1) return { host: authority, port: 0 };
    return { host: authority.slice(0, idx), port: parseInt(authority.slice(idx + 1), 10) || 0 };
  }

  function parseQuery(qs) {
    var out = {};
    if (!qs) return out;
    qs.split('&').forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf('=');
      var k = i === -1 ? pair : pair.slice(0, i);
      var v = i === -1 ? '' : pair.slice(i + 1);
      out[safeDecode(k)] = safeDecode(v);
    });
    return out;
  }

  function parseUrlLike(link) {
    // scheme://userinfo@host:port?query#name  (userinfo may contain encoded chars)
    var hashIdx = link.indexOf('#');
    var name = hashIdx === -1 ? '' : safeDecode(link.slice(hashIdx + 1));
    var rest = hashIdx === -1 ? link : link.slice(0, hashIdx);
    var schemeEnd = rest.indexOf('://');
    var scheme = rest.slice(0, schemeEnd).toLowerCase();
    rest = rest.slice(schemeEnd + 3);
    var qIdx = rest.indexOf('?');
    var query = qIdx === -1 ? {} : parseQuery(rest.slice(qIdx + 1));
    if (qIdx !== -1) rest = rest.slice(0, qIdx);
    var atIdx = rest.lastIndexOf('@');
    var userinfo = atIdx === -1 ? '' : rest.slice(0, atIdx);
    var authority = atIdx === -1 ? rest : rest.slice(atIdx + 1);
    var hp = splitHostPort(authority);
    return { scheme: scheme, userinfo: userinfo, host: hp.host, port: hp.port, query: query, name: name };
  }

  function applyTransport(p, q) {
    var net = (q.type || q.net || 'tcp').toLowerCase();
    if (net && net !== 'tcp') p.network = net;
    if (net === 'ws') {
      p['ws-opts'] = { path: q.path || '/' };
      if (q.host) p['ws-opts'].headers = { Host: q.host };
    } else if (net === 'grpc') {
      p['grpc-opts'] = { 'grpc-service-name': q.serviceName || q.path || '' };
    } else if (net === 'h2') {
      p['h2-opts'] = { path: q.path || '/' };
      if (q.host) p['h2-opts'].host = [q.host];
    }
    var security = (q.security || '').toLowerCase();
    if (security === 'tls' || security === 'reality') p.tls = true;
    if (q.sni) p.servername = q.sni;
    if (q.fp) p['client-fingerprint'] = q.fp;
    if (q.alpn) p.alpn = q.alpn.split(',');
    if (q.allowInsecure === '1' || q.allowInsecure === 'true') p['skip-cert-verify'] = true;
    if (security === 'reality') {
      p['reality-opts'] = { 'public-key': q.pbk || '', 'short-id': q.sid || '' };
    }
    if (q.flow) p.flow = q.flow;
  }

  function parseVmess(link) {
    var json = JSON.parse(B.b64decode(link.slice('vmess://'.length).split('#')[0]));
    var p = {
      name: json.ps || 'vmess', type: 'vmess',
      server: json.add, port: parseInt(json.port, 10) || 0,
      uuid: json.id, alterId: parseInt(json.aid, 10) || 0,
      cipher: json.scy || 'auto', udp: true
    };
    var q = { type: json.net || 'tcp', host: json.host || '', path: json.path || '',
              security: json.tls || '', sni: json.sni || '', fp: json.fp || '',
              alpn: json.alpn || '', serviceName: json.path || '' };
    applyTransport(p, q);
    if (json.tls === 'tls') p.tls = true;
    return p;
  }

  function parseVless(link) {
    var u = parseUrlLike(link);
    var p = { name: u.name || 'vless', type: 'vless', server: u.host, port: u.port,
              uuid: safeDecode(u.userinfo), udp: true };
    applyTransport(p, u.query);
    if (u.query.encryption && u.query.encryption !== 'none') p.encryption = u.query.encryption;
    return p;
  }

  function parseTrojan(link) {
    var u = parseUrlLike(link);
    var p = { name: u.name || 'trojan', type: 'trojan', server: u.host, port: u.port,
              password: safeDecode(u.userinfo), udp: true, tls: true };
    applyTransport(p, u.query);
    p.tls = true;
    if (u.query.sni) p.sni = u.query.sni;
    return p;
  }

  function parseSs(link) {
    var hashIdx = link.indexOf('#');
    var name = hashIdx === -1 ? '' : safeDecode(link.slice(hashIdx + 1));
    var body = (hashIdx === -1 ? link : link.slice(0, hashIdx)).slice('ss://'.length);
    var qIdx = body.indexOf('?');
    var query = qIdx === -1 ? {} : parseQuery(body.slice(qIdx + 1));
    if (qIdx !== -1) body = body.slice(0, qIdx);
    var method, password, host, port;
    if (body.indexOf('@') !== -1) {
      var at = body.lastIndexOf('@');
      var userinfo = body.slice(0, at);
      var hp = splitHostPort(body.slice(at + 1));
      host = hp.host; port = hp.port;
      if (userinfo.indexOf(':') === -1) userinfo = B.b64decode(userinfo);
      else userinfo = safeDecode(userinfo);
      var ci = userinfo.indexOf(':');
      method = userinfo.slice(0, ci); password = userinfo.slice(ci + 1);
    } else {
      // legacy: ss://base64(method:password@host:port)
      var decoded = B.b64decode(body);
      var at2 = decoded.lastIndexOf('@');
      var cred = decoded.slice(0, at2);
      var hp2 = splitHostPort(decoded.slice(at2 + 1));
      host = hp2.host; port = hp2.port;
      var ci2 = cred.indexOf(':');
      method = cred.slice(0, ci2); password = cred.slice(ci2 + 1);
    }
    var p = { name: name || 'ss', type: 'ss', server: host, port: port,
              cipher: method, password: password, udp: true };
    if (query.plugin) p.plugin = query.plugin;
    return p;
  }

  var PARSERS = { vmess: parseVmess, vless: parseVless, trojan: parseTrojan, ss: parseSs };

  function parseLink(link) {
    var scheme = String(link).trim().split('://')[0].toLowerCase();
    if (!PARSERS[scheme]) throw new Error('unsupported scheme: ' + scheme);
    var p = PARSERS[scheme](String(link).trim());
    if (!p.server || !p.port) throw new Error('missing server/port');
    return p;
  }

  /* Extract node links from arbitrary pasted text: plain lines,
   * a whole base64 subscription blob, or a mix. */
  function extractLinks(text) {
    var links = [], errors = [];
    function ingest(chunk) {
      chunk.split(/\r?\n/).forEach(function (line) {
        line = line.trim();
        if (!line) return;
        if (/^(vmess|vless|trojan|ss):\/\//i.test(line)) links.push(line);
        else if (B.looksLikeBase64(line)) {
          try { ingest(B.b64decode(line)); }
          catch (e) { errors.push(line.slice(0, 40)); }
        } else errors.push(line.slice(0, 40));
      });
    }
    ingest(String(text || ''));
    return { links: links, errors: errors };
  }

  function parseAll(text) {
    var found = extractLinks(text);
    var proxies = [], errors = found.errors.slice();
    found.links.forEach(function (link) {
      try { proxies.push(parseLink(link)); }
      catch (e) { errors.push(link.slice(0, 40) + ' (' + e.message + ')'); }
    });
    return { proxies: proxies, errors: errors };
  }

  /* ---- serialize back to share links ---- */
  function hostForUrl(host) { return host.indexOf(':') !== -1 ? '[' + host + ']' : host; }

  function transportQuery(p) {
    var q = {};
    var net = p.network || 'tcp';
    q.type = net;
    if (net === 'ws' && p['ws-opts']) {
      q.path = p['ws-opts'].path || '/';
      var h = p['ws-opts'].headers && (p['ws-opts'].headers.Host || p['ws-opts'].headers.host);
      if (h) q.host = h;
    }
    if (net === 'grpc' && p['grpc-opts']) q.serviceName = p['grpc-opts']['grpc-service-name'] || '';
    if (net === 'h2' && p['h2-opts']) {
      q.path = p['h2-opts'].path || '/';
      if (p['h2-opts'].host && p['h2-opts'].host[0]) q.host = p['h2-opts'].host[0];
    }
    if (p['reality-opts']) {
      q.security = 'reality';
      q.pbk = p['reality-opts']['public-key'] || '';
      if (p['reality-opts']['short-id']) q.sid = p['reality-opts']['short-id'];
    } else if (p.tls) q.security = 'tls';
    var sni = p.servername || p.sni;
    if (sni) q.sni = sni;
    if (p['client-fingerprint']) q.fp = p['client-fingerprint'];
    if (p.alpn && p.alpn.length) q.alpn = p.alpn.join(',');
    if (p['skip-cert-verify']) q.allowInsecure = '1';
    if (p.flow) q.flow = p.flow;
    return q;
  }

  function queryString(q) {
    var parts = Object.keys(q).filter(function (k) { return q[k] !== '' && q[k] != null; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); });
    return parts.length ? '?' + parts.join('&') : '';
  }

  function toLink(p) {
    var name = '#' + encodeURIComponent(p.name || p.type);
    if (p.type === 'vmess') {
      var q = transportQuery(p);
      var obj = {
        v: '2', ps: p.name || 'vmess', add: p.server, port: String(p.port),
        id: p.uuid, aid: String(p.alterId || 0), scy: p.cipher || 'auto',
        net: p.network || 'tcp', type: 'none',
        host: q.host || '', path: (p.network === 'grpc' ? (q.serviceName || '') : (q.path || '')),
        tls: p.tls ? 'tls' : '', sni: p.servername || p.sni || '',
        alpn: q.alpn || '', fp: p['client-fingerprint'] || ''
      };
      return 'vmess://' + B.b64encode(JSON.stringify(obj));
    }
    if (p.type === 'vless') {
      var qv = transportQuery(p); qv.encryption = p.encryption || 'none';
      return 'vless://' + p.uuid + '@' + hostForUrl(p.server) + ':' + p.port + queryString(qv) + name;
    }
    if (p.type === 'trojan') {
      var qt = transportQuery(p); delete qt.security;
      return 'trojan://' + encodeURIComponent(p.password) + '@' + hostForUrl(p.server) + ':' + p.port + queryString(qt) + name;
    }
    if (p.type === 'ss') {
      var userinfo = B.b64encode(p.cipher + ':' + p.password)
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      var qs = p.plugin ? '?plugin=' + encodeURIComponent(p.plugin) : '';
      return 'ss://' + userinfo + '@' + hostForUrl(p.server) + ':' + p.port + qs + name;
    }
    throw new Error('unsupported type: ' + p.type);
  }

  var api = { parseLink: parseLink, parseAll: parseAll, extractLinks: extractLinks, toLink: toLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.parsers = api;
})(typeof window !== 'undefined' ? window : globalThis);
