/* Batch rename logic for the node table rename dialog.
 * Pure functions, shared by the dialog preview and the tests.
 *
 * opts: {
 *   keyword:      text every renamed node starts from (may be empty)
 *   keepOriginal: append the original name after the keyword
 *   separator:    joins the parts (default '_')
 *   find/replace: literal find & replace applied to the original name
 *   subscript:    append separator + 1-based index (_1, _2, ...)
 *   regionByName: detect region from the original name and add its label
 *   regionFirst:  put the region label before the keyword instead of after
 *   flag:         prefix the region flag emoji (needs a detected region)
 *   lang:         'zh' (default) or 'en' for the region label
 * } */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports)
    ? require('../data/regions.js') : root.NT.regions;

  function renameOne(original, index, opts) {
    opts = opts || {};
    var sep = opts.separator == null || opts.separator === '' ? '_' : String(opts.separator);
    var base = String(original == null ? '' : original);
    if (opts.find) base = base.split(String(opts.find)).join(String(opts.replace || ''));

    var region = (opts.regionByName || opts.flag) ? R.detect(original) : null;
    var regionLabel = '';
    if (opts.regionByName && region) {
      regionLabel = opts.lang === 'en' ? region.en : region.zh;
    }

    var keyword = String(opts.keyword || '').trim();
    var parts = [];
    if (keyword) {
      parts.push(keyword);
      if (opts.keepOriginal && base) parts.push(base);
    } else if (base) {
      parts.push(base);
    }
    if (regionLabel) {
      if (opts.regionFirst) parts.unshift(regionLabel);
      else parts.push(regionLabel);
    }
    var name = parts.join(sep);
    if (opts.subscript) name = name ? name + sep + (index + 1) : String(index + 1);
    if (!name) name = base;
    if (opts.flag && region) name = region.flag + ' ' + name;
    return name;
  }

  function renameNames(names, opts) {
    return (names || []).map(function (n, i) { return renameOne(n, i, opts); });
  }

  var api = { renameOne: renameOne, renameNames: renameNames };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.rename = api;
})(typeof window !== 'undefined' ? window : globalThis);
