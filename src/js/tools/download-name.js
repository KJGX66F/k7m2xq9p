/* Download file naming: node common-name prefix + local date.
 * Renamed batches share a prefix (e.g. "YouTube it头条1225_1.._4"),
 * so downloads become "YouTube-it头条1225-20261225.txt" instead of a
 * generic nodes.txt that overwrites the previous batch. */
(function (root) {
  'use strict';

  function dateStamp(date) {
    var d = date || new Date();
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  /* Strip illegal filename chars and spaces, collapse separators. */
  function cleanPart(s) {
    return String(s == null ? '' : s)
      .replace(/[\\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^[-._]+|[-._]+$/g, '');
  }

  /* Drop trailing index markers: _1, -2, 3, (4), #5 ... */
  function stripIndex(name) {
    var s = String(name == null ? '' : name).trim();
    var prev;
    do {
      prev = s;
      s = s.replace(/(?:[\s_\-#]+[\(（]?\d+[\)）]?|[\(（]\d+[\)）])$/, '').trim();
    } while (s !== prev && s);
    return s;
  }

  /* Longest common prefix of node names (indexes stripped first).
   * Region suffixes after the shared part fall away naturally. */
  function commonPrefix(names) {
    var list = (names || []).map(stripIndex).filter(Boolean);
    if (!list.length) return '';
    var prefix = list[0];
    for (var i = 1; i < list.length && prefix; i++) {
      var j = 0;
      while (j < prefix.length && j < list[i].length && prefix[j] === list[i][j]) j++;
      prefix = prefix.slice(0, j);
    }
    /* A prefix ending mid-number (1225_1 vs 1225_2 share "1225_") is
     * fine; one ending in a lone separator/digit fragment is trimmed. */
    prefix = prefix.replace(/[\s_\-#]+$/, '');
    var cleaned = cleanPart(prefix);
    var chars = Array.from(cleaned);
    if (chars.length > 40) cleaned = cleanPart(chars.slice(0, 40).join(''));
    /* Too short to mean anything (e.g. one shared letter): give up. */
    if (Array.from(cleaned).length < 2) return '';
    return cleaned;
  }

  /* "prefix-YYYYMMDD.ext", falling back to "nodes-YYYYMMDD.ext". */
  function nodesFileName(names, ext, date) {
    var prefix = commonPrefix(names) || 'nodes';
    return prefix + '-' + dateStamp(date) + (ext || '.txt');
  }

  /* Insert -YYYYMMDD before the extension; keep already-dated names. */
  function dated(fileName, date) {
    var name = String(fileName || 'download.txt');
    if (/-\d{8}(\.[^.]+)?$/.test(name)) return name;
    var dot = name.lastIndexOf('.');
    if (dot <= 0) return name + '-' + dateStamp(date);
    return name.slice(0, dot) + '-' + dateStamp(date) + name.slice(dot);
  }

  var api = {
    dateStamp: dateStamp, cleanPart: cleanPart, stripIndex: stripIndex,
    commonPrefix: commonPrefix, nodesFileName: nodesFileName, dated: dated
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.downloadName = api;
})(typeof window !== 'undefined' ? window : globalThis);
