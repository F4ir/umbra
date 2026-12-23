// Filter groups. The order is fixed: the position is the group number used in the stored data.
const U = 'https://ublockorigin.github.io/uAssets/';
const AG = 'https://filters.adtidy.org/extension/ublock/filters/';
export const groups = [
  { id: 'ads', on: true, trusted: true, urls: [U + 'filters/quick-fixes.min.txt', U + 'filters/unbreak.min.txt', U + 'filters/filters.min.txt', U + 'filters/ubol-filters.txt', U + 'thirdparties/easylist.txt'] },
  { id: 'privacy', on: true, trusted: true, urls: [U + 'filters/privacy.min.txt', U + 'thirdparties/easyprivacy.txt', 'https://pgl.yoyo.org/adservers/serverlist.php?hostformat=hosts&showintro=1&mimetype=plaintext'] },
  { id: 'malware', on: true, trusted: true, urls: [U + 'filters/badware.min.txt', 'https://malware-filter.gitlab.io/malware-filter/urlhaus-filter-hosts.txt', 'https://malware-filter.gitlab.io/malware-filter/phishing-filter-hosts.txt', 'https://raw.githubusercontent.com/hoshsadiq/adblock-nocoin-list/master/nocoin.txt'] },
  { id: 'cookies', on: true, trusted: true, urls: [U + 'thirdparties/easylist-cookies.txt', U + 'filters/annoyances-cookies.txt'] },
  { id: 'popups', on: true, trusted: true, urls: [U + 'thirdparties/easylist-newsletters.txt', U + 'filters/annoyances-others.txt', U + 'thirdparties/easylist-annoyances.txt'] },
  { id: 'notify', on: true, urls: [U + 'thirdparties/easylist-notifications.txt'] },
  { id: 'social', on: false, urls: [U + 'thirdparties/easylist-social.txt'] },
  { id: 'chat', on: false, urls: [U + 'thirdparties/easylist-chat.txt'] },
  { id: 'ai', on: false, urls: [U + 'thirdparties/easylist-ai.txt'] },
  { id: 'params', on: true, trusted: true, urls: [U + 'filters/privacy-removeparam.txt'] },
  { id: 'nl', on: true, lang: true, urls: [AG + '8.txt'] },
  { id: 'de', on: false, lang: true, urls: ['https://easylist.to/easylistgermany/easylistgermany.txt'] },
  { id: 'fr', on: false, lang: true, urls: [AG + '16.txt'] },
  { id: 'es', on: false, lang: true, urls: [AG + '9.txt'] },
  { id: 'it', on: false, lang: true, urls: ['https://easylist-downloads.adblockplus.org/easylistitaly.txt'] },
  { id: 'tr', on: false, lang: true, urls: [AG + '13.txt'] },
];
