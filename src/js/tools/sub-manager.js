/* Local subscription library: pure data helpers.
 * The UI persists the list in localStorage only — nothing is uploaded,
 * no hosted subscription URL or short link is ever created. */
(function (root) {
  'use strict';

  function normalize(item) {
    if (!item || typeof item !== 'object') return null;
    var name = String(item.name || '').trim();
    var content = String(item.content || '');
    if (!name || !content.trim()) return null;
    return {
      id: String(item.id || ''),
      name: name,
      content: content,
      updatedAt: Number(item.updatedAt) || 0
    };
  }

  function makeId(now, rand) {
    return 'sub-' + now.toString(36) + '-' + Math.floor(rand * 1e6).toString(36);
  }

  function upsert(list, item, now, rand) {
    var clean = normalize(item);
    if (!clean) return { list: list, item: null };
    var out = list.slice();
    if (clean.id) {
      for (var i = 0; i < out.length; i++) {
        if (out[i].id === clean.id) {
          clean.updatedAt = now;
          out[i] = clean;
          return { list: out, item: clean };
        }
      }
    }
    clean.id = makeId(now, rand);
    clean.updatedAt = now;
    out.unshift(clean);
    return { list: out, item: clean };
  }

  function remove(list, id) {
    return list.filter(function (x) { return x.id !== id; });
  }

  function exportBackup(list) {
    return JSON.stringify({ app: 'node-toolbox', kind: 'subscriptions', version: 1,
      items: list.map(normalize).filter(Boolean) }, null, 2);
  }

  function importBackup(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('invalid JSON'); }
    var items = Array.isArray(data) ? data : data && data.items;
    if (!Array.isArray(items)) throw new Error('no items');
    var clean = items.map(normalize).filter(Boolean);
    if (!clean.length) throw new Error('no valid items');
    return clean;
  }

  var api = { normalize: normalize, upsert: upsert, remove: remove,
    exportBackup: exportBackup, importBackup: importBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.subManager = api;
})(typeof window !== 'undefined' ? window : globalThis);
