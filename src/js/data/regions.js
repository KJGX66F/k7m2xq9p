/* Region dictionary: detect a node's region from its name.
 * keys are matched case-insensitively; short codes (<=3 letters) must
 * appear as a separate token so "us" does not match inside other words. */
(function (root) {
  'use strict';
  var REGIONS = [
    { code: 'HK', zh: '香港', en: 'Hong Kong', flag: '🇭🇰', keys: ['香港', 'hong kong', 'hongkong', 'hk'] },
    { code: 'TW', zh: '台湾', en: 'Taiwan', flag: '🇹🇼', keys: ['台湾', '台灣', 'taiwan', 'tw', '台北', 'taipei'] },
    { code: 'JP', zh: '日本', en: 'Japan', flag: '🇯🇵', keys: ['日本', 'japan', 'jp', '东京', '東京', 'tokyo', '大阪', 'osaka'] },
    { code: 'SG', zh: '新加坡', en: 'Singapore', flag: '🇸🇬', keys: ['新加坡', 'singapore', 'sg', '狮城'] },
    { code: 'US', zh: '美国', en: 'United States', flag: '🇺🇸', keys: ['美国', 'united states', 'usa', 'us', '洛杉矶', 'los angeles', '硅谷', '西雅图', 'seattle', '纽约', 'new york', '达拉斯', 'dallas', '芝加哥', 'chicago', '圣何塞', 'san jose'] },
    { code: 'KR', zh: '韩国', en: 'Korea', flag: '🇰🇷', keys: ['韩国', '韓國', 'korea', 'kr', '首尔', 'seoul'] },
    { code: 'GB', zh: '英国', en: 'United Kingdom', flag: '🇬🇧', keys: ['英国', 'united kingdom', 'uk', 'gb', 'london', '伦敦'] },
    { code: 'DE', zh: '德国', en: 'Germany', flag: '🇩🇪', keys: ['德国', 'germany', 'de', '法兰克福', 'frankfurt', '柏林', 'berlin'] },
    { code: 'FR', zh: '法国', en: 'France', flag: '🇫🇷', keys: ['法国', 'france', 'fr', '巴黎', 'paris'] },
    { code: 'CA', zh: '加拿大', en: 'Canada', flag: '🇨🇦', keys: ['加拿大', 'canada', 'ca', '多伦多', 'toronto', '温哥华', 'vancouver'] },
    { code: 'AU', zh: '澳大利亚', en: 'Australia', flag: '🇦🇺', keys: ['澳大利亚', '澳洲', 'australia', 'au', '悉尼', 'sydney', '墨尔本', 'melbourne'] },
    { code: 'ID', zh: '印度尼西亚', en: 'Indonesia', flag: '🇮🇩', keys: ['印度尼西亚', '印尼', 'indonesia', 'id', '雅加达', 'jakarta'] },
    { code: 'IN', zh: '印度', en: 'India', flag: '🇮🇳', keys: ['印度', 'india', 'in', '孟买', 'mumbai'] },
    { code: 'RU', zh: '俄罗斯', en: 'Russia', flag: '🇷🇺', keys: ['俄罗斯', 'russia', 'ru', '莫斯科', 'moscow'] },
    { code: 'NL', zh: '荷兰', en: 'Netherlands', flag: '🇳🇱', keys: ['荷兰', 'netherlands', 'nl', '阿姆斯特丹', 'amsterdam'] },
    { code: 'CH', zh: '瑞士', en: 'Switzerland', flag: '🇨🇭', keys: ['瑞士', 'switzerland', 'ch', '苏黎世', 'zurich'] },
    { code: 'TR', zh: '土耳其', en: 'Turkey', flag: '🇹🇷', keys: ['土耳其', 'turkey', 'turkiye', 'tr', '伊斯坦布尔', 'istanbul'] },
    { code: 'BR', zh: '巴西', en: 'Brazil', flag: '🇧🇷', keys: ['巴西', 'brazil', 'br', '圣保罗', 'sao paulo'] },
    { code: 'AR', zh: '阿根廷', en: 'Argentina', flag: '🇦🇷', keys: ['阿根廷', 'argentina', 'ar', '布宜诺斯艾利斯'] },
    { code: 'MX', zh: '墨西哥', en: 'Mexico', flag: '🇲🇽', keys: ['墨西哥', 'mexico', 'mx'] },
    { code: 'ES', zh: '西班牙', en: 'Spain', flag: '🇪🇸', keys: ['西班牙', 'spain', 'es', '马德里', 'madrid'] },
    { code: 'IT', zh: '意大利', en: 'Italy', flag: '🇮🇹', keys: ['意大利', 'italy', 'it', '米兰', 'milan'] },
    { code: 'PL', zh: '波兰', en: 'Poland', flag: '🇵🇱', keys: ['波兰', 'poland', 'pl', '华沙', 'warsaw'] },
    { code: 'SE', zh: '瑞典', en: 'Sweden', flag: '🇸🇪', keys: ['瑞典', 'sweden', 'se', '斯德哥尔摩', 'stockholm'] },
    { code: 'NO', zh: '挪威', en: 'Norway', flag: '🇳🇴', keys: ['挪威', 'norway', 'no', '奥斯陆', 'oslo'] },
    { code: 'FI', zh: '芬兰', en: 'Finland', flag: '🇫🇮', keys: ['芬兰', 'finland', 'fi', '赫尔辛基', 'helsinki'] },
    { code: 'DK', zh: '丹麦', en: 'Denmark', flag: '🇩🇰', keys: ['丹麦', 'denmark', 'dk', '哥本哈根', 'copenhagen'] },
    { code: 'AT', zh: '奥地利', en: 'Austria', flag: '🇦🇹', keys: ['奥地利', 'austria', 'at', '维也纳', 'vienna'] },
    { code: 'BE', zh: '比利时', en: 'Belgium', flag: '🇧🇪', keys: ['比利时', 'belgium', 'be', '布鲁塞尔', 'brussels'] },
    { code: 'IE', zh: '爱尔兰', en: 'Ireland', flag: '🇮🇪', keys: ['爱尔兰', 'ireland', 'ie', '都柏林', 'dublin'] },
    { code: 'NZ', zh: '新西兰', en: 'New Zealand', flag: '🇳🇿', keys: ['新西兰', 'new zealand', 'nz', '奥克兰', 'auckland'] },
    { code: 'ZA', zh: '南非', en: 'South Africa', flag: '🇿🇦', keys: ['南非', 'south africa', 'za', '约翰内斯堡'] },
    { code: 'AE', zh: '阿联酋', en: 'UAE', flag: '🇦🇪', keys: ['阿联酋', 'uae', 'ae', '迪拜', 'dubai'] },
    { code: 'IL', zh: '以色列', en: 'Israel', flag: '🇮🇱', keys: ['以色列', 'israel', 'il', '特拉维夫'] },
    { code: 'TH', zh: '泰国', en: 'Thailand', flag: '🇹🇭', keys: ['泰国', 'thailand', 'th', '曼谷', 'bangkok'] },
    { code: 'VN', zh: '越南', en: 'Vietnam', flag: '🇻🇳', keys: ['越南', 'vietnam', 'vn', '胡志明'] },
    { code: 'MY', zh: '马来西亚', en: 'Malaysia', flag: '🇲🇾', keys: ['马来西亚', 'malaysia', 'my', '吉隆坡', 'kuala lumpur'] },
    { code: 'PH', zh: '菲律宾', en: 'Philippines', flag: '🇵🇭', keys: ['菲律宾', 'philippines', 'ph', '马尼拉', 'manila'] },
    { code: 'CN', zh: '中国大陆', en: 'China', flag: '🇨🇳', keys: ['中国大陆', '大陆', 'china', 'cn', '北京', '上海', '广州', '深圳'] }
  ];

  function byCode(code) {
    for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].code === code) return REGIONS[i];
    return null;
  }

  /* Return the region object whose keyword appears in the name, or null.
   * Flag emoji already in the name also counts. */
  function detect(name) {
    var n = String(name || '').toLowerCase();
    for (var i = 0; i < REGIONS.length; i++) {
      if (String(name || '').indexOf(REGIONS[i].flag) !== -1) return REGIONS[i];
    }
    for (var a = 0; a < REGIONS.length; a++) {
      var keys = REGIONS[a].keys;
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (/^[a-z]{2,3}$/.test(k)) {
          if (new RegExp('(^|[^a-z])' + k + '([^a-z]|$)').test(n)) return REGIONS[a];
        } else if (n.indexOf(k) !== -1) return REGIONS[a];
      }
    }
    return null;
  }

  var api = { REGIONS: REGIONS, byCode: byCode, detect: detect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NT = root.NT || {}; root.NT.regions = api;
})(typeof window !== 'undefined' ? window : globalThis);
