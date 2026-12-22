/* Base64 helpers tolerant of url-safe alphabet and missing padding. */
(function (root) {
  'use strict';
  function b64decode(str) {
    var s = String(str).trim().replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
    while (s.length % 4) s += '=';
    var bin;
    if (typeof atob === 'function') bin = atob(s);
    else bin = Buffer.from(s, 'base64').toString('binary');
    // UTF-8 decode
    try {
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(bytes);
    } catch (e) { return bin; }
  }
  function b64encode(str) {
    var bytes = new TextEncoder().encode(String(str));
    var bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    if (typeof btoa === 'function') return btoa(bin);
    return Buffer.from(bin, 'binary').toString('base64');
  }
  function looksLikeBase64(str) {
    var s = String(str).trim();
    return s.length >= 16 && /^[A-Za-z0-9+/=_-]+$/.test(s) && s.indexOf('://') === -1;
  }
  var api = { b64decode: b64decode, b64encode: b64encode, looksLikeBase64: looksLikeBase64 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.base64 = api;
})(typeof window !== 'undefined' ? window : globalThis);
