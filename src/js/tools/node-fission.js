/* Node fission: take one vless:// or trojan:// link and a list of
 * Cloudflare preferred IPs / domains, and generate one new link per
 * address with only the server address swapped. The raw query string
 * (uuid/password, sni/host, path, security, type, ...) is preserved
 * byte-for-byte so no parameter is lost in translation.
 * Pure functions, runs in the browser and under Node for tests. */
(function (root) {
  'use strict';

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  /* Parse one original link. Returns null when it is not a usable
   * vless/trojan link. `rawQuery` keeps the original "?..." verbatim. */
  function parseOriginal(text) {
    var line = String(text || '').split(/\r?\n/)
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return /^(vless|trojan):\/\//i.test(l); })[0];
    if (!line) return null;
    var m = line.match(/^(vless|trojan):\/\/([^@\s]+)@(\[[^\]]+\]|[^:/?#\s]+)(?::(\d+))?(\?[^#\s]*)?(?:#(\S*))?$/i);
    if (!m) return null;
    var scheme = m[1].toLowerCase();
    var credentialRaw = m[2];
    var server = m[3].replace(/^\[|\]$/g, '');
    var port = m[4] ? Number(m[4]) : 443;
    var rawQuery = m[5] || '';
    var params = {};
    rawQuery.replace(/^\?/, '').split('&').forEach(function (pair) {
      if (!pair) return;
      var eq = pair.indexOf('=');
      var key = eq > -1 ? pair.slice(0, eq) : pair;
      params[key.toLowerCase()] = eq > -1 ? safeDecode(pair.slice(eq + 1)) : '';
    });
    return {
      scheme: scheme,
      credentialRaw: credentialRaw,
      credential: safeDecode(credentialRaw),
      server: server,
      port: port,
      rawQuery: rawQuery,
      params: params,
      name: m[6] ? safeDecode(m[6]) : '',
      sni: params.sni || '',
      host: params.host || '',
      path: params.path || params.servicename || '',
      security: params.security || (scheme === 'trojan' ? 'tls' : ''),
      type: params.type || 'tcp'
    };
  }

  function isIpv4(s) {
    var parts = s.split('.');
    return parts.length === 4 && parts.every(function (p) {
      return /^\d{1,3}$/.test(p) && Number(p) <= 255;
    });
  }
  function isIpv6(s) {
    return /^[0-9a-fA-F:]+$/.test(s) && s.indexOf(':') > -1 &&
      s.split(':').every(function (p) { return p === '' || /^[0-9a-fA-F]{1,4}$/.test(p); });
  }
  function isDomain(s) {
    return /^(?=.{1,253}$)([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(s);
  }
  function isAddress(s) { return isIpv4(s) || isIpv6(s) || isDomain(s); }

  /* Clean one token: drop a trailing :port (preferred lists ship
   * "host:443#remark"), brackets and stray punctuation. */
  function cleanToken(token) {
    var s = token.replace(/^[\s"'<(\[]+/, '').replace(/[\s"'>)\].,;]+$/, '');
    var bracketed = s.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (bracketed) return bracketed[1];
    var hostPort = s.match(/^([^:]+):(\d{1,5})$/);
    if (hostPort && !isIpv6(s)) s = hostPort[1];
    return s;
  }

  /* Parse a pasted preferred-address list. Tolerates one-per-line,
   * commas / semicolons / spaces / tabs as separators, "host:port"
   * entries and "#remark" tails. Pure-digit junk lines and anything
   * that is not an IP or domain are dropped; duplicates removed,
   * first occurrence wins. Returns { addresses, dropped }. */
  function parseAddresses(text) {
    var seen = {}, addresses = [], dropped = 0;
    String(text || '').split(/\r?\n/).forEach(function (rawLine) {
      var line = rawLine.split('#')[0]; // drop "#remark" tail
      line.split(/[\s,;，；、|]+/).forEach(function (token) {
        if (!token) return;
        var addr = cleanToken(token);
        if (!addr || /^\d+$/.test(addr) || !isAddress(addr)) { dropped++; return; }
        var key = addr.toLowerCase();
        if (seen[key]) { dropped++; return; }
        seen[key] = true;
        addresses.push(addr);
      });
    });
    return { addresses: addresses, dropped: dropped };
  }

  function hostForUrl(addr) {
    return addr.indexOf(':') > -1 && addr[0] !== '[' ? '[' + addr + ']' : addr;
  }

  /* Generate one link per address. Only the server address (and the
   * #name) changes; credential, port and the raw query stay as-is.
   * options: { prefix, numbering } — name is prefix + "-N" when
   * numbering is on, otherwise prefix + "-" + address. */
  function generate(original, addresses, options) {
    options = options || {};
    var base = String(options.prefix || '').trim() || original.name ||
      original.scheme.toUpperCase();
    return addresses.map(function (addr, i) {
      var name = options.numbering
        ? base + '-' + (i + 1)
        : base + '-' + addr;
      return original.scheme + '://' + original.credentialRaw + '@' +
        hostForUrl(addr) + ':' + original.port + original.rawQuery +
        '#' + encodeURIComponent(name);
    });
  }

  var api = {
    parseOriginal: parseOriginal,
    parseAddresses: parseAddresses,
    generate: generate,
    isAddress: isAddress,
    TOP20_PATH: 'vps789/top20.txt',
    TOP20_URL: 'https://bestcf.pages.dev/vps789/top20.txt'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.nodeFission = api;
})(typeof window !== 'undefined' ? window : globalThis);
