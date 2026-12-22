/* Site configuration. Edit this file before deploying.
 * - baseUrl: final public origin, e.g. "https://example.com" (no trailing slash).
 *   Used for canonical / OG / sitemap / hreflang. Placeholder until domain is chosen.
 * - sponsor: USDT (TRC20) address + manually maintained supporter list.
 *   Leave empty to hide them; never auto-fill from on-chain data.
 * - selfAds: own ad slots, e.g. [{ title, url, image, note }]. Empty = slots hidden.
 * - adsense.publisherId: real AdSense publisher ID after approval. Empty = no AdSense code output.
 */
(function (root) {
  var config = {
    siteName: { zh: '配置小助手', en: 'Config Helper' },
    baseUrl: 'https://example.com',
    sponsor: {
      usdtTrc20: '',
      supporters: [] // [{ name: '', amount: '', date: '' }] manual only
    },
    selfAds: [],
    adsense: { publisherId: '' },
    externalToolsUrl: 'https://99688988.xyz/',
    githubUrl: 'https://github.com/KJGX66F/k7m2xq9p', // repo URL once created
    navUrl: 'https://kjgx.168668520.xyz/'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = config;
  root.NT_CONFIG = config;
})(typeof window !== 'undefined' ? window : globalThis);
