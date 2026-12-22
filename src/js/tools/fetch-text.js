/* Multi-mirror text fetching for third-party public lists.
 * A single host can be unreachable from some networks (or from the
 * preview sandbox), so every list is tried on several mirrors in
 * order and the first success wins; only when all mirrors fail does
 * the caller show an error. All mirrors send CORS *, checked
 * 2026-12-22: bestcf.pages.dev, raw.githubusercontent.com and
 * cdn.jsdelivr.net. */
(function (root) {
  'use strict';

  var BESTCF_PAGES = 'https://bestcf.pages.dev/';
  var BESTCF_RAW = 'https://raw.githubusercontent.com/free-nodes/bestcf/main/';
  var BESTCF_JSDELIVR = 'https://cdn.jsdelivr.net/gh/free-nodes/bestcf@main/';
  var RAW_PREFIX = 'https://raw.githubusercontent.com/';
  var JSDELIVR_GH = 'https://cdn.jsdelivr.net/gh/';

  /* Mirror URLs for a file inside the free-nodes/bestcf repository,
   * fastest / freshest first. */
  function bestcfUrls(path) {
    var clean = String(path).replace(/^\/+/, '');
    return [BESTCF_PAGES + clean, BESTCF_RAW + clean, BESTCF_JSDELIVR + clean];
  }

  /* Mirror URLs for any known list URL:
   * - bestcf.pages.dev/<path>      -> the three bestcf mirrors
   * - raw.githubusercontent.com/<owner>/<repo>/refs/heads/<branch>/<path>
   *   (or /<owner>/<repo>/<branch>/<path>) -> raw + jsdelivr gh mirror
   * - anything else                -> itself only */
  function mirrorUrls(url) {
    var u = String(url);
    if (u.indexOf(BESTCF_PAGES) === 0) {
      return bestcfUrls(u.slice(BESTCF_PAGES.length));
    }
    if (u.indexOf(RAW_PREFIX) === 0) {
      var parts = u.slice(RAW_PREFIX.length).split('/');
      // owner/repo/refs/heads/branch/path... or owner/repo/branch/path...
      var branch, rest;
      if (parts.length > 5 && parts[2] === 'refs' && parts[3] === 'heads') {
        branch = parts[4]; rest = parts.slice(5).join('/');
      } else if (parts.length > 3) {
        branch = parts[2]; rest = parts.slice(3).join('/');
      }
      if (branch && rest) {
        return [u, JSDELIVR_GH + parts[0] + '/' + parts[1] + '@' +
          branch + '/' + rest];
      }
    }
    return [u];
  }

  /* Try each URL in order; resolve with the first OK response text.
   * Rejects only when every URL failed (network error or non-OK),
   * with err.urls listing what was tried. fetchImpl is injectable
   * for tests; defaults to the platform fetch. */
  function fetchFirst(urls, fetchImpl) {
    var doFetch = fetchImpl ||
      (typeof fetch !== 'undefined' ? fetch : null);
    if (!doFetch) return Promise.reject(new Error('fetch unavailable'));
    var errors = [];
    function attempt(i) {
      if (i >= urls.length) {
        var err = new Error('all ' + urls.length + ' mirror(s) failed: ' +
          errors.join('; '));
        err.urls = urls.slice();
        throw err;
      }
      return Promise.resolve()
        .then(function () { return doFetch(urls[i]); })
        .then(function (resp) {
          if (!resp || !resp.ok) {
            throw new Error('HTTP ' + (resp ? resp.status : '?'));
          }
          return resp.text();
        })
        .catch(function (e) {
          errors.push(urls[i] + ' (' +
            (e && e.message ? e.message : e) + ')');
          return attempt(i + 1);
        });
    }
    return attempt(0);
  }

  function fetchBestcf(path, fetchImpl) {
    return fetchFirst(bestcfUrls(path), fetchImpl);
  }
  function fetchWithMirrors(url, fetchImpl) {
    return fetchFirst(mirrorUrls(url), fetchImpl);
  }

  var api = {
    bestcfUrls: bestcfUrls, mirrorUrls: mirrorUrls,
    fetchFirst: fetchFirst, fetchBestcf: fetchBestcf,
    fetchWithMirrors: fetchWithMirrors
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.fetchText = api;
})(typeof window !== 'undefined' ? window : globalThis);
